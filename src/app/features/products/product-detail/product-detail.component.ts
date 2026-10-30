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

const FALLBACK_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    author: 'Hoàng Nam',
    role: 'CEO Founder, Hà Nội',
    rating: 5,
    date: '3 ngày trước',
    title: 'Mùi hương thực sự quyền lực và nịnh mũi cực độ!',
    content:
      'Bản Extrait hạnh nhân béo ấm và sâu hơn bản EDP rất nhiều. Đặt buổi sáng 10h là 11h30 shipper giao tận tay tại Quận 1. Đóng gói hộp cứng dập nhũ vàng cực kỳ đẳng cấp, tem niêm phong nguyên vẹn.',
    verified: true,
    variantPurchased: 'Fullbox 70ml Nguyên Seal',
    avatarLetter: 'HN',
    hasPhoto: true,
    photos: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDRZnOnMh5Q_NFlbQDbkf-WZmDkpv5ZSMFwlNR0esTt-NWVn4utYarHG-lfUu879DRDRCFac_72exITl7v9AIoQKZHLuYB8ZEEb55YVU9CE9M3ket2lA5Stk5o7njJPknmQzoIBNKtqgpvaPNnDNH9KzXcETtFDWnkafrvlP4l41iWWRG-qdRLl93oLQjtwthgMfJuQYXuKIKIKMpoNT05G7AcNdZbtRZFgsdkMPpW73lOJleZkHr1WAQ',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBnj2EjjDBJZd3GbeFlhTflejILaklz6FkOZcuwR8kjgxhjKKhIAFlp8FQO5v7vy60jGKg1EP97t31QwaCXgIEi926jyrI8_eD2L_lXsLK9adg8mporBwvMwhbjtOrz5auAn2iseqCQUZK4VYNEmY3zJeaSmo5PSA6PkhiRRKYqYo3GgxBh7re5zsUSDSpf6cC4UgcWACQvIqSxCQa0AomDAipob9n1aYm8taIMWuq3Twdpptg-uUYRrQ',
    ],
  },
  {
    id: 'rev-2',
    author: 'Thu Thảo',
    role: 'Giám đốc Marketing, TP. HCM',
    rating: 5,
    date: '1 tuần trước',
    title: 'Chai chiết 10ml cầm rất đầm tay, vòi xịt phun sương mịn tơi',
    content:
      'Mình mua thử chai chiết 10ml để test mùi trước khi mua fullbox. Vòi xịt hạt sương tơi mịn tỏa đều 360 độ, không hề bị rỉ giọt. Mùi bám trên áo len đến ngày hôm sau vẫn còn ngọt ngào dễ chịu.',
    verified: true,
    variantPurchased: 'Chiết 10ml Signature',
    avatarLetter: 'TT',
    hasPhoto: true,
    photos: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAPNseQP34CnCASSGxYeMR_AKJ6gV-DZRzhqCbjp60rSh7LwFu1WiNH3WTc-GPlxNkkY9ZrkiO-lmIFdLxgcbkB5x7F6vgLDAVdZpFXNVRspZxCB6DHY6LcNgipzvwExDveF4MUmoZ_PumL7OY-sPn8BjA1MhkF1ug9R0bx-N7dTrtiHWx4eGbg8eU6w_wY1j3IW-wgfd8THeMqMO8UabngHBleIPStQnIIH5QVIOzHfld2uitiUvq_cA',
    ],
  },
  {
    id: 'rev-3',
    author: 'Lê Quốc Bảo',
    role: 'Kiến Trúc Sư, Đà Nẵng',
    rating: 5,
    date: '2 tuần trước',
    title: 'Đặc quyền khấu trừ 100% khi lên chai quá tâm lý!',
    content:
      'Mua chai 10ml xài 2 tuần thấy mê quá nên liên hệ shop lên luôn chai 70ml. Được trừ thẳng 100% tiền chai chiết vào hóa đơn gốc. Dịch vụ chăm sóc khách hàng VIP đúng nghĩa chuyên nghiệp.',
    verified: true,
    variantPurchased: 'Fullbox 70ml Nguyên Seal',
    avatarLetter: 'QB',
    hasPhoto: false,
  },
];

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

  // Gallery images bảo đảm luôn có 4-5 góc chụp sắc nét
  readonly galleryImages = computed<string[]>(() => {
    const p = this.product();
    if (!p) return [];

    const base = [...p.images];
    const defaultFallbacks = [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD_80UapFtiX00hxD5KxfU_Fzn-MnhVyZL2rMUlAdT0HKwZiSayGGYscTIMtBTnTmQs8KXNwxzHPSQv0kpz0s8CTAronHhtHjdFBVr42es5qQFDv1LjCFgeMtfhez_qffpWVv121ZeeG6k_cE6msBc3VuboaeLskSMGYxtru2hlDJLmyEvMoYIl8g_AKVX-p9B1SEedELxj8c-VDH1rjPbaTDgR2f54VTX8RXPnCwASjpfqVgFLNyKfoQ',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAzMroKhcYOrikR0ETQqpVEOtpQIhOQ8h7GKdNlrNlVvfEE0tik8xZLTknJ4nmXRorJrd4C6ULTrwTZEgCM2MJJeeYejUinWN05LV1UneJ4Tt3p2LLCWYXznr728JqU7RbzSrxu-FJH12XB8Ct-MDnMrq2Dfqxe-ao8uPWO49cRRXUQHJjVENSRTm3SFu94UZIiuz3_G6Zb_YJaaBqglJHfT205PZr4T5kewUoixQLEwKL1U-UOogEsAQ',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCQrgOdFjC6l7WRFFdRsO2AWBu9YyepAyWwsipWqkM1vQmubvqpRyAII3wLjO9db11IGiDXU3QAgACY5lFx_Cz9kIQR_hRcY7lxjEpksYwUX5RNTnbDdNfXkbgKxcRg2Nd9GAmoVZyISaXDo-UOy8sMoyFbRY4h7InTNwS8Exdrvw7dY8wwugpvRFw8uzq6vtaQNdcpsMzoZxA3yc2Ex2YaK05dQuTpfnXt7VqibA58O2-HxTA597ho3A',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDj5LAmKf_7aUNwnsPczY93FFiW6yvxRsAlwtWUETINDQt2Z4ZXw5FhuvdYeNiFbnNer4sMAoYQ5OKQHL23s0yB_j8OAXs5WdHBdbZ5tZXQE51k2lax4Yzr77fiAeJV78X498Y-kdoxyaD30l8g8EoHtCZ4paPY2GG2z2e-u3dXOVnHe5dvwCkcJ8cufSK7m0ldg_9bss6mh5g4713OXzkQQ3SwtgThcdMt1UBSsYSvJ_1OJbLOyOFUeA',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBzcIlDchULFGCPmQVv0litkbtsFRMICCnerC_3rf09OaJfYy19R2vFqj-OjmyHsdVjcMVipiejpK7JAuzE9gS4HVnqht9fvmLloBV9RZam37algBjmKUlgeTHiuYIb0NDlgIUKVCU7rUmCb6UVsceghz5bPov9ERy9_jCSr-O-G3-lb3W7I1gl-mHIpN-4vufLTdDfhLpzmN69pRlyIAvLQCSuyYYfthpI5ESwa4iDwNunRO4j5GgyzA',
    ];

    while (base.length < 5) {
      base.push(defaultFallbacks[base.length % defaultFallbacks.length]);
    }
    return base.slice(0, 5);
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
  readonly allReviews = signal<CustomerReview[]>(FALLBACK_REVIEWS);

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
            if (reviews && reviews.length > 0) {
              this.allReviews.set(reviews.map((r) => this.mapToCustomerReview(r)));
            } else {
              this.allReviews.set(FALLBACK_REVIEWS);
            }
          });
      } else {
        this.allReviews.set(FALLBACK_REVIEWS);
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
