// [FLOW-02] Khám phá & Sản phẩm — Chi tiết sản phẩm PDP, chọn dung tích 2ml-100ml, 3 tầng hương & đánh giá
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
import { normalizeOrderStatus } from '../../../core/models/order.model';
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
  // Thông báo thêm giỏ hàng & yêu thích đã đồng bộ qua Rich Card Loại 1 (CartAddedToastComponent)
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

  // Gallery images ưu tiên từ bảng product_image (isPrimary -> sortOrder) theo ERD 2.4
  readonly galleryImages = computed<string[]>(() => {
    const p = this.product();
    if (!p) return [];

    if (Array.isArray(p.productImages) && p.productImages.length > 0) {
      return [...p.productImages]
        .sort((a, b) => Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((img) => img.link)
        .filter(Boolean);
    }

    const base = Array.isArray(p.images) && p.images.length > 0 ? [...p.images] : [];
    if (base.length === 0 && p.thumbnail) {
      base.push(p.thumbnail);
    }
    return base;
  });

  // Chỉ hiển thị các biến thể dung tích còn mở bán (ERD 2.5 volume.is_active = true),
  // luôn sắp xếp chiết nhỏ (< 50ml) trước, Fullbox (≥ 50ml) sau và tăng dần theo dung tích ml
  readonly activeVariants = computed<PerfumeVariant[]>(() => {
    return (this.product()?.variants || [])
      .filter((v) => v.isActive !== false)
      .sort((a, b) => {
        const aIsFullbox = !a.isDecant || Number(a.volumeMl) >= 50 ? 1 : 0;
        const bIsFullbox = !b.isDecant || Number(b.volumeMl) >= 50 ? 1 : 0;
        if (aIsFullbox !== bIsFullbox) return aIsFullbox - bIsFullbox;
        return (Number(a.volumeMl) || 0) - (Number(b.volumeMl) || 0);
      });
  });

  // Số lượng tối đa được phép mua theo tồn kho thực tế của biến thể (ERD 2.5 volume.stock)
  readonly maxSelectableQty = computed<number>(() => {
    return Math.max(0, this.selectedVariant()?.stock ?? 0);
  });

  readonly isSelectedVariantOutOfStock = computed<boolean>(() => {
    const v = this.selectedVariant();
    return !v || (v.stock ?? 0) <= 0;
  });

  // Giá hiển thị động theo variant được chọn (ERD Bảng 2.5: volume.price)
  readonly selectedPrice = computed<number>(() => {
    return this.selectedVariant()?.price ?? this.product()?.fullboxPrice ?? 0;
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

  // Điểm trung bình đánh giá động 100% từ bảng `reviews` MongoDB (0 nếu chưa có đánh giá)
  readonly averageRating = computed<number>(() => {
    const reviews = this.allReviews();
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + (r.rating || 5), 0);
    return Number((sum / reviews.length).toFixed(1));
  });

  // Phân bổ tỷ lệ số sao đánh giá (5, 4, 3, 2, 1 sao) thực tế từ MongoDB
  readonly ratingBreakdown = computed<{ star: number; count: number; percent: number }[]>(() => {
    const reviews = this.allReviews();
    const total = reviews.length;
    const stars = [5, 4, 3, 2, 1];
    if (total === 0) {
      return stars.map((s) => ({ star: s, count: 0, percent: 0 }));
    }
    return stars.map((s) => {
      const count = reviews.filter((r) => Math.round(r.rating || 5) === s).length;
      return { star: s, count, percent: Math.round((count / total) * 100) };
    });
  });

  // State quản lý Modal Viết Đánh Giá (ERD Bảng 3.5 reviews & 3.6 review_image — bắt buộc gắn order_details đơn COMPLETED)
  readonly isReviewModalOpen = signal<boolean>(false);
  readonly reviewRating = signal<number>(5);
  readonly reviewSelectedOrderDetailId = signal<string>('');
  readonly reviewSelectedVariant = signal<string>('');
  readonly reviewTitle = signal<string>('');
  readonly reviewComment = signal<string>('');
  readonly reviewPhotos = signal<string[]>([]);
  readonly reviewPhotoInput = signal<string>('');
  readonly isSubmittingReview = signal<boolean>(false);
  readonly reviewError = signal<string | null>(null);
  readonly reviewSuccess = signal<string | null>(null);

  /** Danh sách dòng order_details thuộc đơn COMPLETED của khách hiện tại cho sản phẩm này (chưa đánh giá) */
  readonly eligibleOrderItems = computed<
    { orderId: string; orderCode: string; orderDetailId: string; volumeMl: number; label: string }[]
  >(() => {
    const prod = this.product();
    const user = this.authService.currentUser();
    if (!prod || !user?.id) return [];

    const reviewedIds = new Set(
      this.allReviews()
        .filter((r) => r.userId === user.id && r.orderDetailId)
        .map((r) => r.orderDetailId!)
    );

    const eligible: { orderId: string; orderCode: string; orderDetailId: string; volumeMl: number; label: string }[] = [];
    for (const order of this.apiService.orders()) {
      if (normalizeOrderStatus(order.status) !== 'COMPLETED') continue;
      const belongsToUser =
        (order.userId && order.userId === user.id) ||
        (user.email && order.customer?.email?.toLowerCase() === user.email.toLowerCase());
      if (!belongsToUser) continue;

      for (const item of order.items || []) {
        const matchesProduct =
          item.productId === prod.id ||
          item.productName?.trim().toLowerCase() === prod.name.trim().toLowerCase();
        if (!matchesProduct) continue;

        const detailId = item.itemId || `${order.id}-${item.productId}-${item.volumeMl}`;
        if (reviewedIds.has(detailId)) continue;

        eligible.push({
          orderId: order.id,
          orderCode: order.orderCode || order.id,
          orderDetailId: detailId,
          volumeMl: item.volumeMl,
          label: `${item.volumeMl}ml (Đơn #${order.orderCode || order.id})`,
        });
      }
    }
    return eligible;
  });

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

        const visibleVariants = (found?.variants || []).filter((v) => v.isActive !== false);
        const inStockVariants = visibleVariants.filter((v) => (v.stock ?? 0) > 0);
        const defaultVariant =
          inStockVariants.find((v) => v.volumeMl === 10) ??
          inStockVariants[0] ??
          visibleVariants[0] ??
          null;
        this.selectedVariant.set(defaultVariant);
        this.quantity.set(1);

        if (this.authService.isLoggedIn()) {
          this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
        }
      });
  }

  private mapToCustomerReview(r: CustomerReview): CustomerReview {
  const orderedImages =
    Array.isArray(r.reviewImages) && r.reviewImages.length > 0
      ? [...r.reviewImages]
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
          .map((img) => img.link)
          .filter(Boolean)
      : r.images && r.images.length > 0
        ? r.images
        : r.photos || [];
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
      (r.purchasedVolumeMl ? `Dung tích ${r.purchasedVolumeMl}ml` : 'Đã xác thực mua hàng'),
    avatarLetter: initials,
    hasPhoto: orderedImages.length > 0,
    photos: orderedImages,
    images: orderedImages,
  };
}

