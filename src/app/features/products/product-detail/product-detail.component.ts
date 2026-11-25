import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, NgOptimizedImage } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { of, switchMap, map, catchError } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { AuthService } from '../../../core/services/auth.service';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { CustomerReview } from '../../../core/models/review.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-product-detail',
  imports: [
    RouterLink,
    FormsModule,
    CurrencyVndPipe,
    PerfumeVolumePipe,
    DecimalPipe,
    ProductCardComponent,
    NgOptimizedImage,
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  readonly authService = inject(AuthService);
  private readonly titleService = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  readonly isLoading = signal<boolean>(true);
  readonly product = signal<Product | null>(null);
  readonly selectedVariant = signal<PerfumeVariant | null>(null);
  readonly selectedImageIndex = signal<number>(0);
  readonly quantity = signal<number>(1);
  readonly isWishlisted = computed<boolean>(() => {
    const prod = this.product();
    return prod ? this.wishlistService.isWishlisted(prod.id) : false;
  });
  readonly addedNotification = signal<string | null>(null);
  readonly activeDetailTab = signal<'scent' | 'sterile' | 'reviews'>('scent');
  readonly reviewFilter = signal<'all' | 'photo' | '10ml' | 'fullbox'>('all');

  // Captions tương ứng với từng góc chụp gallery
  readonly galleryCaptions: string[] = [
    'Chai Fullbox gốc nguyên seal nắp vàng hoàng gia trên đá travertine',
    'Cận cảnh nắp khắc chìm & tem niêm phong chuẩn hãng',
    'Chai chiết 10ml & 20ml thủy tinh cao cấp, vòi mạ kim loại Authentic',
    'Vòi xịt áp suất vi hạt tạo làn sương nano 360 độ mịn tơi',
    'Set quà tặng Signature: Hộp cứng dập kim, thiệp viết tay & nơ lụa vàng',
  ];

  // Gallery images của sản phẩm từ hệ thống
  readonly galleryImages = computed<string[]>(() => {
    const p = this.product();
    if (!p) return [];

    const base = Array.isArray(p.images) && p.images.length > 0 ? [...p.images] : [];
    if (base.length === 0 && p.thumbnail) {
      base.push(p.thumbnail);
    }
    return base;
  });

  // Giá hiển thị động theo variant được chọn
  readonly selectedPrice = computed<number>(() => {
    return this.selectedVariant()?.price ?? this.product()?.fullboxPrice ?? 0;
  });

  // Giá gốc trước khi giảm (giả lập ưu đãi 15% của salon Authentic)
  readonly originalPrice = computed<number>(() => {
    const currentPrice = this.selectedPrice();
    return Math.round(currentPrice * 1.15 / 10000) * 10000;
  });

  // Điểm tích lũy VIP (1% giá trị đơn hàng)
  readonly vipPoints = computed<number>(() => {
    return Math.floor(this.selectedPrice() / 100);
  });

  // Ước tính thực tế số nhát xịt, số ngày sử dụng & chi phí mỗi ngày theo dung tích đang chọn
  readonly estimatedSprays = computed<number>(() => {
    const ml = this.selectedVariant()?.volumeMl ?? 10;
    return ml * 12;
  });

  readonly estimatedWearDays = computed<number>(() => {
    return Math.max(1, Math.round(this.estimatedSprays() / 4));
  });

  readonly costPerWearDay = computed<number>(() => {
    const days = this.estimatedWearDays();
    return days > 0 ? Math.round(this.selectedPrice() / days) : 0;
  });

  // Sản phẩm liên quan cùng nhà hoặc cùng phong cách
  readonly relatedProducts = computed<Product[]>(() => {
    const current = this.product();
    if (!current) return [];
    return this.apiService
      .products()
      .filter((p) => p.id !== current.id && (p.brand === current.brand || p.gender === current.gender))
      .slice(0, 4);
  });

  // Danh sách đánh giá thực tế từ khách hàng (kết nối trực tiếp API MongoDB)
  readonly allReviews = signal<CustomerReview[]>([]);

  // Số lượng đánh giá có ảnh/video
  readonly photoReviewsCount = computed<number>(
    () => this.allReviews().filter((r) => r.hasPhoto).length
  );

  // Điểm trung bình đánh giá động từ tất cả review
  readonly averageRating = computed<number>(() => {
    const reviews = this.allReviews();
    if (reviews.length === 0) return this.product()?.rating || 5.0;
    const sum = reviews.reduce((acc, r) => acc + (r.rating || 5), 0);
    return Number((sum / reviews.length).toFixed(1));
  });

  // Phân bổ tỷ lệ số sao đánh giá (5, 4, 3, 2, 1 sao)
  readonly ratingBreakdown = computed<{ star: number; count: number; percent: number }[]>(() => {
    const reviews = this.allReviews();
    const total = reviews.length;
    const stars = [5, 4, 3, 2, 1];
    if (total === 0) {
      return stars.map((s) => ({ star: s, count: 0, percent: s === 5 ? 100 : 0 }));
    }
    return stars.map((s) => {
      const count = reviews.filter((r) => Math.round(r.rating || 5) === s).length;
      return { star: s, count, percent: Math.round((count / total) * 100) };
    });
  });

  // State quản lý Modal Viết Đánh Giá Thượng Khách (ERD Bảng 3.5 & 3.6)
  readonly isReviewModalOpen = signal<boolean>(false);
  readonly reviewRating = signal<number>(5);
  readonly reviewSelectedVariant = signal<string>('Chai chiết 10ml');
  readonly reviewTitle = signal<string>('');
  readonly reviewComment = signal<string>('');
  readonly reviewPhotos = signal<string[]>([]);
  readonly reviewPhotoInput = signal<string>('');
  readonly isSubmittingReview = signal<boolean>(false);
  readonly reviewError = signal<string | null>(null);
  readonly reviewSuccess = signal<string | null>(null);

  // Danh mục ảnh unboxing mẫu tại salon giúp thượng khách chọn nhanh
  readonly sampleUnboxingPhotos: { label: string; url: string }[] = [
    {
      label: 'Hộp Quà & Nơ Lụa',
      url: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=600&q=80',
    },
    {
      label: 'Chai Chiết 10ml Kim Loại',
      url: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80',
    },
    {
      label: 'Flacon Fullbox Nguyên Seal',
      url: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=600&q=80',
    },
  ];

  // Lọc đánh giá theo tab chip
  readonly filteredReviews = computed<CustomerReview[]>(() => {
    const filter = this.reviewFilter();
    const reviews = this.allReviews();
    if (filter === 'photo') {
      return reviews.filter((r) => r.hasPhoto);
    }
    if (filter === '10ml') {
      return reviews.filter((r) => (r.variantPurchased?.includes('10ml') || r.purchasedVolumeMl === 10) ?? false);
    }
    if (filter === 'fullbox') {
      return reviews.filter(
        (r) => (r.variantPurchased?.includes('Fullbox') || (r.purchasedVolumeMl && r.purchasedVolumeMl >= 50)) ?? false
      );
    }
    return reviews;
  });

  ngOnInit(): void {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id');
          if (!id) {
            this.isLoading.set(false);
            return of({ found: null as Product | null, reviews: [] as CustomerReview[] });
          }

          const cached = this.apiService.getProductById(id);
          this.isLoading.set(!cached);
          const product$ = cached ? of(cached) : this.apiService.fetchProductById(id);

          return product$.pipe(
            switchMap((found) => {
              if (!found) {
                return of({ found: null as Product | null, reviews: [] as CustomerReview[] });
              }
              return this.apiService.getReviewsByProduct(found.id).pipe(
                map((reviews) => ({ found, reviews: reviews ?? [] })),
                catchError(() => of({ found, reviews: [] as CustomerReview[] }))
              );
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ found, reviews }) => {
        this.product.set(found);
        this.selectedImageIndex.set(0);
        this.isLoading.set(false);

        if (found) {
          this.titleService.setTitle(`${found.name} - ${found.brand} | AUTHENTIC Haute Parfumerie`);
          this.allReviews.set(reviews.map((r) => this.mapToCustomerReview(r)));
        } else {
          this.titleService.setTitle('Tác Phẩm Không Tìm Thấy | AUTHENTIC Haute Parfumerie');
          this.allReviews.set([]);
        }

        const defaultVariant =
          found?.variants.find((v) => v.volumeMl === 10) ?? found?.variants[0] ?? null;
        this.selectedVariant.set(defaultVariant);
        this.quantity.set(1);
      });
  }

  private mapToCustomerReview(r: CustomerReview): CustomerReview {
  const images = r.images && r.images.length > 0 ? r.images : (r.photos || []);
  const authorName = r.userName || r.author || 'Khách hàng ẩn danh';
  const initials =
    authorName
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'KH';

  return {
    ...r,
    author: authorName,
    role: r.role || 'Khách hàng xác thực',
    rating: r.rating || 5,
    date: r.createdAt
      ? new Date(r.createdAt).toLocaleDateString('vi-VN')
      : (r.date || 'Gần đây'),
    title: r.title || (r.rating === 5 ? 'Mùi hương tuyệt hảo và dịch vụ chu đáo!' : 'Đánh giá sản phẩm'),
    content: r.comment || r.content || '',
    verified: r.verified ?? true,
    variantPurchased:
      r.variantPurchased ||
      (r.purchasedVolumeMl ? `Chiết ${r.purchasedVolumeMl}ml` : 'Fullbox chính hãng'),
    avatarLetter: initials,
    hasPhoto: images.length > 0,
    photos: images,
  };
}

selectVariant(variant: PerfumeVariant): void {
  this.selectedVariant.set(variant);
}

selectImage(index: number): void {
  this.selectedImageIndex.set(index);
}

increaseQty(): void {
  if(this.quantity() < 10) {
  this.quantity.update((q) => q + 1);
}
  }

decreaseQty(): void {
  if(this.quantity() > 1) {
  this.quantity.update((q) => q - 1);
}
  }

toggleWishlist(): void {
  const prod = this.product();
  if(!prod) return;
  this.wishlistService.toggleWishlist({
    id: prod.id,
    perfumeId: prod.id,
    brand: prod.brand,
    name: prod.name,
    subtitle: prod.description ? prod.description.slice(0, 60) + '...' : '',
    tag: 'Yêu thích',
    collectionBadge: prod.concentration,
    decantPrice: prod.variants[0]?.price || 0,
    image: prod.thumbnail || prod.images[0] || '',
    notes: prod.scentNotes?.heartNotes?.join(', ') || '',
    stockStatus: 'in_stock',
  });
}

setReviewFilter(filter: 'all' | 'photo' | '10ml' | 'fullbox'): void {
  this.reviewFilter.set(filter);
}

addToCart(): void {
  const prod = this.product();
  const variant = this.selectedVariant();
  const qty = this.quantity();

  if(prod && variant && qty > 0) {
  this.cartService.addItem(prod, variant, qty);
  this.addedNotification.set(
    `Đã thêm ${qty}x ${prod.name} (${variant.label}) vào giỏ hàng thành công!`
  );
  setTimeout(() => this.addedNotification.set(null), 3500);
}
  }

buyNow2H(): void {
  const prod = this.product();
  const variant = this.selectedVariant();
  const qty = this.quantity();

  if(prod && variant && qty > 0) {
  this.cartService.addItem(prod, variant, qty, undefined, false);
  this.router.navigate(['/cart']);
}
  }

onRelatedProductClick(prod: Product): void {
  this.router.navigate(['/products', prod.id]);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Mở modal đánh giá sản phẩm (ERD Bảng 3.5 & 3.6).
 * Yêu cầu khách hàng đăng nhập tài khoản Privé trước khi gửi phản hồi.
 */
openReviewModal(): void {
  if (!this.authService.isLoggedIn()) {
    this.authService.openLogin();
    return;
  }
  const currentVariant = this.selectedVariant();
  this.reviewSelectedVariant.set(currentVariant ? currentVariant.label : 'Chai chiết 10ml');
  this.reviewRating.set(5);
  this.reviewTitle.set('');
  this.reviewComment.set('');
  this.reviewPhotos.set([]);
  this.reviewPhotoInput.set('');
  this.reviewError.set(null);
  this.reviewSuccess.set(null);
  this.isReviewModalOpen.set(true);
}

closeReviewModal(): void {
  this.isReviewModalOpen.set(false);
  this.reviewError.set(null);
  this.reviewSuccess.set(null);
}

setReviewRating(stars: number): void {
  if (stars >= 1 && stars <= 5) {
    this.reviewRating.set(stars);
  }
}

getRatingLabel(stars: number): string {
  switch (stars) {
    case 5:
      return 'Tuyệt phẩm xuất sắc (5/5)';
    case 4:
      return 'Rất hài lòng (4/5)';
    case 3:
      return 'Hài lòng (3/5)';
    case 2:
      return 'Cần cải thiện (2/5)';
    case 1:
      return 'Chưa ưng ý (1/5)';
    default:
      return `${stars}/5 sao`;
  }
}

addReviewPhoto(customUrl?: string): void {
  const url = (customUrl || this.reviewPhotoInput()).trim();
  if (!url) return;
  if (this.reviewPhotos().length >= 4) {
    this.reviewError.set('Quý khách chỉ có thể đính kèm tối đa 4 hình ảnh unboxing.');
    return;
  }
  if (!this.reviewPhotos().includes(url)) {
    this.reviewPhotos.update((photos) => [...photos, url]);
  }
  this.reviewPhotoInput.set('');
  this.reviewError.set(null);
}

removeReviewPhoto(index: number): void {
  this.reviewPhotos.update((photos) => photos.filter((_, i) => i !== index));
}

submitReview(): void {
  const comment = this.reviewComment().trim();
  if (comment.length < 3) {
    this.reviewError.set('Vui lòng chia sẻ cảm nhận tối thiểu 3 ký tự.');
    return;
  }

  const prod = this.product();
  const user = this.authService.currentUser();
  if (!prod) return;

  if (!user) {
    this.authService.openLogin();
    return;
  }

  this.isSubmittingReview.set(true);
  this.reviewError.set(null);

  const orderDetailId = `OD-${user.id}-${prod.id}-${Date.now()}`;
  const payload = {
    userId: user.id,
    userName: user.name || 'Thượng khách Privé',
    userAvatar: user.avatarUrl || '',
    productId: prod.id,
    orderDetailId,
    rating: this.reviewRating(),
    comment,
    images: this.reviewPhotos(),
  };

  this.apiService
    .createReview(payload)
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (res) => {
        this.isSubmittingReview.set(false);
        const customTitle = this.reviewTitle().trim();
        if (res.success && res.data) {
          const mapped = this.mapToCustomerReview({
            ...res.data,
            title: customTitle || undefined,
            variantPurchased: this.reviewSelectedVariant(),
          });
          this.allReviews.update((curr) => [mapped, ...curr]);
          this.reviewSuccess.set('Cảm ơn quý khách đã chia sẻ cảm thụ khứu giác quý giá!');
          setTimeout(() => this.closeReviewModal(), 1500);
        } else {
          // Graceful fallback if MongoDB / API offline
          const fallbackReview: CustomerReview = {
            id: `REV-${Date.now()}`,
            userId: user.id,
            userName: user.name || 'Thượng khách Privé',
            userAvatar: user.avatarUrl,
            productId: prod.id,
            orderDetailId,
            rating: this.reviewRating(),
            comment,
            images: this.reviewPhotos(),
            createdAt: new Date().toISOString(),
            variantPurchased: this.reviewSelectedVariant(),
            title:
              customTitle ||
              (this.reviewRating() === 5
                ? 'Mùi hương tuyệt hảo và dịch vụ chu đáo!'
                : 'Cảm thụ tác phẩm'),
          };
          const mapped = this.mapToCustomerReview(fallbackReview);
          this.allReviews.update((curr) => [mapped, ...curr]);
          this.reviewSuccess.set('Cảm ơn quý khách đã chia sẻ cảm thụ khứu giác quý giá!');
          setTimeout(() => this.closeReviewModal(), 1500);
        }
      },
      error: () => {
        this.isSubmittingReview.set(false);
        this.reviewError.set('Có lỗi xảy ra khi gửi đánh giá. Vui lòng thử lại sau.');
      },
    });
}
}
