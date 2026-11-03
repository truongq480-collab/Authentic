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
import { DecimalPipe, NgOptimizedImage } from '@angular/common';
import { Title } from '@angular/platform-browser';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { CustomerReview } from '../../../core/models/review.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-product-detail',
  imports: [
    RouterLink,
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
  private readonly titleService = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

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
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      const found = (id ? this.apiService.getProductById(id) : undefined) ?? this.apiService.products()[0];
      this.product.set(found);
      this.selectedImageIndex.set(0);

      if (found) {
        this.titleService.setTitle(`${found.name} - ${found.brand} | AUTHENTIC Haute Parfumerie`);
        this.apiService
          .getReviewsByProduct(found.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((reviews) => {
            if (reviews) {
              this.allReviews.set(reviews.map((r) => this.mapToCustomerReview(r)));
            } else {
              this.allReviews.set([]);
            }
          });
      } else {
        this.allReviews.set([]);
      }

      // Mặc định chọn size 10ml Best-Seller nếu có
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
    if (this.quantity() < 10) {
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
    if (!prod) return;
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

    if (prod && variant && qty > 0) {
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

    if (prod && variant && qty > 0) {
      this.cartService.addItem(prod, variant, qty);
      this.router.navigate(['/cart']);
    }
  }

  onRelatedProductClick(prod: Product): void {
    this.router.navigate(['/products', prod.id]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
