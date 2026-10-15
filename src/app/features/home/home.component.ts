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
  tag: string;
  subtitle: string;
  countCta: string;
  image: string;
  queryParam: Record<string, string>;
}

interface TrustPerk {
  icon: string;
  title: string;
  desc: string;
}

interface BrandShowcase {
  id: string;
  name: string;
  sub: string;
  count: string;
}

interface BentoPillar {
  icon: string;
  title: string;
  desc: string;
}

interface CustomerReview {
  author: string;
  role: string;
  productBadge: string;
  quote: string;
  avatar: string;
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

  readonly allFeatured = this.apiService.featuredProducts;
  readonly isDecantPriveMode = signal<boolean>(false);

  // Filter tab for Bestsellers section
  readonly activeBestsellerFilter = signal<'all' | 'woody' | 'amber' | 'fresh'>('all');

  // Filtered bestsellers based on selected pill
  readonly displayedBestsellers = computed<Product[]>(() => {
    const list = this.allFeatured();
    const filter = this.activeBestsellerFilter();

    if (filter === 'woody') {
      return list.filter((p) => p.scentFamily.includes('Woody') || p.scentFamily.includes('Leather'));
    }
    if (filter === 'amber') {
      return list.filter((p) => p.scentFamily.includes('Oriental') || p.scentFamily.includes('Gourmand'));
    }
    if (filter === 'fresh') {
      return list.filter((p) => p.scentFamily.includes('Citrus') || p.scentFamily.includes('Aquatic') || p.scentFamily.includes('Aromatic'));
    }
    return list;
  });

  // Voucher subscription state
  readonly emailInput = signal<string>('');
  readonly newsletterSubscribed = signal<boolean>(false);
  readonly cartNotification = signal<string | null>(null);

  // 4 Categories Spotlight per Stitch
  readonly categories: CategoryCard[] = [
    {
      id: 'cat-nam',
      name: 'Nước Hoa Nam',
      tag: 'Bản Lĩnh & Lịch Lãm',
      subtitle: 'Gỗ Tuyết Tùng, Hổ Phách, Trầm Hương, Da Thuộc',
      countCta: 'Khám phá 320+ sáng tạo →',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDMR9HPrLOU_U6TnRH4Tg5DPTlsn7pAqPACbwCSmjp_FaEe85fFTZj0ymYGE-JH_jqdb9z9dqXi8A9d_VRjToyuZuKKgVsWHQ9sDRDfnbdrUXxjlZnyrShmNpeyli9psocC24siAEN3-HqziOLGAMIuvPvRt-zLkkbCNUA2pL-4JwqARy5tzsQEqqzLdWZJEFQKZCg6_b33D_sY4j4uG3PR2eMd6iyH4M_BYiSPzTNpJZs2OJrocj8j8w',
      queryParam: { gender: 'Nam' },
    },
    {
      id: 'cat-nu',
      name: 'Nước Hoa Nữ',
      tag: 'Quý Phái & Quyến Rũ',
      subtitle: 'Hoa Huệ Đỏ, Vani Bourbon, Hoa Nhài Grasse, Xạ Hương',
      countCta: 'Khám phá 410+ sáng tạo →',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDpWPld4JaUKcT4hO7-mGy3LWUyHTLq_Vk0hyMvhSYxWNW0PCV4YHdWvkOzV_o3Ask_UkC0J7sHkyIPxZoImqL9Ezn-LTtuxn8C3LmVDGNq967XDO_AZUQx-wKk2LVzF7L2WlzfKe9j14Grjjy3y1cfsFLS0pxdEpCCsVLuNUefWykZPjnh79q-4-1YRastL90Lku0VBEE66Df3qP2mGoRRukPcWoSRLS8boEQJJ5XrGbbeGjAYOy3KkA',
      queryParam: { gender: 'Nữ' },
    },
    {
      id: 'cat-unisex',
      name: 'Nước Hoa Unisex',
      tag: 'Độc Bản & Phóng Khoáng',
      subtitle: 'Cam Bergamot, Gỗ Đàn Hương, Khoáng Biển, Xạ Trắng',
      countCta: 'Khám phá 280+ sáng tạo →',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC0_OFlIO-qLiFwKpzdnbMv7EqYVal9COYhlER8oIETois2BY4Fz7BwfkpfkvlVTmBxiQPk0VDnWH1AANGmQ7pKp3L6wIWl1jhngxCJtQLqXcRWjCMYBbghsH22XgyxedG2qCSE3Ph6Ctozr1syjmHoU4ei9brkWKxESenbFbs6ui5qriaId7iRx8Eupm54MmK4Bbt4eLVxxodGFESa8qqI5C1X7VVJfiUnl1Cpom3Q53zpgkEMmtI6Hg',
      queryParam: { gender: 'Unisex' },
    },
    {
      id: 'cat-niche',
      name: 'Haute Parfumerie',
      tag: 'Tuyệt Phẩm Giới Hạn',
      subtitle: 'Roja Dove, Clive Christian, Xerjoff, BDK, MFK',
      countCta: 'Khám phá 190+ kiệt tác →',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuD9aGjpgrv43RDLM_fEP_HhELHYKzrELZfFUeSEFn28hYYuXzT-nm2L8OCRnIg1aaVI5RpR4iE7GXL3g0lsaz4CMRkBf3dUM6Uj6ovcxw1Dc1zTAd9D4X1sbA1uOBBZ_9zqIMoYCeMJF-XWkvyYPKF4oJsFrnXtKS_-Be63bOAxR8FjHKo2bXqBkOdsPxFysdqPbuVDKTzimxi0xrsKZ11P9M-jYTQmKdRkykgd40KYAR6Iy0i3qD_eNg',
      queryParam: { concentration: 'Extrait de Parfum' },
    },
  ];

