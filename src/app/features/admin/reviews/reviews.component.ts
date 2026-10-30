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

const FALLBACK_ADMIN_REVIEWS: CustomerReviewItem[] = [
  {
    id: 'REV-01',
    customerName: 'Nguyễn Ngọc Trâm',
    customerAvatar:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
    customerTier: 'VIP Diamond',
    productName: 'Baccarat Rouge 540 Extrait',
    productBrand: 'Maison Francis Kurkdjian',
    productImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDYEa1Iw0RElNp2ZlzrnhWy5yClQI1e-4UWhCX14iaT-RrtvZRfKXB3o5Jk22UrsYMxdJAso-Q-94Y8GOUg2juacTScyWnT7wLQdDHwe0ItskE7OhC7kQUABQrX5EUgtl1svHHC0SFq-KzZ4In7TY5TCM6OiFqoWA0qj5pdMZ6lEslElpHz4IHDR9o3tTaVZ5Rb4603i_WzJ0knAZmvv-NPT2YXnIYb2fO0oCNZcxDiWfMZfwQ-S9dq1Q',
    rating: 5,
    title: 'Hương hạnh nhân đắng và nghệ tây đỉnh cao!',
    content:
      'Độ bám tỏa vượt trội trên 14 tiếng. Đóng gói xe lạnh chuyên nghiệp, hộp nhung sang trọng và ống chiết khắc logo vàng rất tinh xảo. Rất xứng đáng là chai chữ ký của mình.',
    date: '19/10/2026',
    status: 'approved',
    statusLabel: 'Đã Duyệt',
    isVerifiedPurchase: true,
    adminReply:
      'Cảm ơn chị Ngọc Trâm đã luôn tin tưởng Salon Privé! Bản Extrait 540 khi kết hợp cùng áo dạ mùa lạnh sẽ tỏa hương nghệ tây vô cùng quý phái.',
  },
  {
    id: 'REV-02',
    customerName: 'Lê Hoàng Yến',
    customerAvatar:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=300&auto=format&fit=crop',
    customerTier: 'VIP Gold',
    productName: 'Santal 33 Eau de Parfum',
    productBrand: 'Le Labo Fragrances',
    productImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDMcD_OIYAKxaTIOpaadKfVh04G-GEeiu1Qo3RtgL3rIDO0Z_OsvFzGyS9l4V2rSdFrCJGnDERNmHe8qDn3bb8l4C64hS7j1UvOO42m625dl5MCyUsvUKJmLJ89vrBFJAetmPdRkmbqph012lXlRU7vZ1VNo-NYUTukaaiKh9MOO5otzpyXOOrTlX7xzm81Q8eeBGyptfh5EsrOGYrLkLpeMQoZ0yK82DaMDDNzisQ8icDXbJGKSty0Aw',
    rating: 5,
    title: 'Mùi gỗ đàn hương khô ráo, đẳng cấp công sở',
    content:
      'Dùng đi họp đối tác tạo cảm giác rất uy tín và đĩnh đạc. Quy trình chiết trơ khí Argon giữ được 100% tầng hương gốc, không hề bị oxy hóa.',
    date: '17/10/2026',
    status: 'approved',
    statusLabel: 'Đã Duyệt',
    isVerifiedPurchase: true,
  },
  {
    id: 'REV-03',
    customerName: 'Trần Minh Quân',
    customerAvatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=300&auto=format&fit=crop',
    customerTier: 'Privé Silver',
    productName: "Angels' Share by Kilian",
    productBrand: 'Kilian Paris',
    productImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB68ULd_Apd3-5U873JcrqDity07omHIamXvdk2GNmjf73QVCnpPETmCdMnVIUaeaZv8JE4gEIIUmAYYPySCtgyhCE2k3pAz-Xp_nFn2mJsjs0B458qqF_AFWp1aHR1ZDXYmsgpFk7aROr9agOo_3EssNBCDgPH9B9RMP9JnS029X44QBbH_KL__H0vAV4tP1ssT8AfuUEDKKRNk1VtmbmORylanx3J1b2Ui3xsuKmjeSDgMFqwUxrLUw',
    rating: 4,
    title: 'Vị rượu Cognac ủ sồi ngọt say, giao hàng cần nhanh hơn',
    content:
      'Hương rượu quế và đậu tonka nồng nàn mùa thu đông. Nước hoa tuyệt hảo 10/10, chỉ có bên giao nhận chuyển phát mất gần 2 ngày thay vì hỏa tốc 2 giờ nội thành.',
    date: '14/10/2026',
    status: 'pending',
    statusLabel: 'Chờ Duyệt',
    isVerifiedPurchase: true,
  },
  {
    id: 'REV-04',
    customerName: 'Vũ Đức Thịnh',
    customerAvatar:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=300&auto=format&fit=crop',
    customerTier: 'VIP Diamond',
    productName: 'Aventus Eau de Parfum (Batch 2024)',
    productBrand: 'Creed Fragrances',
    productImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBNfbZxsU1YucxoKhE_EpJ4Nz-rLznbxyREFD3qrCdY0Ks8c63w7h3RhrKxP8JKo01WBU71V1fokpTh7DYjXoKmIZ2vzRS46RmNHhIDJWBfQ8Mx7_jEVYtZ-yUjNq2xA_2R0ryIei9yFpggf9A1ZVbg29pO6Xv-H8c91-ww8DtTFioxPgJFJdiqyzR9t3oRhlXtWIwqiasZeIa-wT1heRKO6pVHtGDc4ZgZxxi2s8O8hFb5JfI7jUbJgA',
    rating: 5,
    title: 'Lô Batch 2024 dứa khói siêu mượt!',
    content:
      'Dùng Aventus hơn 6 năm nay, lô batch này cực kỳ đậm đà. Nốt khói bạch dương hòa cùng long diên hương lưu trên áo vest 2 ngày liền.',
    date: '11/10/2026',
    status: 'approved',
    statusLabel: 'Đã Duyệt',
    isVerifiedPurchase: true,
    adminReply:
      'Cảm ơn anh Thịnh! AUTHENTIC luôn tuyển chọn các lô Batch Aventus chất lượng cao nhất phục vụ Thượng Khách VIP.',
  },
  {
    id: 'REV-05',
    customerName: 'Phạm Quỳnh Anh',
    customerAvatar:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=300&auto=format&fit=crop',
    customerTier: 'Thành viên mới',
    productName: 'Lost Cherry Eau de Parfum',
    productBrand: 'Tom Ford Private Blend',
    productImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuARHMxq1QqMkKgo-6s2ioKt5HB61DiRhjtVUTWTOarsI1Q3nrBo4XKXC2w4DZcH9w9b-hLAk2n6A_fFVEcRwQ4MNemjVv10t-la3Vv-AUTeoNNGuM0neFGkbaat8QivnDlDtozhjshSyqbLk905VVmibGrZanyEm9FIDRIUCOI40glyGhGSe20UgJ_YvynQteX-uMJVaq8LcMOXQ73k_p-vmXkr_W-mvV0vg3oK2gBIoDa1pWvQJkQ-BA',
    rating: 3,
    title: 'Mùi anh đào quyến rũ nhưng độ tỏa hơi nhẹ',
    content:
      'Vị anh đào rượu nồng nàn trong 2 giờ đầu, sau đó chỉ bám thoang thoảng gần sát da. Có lẽ do cơ địa của mình không hợp nốt ngọt.',
    date: '08/10/2026',
    status: 'approved',
    statusLabel: 'Đã Duyệt',
    isVerifiedPurchase: true,
    adminReply:
      'Chào bạn Quỳnh Anh, Lost Cherry thuộc nhóm Oriental Amber nên tỏa hương ở cự ly thanh lịch 1 cánh tay. Bạn có thể thử layer nhẹ với Santal 33 để tăng độ khuếch tán nhé!',
  },
];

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

  readonly reviewsList = signal<CustomerReviewItem[]>(FALLBACK_ADMIN_REVIEWS);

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
        prod?.imageUrl ||
        prod?.gallery?.[0] ||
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
