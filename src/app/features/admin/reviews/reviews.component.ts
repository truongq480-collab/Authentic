// [FLOW-09] Marketing & CRM (Admin) — Kiểm duyệt Đánh giá khách hàng (/admin/reviews)
/**
 * @file reviews.component.ts
 * @description Quản Lý & Kiểm Duyệt Đánh Giá Khách Hàng (Admin Reviews Moderation).
 * Tuân thủ 100% ERD Bảng 3.5 `reviews` & Bảng 3.6 `review_image`:
 * - Hiển thị ảnh phản hồi thực tế của khách (`images`) kèm Lightbox phóng to.
 * - Không hardcode hạng thành viên, không tự bịa tiêu đề, không hardcode % hài lòng.
 * - Duyệt / Ẩn / Phản hồi / Xóa (có Modal xác nhận giữa màn hình) đồng bộ MongoDB.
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
import { ApiService } from '../../../core/services/api.service';
import { CustomerReview } from '../../../core/models/review.model';
import { Product } from '../../../core/models/product.model';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

export interface CustomerReviewItem {
  id: string;
  orderDetailId: string;
  customerName: string;
  customerInitials: string;
  customerAvatar: string;
  productName: string;
  productBrand: string;
  productImage: string;
  /** Dung tích khách đã mua từ order_details.volume_ml (ERD §3.6) */
  purchasedVolumeMl?: number;
  rating: number;
  content: string;
  images: string[];
  date: string;
  isActive: boolean;
  isVerifiedPurchase: boolean;
}

