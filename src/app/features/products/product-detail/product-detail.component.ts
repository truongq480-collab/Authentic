import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { ConcentrationPipe } from '../../../shared/pipes/concentration.pipe';
import { QuantitySelectorComponent } from '../../../shared/components/quantity-selector/quantity-selector.component';
import { RatingStarsComponent } from '../../../shared/components/rating-stars/rating-stars.component';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';

interface ReviewItem {
  id: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  content: string;
  verified: boolean;
  variantPurchased: string;
  avatarLetter: string;
}

@Component({
  selector: 'app-product-detail',
  imports: [
    RouterLink,
    CurrencyVndPipe,
    PerfumeVolumePipe,
    ConcentrationPipe,
    QuantitySelectorComponent,
    RatingStarsComponent,
    ProductCardComponent,
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);

  readonly product = signal<Product | null>(null);
  readonly selectedVariant = signal<PerfumeVariant | null>(null);
  readonly selectedImageIndex = signal<number>(0);
  readonly quantity = signal<number>(1);
  readonly addedNotification = signal<string | null>(null);
  readonly activeDetailTab = signal<'scent' | 'sterile' | 'reviews'>('scent');

  // Related products
  readonly relatedProducts = computed<Product[]>(() => {
    const current = this.product();
    if (!current) return [];
    return this.apiService
      .products()
      .filter((p) => p.id !== current.id && (p.brand === current.brand || p.gender === current.gender))
      .slice(0, 4);
  });

  // Gallery images (guaranteeing 4 distinct views)
  readonly galleryImages = computed<string[]>(() => {
    const p = this.product();
    if (!p) return [];

    const base = [...p.images];
    const fallbacks = [
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=800&auto=format&fit=crop',
    ];

    while (base.length < 4) {
      base.push(fallbacks[base.length % fallbacks.length]);
    }
    return base.slice(0, 4);
  });

  readonly selectedPrice = computed<number>(() => {
    return this.selectedVariant()?.price ?? this.product()?.fullboxPrice ?? 0;
  });

  // Customer reviews sample
  readonly reviewsList: ReviewItem[] = [
    {
      id: 'rev-1',
      author: 'Trần Minh Hoàng',
      rating: 5,
      date: '12/10/2026',
      title: 'Mùi hương tuyệt đỉnh, chiết vô trùng cực kỳ uy tín',
      content: 'Chai chiết 10ml cầm rất đầm tay, vòi xịt phun sương mịn tơi không hề bị giọt. Mùi giữ trên áo sơ mi từ sáng đến tận tối muộn vẫn còn thoang thoảng.',
      verified: true,
      variantPurchased: 'Chiết 10ml Signature',
      avatarLetter: 'H',
    },
    {
      id: 'rev-2',
      author: 'Nguyễn Thu Thảo',
      rating: 5,
      date: '08/10/2026',
      title: 'Chính sách khấu trừ khi lên Fullbox quá tâm lý',
      content: 'Mua thử 10ml dùng 2 tuần ưng quá nên mình quyết định lên luôn chai gốc Fullbox. Được shop trừ đúng số tiền chiết đã mua nên cực kỳ tiết kiệm.',
      verified: true,
      variantPurchased: 'Fullbox Nguyên Seal',
      avatarLetter: 'T',
    },
    {
      id: 'rev-3',
      author: 'Lê Quốc Bảo',
      rating: 5,
      date: '02/10/2026',
      title: 'Giao hỏa tốc 2 giờ tại Sài Gòn nhanh chóng',
      content: 'Cần gấp để dự tiệc cưới tối nay, đặt lúc 3h chiều mà 4h30 đã giao đến tận tay. Đóng gói hộp cứng bọc nhung sang xịn như mua tại boutique nước ngoài.',
      verified: true,
      variantPurchased: 'Chiết 20ml Long-term',
      avatarLetter: 'B',
    },
  ];

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id');
      const found = (id ? this.apiService.getProductById(id) : undefined) ?? this.apiService.products()[0];
      this.product.set(found);
      this.selectedImageIndex.set(0);

      // Default to 10ml variant or first variant
      const defaultVariant = found?.variants.find((v) => v.volumeMl === 10) ?? found?.variants[0] ?? null;
      this.selectedVariant.set(defaultVariant);
    });
  }

  selectVariant(variant: PerfumeVariant): void {
    this.selectedVariant.set(variant);
  }

  selectImage(index: number): void {
    this.selectedImageIndex.set(index);
  }

  onQuantityChange(qty: number): void {
    this.quantity.set(qty);
  }

  addToCart(): void {
    const prod = this.product();
    const variant = this.selectedVariant();
    const qty = this.quantity();

    if (prod && variant && qty > 0) {
      this.cartService.addItem(prod, variant, qty);
      this.addedNotification.set(`Đã thêm ${qty}x ${prod.name} (${variant.volumeMl}ml) vào giỏ hàng!`);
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