  // 4 High-Trust Perks
  readonly trustPerks: TrustPerk[] = [
    {
      icon: 'verified',
      title: '100% Chính Hãng Cam Kết',
      desc: 'Bồi thường 1000% nếu phát hiện giả, kèm tem niêm phong độc quyền.',
    },
    {
      icon: 'vaccines',
      title: 'Chiết Xi Lanh Áp Suất',
      desc: 'Quy chuẩn vô trùng khép kín, giữ trọn vẹn 3 tầng hương và chống oxy hóa.',
    },
    {
      icon: 'psychology',
      title: 'Tư Vấn Nốt Hương Sâu',
      desc: 'Chuyên gia mùi hương gợi ý theo cá tính, phong cách thời tiết và dịp sử dụng.',
    },
    {
      icon: 'bolt',
      title: 'Giao Hỏa Tốc 2H',
      desc: 'Nội thành TP. HCM & Hà Nội nhận ngay trong ngày, đóng gói chống sốc 3 lớp.',
    },
  ];

  // 8 Leading Fragrance Houses
  readonly brandsList: BrandShowcase[] = [
    { id: 'creed', name: 'Creed', sub: 'Paris 1760', count: '42 Tuyệt Tác →' },
    { id: 'mfk', name: 'Maison Francis Kurkdjian', sub: 'Paris', count: '36 Tuyệt Tác →' },
    { id: 'lelabo', name: 'Le Labo', sub: 'Grasse - New York', count: '28 Tuyệt Tác →' },
    { id: 'tomford', name: 'Tom Ford', sub: 'Private Blend', count: '54 Tuyệt Tác →' },
    { id: 'byredo', name: 'Byredo', sub: 'Stockholm', count: '31 Tuyệt Tác →' },
    { id: 'kilian', name: 'Kilian Paris', sub: "L'œuvre Noire", count: '26 Tuyệt Tác →' },
    { id: 'diptyque', name: 'Diptyque', sub: '34 Boulevard Saint-Germain', count: '38 Tuyệt Tác →' },
    { id: 'pdm', name: 'Parfums de Marly', sub: 'Château de Marly', count: '29 Tuyệt Tác →' },
  ];

