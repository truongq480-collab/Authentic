/**
 * @file reviews.component.ts
 * @description Phân Hệ Quản Lý & Duyệt Đánh Giá Khách Hàng (Customer Reviews & Sentiment Moderation).
 * Hỗ trợ duyệt, ẩn, xóa và viết phản hồi chuyên môn từ Cố vấn Sommelier cho các cảm nhận mùi hương.
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { take } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { CustomerReview } from '../../../core/models/review.model';
import { Product } from '../../../core/models/product.model';

export interface CustomerReviewItem {
  id: string;
  customerName: string;
  customerAvatar: string;
  customerTier: 'VIP Diamond' | 'VIP Gold' | 'Privé Silver' | 'Thành viên mới';
  productName: string;
  productBrand: string;
  productImage: string;
  rating: number; // 1 - 5
  title: string;
  content: string;
  date: string;
  status: 'approved' | 'pending' | 'hidden';
  statusLabel: string;
  adminReply?: string;
  isVerifiedPurchase: boolean;
}

@Component({
  selector: 'app-reviews',
  imports: [CommonModule, FormsModule],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchQuery = signal<string>('');
  readonly ratingFilter = signal<string>('all');
  readonly statusFilter = signal<string>('all');
  readonly actionToast = signal<string | null>(null);

  // Modal phản hồi Sommelier
  readonly selectedReviewForReply = signal<CustomerReviewItem | null>(null);
  readonly replyText = signal<string>('');

  readonly reviewsList = signal<CustomerReviewItem[]>([]);

  readonly filteredReviews = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const star = this.ratingFilter();
    const st = this.statusFilter();

    return this.reviewsList().filter((r) => {
      const matchQ =
        !q ||
        r.customerName.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q);

      const matchStar = star === 'all' || r.rating === Number(star);
      const matchStatus = st === 'all' || r.status === st;

      return matchQ && matchStar && matchStatus;
    });
  });

  // Thống kê nhanh
  readonly totalReviewsCount = computed(() => this.reviewsList().length);
  readonly approvedCount = computed(
    () => this.reviewsList().filter((r) => r.status === 'approved').length
  );
  readonly pendingCount = computed(
    () => this.reviewsList().filter((r) => r.status === 'pending').length
  );
  readonly averageRating = computed(() => {
    const list = this.reviewsList();
    if (!list.length) return '0.0';
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return (sum / list.length).toFixed(1);
  });

  ngOnInit(): void {
    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.loadLiveReviews();
      });
    this.loadLiveReviews();
  }

  private loadLiveReviews(): void {
    this.apiService
      .getAllReviews()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reviews) => {
        if (reviews && reviews.length > 0) {
          const prods = this.apiService.products();
          const mapped = reviews.map((r) => this.mapToReviewItem(r, prods));
          this.reviewsList.set(mapped);
        }
      });
  }

  private mapToReviewItem(r: CustomerReview, products: Product[]): CustomerReviewItem {
    const prod = products.find((p) => p.id === r.productId);
    const rawStatus = (r as unknown as { status?: string }).status;
    const status: 'approved' | 'pending' | 'hidden' =
      rawStatus === 'pending' || rawStatus === 'hidden'
        ? rawStatus
        : r.isActive !== false
          ? 'approved'
          : 'pending';

    const statusLabel =
      status === 'approved' ? 'Đã Duyệt' : status === 'pending' ? 'Chờ Duyệt' : 'Đã Ẩn';

    return {
      id: r.id,
      customerName: r.userName || r.author || 'Khách hàng VIP',
      customerAvatar:
        r.userAvatar ||
        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
      customerTier: 'VIP Gold',
      productName: prod?.name || r.title || 'Nước hoa Niche Authentic',
      productBrand: prod?.brand || 'Haute Parfumerie',
      productImage:
        prod?.thumbnail ||
        prod?.images?.[0] ||
        'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=300&auto=format&fit=crop',
      rating: r.rating || 5,
      title:
        r.title ||
        (r.rating === 5 ? 'Mùi hương tuyệt hảo và dịch vụ chu đáo!' : 'Cảm nhận mùi hương'),
      content: r.comment || r.content || '',
      date: r.createdAt
        ? new Date(r.createdAt).toLocaleDateString('vi-VN')
        : r.date || 'Gần đây',
      status,
      statusLabel,
      adminReply: (r as unknown as { adminReply?: string }).adminReply || '',
      isVerifiedPurchase: true,
    };
  }

  approveReview(rev: CustomerReviewItem): void {
    this.reviewsList.update((list) =>
      list.map((r) => (r.id === rev.id ? { ...r, status: 'approved', statusLabel: 'Đã Duyệt' } : r))
    );
    this.apiService.updateReviewStatus(rev.id, 'approved').pipe(take(1)).subscribe();
    this.showToast(`Đã duyệt hiển thị bài đánh giá của ${rev.customerName}`);
  }

  hideReview(rev: CustomerReviewItem): void {
    this.reviewsList.update((list) =>
      list.map((r) => (r.id === rev.id ? { ...r, status: 'hidden', statusLabel: 'Đã Ẩn' } : r))
    );
    this.apiService.updateReviewStatus(rev.id, 'hidden').pipe(take(1)).subscribe();
    this.showToast(`Đã ẩn bài đánh giá của ${rev.customerName}`);
  }

  deleteReview(rev: CustomerReviewItem): void {
    if (confirm(`Xác nhận xóa hoàn toàn bài đánh giá của ${rev.customerName}?`)) {
      this.reviewsList.update((list) => list.filter((r) => r.id !== rev.id));
      this.apiService.deleteReview(rev.id).pipe(take(1)).subscribe();
      this.showToast('Đã xóa bài đánh giá khỏi hệ thống.');
    }
  }

  openReplyModal(rev: CustomerReviewItem): void {
    this.selectedReviewForReply.set(rev);
    this.replyText.set(rev.adminReply || '');
  }

  closeReplyModal(): void {
    this.selectedReviewForReply.set(null);
    this.replyText.set('');
  }

  submitReply(): void {
    const rev = this.selectedReviewForReply();
    if (!rev) return;
    const text = this.replyText().trim();
    if (!text) return;

    this.reviewsList.update((list) =>
      list.map((r) => (r.id === rev.id ? { ...r, adminReply: text } : r))
    );

    this.apiService.replyReview(rev.id, text).pipe(take(1)).subscribe();
    this.closeReplyModal();
    this.showToast(`Đã lưu phản hồi Sommelier cho đánh giá của ${rev.customerName}`);
  }

  private showToast(msg: string): void {
    this.actionToast.set(msg);
    setTimeout(() => {
      this.actionToast.set(null);
    }, 3500);
  }
}
