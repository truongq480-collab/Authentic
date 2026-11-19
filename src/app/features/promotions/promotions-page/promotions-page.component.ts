import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  DestroyRef,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { Voucher } from '../../../core/models/voucher.model';
import {
  PromoCategory,
  PromoCategoryOption,
  PromoProductDeal,
  PromoVoucher,
} from '../models/promotion.model';
import {
  PROMO_CATEGORIES,
  PROMO_REWARD_TIERS,
  PROMO_FAQS,
  PROMO_RULES,
} from '../constants/promotions.constant';

@Component({
  selector: 'app-promotions-page',
  imports: [CommonModule, RouterLink, CurrencyVndPipe],
  templateUrl: './promotions-page.component.html',
  styleUrl: './promotions-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromotionsPageComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);

  // Master Data Signals
  readonly vouchers = signal<PromoVoucher[]>([]);

  /**
   * Danh sách deal nạp động từ ApiService / MongoDB (Bảng 2.3 product & Bảng 2.5 volume.sale_price).
   * - Nếu Admin đã cấu hình `salePrice` (0 < salePrice < price) cho bất kỳ biến thể nào trong `/admin/products`,
   *   trang Khuyến mãi sẽ hiển thị chính xác danh sách các biến thể và mức giá khuyến mãi do Admin chỉ định.
   * - Nếu chưa có biến thể nào được gán `salePrice`, hệ thống hiển thị danh mục ưu đãi mặc định theo 4 nhóm tab.
   */
  readonly deals = computed<PromoProductDeal[]>(() => {
    const prods = this.apiService.products().filter((p) => p.isActive);
    if (!prods || prods.length === 0) return [];

    // 1. Quét các biến thể đã được Admin cấu hình trực tiếp `salePrice` (ERD Bảng 2.5: volume.sale_price)
    const adminConfiguredDeals: PromoProductDeal[] = [];
    for (const p of prods) {
      const top = (p.scentNotes?.top || []).slice(0, 2).join(', ');
      const heart = (p.scentNotes?.middle || []).slice(0, 2).join(', ');
      const notes = [top, heart].filter(Boolean).join(' · ') || 'Nốt hương Niche độc bản';
      const imageUrl = p.thumbnail || p.images?.[0] || '';

      for (const v of p.variants || []) {
        if (typeof v.salePrice === 'number' && v.salePrice > 0 && v.salePrice < v.price) {
          const discountPercent = Math.max(
            1,
            Math.round(((v.price - v.salePrice) / v.price) * 100)
          );
          const category: PromoCategory =
            !v.isDecant || v.volumeMl >= 50
              ? 'coffret'
              : v.volumeMl >= 20
                ? 'combo'
                : v.volumeMl <= 5
                  ? 'gifts'
                  : 'decant';

          adminConfiguredDeals.push({
            id: `${p.id}_${v.id}_sale`,
            productId: p.id,
            productSlug: p.slug,
            variantId: v.id,
            brand: p.brand,
            name: p.name,
            spec: v.label || (v.isDecant ? `Ống Chiết ${v.volumeMl}ml Vô Trùng` : `Fullbox ${v.volumeMl}ml`),
            notes,
            originalPrice: v.price,
            salePrice: v.salePrice,
            discountPercent,
            badgeText: !v.isDecant || v.volumeMl >= 50 ? 'Hộp Quà Sơn Mài' : 'Ưu Đãi Atelier',
            badgeType: !v.isDecant || v.volumeMl >= 50 ? 'giftset' : 'bestseller',
            giftBannerText:
              !v.isDecant || v.volumeMl >= 50
                ? 'Miễn phí hộp sơn mài & Khắc tên 24K'
                : 'Tặng kèm 01 Vial 2ml tự chọn',
            imageUrl,
            category,
          });
        }
      }
    }

    if (adminConfiguredDeals.length > 0) {
      return adminConfiguredDeals;
    }

    // 2. Fallback khi Admin chưa gán `salePrice` cho biến thể nào
    const result: PromoProductDeal[] = [];

    for (let index = 0; index < prods.length; index++) {
      const p = prods[index];
      const top = (p.scentNotes?.top || []).slice(0, 2).join(', ');
      const heart = (p.scentNotes?.middle || []).slice(0, 2).join(', ');
      const notes = [top, heart].filter(Boolean).join(' · ') || 'Nốt hương Niche độc bản';
      const imageUrl = p.thumbnail || p.images?.[0] || '';

      const decant10 =
        p.variants?.find((v) => v.isDecant && v.volumeMl === 10) ||
        p.variants?.find((v) => v.isDecant) ||
        p.variants?.[0];
      const decant20 = p.variants?.find((v) => v.isDecant && v.volumeMl === 20) || decant10;
      const fullboxVar =
        p.variants?.find((v) => !v.isDecant) || p.variants?.[p.variants.length - 1] || decant10;

      // 1. Nhóm Deal Chiết Giờ Vàng (-15%)
      if (decant10) {
        const regularPrice = decant10.price || 500000;
        const salePrice = Math.round((regularPrice * 0.85) / 1000) * 1000;
        result.push({
          id: `${p.id}_decant`,
          productId: p.id,
          productSlug: p.slug,
          variantId: decant10.id,
          brand: p.brand,
          name: p.name,
          spec: `Ống Chiết ${decant10.volumeMl}ml Vô Trùng`,
          notes,
          originalPrice: regularPrice,
          salePrice,
          discountPercent: 15,
          badgeText: 'Deal Chiết Giờ Vàng',
          badgeType: 'bestseller',
          giftBannerText: 'Tặng kèm 01 Vial 2ml tự chọn',
          imageUrl,
          category: 'decant',
        });
      }

      // 2. Nhóm Fullbox & Coffret Ưu Đãi (-10%) cho các dòng có Fullbox
      if (fullboxVar && (!fullboxVar.isDecant || p.fullboxPrice > 0) && index < 4) {
        const regularPrice = fullboxVar.price || p.fullboxPrice || 5500000;
        const salePrice = Math.round((regularPrice * 0.9) / 1000) * 1000;
        result.push({
          id: `${p.id}_coffret`,
          productId: p.id,
          productSlug: p.slug,
          variantId: fullboxVar.id,
          brand: p.brand,
          name: `${p.name} Coffret`,
          spec: `Fullbox Nguyên Seal ${fullboxVar.volumeMl}ml`,
          notes,
          originalPrice: regularPrice,
          salePrice,
          discountPercent: 10,
          badgeText: 'Hộp Quà Sơn Mài',
          badgeType: 'giftset',
          giftBannerText: 'Miễn phí hộp sơn mài & Khắc tên 24K',
          imageUrl,
          category: 'coffret',
        });
      }

      // 3. Nhóm Combo Trải Nghiệm (-20%) cho các dòng Bestseller / Đánh giá cao
      if (decant20 && (p.rating >= 4.9 || index % 2 === 0)) {
        const regularPrice = decant20.price || 900000;
        const salePrice = Math.round((regularPrice * 0.8) / 1000) * 1000;
        result.push({
          id: `${p.id}_combo`,
          productId: p.id,
          productSlug: p.slug,
          variantId: decant20.id,
          brand: p.brand,
          name: `${p.name} Travel Duo`,
          spec: `Travel Spray ${decant20.volumeMl}ml + Bao Da`,
          notes,
          originalPrice: regularPrice,
          salePrice,
          discountPercent: 20,
          badgeText: 'Combo Tiết Kiệm 20%',
          badgeType: 'hot',
          giftBannerText: 'Tặng kèm bao da du lịch khâu tay',
          imageUrl,
          category: 'combo',
        });
      }

      // 4. Nhóm Quà Tặng Đặc Quyền (-12%) cho các dòng Featured / Nổi bật
      if (decant10 && (p.isFeatured || p.reviewCount > 100 || index % 2 === 1)) {
        const regularPrice = decant10.price || 550000;
        const salePrice = Math.round((regularPrice * 0.88) / 1000) * 1000;
        result.push({
          id: `${p.id}_gifts`,
          productId: p.id,
          productSlug: p.slug,
          variantId: decant10.id,
          brand: p.brand,
          name: `${p.name} Gift Edition`,
          spec: `Bộ Quà Chiết ${decant10.volumeMl}ml + Thiệp Sáp Đỏ`,
          notes,
          originalPrice: regularPrice,
          salePrice,
          discountPercent: 12,
          badgeText: 'Đặc Quyền Quà Tặng',
          badgeType: 'bespoke',
          giftBannerText: 'Kèm túi nhung & Thiệp niêm phong sáp nến',
          imageUrl,
          category: 'gifts',
        });
      }
    }

    return result;
  });

  /**
   * Danh sách các Tab danh mục kèm số lượng deal thực tế từ MongoDB
   */
  readonly categories = computed<PromoCategoryOption[]>(() => {
    const allDeals = this.deals();
    return PROMO_CATEGORIES.map((cat) => {
      const count =
        cat.id === 'all'
          ? allDeals.length
          : allDeals.filter((d) => d.category === cat.id).length;
      return {
        id: cat.id,
        label: count > 0 ? `${cat.label} (${count})` : cat.label,
      };
    });
  });

  readonly tiers = signal(PROMO_REWARD_TIERS);
  readonly faqs = signal(PROMO_FAQS);
  readonly rules = signal(PROMO_RULES);

  // Filter & Interactive Signals
  readonly selectedFilter = signal<PromoCategory>('all');
  readonly activeFaqId = signal<number | null>(null);
  readonly isRulesModalOpen = signal<boolean>(false);

  // Toast Notification Signals
  readonly isToastVisible = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  // Realtime Countdown Signals
  readonly countdown = signal({
    days: '02',
    hours: '14',
    minutes: '35',
    seconds: '40',
  });

  // Derived Filtered Deals
  readonly filteredDeals = computed(() => {
    const filter = this.selectedFilter();
    const allDeals = this.deals();
    if (filter === 'all') {
      return allDeals;
    }
    return allDeals.filter((deal) => deal.category === filter);
  });

  ngOnInit(): void {
    this.startCountdownTimer();
    this.loadVouchersFromApi();
    this.apiService.fetchProducts().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  private loadVouchersFromApi(): void {
    this.apiService
      .fetchVouchers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((apiVouchers) => {
        if (apiVouchers && apiVouchers.length > 0) {
          const mapped: PromoVoucher[] = apiVouchers.map((v) => this.mapVoucherToPromo(v));
          this.vouchers.set(mapped);
        }
      });
  }

  private mapVoucherToPromo(v: Voucher): PromoVoucher {
    const discountDisplay =
      v.discountType === 'PERCENTAGE'
        ? `GIẢM ${v.discountValue}%`
        : `${v.discountValue.toLocaleString('vi-VN')}₫`;
    const usedPercentage =
      v.usageLimit && v.usageLimit > 0
        ? Math.min(100, Math.round((v.usedCount / v.usageLimit) * 100))
        : 35;
    const remainingText = v.usageLimit
      ? `Còn ${Math.max(0, v.usageLimit - v.usedCount)} lượt`
      : 'Không giới hạn';

    return {
      code: v.code,
      categoryTag: v.minOrderValue >= 2000000 ? 'VIP PRIVILÈGE' : 'ƯU ĐÃI NỔI BẬT',
      expiryDate: v.endDate ? new Date(v.endDate).toLocaleDateString('vi-VN') : 'Vĩnh viễn',
      discountDisplay,
      description:
        v.title ||
        v.description ||
        `Giảm ngay ${discountDisplay} cho đơn hàng từ ${v.minOrderValue.toLocaleString('vi-VN')}₫`,
      usedPercentage,
      remainingText,
      isVipOnly: v.minOrderValue >= 5000000,
    };
  }

  /**
   * Set category filter for deals grid
   */
  setFilter(filter: PromoCategory): void {
    this.selectedFilter.set(filter);
  }

  /**
   * Toggle accordion item for FAQ section
   */
  toggleFaq(id: number): void {
    this.activeFaqId.update((current) => (current === id ? null : id));
  }

  /**
   * Open rules and conditions modal
   */
  openRulesModal(): void {
    this.isRulesModalOpen.set(true);
  }

  /**
   * Close rules and conditions modal
   */
  closeRulesModal(): void {
    this.isRulesModalOpen.set(false);
  }

  /**
   * Copy voucher code to clipboard and show toast
   */
  copyVoucher(code: string): void {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(() => {
          this.showToast(`Đã sao chép mã ${code} vào bộ nhớ tạm!`);
        })
        .catch(() => {
          this.fallbackCopyText(code);
        });
    } else {
      this.fallbackCopyText(code);
    }
  }

  /**
   * Add a promo deal to cart with its exact discounted salePrice
   */
  onSelectDeal(deal: PromoProductDeal): void {
    const liveProducts = this.apiService.products();
    const matchedPerfume =
      liveProducts.find((p) => p.id === deal.productId) ||
      liveProducts.find(
        (p) =>
          p.name.toLowerCase().includes(deal.name.toLowerCase().slice(0, 8)) ||
          p.brand.toLowerCase().includes(deal.brand.toLowerCase())
      ) ||
      liveProducts[0];

    if (!matchedPerfume) return;

    const targetVariant =
      matchedPerfume.variants.find((v) => v.id === deal.variantId) ||
      matchedPerfume.variants.find((v) => v.volumeMl === 10) ||
      matchedPerfume.variants[0];

    if (targetVariant) {
      const discountedVariant = {
        ...targetVariant,
        price: deal.salePrice,
      };
      this.cartService.addItem(
        matchedPerfume,
        discountedVariant,
        1,
        `${deal.badgeText} (-${deal.discountPercent || 15}%)`
      );
      this.showToast(
        `Đã thêm "${deal.name}" (${deal.salePrice.toLocaleString('vi-VN')}₫) vào giỏ hàng!`
      );
    }
  }

  /**
   * Show notification toast
   */
  private showToast(message: string): void {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
    this.toastMessage.set(message);
    this.isToastVisible.set(true);

    this.toastTimeout = setTimeout(() => {
      this.isToastVisible.set(false);
    }, 3200);
  }

  /**
   * Fallback copy mechanism for legacy browsers
   */
  private fallbackCopyText(text: string): void {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      this.showToast(`Đã sao chép mã ${text} vào bộ nhớ tạm!`);
    } catch {
      this.showToast(`Mã ưu đãi: ${text}`);
    }
  }

  /**
   * Realtime countdown timer synchronized with wall-clock 72h Flash Sale window
   */
  private startCountdownTimer(): void {
    const cycleDurationSeconds = 3 * 86400; // Chu kỳ 72 giờ (3 ngày)
    const updateRemaining = () => {
      const nowSeconds = Math.floor(Date.now() / 1000);
      const totalSeconds = cycleDurationSeconds - (nowSeconds % cycleDurationSeconds);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      this.countdown.set({
        days: days < 10 ? `0${days}` : `${days}`,
        hours: hours < 10 ? `0${hours}` : `${hours}`,
        minutes: minutes < 10 ? `0${minutes}` : `${minutes}`,
        seconds: seconds < 10 ? `0${seconds}` : `${seconds}`,
      });
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);

    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      if (this.toastTimeout) {
        clearTimeout(this.toastTimeout);
      }
    });
  }
}