  // 4 Bento Pillars in Dark Lab
  readonly bentoPillars: BentoPillar[] = [
    {
      icon: 'gavel',
      title: 'Cam Kết Chính Hãng 1000%',
      desc: 'Đền bù gấp 10 lần giá trị đơn hàng nếu phát hiện sản phẩm không chuẩn Authentic. Hóa đơn nhập khẩu, chứng từ lô hàng minh bạch.',
    },
    {
      icon: 'sanitizer',
      title: 'Xi Lanh Áp Suất Y Khoa',
      desc: 'Rút trực tiếp từ đáy chai gốc bằng đầu kim chuyên dụng không tiếp xúc không khí, bảo toàn cấu trúc phân tử tinh dầu tinh tế nhất.',
    },
    {
      icon: 'view_column',
      title: 'Đa Dạng Dung Tích',
      desc: 'Lựa chọn linh hoạt từ 2ml, 5ml, 10ml, 20ml bỏ túi cho tới Fullbox nguyên seal. Cho phép thử nghiệm trước khi quyết định đầu tư lớn.',
    },
    {
      icon: 'published_with_changes',
      title: 'Đổi Trả An Tâm Trong 48H',
      desc: 'Hỗ trợ đổi sang nốt hương khác nếu quý khách chưa hài lòng và tem niêm phong còn nguyên vẹn. Đội ngũ chuyên gia hỗ trợ tận tâm.',
    },
  ];

  // Customer Testimonials with Stitch high-res portraits
  readonly testimonials: CustomerReview[] = [
    {
      author: 'Minh Thảo',
      role: 'Giám đốc Sáng tạo, Hà Nội',
      productBadge: 'Đã mua Baccarat 540 Chiết',
      quote: 'Mình từng sợ mua phải hàng pha tạp trôi nổi trên mạng. Nhưng khi nhận chai chiết 10ml từ Authentic với tem xi lanh niêm phong và vỏ nhôm vàng sang chảnh, xịt thử so với chai gốc ở sân bay Paris không khác một milimet nào. Rất tôn trọng khách hàng!',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBpKJKtMAIylFbAf2pYmX95E633k5Y7hah1gsngpw5s39MOCVBpsLppZMTPkUVgMYxm-jApQoHdj5trBfAPo-Mf2X8x4MpgQV9lwUVMQujaw3VN_sMJm33TrIhutF4j8oOHBfg-GbkHqm01Afxdg_2KDqzXcPBgUMVXTFIcwwZYfIwbGXLXlJGrcbuWKdf_DYJgtPm2aGHuf371VtUudRm6wZPT2jL1P9tunPmz7Q6vQbbpkaKAGkKG0A',
    },
    {
      author: 'Quốc Bảo',
      role: 'Kiến Trúc Sư, TP. Hồ Chí Minh',
      productBadge: 'Đã mua Santal 33 Full 100ml',
      quote: 'Dịch vụ tư vấn nốt hương của Authentic phải nói là chuẩn chuyên môn. Bạn chuyên viên hỏi rất kỹ về môi trường làm việc máy lạnh và phong cách ăn mặc trước khi chốt đơn. Giao hàng hỏa tốc trong 1 tiếng rưỡi tại Quận 1, hộp bọc lụa cực kỳ trang trọng.',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA7DHajHHWNErmvXEE0V2UEBc5Z91fu_fjCir7_hnjgQHCpQu-nmA6xGlwKwWCbZe2G71AZLr5M4-_o_QktvhpK8YwGg_5ed9hWSD_alziJki3tchzEMHsSti-oSZWi05TuwW_UDqoN6Aq7t9J9hwytX4xmhzRx1wHTDwrg8HpzTg-PLaOahISpAeedPQZvHgDUljOLHi4hVAUDllQ_6B3Na42oANDXXd_7POu5F_fxT892ttnr_xinHQ',
    },
    {
      author: 'Hoàng Yến',
      role: 'Content Creator & Fragrance Reviewer',
      productBadge: 'Đã mua Roja Elysium Chiết',
      quote: 'Với người sưu tập nước hoa Niche như mình, việc có được đơn vị chiết chuẩn áp suất như Authentic giúp tiết kiệm hàng chục triệu để test mùi trước khi mua full size. Rất hài lòng về độ uy tín và phong thái phục vụ hoàng gia.',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAJEXMnE8lUDaAI06O1QuieDqLQJmBpVeOEsB7YrlN-OItASpEEnnUqafezrvGIMNb7L474Qw0_aZTafQIT17BKY441wpYZSNNw-u2YSBYK3kiLQUdUwP-4L23loUWJirMbzN7HK2j6yb-R92kup4eI5YMOBclXx8zWxGPXb9Hf_pZQZSn9wKxWy6wRuBfuKrxonZzENwZfwMEL24LbI551i8B4NuluuUk9LGnnw54GpmhHBoXqDvabTw',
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

  setBestsellerFilter(filter: 'all' | 'woody' | 'amber' | 'fresh'): void {
    this.activeBestsellerFilter.set(filter);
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
