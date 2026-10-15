import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { filter } from 'rxjs';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { ApiService } from '../../core/services/api.service';
import { CartService } from '../../core/services/cart.service';
import { Product, PerfumeVariant } from '../../core/models/product.model';

interface CategoryCard {
  id: string;
  name: string;
  subtitle: string;
  count: string;
  image: string;
  queryParam: Record<string, string>;
}

interface TrustPillar {
  icon: string;
  title: string;
  desc: string;
}

interface Testimonial {
  author: string;
  tier: string;
  location: string;
  avatarLetter: string;
  quote: string;
  rating: number;
  purchasedProduct: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink, FormsModule, ProductCardComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);

  readonly featuredPerfumes = this.apiService.featuredProducts;
  readonly brands = this.apiService.brands;
  readonly isDecantPriveMode = signal<boolean>(false);

  // Voucher subscription state
  readonly emailInput = signal<string>('');
  readonly newsletterSubscribed = signal<boolean>(false);
  readonly cartNotification = signal<string | null>(null);

  // 4 Featured Categories per Stitch Design
  readonly categories: CategoryCard[] = [
    {
      id: 'cat-nam',
      name: 'Nước Hoa Nam',
      subtitle: 'Mạnh mẽ, lịch lãm & khí chất',
      count: '120+ Mùi hương',
      image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?q=80&w=800&auto=format&fit=crop',
      queryParam: { gender: 'Nam' },
    },
    {
      id: 'cat-nu',
      name: 'Nước Hoa Nữ',
      subtitle: 'Quyến rũ, ngọt ngào & kiêu kỳ',
      count: '180+ Mùi hương',
      image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
      queryParam: { gender: 'Nữ' },
    },
    {
      id: 'cat-niche',
      name: 'Niche Độc Bản',
      subtitle: 'Giới hạn, khác biệt & thượng lưu',
      count: '95+ Tuyệt tác',
      image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=800&auto=format&fit=crop',
      queryParam: { concentration: 'Extrait de Parfum' },
    },
    {
      id: 'cat-decant',
      name: 'Bộ San Chiết 10ml',
      subtitle: 'Tiện lợi, linh hoạt & tinh tế',
      count: '300+ Mẫu chiết',
      image: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
      queryParam: { size: '10' },
    },
  ];

  // 4 Trust Pillars
  readonly trustPillars: TrustPillar[] = [
    {
      icon: 'shield',
      title: 'Cam Kết Chính Hãng 100%',
      desc: 'Bảo hành mùi hương trọn đời. Hoàn tiền 200% nếu phát hiện hàng giả mạo.',
    },
    {
      icon: 'lab',
      title: 'San Chiết Lab Vô Trùng',
      desc: 'Áp suất âm ISO 14644 bảo toàn nguyên vẹn 100% cấu trúc 3 tầng hương.',
    },
    {
      icon: 'refresh',
      title: 'Trừ Tiền Chiết Khi Lên Chai',
      desc: 'Bảo lưu 100% giá trị chai chiết khi nâng cấp Fullbox nguyên seal trong 30 ngày.',
    },
    {
      icon: 'truck',
      title: 'Giao Hỏa Tốc 2 Giờ',
      desc: 'Đóng gói hộp nhung sang trọng, giao ngay trong 2H tại nội thành TP.HCM & HN.',
    },
  ];

  // Customer Reviews per Stitch Home
  readonly testimonials: Testimonial[] = [
    {
      author: 'Minh Tuấn',
      tier: 'VIP Platinum',
      location: 'Hà Nội',
      avatarLetter: 'T',
      quote: 'Sưu tập hơn 40 chai Niche, tôi đánh giá dịch vụ chiết của Authentic Parfumerie thực sự là số 1. Mùi hương nguyên bản, ống thủy tinh đầm tay, vòi phun sương mịn màng.',
      rating: 5,
      purchasedProduct: 'Roja Elysium Pour Homme (Chiết 10ml)',
    },
    {
      author: 'Lan Phương',
      tier: 'VIP Gold',
      location: 'TP. Hồ Chí Minh',
      avatarLetter: 'P',
      quote: 'Chính sách trừ tiền chiết khi mua Fullbox quá tuyệt vời! Mình thử 2 mẫu 10ml Baccarat Rouge 540 rồi lên chai gốc, được trừ thẳng tiền chiết vào hóa đơn.',
      rating: 5,
      purchasedProduct: 'MFK Baccarat Rouge 540 EDP (Fullbox 70ml)',
    },
    {
      author: 'Hoàng Nam',
      tier: 'Thành viên VIP',
      location: 'Đà Nẵng',
      avatarLetter: 'N',
      quote: 'Đóng gói chỉn chu như mở một món quà xa xỉ từ các boutique Paris. Tem niêm phong QR check được ngày san chiết và mã flacon gốc rất an tâm.',
      rating: 5,
      purchasedProduct: 'Creed Aventus Millésime (Chiết 10ml)',
    },
  ];

  constructor() {
    this.checkDecantMode(this.router.url);

    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.checkDecantMode(e.urlAfterRedirects);
      });
  }

  private checkDecantMode(url: string): void {
    this.isDecantPriveMode.set(url.includes('/decant'));
  }

  onSubscribeVoucher(): void {
    if (this.emailInput().trim()) {
      this.newsletterSubscribed.set(true);
    }
  }

  onProductCardClick(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  onAddToCart(event: { product: Product; variant: PerfumeVariant }): void {
    this.cartService.addItem(event.product, event.variant, 1);
    this.cartNotification.set(`Đã thêm ${event.product.name} (${event.variant.volumeMl}ml) vào giỏ hàng`);
    setTimeout(() => {
      this.cartNotification.set(null);
    }, 3500);
  }
}
