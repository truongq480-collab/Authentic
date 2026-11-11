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
import { PromoCategory, PromoProductDeal, PromoVoucher } from '../models/promotion.model';
import {
  PROMO_CATEGORIES,
  PROMO_DEALS,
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
  readonly categories = signal(PROMO_CATEGORIES);
  readonly vouchers = signal<PromoVoucher[]>([]);
  // Danh sách deal nạp động từ ApiService / MongoDB (Bảng 2.1 & 2.5 ERD)
  readonly deals = computed<PromoProductDeal[]>(() => {
    const prods = this.apiService.products();
    if (!prods || prods.length === 0) return [];

    return prods.slice(0, 6).map((p) => {
      const decantVar = p.variants?.find((v) => v.isDecant && v.volumeMl === 10) || p.variants?.[0];
      const regularPrice = decantVar?.price || 500000;
      const salePrice = Math.round(regularPrice * 0.85);

      const top = (p.scentNotes?.top || []).slice(0, 2).join(', ');
      const heart = (p.scentNotes?.middle || []).slice(0, 2).join(', ');
      const notes = [top, heart].filter(Boolean).join(' · ') || 'Nốt hương Niche độc bản';

      return {
        id: p.id,
        brand: p.brand,
        name: p.name,
        spec: decantVar ? `Ống Chiết ${decantVar.volumeMl}ml Vô Trùng` : 'Chai Chiết Chuẩn',
        notes,
        originalPrice: regularPrice,
        salePrice,
        discountPercent: 15,
        badgeText: 'Ưu Đãi Atelier',
        badgeType: 'bestseller' as const,
        giftBannerText: 'Tặng kèm 01 Vial 2ml tự chọn',
        imageUrl: p.thumbnail || p.images?.[0] || '',
        category: 'decant' as const,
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
   * Add a promo deal to cart
   */
  onSelectDeal(deal: PromoProductDeal): void {
    const liveProducts = this.apiService.products();
    const matchedPerfume =
      liveProducts.find(
        (p) =>
          p.name.toLowerCase().includes(deal.name.toLowerCase().slice(0, 8)) ||
          p.brand.toLowerCase().includes(deal.brand.toLowerCase())
      ) || liveProducts[0];

    if (!matchedPerfume) return;

    const decantVariant =
      matchedPerfume.variants.find((v) => v.volumeMl === 10) || matchedPerfume.variants[0];

    if (decantVariant) {
      this.cartService.addItem(matchedPerfume, decantVariant, 1);
      this.showToast(`Đã thêm "${deal.name}" vào giỏ hàng ưu đãi!`);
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
   * Realtime countdown timer tick
   */
  private startCountdownTimer(): void {
    let totalSeconds = 2 * 86400 + 14 * 3600 + 35 * 60 + 40;

    const timer = setInterval(() => {
      if (totalSeconds > 0) {
        totalSeconds--;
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
      }
    }, 1000);

    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      if (this.toastTimeout) {
        clearTimeout(this.toastTimeout);
      }
    });
  }
}