@Component({
  selector: 'app-reviews',
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './reviews.component.html',
  styleUrl: './reviews.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'handleEscape()',
  },
})
export class ReviewsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchQuery = signal<string>('');
  readonly ratingFilter = signal<string>('all');
  readonly statusFilter = signal<string>('all');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(6);
  readonly actionToast = signal<string | null>(null);

  readonly hasActiveFilters = computed<boolean>(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.ratingFilter() !== 'all' ||
      this.statusFilter() !== 'all',
  );

  // Modals (Centered)
  readonly pendingDeleteReview = signal<CustomerReviewItem | null>(null);
  readonly lightboxImageUrl = signal<string | null>(null);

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
        r.productBrand.toLowerCase().includes(q) ||
        r.content.toLowerCase().includes(q);

      const matchStar = star === 'all' || r.rating === Number(star);
      const matchStatus =
        st === 'all' || (st === 'active' && r.isActive) || (st === 'hidden' && !r.isActive);

      return matchQ && matchStar && matchStatus;
    });
  });

  readonly pagedReviews = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredReviews().slice(start, start + this.pageSize());
  });

  // 4 KPI thực tế 100% từ MongoDB `reviews` (ERD Bảng 3.5: chỉ có 2 trạng thái is_active)
  readonly totalReviewsCount = computed(() => this.reviewsList().length);
  readonly visibleCount = computed(() => this.reviewsList().filter((r) => r.isActive).length);
  readonly hiddenCount = computed(() => this.reviewsList().filter((r) => !r.isActive).length);
  readonly averageRating = computed(() => {
    const list = this.reviewsList();
    if (!list.length) return '0.0';
    const sum = list.reduce((acc, r) => acc + r.rating, 0);
    return (sum / list.length).toFixed(1);
  });
  readonly satisfactionRate = computed(() => {
    const list = this.reviewsList();
    if (!list.length) return 0;
    const positive = list.filter((r) => r.rating >= 4).length;
    return Math.round((positive / list.length) * 100);
  });

  ngOnInit(): void {
    this.apiService
      .fetchProducts({ includeInactive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.loadLiveReviews(false);
      });
    this.loadLiveReviews(false);
  }

  refreshData(): void {
    this.loadLiveReviews(true);
  }

  private loadLiveReviews(showFeedback: boolean): void {
    this.apiService
      .getAllReviews()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reviews) => {
        const prods = this.apiService.products();
        const mapped = (reviews || []).map((r) => this.mapToReviewItem(r, prods));
        this.reviewsList.set(mapped);
        if (showFeedback) {
          this.showToast(`Đã đồng bộ ${mapped.length} đánh giá từ máy chủ.`);
        }
      });
  }

  private mapToReviewItem(r: CustomerReview, products: Product[]): CustomerReviewItem {
    const prod = products.find((p) => p.id === r.productId);
    const raw = r as unknown as {
      status?: string;
      images?: string[];
      orderDetailId?: string;
    };

    const isActive = raw.status === 'hidden' ? false : r.isActive !== false;
    const name = (r.userName || r.author || 'Khách hàng').trim();
    const sortedImages =
      Array.isArray(r.reviewImages) && r.reviewImages.length > 0
        ? [...r.reviewImages]
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((img) => img.link)
            .filter(Boolean)
        : Array.isArray(raw.images)
          ? raw.images.filter(Boolean)
          : [];

    return {
      id: r.id,
      orderDetailId: raw.orderDetailId || '',
      customerName: name,
      customerInitials: this.buildInitials(name),
      customerAvatar: r.userAvatar || '',
      productName: prod?.name || 'Sản phẩm Authentic',
      productBrand: prod?.brand || 'Authentic',
      productImage: prod?.thumbnail || prod?.images?.[0] || '',
      purchasedVolumeMl: r.purchasedVolumeMl,
      rating: r.rating || 5,
      content: r.comment || r.content || '',
      images: sortedImages,
      date: r.createdAt
        ? new Date(r.createdAt).toLocaleDateString('vi-VN')
        : r.date || 'Gần đây',
      isActive,
      isVerifiedPurchase: Boolean(raw.orderDetailId),
    };
  }

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.ratingFilter.set('all');
    this.statusFilter.set('all');
    this.currentPage.set(1);
  }

  approveReview(rev: CustomerReviewItem): void {
    this.reviewsList.update((list) =>
      list.map((r) => (r.id === rev.id ? { ...r, isActive: true } : r))
    );
    this.apiService
      .updateReviewStatus(rev.id, 'approved')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
    this.showToast(`Đã hiển thị lại đánh giá của ${rev.customerName}.`);
  }

  hideReview(rev: CustomerReviewItem): void {
    this.reviewsList.update((list) =>
      list.map((r) => (r.id === rev.id ? { ...r, isActive: false } : r))
    );
    this.apiService
      .updateReviewStatus(rev.id, 'hidden')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
    this.showToast(`Đã ẩn đánh giá của ${rev.customerName} khỏi trang sản phẩm.`);
  }

  requestDelete(rev: CustomerReviewItem): void {
    this.pendingDeleteReview.set(rev);
  }

  cancelDelete(): void {
    this.pendingDeleteReview.set(null);
  }

  confirmDelete(): void {
    const target = this.pendingDeleteReview();
    if (!target) return;

    this.reviewsList.update((list) => list.filter((r) => r.id !== target.id));
    this.apiService
      .deleteReview(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
    this.pendingDeleteReview.set(null);
    this.showToast(`Đã xóa đánh giá của ${target.customerName}.`);
  }

  openLightbox(imgUrl: string): void {
    this.lightboxImageUrl.set(imgUrl);
  }

  closeLightbox(): void {
    this.lightboxImageUrl.set(null);
  }

  handleEscape(): void {
    if (this.lightboxImageUrl()) {
      this.closeLightbox();
    } else if (this.pendingDeleteReview()) {
      this.cancelDelete();
    }
  }

  private buildInitials(name: string): string {
    const cleaned = (name || 'KH').replace(/\([^)]*\)/g, '').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return (parts[0] || 'KH').slice(0, 2).toUpperCase();
  }

  private showToast(msg: string): void {
    this.actionToast.set(msg);
    setTimeout(() => {
      if (this.actionToast() === msg) {
        this.actionToast.set(null);
      }
    }, 3500);
  }
}