selectVariant(variant: PerfumeVariant): void {
  const stock = variant.stock ?? 0;
  if (variant.isActive === false || stock <= 0) return;
  this.selectedVariant.set(variant);
  if (this.quantity() > stock) {
    this.quantity.set(Math.max(1, stock));
  }
}

selectImage(index: number): void {
  this.selectedImageIndex.set(index);
}

increaseQty(): void {
  const max = this.maxSelectableQty();
  if (max > 0 && this.quantity() < max) {
    this.quantity.update((q) => q + 1);
  }
}

decreaseQty(): void {
  if (this.quantity() > 1) {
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
  const stock = variant?.stock ?? 0;

  if (prod && variant && variant.isActive !== false && stock > 0 && qty > 0) {
    this.cartService.addItem(prod, variant, Math.min(qty, stock));
  }
}

buyNow2H(): void {
  const prod = this.product();
  const variant = this.selectedVariant();
  const qty = this.quantity();
  const stock = variant?.stock ?? 0;

  if (prod && variant && variant.isActive !== false && stock > 0 && qty > 0) {
    this.cartService.addItem(prod, variant, Math.min(qty, stock), undefined, false);
    this.router.navigate(['/cart']);
  }
}

onRelatedProductClick(prod: Product): void {
  this.router.navigate(['/products', prod.id]);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

isRelatedFavorite(productId: string): boolean {
  return this.wishlistService.isWishlisted(productId);
}

onRelatedAddToCart(event: { product: Product; variant: PerfumeVariant }): void {
  this.cartService.addItem(event.product, event.variant, 1);
}

onRelatedFavoriteToggle(prod: Product): void {
  const firstPrice =
    prod.variants?.find((v) => v.isDecant)?.price ??
    prod.variants?.[0]?.price ??
    prod.fullboxPrice ??
    0;

  this.wishlistService.toggleWishlist({
    id: prod.id,
    perfumeId: prod.id,
    brand: prod.brand,
    name: prod.name,
    subtitle: prod.description ? prod.description.slice(0, 60) + '...' : '',
    tag: 'Yêu thích',
    collectionBadge: prod.concentration,
    decantPrice: firstPrice,
    image: prod.thumbnail || prod.images?.[0] || '',
    notes: '',
    stockStatus: 'in_stock',
  });
}

/**
 * Mở modal đánh giá sản phẩm (ERD Bảng 3.5 & 3.6).
 * Yêu cầu đăng nhập & chỉ cho phép gửi khi có dòng `order_details` thuộc đơn `COMPLETED` chưa đánh giá.
 */
openReviewModal(): void {
  if (!this.authService.isLoggedIn()) {
    this.authService.openLogin();
    return;
  }
  const eligible = this.eligibleOrderItems();
  const firstEligible = eligible[0] ?? null;
  this.reviewSelectedOrderDetailId.set(firstEligible?.orderDetailId || '');
  this.reviewSelectedVariant.set(firstEligible?.label || '');
  this.reviewRating.set(5);
  this.reviewTitle.set('');
  this.reviewComment.set('');
  this.reviewPhotos.set([]);
  this.reviewPhotoInput.set('');
  this.reviewError.set(null);
  this.reviewSuccess.set(null);
  this.isReviewModalOpen.set(true);
}

selectEligibleOrderDetail(detailId: string, label: string): void {
  this.reviewSelectedOrderDetailId.set(detailId);
  this.reviewSelectedVariant.set(label);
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
  if (this.reviewPhotos().length >= 5) {
    this.reviewError.set('Quý khách chỉ có thể đính kèm tối đa 5 hình ảnh thực tế.');
    return;
  }
  if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/')) {
    this.reviewError.set('Đường dẫn ảnh phải bắt đầu bằng http://, https:// hoặc /.');
    return;
  }
  if (!this.reviewPhotos().includes(url)) {
    this.reviewPhotos.update((photos) => [...photos, url]);
  }
  this.reviewPhotoInput.set('');
  this.reviewError.set(null);
}

onReviewPhotoFileSelected(event: Event): void {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files || []);
  if (files.length === 0) return;

  const remaining = 5 - this.reviewPhotos().length;
  if (remaining <= 0) {
    this.reviewError.set('Đã đạt giới hạn tối đa 5 hình ảnh cho mỗi đánh giá.');
    input.value = '';
    return;
  }

  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  for (const file of files.slice(0, remaining)) {
    if (!allowed.includes(file.type)) {
      this.reviewError.set('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
      continue;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.reviewError.set('Mỗi ảnh tải lên không được vượt quá 2MB.');
      continue;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && this.reviewPhotos().length < 5) {
        this.reviewPhotos.update((photos) => [...photos, reader.result as string]);
        this.reviewError.set(null);
      }
    };
    reader.readAsDataURL(file);
  }
  input.value = '';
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

  const orderDetailId = this.reviewSelectedOrderDetailId();
  if (!orderDetailId) {
    this.reviewError.set(
      'Chỉ khách hàng đã hoàn tất đơn hàng (COMPLETED) chứa sản phẩm này mới có thể gửi đánh giá.'
    );
    return;
  }

  this.isSubmittingReview.set(true);
  this.reviewError.set(null);

  const photos = this.reviewPhotos();
  const payload = {
    userId: user.id,
    userName: user.name || 'Khách hàng Authentic',
    userAvatar: user.avatarUrl || '',
    productId: prod.id,
    orderDetailId,
    rating: this.reviewRating(),
    comment,
    images: photos,
    reviewImages: photos.map((link, idx) => ({ link, sortOrder: idx })),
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
          });
          this.allReviews.update((curr) => [mapped, ...curr]);
          this.reviewSuccess.set('Cảm ơn quý khách đã gửi đánh giá xác thực!');
          setTimeout(() => this.closeReviewModal(), 1400);
        } else {
          this.reviewError.set(res.message || 'Không thể gửi đánh giá. Vui lòng kiểm tra đơn hàng đã hoàn tất.');
        }
      },
      error: (err) => {
        this.isSubmittingReview.set(false);
        this.reviewError.set(err?.error?.error || 'Có lỗi xảy ra khi gửi đánh giá. Vui lòng thử lại sau.');
      },
    });
}
}
