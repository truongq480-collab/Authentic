import { Component, ChangeDetectionStrategy, inject, signal, computed, DestroyRef } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { take } from 'rxjs';
import { CartService } from '../../core/services/cart.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { ApiService } from '../../core/services/api.service';
import { CustomerReview } from '../../core/models/review.model';
import { Category } from '../../core/models/category.model';
import type { Banner } from '../../core/models/banner.model';
import {
  BestsellerProduct,
  CategorySpotlight,
  AtelierCraftPerk,
  BrandShowcaseItem,
  SommelierStep,
  HOME_CRAFT_PERKS,
  HOME_CATEGORIES,
  SOMMELIER_CONVERSATION_STEPS,
  resolveSommelierProfile,
} from './models/home.model';

import { Product, PerfumeVariant } from '../../core/models/product.model';
import { ScrollRevealDirective } from '../../shared/directives/scroll-reveal.directive';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-home',
  imports: [
    RouterLink,
    DatePipe,
    ScrollRevealDirective,
    ProductCardComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    // Tải đánh giá đã duyệt (Bảng 3.5 & 3.6 ERD) và danh mục giới tính (Bảng 2.2 ERD) từ MongoDB
    this.apiService
      .getAllReviews('approved')
      .pipe(take(1))
      .subscribe((reviews) => {
        this.approvedReviews.set(reviews || []);
      });

    this.apiService
      .getCategories(false)
      .pipe(take(1))
      .subscribe((cats) => {
        this.dbCategories.set(cats || []);
      });

    this.apiService
      .fetchProducts()
      .pipe(take(1))
      .subscribe();

    this.apiService
      .fetchBanners()
      .pipe(take(1))
      .subscribe((banners) => {
        this.activeBanners.set(banners || []);
      });

    // Tự động chuyển slide Hero Banner mỗi 3 giây (tạm dừng khi rê chuột vào)
    this.startAutoSlideTimer();
    this.destroyRef.onDestroy(() => this.clearAutoSlideTimer());
  }

  private sliderTimerId: number | null = null;

  private clearAutoSlideTimer(): void {
    if (this.sliderTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.sliderTimerId);
      this.sliderTimerId = null;
    }
  }

  private startAutoSlideTimer(): void {
    if (typeof window === 'undefined') return;
    this.clearAutoSlideTimer();
    this.sliderTimerId = window.setInterval(() => {
      if (!this.isSliderPaused() && this.homeSliderBanners().length > 1) {
        this.activeSliderIndex.update((i) => (i + 1) % this.homeSliderBanners().length);
      }
    }, 3000);
  }

  readonly dbCategories = signal<Category[]>([]);
  readonly activeBanners = signal<Banner[]>([]);
  readonly activeSliderIndex = signal<number>(0);
  readonly isSliderPaused = signal<boolean>(false);

  readonly homeSliderBanners = computed<Banner[]>(() =>
    this.activeBanners().filter((b) => b.position === 'HOME_SLIDER')
  );

  readonly homeMiddleBanners = computed<Banner[]>(() =>
    this.activeBanners().filter((b) => b.position === 'HOME_MIDDLE')
  );

  readonly currentSliderBanner = computed<Banner | null>(() => {
    const list = this.homeSliderBanners();
    if (list.length === 0) return null;
    const idx = ((this.activeSliderIndex() % list.length) + list.length) % list.length;
    return list[idx];
  });

  prevSliderBanner(): void {
    const len = this.homeSliderBanners().length;
    if (len <= 1) return;
    this.activeSliderIndex.update((i) => (i - 1 + len) % len);
    this.startAutoSlideTimer();
  }

  nextSliderBanner(): void {
    const len = this.homeSliderBanners().length;
    if (len <= 1) return;
    this.activeSliderIndex.update((i) => (i + 1) % len);
    this.startAutoSlideTimer();
  }

  selectSliderBanner(index: number): void {
    this.activeSliderIndex.set(index);
    this.startAutoSlideTimer();
  }

  isGiftBanner(banner: Banner): boolean {
    const url = (banner.linkUrl || '').toLowerCase();
    const title = (banner.title || '').toLowerCase();
    return url.startsWith('/gifts') || title.includes('quà tặng') || title.includes('discovery');
  }

  isNewArrivalsBanner(banner: Banner, index: number): boolean {
    if (this.isGiftBanner(banner)) return false;
    if (index === 1) return true;
    const url = (banner.linkUrl || '').toLowerCase();
    const title = (banner.title || '').toLowerCase();
    return (
      url.startsWith('/products/') ||
      url.includes('sort=newest') ||
      title.includes('sản phẩm mới') ||
      title.includes('mới về')
    );
  }

  getBannerEyebrow(banner: Banner, index: number): string {
    if (this.isGiftBanner(banner)) return 'BỘ QUÀ TẶNG DISCOVERY';
    return this.isNewArrivalsBanner(banner, index) ? 'SẢN PHẨM MỚI VỀ' : 'CHIẾN DỊCH NỔI BẬT';
  }

  getBannerCtaLabel(banner: Banner, index: number): string {
    if (this.isGiftBanner(banner)) return 'Khám phá bộ quà';
    return this.isNewArrivalsBanner(banner, index) ? 'Mua ngay' : 'Khám phá ngay';
  }

  onBannerClick(banner: Banner): void {
    const url = (banner.linkUrl || '').trim();
    if (!url) return;
    if (/^https?:\/\//i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      this.router.navigateByUrl(url);
    }
  }

  /** URL ảnh Hero Baccarat 540 chính */
  readonly heroMainImage =
    '/images/hero-main-authentic.jpg';

  /** URL ảnh Hero ống chiết nghệ nhân */
  readonly heroAccentImage =
    '/images/hero-decant-authentic.jpg';

  // Dữ liệu thủ công tĩnh từ models
  readonly craftPerks: AtelierCraftPerk[] = HOME_CRAFT_PERKS;
  readonly sommelierSteps: SommelierStep[] = SOMMELIER_CONVERSATION_STEPS;

  readonly totalCatalogCount = computed<number>(() =>
    this.apiService
      .products()
      .filter((p) => p.isActive && p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY').length
  );

  // 4 Danh mục phong cách lấy ảnh & số lượng tác phẩm thật từ MongoDB (3 danh mục Giới tính + Bộ Quà Tặng CAT-COFFRET)
  readonly categories = computed<CategorySpotlight[]>(() => {
    const activeAll = this.apiService.products().filter((p) => p.isActive);
    const prods = activeAll.filter(
      (p) => p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY'
    );
    const coffrets = activeAll.filter((p) => p.categoryId === 'CAT-COFFRET');
    if (prods.length === 0) return HOME_CATEGORIES;

    const usedImgs = new Set<string>();
    const pickImg = (list: Product[], fallbackIdx: number, fallbackUrl: string): string => {
      const fromList = list.find((p) => {
        const img = p.thumbnail || p.images?.[0];
        return !!img && !usedImgs.has(img);
      });
      const fromAny =
        fromList ??
        prods.find((p) => {
          const img = p.thumbnail || p.images?.[0];
          return !!img && !usedImgs.has(img);
        }) ??
        prods[fallbackIdx];
      const chosen = fromAny?.thumbnail || fromAny?.images?.[0] || fallbackUrl;
      usedImgs.add(chosen);
      return chosen;
    };

    const matchGender = (g: string | undefined, targets: string[]) =>
      targets.includes((g || '').toLowerCase());
    const men = prods.filter((p) => p.categoryId === 'CAT-MEN' || matchGender(p.gender, ['nam', 'men', 'male']));
    const women = prods.filter((p) => p.categoryId === 'CAT-WOMEN' || matchGender(p.gender, ['nữ', 'nu', 'women', 'female']));
    const unisex = prods.filter((p) => p.categoryId === 'CAT-UNISEX' || matchGender(p.gender, ['unisex']));

    const cats = this.dbCategories();
    const catMen = cats.find((c) => c.id === 'CAT-MEN');
    const catWomen = cats.find((c) => c.id === 'CAT-WOMEN');
    const catUnisex = cats.find((c) => c.id === 'CAT-UNISEX');
    const catCoffret = cats.find((c) => c.id === 'CAT-COFFRET');

    return [
      {
        id: catMen?.id || 'CAT-MEN',
        name: catMen?.name || 'Nước Hoa Nam',
        subtitle: catMen?.description || 'Gỗ Tuyết Tùng Hun Khói, Trầm Hương, Da Thuộc Cổ Điển',
        countCta: men.length > 0 ? `Xem ${men.length} tác phẩm` : 'Khám phá ngay',
        image: catMen?.image?.trim() || pickImg(men, 0, '/images/hero-main-authentic.jpg'),
        queryParam: { category: catMen?.slug || 'nuoc-hoa-nam' },
      },
      {
        id: catWomen?.id || 'CAT-WOMEN',
        name: catWomen?.name || 'Nước Hoa Nữ',
        subtitle: catWomen?.description || 'Hoa Hồng Thổ Nhĩ Kỳ, Vani Rượu Bourbon, Hoa Diên Vĩ',
        countCta: women.length > 0 ? `Xem ${women.length} tác phẩm` : 'Khám phá ngay',
        image: catWomen?.image?.trim() || pickImg(women, 1, '/images/hero-decant-authentic.jpg'),
        queryParam: { category: catWomen?.slug || 'nuoc-hoa-nu' },
      },
      {
        id: catUnisex?.id || 'CAT-UNISEX',
        name: catUnisex?.name || 'Nước Hoa Unisex',
        subtitle: catUnisex?.description || 'Cam Bergamot Calabria, Đàn Hương Úc, Xạ Hương Khoáng',
        countCta: unisex.length > 0 ? `Xem ${unisex.length} tác phẩm` : 'Khám phá ngay',
        image: catUnisex?.image?.trim() || pickImg(unisex, 2, '/images/promo-trio-authentic.jpg'),
        queryParam: { category: catUnisex?.slug || 'nuoc-hoa-unisex' },
      },
      {
        id: 'gift-sets',
        name: 'Bộ Quà Tặng Discovery',
        subtitle: 'Tuyển tập Discovery Set & Gift Coffret chính hãng kèm thiệp viết tay Atelier',
        countCta: coffrets.length > 0 ? `Xem ${coffrets.length} bộ quà tặng` : 'Khám phá Bộ Quà Tặng',
        image: catCoffret?.image?.trim() || coffrets[0]?.thumbnail || '/images/promo-trio-authentic.jpg',
        route: '/gifts',
        queryParam: {},
      },
    ];
  });

  // Reviews thực tế từ khách hàng (ERD Bảng 3.5 & 3.6)
  readonly approvedReviews = signal<CustomerReview[]>([]);

  readonly averageScore = computed<string>(() => {
    const list = this.approvedReviews();
    if (list.length === 0) return '5.0';
    const sum = list.reduce((acc, r) => acc + (r.rating || 5), 0);
    return (sum / list.length).toFixed(1);
  });

  private mapProductToCard(p: Product, secondaryBadge: string): BestsellerProduct {
    const decantVar = p.variants?.find((v) => v.isDecant && v.volumeMl === 10) || p.variants?.[0];
    const fullVar = p.variants?.find((v) => !v.isDecant) || p.variants?.[p.variants.length - 1];
    const validPrices = (p.variants || [])
      .filter((v) => v.isActive !== false && Number(v.price) > 0)
      .map((v) => Number(v.price));
    const fallbackPrice = Number(p.fullboxPrice) || decantVar?.price || 0;
    const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : fallbackPrice;
    const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : fallbackPrice;

    const scentFamilyMap: Record<string, 'woody' | 'amber' | 'fresh'> = {
      Woody: 'woody',
      Leather: 'woody',
      Oriental: 'amber',
      Gourmand: 'amber',
      Citrus: 'fresh',
      Aquatic: 'fresh',
      Floral: 'fresh',
      Aromatic: 'fresh',
    };
    const primaryFamily = p.scentFamily?.[0] || 'Woody';
    const fam = scentFamilyMap[primaryFamily] || 'woody';

    const topNotes = p.scentNotes?.top || [];
    const heartNotes = p.scentNotes?.middle || [];
    const baseNotes = p.scentNotes?.base || [];
    const combinedNotes = [...topNotes, ...heartNotes, ...baseNotes];
    const tasting = resolveSommelierProfile(p.name, primaryFamily);
    const realReviews = this.approvedReviews().filter((r) => r.productId === p.id).length;

    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      notes: combinedNotes.slice(0, 4).join(', ') || 'Nốt hương Niche độc bản',
      rating: p.rating || 5.0,
      reviewCount: realReviews,
      image: p.thumbnail || p.images?.[0] || '',
      badges: [p.concentration, secondaryBadge].filter(Boolean) as string[],
      scentFamily: fam,
      decantLabel: decantVar ? `Chiết ${decantVar.volumeMl}ml chuẩn` : 'Chiết 10ml chuẩn',
      decantPrice: decantVar?.price || 0,
      fullboxLabel: fullVar ? `Chai gốc ${fullVar.volumeMl}ml` : 'Chai gốc nguyên seal',
      fullboxPrice: fullVar?.price || 0,
      minPrice,
      maxPrice,
      variants: p.variants || [],
      honestWarning: tasting.note,
      wearPerformance: {
        longevity: '8 - 12 giờ trên da',
        sillage: 'Tỏa tốt trong bán kính 1 cánh tay',
        bestOccasion: tasting.occasion,
      },
      scentPyramid: {
        top: topNotes.join(', ') || 'Nốt hương tươi mát',
        heart: heartNotes.join(', ') || 'Tầng hương tim quý giá',
        base: baseNotes.join(', ') || 'Gỗ và hổ phách bền bỉ',
      },
    };
  }

  // Bestsellers xếp hạng theo: Lượt mua thực tế (order_details) -> Đánh giá thực tế (reviews) -> Điểm sao -> Nổi bật (is_hot)
  readonly bestsellersList = computed<BestsellerProduct[]>(() => {
    const prods = this.apiService
      .products()
      .filter((p) => p.isActive && p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY');
    if (!prods || prods.length === 0) return [];

    const reviews = this.approvedReviews();
    const reviewCountMap = new Map<string, number>();
    for (const r of reviews) {
      if (r.productId) {
        reviewCountMap.set(r.productId, (reviewCountMap.get(r.productId) ?? 0) + 1);
      }
    }

    const ranked = [...prods].sort((a, b) => {
      const soldDiff = (b.soldCount ?? 0) - (a.soldCount ?? 0);
      if (soldDiff !== 0) return soldDiff;

      const revDiff = (reviewCountMap.get(b.id) ?? 0) - (reviewCountMap.get(a.id) ?? 0);
      if (revDiff !== 0) return revDiff;

      const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0);
      if (ratingDiff !== 0) return ratingDiff;

      const hotDiff = Number(Boolean(b.isHot || b.isFeatured)) - Number(Boolean(a.isHot || a.isFeatured));
      if (hotDiff !== 0) return hotDiff;

      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });

    return ranked.map((p) => this.mapProductToCard(p, 'Chiết Xi-Lanh'));
  });

  // Danh sách 4 sản phẩm mới nhất (Product gốc dùng cho <app-product-card>)
  readonly newArrivalProducts = computed<Product[]>(() => {
    const prods = this.apiService
      .products()
      .filter((p) => p.isActive && p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY');
    if (!prods || prods.length === 0) return [];

    return [...prods]
      .sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (bTime !== aTime) return bTime - aTime;
        return (b.releaseYear || 0) - (a.releaseYear || 0);
      })
      .slice(0, 4);
  });

  // Những sản phẩm mới cập bến (ưu tiên createdAt mới nhất từ MongoDB, lấy 4 sản phẩm mới nhất)
  readonly newArrivalsList = computed<BestsellerProduct[]>(() =>
    this.newArrivalProducts().map((p) => this.mapProductToCard(p, 'Mới Về'))
  );

  // Brands được nạp động từ ApiService / MongoDB (Bảng 2.3 ERD)
  readonly brandsList = computed<BrandShowcaseItem[]>(() => {
    return this.apiService.brands().map((b) => ({
      id: b.id || b.slug,
      name: b.name,
      sub: b.country ? `Xuất xứ ${b.country}` : 'Thương hiệu Niche',
      count: b.foundedYear ? `Di sản từ ${b.foundedYear}` : 'Độc quyền Atelier',
    }));
  });

  // Trạng thái bộ lọc nhóm hương Bestsellers
  readonly activeFilter = signal<'all' | 'woody' | 'amber' | 'fresh'>('all');

  // Trạng thái danh sách yêu thích
  readonly favorites = signal<Set<string>>(new Set());

  // Trạng thái đăng ký voucher VIP
  readonly emailInput = signal<string>('');
  readonly isVoucherSubscribed = signal<boolean>(false);

  // Toast thông báo thêm giỏ hàng
  readonly toastMessage = signal<string | null>(null);

  // --- 1. BÀN ĐÀM HƯƠNG CÙNG SOMMELIER ---
  readonly sommelierStep = signal<1 | 2 | 3>(1);
  readonly selectedOccasion = signal<'woody' | 'amber' | 'fresh' | null>(null);
  readonly selectedNoteMood = signal<'woody' | 'amber' | 'fresh' | null>(null);

  readonly recommendedPerfume = computed<BestsellerProduct | null>(() => {
    const list = this.bestsellersList();
    if (list.length === 0) return null;
    const mood = this.selectedNoteMood() || this.selectedOccasion() || 'amber';
    return list.find((p) => p.scentFamily === mood) || list[0] || null;
  });

  onSelectOccasion(key: 'woody' | 'amber' | 'fresh'): void {
    this.selectedOccasion.set(key);
    this.sommelierStep.set(2);
  }

  onSelectNoteMood(key: 'woody' | 'amber' | 'fresh'): void {
    this.selectedNoteMood.set(key);
    this.sommelierStep.set(3);
  }

  resetSommelier(): void {
    this.selectedOccasion.set(null);
    this.selectedNoteMood.set(null);
    this.sommelierStep.set(1);
  }

  // --- 1B. CÔNG CỤ TƯƠNG TÁC SỐNG: ƯỚC TÍNH NGÀY DÙNG & GIÁ MỖI NHÁT XỊT ---
  readonly calcProductId = signal<string>('');
  readonly calcVolumeMl = signal<number>(10);
  readonly calcSpraysPerDay = signal<number>(4);
  readonly calcVolumeOptions: number[] = [2, 5, 10, 20, 100];
  readonly calcSprayOptions: number[] = [2, 4, 6, 8];

  readonly calcSelectedProduct = computed<Product | null>(() => {
    const prods = this.apiService.products().filter((p) => p.isActive);
    if (prods.length === 0) return null;
    const chosenId = this.calcProductId();
    return prods.find((p) => p.id === chosenId) ?? prods[0];
  });

  readonly calcSelectedVariant = computed(() => {
    const prod = this.calcSelectedProduct();
    if (!prod || !prod.variants?.length) return null;
    const ml = this.calcVolumeMl();
    if (ml >= 50) {
      return prod.variants.find((v) => !v.isDecant) ?? prod.variants[prod.variants.length - 1];
    }
    return prod.variants.find((v) => v.volumeMl === ml) ?? prod.variants[0];
  });

  readonly calcMetrics = computed(() => {
    const prod = this.calcSelectedProduct();
    const variant = this.calcSelectedVariant();
    const volumeMl = variant?.volumeMl ?? this.calcVolumeMl();
    const price = variant?.price ?? prod?.fullboxPrice ?? 0;
    const spraysPerDay = this.calcSpraysPerDay();
    const totalSprays = volumeMl * 12;
    const wearDays = Math.max(1, Math.round(totalSprays / spraysPerDay));
    const costPerDay = wearDays > 0 ? Math.round(price / wearDays) : 0;
    const costPerSpray = totalSprays > 0 ? Math.round(price / totalSprays) : 0;
    const fullboxPrice = prod?.fullboxPrice ?? price;
    const blindBuySaved = Math.max(0, fullboxPrice - price);
    return {
      volumeMl,
      price,
      totalSprays,
      wearDays,
      costPerDay,
      costPerSpray,
      blindBuySaved,
      isFullbox: variant ? !variant.isDecant : volumeMl >= 50,
    };
  });

  onAddCalcToCart(): void {
    const prod = this.calcSelectedProduct();
    const variant = this.calcSelectedVariant();
    if (!prod || !variant) return;
    this.cartService.addItem(prod, variant, 1);
    this.toastMessage.set(`Đã thêm ${prod.name} (${variant.label}) vào giỏ hàng`);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }

  // --- 2. KHAY PHỐI HỘP KHÁM PHÁ 3 CHAI 10ML (BESPOKE COFFRET TRAY) ---
  readonly coffretSlots = signal<(BestsellerProduct | null)[]>([null, null, null]);

  readonly coffretFilledCount = computed<number>(() => {
    return this.coffretSlots().filter(Boolean).length;
  });

  readonly coffretOriginalTotal = computed<number>(() => {
    return this.coffretSlots().reduce((sum, item) => sum + (item?.decantPrice || 0), 0);
  });

  readonly coffretFinalPrice = computed<number>(() => {
    return Math.round(this.coffretOriginalTotal() * 0.85);
  });

  readonly coffretSavings = computed<number>(() => {
    return this.coffretOriginalTotal() - this.coffretFinalPrice();
  });

  /** Bộ phong cách tuyển chọn linh hoạt theo sản phẩm thực tế */
  readonly starterPresets = computed(() => {
    const list = this.bestsellersList();
    if (list.length < 3) return [];
    return [
      {
        key: 'balanced' as const,
        badge: 'Bộ Ba Cân Bằng Toàn Diện',
        title: 'Bộ Ba Cân Bằng Toàn Diện (Sáng · Chiều · Đêm)',
        desc: `${list[0]?.name || 'Hương 1'} · ${list[1]?.name || 'Hương 2'} · ${list[2]?.name || 'Hương 3'}`,
        ids: [list[0]?.id, list[1]?.id, list[2]?.id],
      },
    ];
  });

  readonly activePreset = signal<'balanced' | 'night' | 'executive' | null>(null);

  /** Trạng thái thanh thông báo tương tác của khay */
  readonly coffretFeedback = signal<{
    type: 'info' | 'success' | 'warn' | 'remove';
    title: string;
    message: string;
    icon: string;
  }>({
    type: 'info',
    icon: 'auto_awesome',
    title: 'Khay Thử Hương 3x10ml',
    message: 'Khám phá 6 tác phẩm Niche độc bản. Chọn 3 chai bất kỳ hoặc lựa chọn theo phong cách để nhận ưu đãi -15% kèm Hộp Nhung.',
  });

  setFeedback(
    type: 'info' | 'success' | 'warn' | 'remove',
    title: string,
    message: string,
    icon: string
  ): void {
    this.coffretFeedback.set({ type, title, message, icon });
  }

  isInCoffret(productId: string): boolean {
    return this.coffretSlots().some((item) => item?.id === productId);
  }

  addToCoffret(item: BestsellerProduct): void {
    // Nếu chai đã có trong khay -> Bấm lại sẽ gỡ ra (Toggle)
    if (this.isInCoffret(item.id)) {
      const index = this.coffretSlots().findIndex((slot) => slot?.id === item.id);
      if (index !== -1) {
        this.removeFromCoffret(index);
      }
      return;
    }

    const slots = [...this.coffretSlots()];
    const emptyIndex = slots.findIndex((slot) => slot === null);
    if (emptyIndex !== -1) {
      slots[emptyIndex] = item;
      this.coffretSlots.set(slots);
      this.activePreset.set(null);
      const count = slots.filter(Boolean).length;
      if (count === 3) {
        this.setFeedback(
          'success',
          'Khay đã hoàn tất 3/3 chai',
          `Khay đã chọn đủ 3 chai. Tiết kiệm ${this.coffretSavings().toLocaleString('vi-VN')} ₫ (-15%) kèm Hộp Nhung Atelier.`,
          'verified'
        );
      } else {
        this.setFeedback(
          'info',
          'Đã đặt vào khay',
          `Đã xếp ${item.name} vào khay (${count}/3 chai - còn thiếu ${3 - count} chai).`,
          'add_circle'
        );
      }
    } else {
      this.setFeedback(
        'warn',
        'Khay đã đủ 3 chai',
        'Khay đã đủ 3 chai. Quý khách vui lòng chạm vào chai đã chọn để gỡ bớt nếu muốn đổi mùi khác.',
        'info'
      );
    }
  }

  removeFromCoffret(slotIndex: number): void {
    const slots = [...this.coffretSlots()];
    const removedItem = slots[slotIndex];
    slots[slotIndex] = null;
    this.coffretSlots.set(slots);
    this.activePreset.set(null);
    const remaining = slots.filter(Boolean).length;
    if (removedItem) {
      this.setFeedback(
        'remove',
        'Đã gỡ khỏi khay',
        `Đã đưa ${removedItem.name} ra khỏi khay (${remaining}/3 chai).`,
        'remove_circle_outline'
      );
    }
  }

  clearCoffret(): void {
    this.coffretSlots.set([null, null, null]);
    this.activePreset.set(null);
    this.setFeedback(
      'info',
      'Đã làm trống khay',
      'Đã xóa sạch khay thử hương. Quý khách có thể tự do phối lại 3 nốt hương mới.',
      'restart_alt'
    );
  }

  /**
   * Áp dụng bộ gợi ý theo từng phong cách
   */
  applyStarterPreset(key: 'balanced' | 'night' | 'executive'): void {
    const preset = this.starterPresets().find((p) => p.key === key);
    if (!preset) return;

    const list = this.bestsellersList();
    const p1 = list.find((p) => p.id === preset.ids[0]);
    const p2 = list.find((p) => p.id === preset.ids[1]);
    const p3 = list.find((p) => p.id === preset.ids[2]);

    if (p1 && p2 && p3) {
      this.coffretSlots.set([p1, p2, p3]);
      this.activePreset.set(key);
      this.setFeedback(
        'success',
        `Đã áp dụng ${preset.badge}`,
        `Đã xếp bộ ${preset.title}: ${p1.name} · ${p2.name} · ${p3.name} (-15% Combo & Hộp Nhung).`,
        'auto_awesome'
      );
    }
  }

  /**
   * Cung cấp phong cách và bối cảnh dùng riêng từng chai từ hồ sơ Sommelier
   */
  getProductVibe(productId: string): { badge: string; vibe: string; occasion: string } {
    const prod = this.apiService.products().find((p) => p.id === productId);
    const profile = resolveSommelierProfile(
      prod?.name || productId,
      prod?.scentFamily?.[0] || 'Woody'
    );
    return {
      badge: profile.badge,
      vibe: profile.vibe,
      occasion: profile.occasion,
    };
  }

  addCoffretBoxToCart(): void {
    if (this.coffretFilledCount() < 3) {
      this.toastMessage.set('Quý khách vui lòng chọn đủ 3 chai để nhận ưu đãi Hộp Khám Phá.');
      setTimeout(() => this.toastMessage.set(null), 3000);
      return;
    }

    const items = this.coffretSlots().filter((p): p is BestsellerProduct => p !== null);
    const chosenSummary = items.map((p) => p.name).join(' · ');

    const syntheticBox: Product = {
      id: `COFFRET-3X10ML-${Date.now()}`,
      name: 'Hộp Khám Phá Hoàng Gia (3 Ống Chiết 10ml)',
      brand: 'AUTHENTIC Atelier',
      concentration: 'Extrait',
      gender: 'Unisex',
      origin: 'Atelier Paris',
      scentFamily: ['Woody', 'Oriental'],
      scentNotes: { top: [], middle: [], base: [] },
      description: `Hộp nhung nam châm dập logo mạ vàng chứa 3 ống chiết 10ml tuyển chọn: ${chosenSummary}`,
      thumbnail: items[0].image,
      images: [items[0].image],
      originalVolumeMl: 30,
      fullboxPrice: this.coffretOriginalTotal(),
      variants: [
        {
          id: `VAR-COFFRET-${Date.now()}`,
          volumeMl: 30,
          label: 'Hộp Khám Phá 3x10ml (Tiết Kiệm 15%)',
          isDecant: true,
          price: this.coffretFinalPrice(),
          costPrice: Math.round(this.coffretFinalPrice() * 0.6),
          barcode: 'COFFRET-3X10ML',
          multiplier: 1.0,
          accessoryCost: 0,
          isAvailable: true,
        },
      ],
      rating: 5.0,
      reviewCount: 1,
      isFeatured: true,
      isActive: true,
    };

    this.cartService.addItem(
      syntheticBox,
      syntheticBox.variants[0],
      1,
      `Hộp 3 chai 10ml: ${chosenSummary} (Kèm thiệp dập sáp niêm phong thủ công)`
    );

    this.toastMessage.set('Đã đưa Hộp Khám Phá 3x10ml vào giỏ hàng thành công!');
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 4000);
  }

  // Danh sách 4 sản phẩm được yêu thích nhất theo bộ lọc nhóm hương
  readonly filteredBestsellers = computed<BestsellerProduct[]>(() => {
    const list = this.bestsellersList();
    const filter = this.activeFilter();
    const matched = filter === 'all' ? list : list.filter((item) => item.scentFamily === filter);
    return matched.slice(0, 4);
  });

  // Danh sách 4 sản phẩm được yêu thích nhất theo bộ lọc nhóm hương (Product gốc dùng cho <app-product-card>)
  readonly filteredBestsellerProducts = computed<Product[]>(() => {
    const prods = this.apiService
      .products()
      .filter((p) => p.isActive && p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY');
    const byId = new Map(prods.map((p) => [p.id, p]));
    return this.filteredBestsellers()
      .map((item) => byId.get(item.id))
      .filter((p): p is Product => Boolean(p));
  });

  onProductCardClick(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  onProductCardAddToCart(event: { product: Product; variant: PerfumeVariant }): void {
    this.cartService.addItem(event.product, event.variant, 1);
  }

  onProductCardFavoriteToggle(product: Product): void {
    const firstPrice =
      product.variants?.find((v) => v.isDecant)?.price ??
      product.variants?.[0]?.price ??
      product.fullboxPrice ??
      0;

    this.wishlistService.toggleWishlist({
      id: product.id,
      perfumeId: product.id,
      brand: product.brand || 'Authentic',
      name: product.name,
      subtitle: product.description ? product.description.slice(0, 60) + '...' : '',
      tag: 'Yêu thích',
      collectionBadge: product.concentration || 'EDP',
      decantPrice: firstPrice,
      image: product.thumbnail || product.images?.[0] || '',
      notes: '',
      stockStatus: 'in_stock',
    });
  }

  setFilter(filter: 'all' | 'woody' | 'amber' | 'fresh'): void {
    this.activeFilter.set(filter);
  }

  toggleFavorite(productId: string, event: MouseEvent): void {
    event.stopPropagation();
    const liveProd = this.apiService.products().find((p) => p.id === productId);
    const bestItem = this.bestsellersList().find((b) => b.id === productId);
    if (!liveProd && !bestItem) return;

    const firstPrice =
      liveProd?.variants?.find((v) => v.isDecant)?.price ??
      liveProd?.variants?.[0]?.price ??
      bestItem?.decantPrice ??
      0;

    this.wishlistService.toggleWishlist({
      id: productId,
      perfumeId: productId,
      brand: liveProd?.brand || bestItem?.brand || 'Authentic',
      name: liveProd?.name || bestItem?.name || 'Nước hoa Niche',
      subtitle: liveProd?.description ? liveProd.description.slice(0, 60) + '...' : '',
      tag: 'Yêu thích',
      collectionBadge: liveProd?.concentration || 'EDP',
      decantPrice: firstPrice,
      image: liveProd?.thumbnail || liveProd?.images?.[0] || bestItem?.image || '',
      notes: bestItem?.notes || '',
      stockStatus: 'in_stock',
    });
  }

  isFavorite(productId: string): boolean {
    return this.wishlistService.isWishlisted(productId);
  }

  /**
   * Thêm nhanh đúng biến thể từ khay Quick-Add 1:3 trên thẻ Bestseller
   */
  onQuickAddBestsellerVariant(item: BestsellerProduct, variant: PerfumeVariant): void {
    const allProducts = this.apiService.products();
    const foundProduct = allProducts.find(
      (p) => p.id === item.id || p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10))
    );
    if (!foundProduct) return;
    this.cartService.addItem(foundProduct, variant, 1);
  }

  /**
   * Thêm nhanh một dung tích chiết cụ thể (5ml / 10ml / 20ml) ngay trên thẻ Bestseller
   */
  onQuickAddVolume(item: BestsellerProduct, volumeMl: number, event: MouseEvent): void {
    event.stopPropagation();
    const allProducts = this.apiService.products();
    const foundProduct = allProducts.find(
      (p) => p.id === item.id || p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10))
    );
    if (!foundProduct || !foundProduct.variants?.length) return;

    const variant =
      foundProduct.variants.find((v) => v.volumeMl === volumeMl) ||
      foundProduct.variants.find((v) => v.volumeMl === 10) ||
      foundProduct.variants[0];
    this.cartService.addItem(foundProduct, variant, 1);
  }

  /**
   * Thêm sản phẩm bán chạy vào giỏ hàng với dung tích tương ứng (Chiết 10ml hoặc Fullbox)
   */
  onAddToCart(item: BestsellerProduct, type: 'decant' | 'fullbox', event: MouseEvent): void {
    event.stopPropagation();

    // Tìm sản phẩm tương ứng trong catalog của ApiService nếu có
    const allProducts = this.apiService.products();
    const foundProduct = allProducts.find(
      (p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10)) || p.id === item.id
    );

    if (foundProduct && foundProduct.variants.length > 0) {
      const targetVolume = type === 'decant' ? 10 : (foundProduct.variants.find(v => !v.isDecant)?.volumeMl || 100);
      const variant = foundProduct.variants.find((v) => v.volumeMl === targetVolume) || foundProduct.variants[0];
      this.cartService.addItem(foundProduct, variant, 1);
    }

    const label = type === 'decant' ? item.decantLabel : item.fullboxLabel;
    this.toastMessage.set(`Đã thêm ${item.name} (${label}) vào giỏ hàng`);

    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  navigateToProduct(item: BestsellerProduct): void {
    const allProducts = this.apiService.products();
    const found = allProducts.find(
      (p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10)) || p.id === item.id
    );
    if (found) {
      this.router.navigate(['/products', found.id]);
    } else {
      this.router.navigate(['/products']);
    }
  }

  /**
   * Chuyển thao tác cuộn con lăn chuột dọc thành cuộn ngang mượt khi rê chuột vào box Đánh giá.
   * Tự động trả quyền cuộn dọc lại cho trang khi đã chạm biên trái hoặc biên phải.
   */
  onReviewsWheel(event: WheelEvent, container: HTMLElement): void {
    if (container.scrollWidth <= container.clientWidth) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

    const atStart = container.scrollLeft <= 1;
    const atEnd = container.scrollLeft + container.clientWidth >= container.scrollWidth - 1;

    if ((event.deltaY > 0 && !atEnd) || (event.deltaY < 0 && !atStart)) {
      event.preventDefault();
      container.scrollLeft += event.deltaY;
    }
  }

  /** Nút mũi tên cuộn ngang nhanh từng thẻ đánh giá */
  scrollReviews(container: HTMLElement, direction: -1 | 1): void {
    const step = Math.max(320, Math.round(container.clientWidth * 0.72));
    container.scrollBy({
      left: direction * step,
      behavior: 'smooth',
    });
  }

  onSubscribeVoucher(): void {
    if (this.emailInput().trim()) {
      this.isVoucherSubscribed.set(true);
    }
  }
}
