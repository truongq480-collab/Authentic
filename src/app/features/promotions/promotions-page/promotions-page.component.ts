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
  MOCK_PROMO_CATEGORIES,
  MOCK_PROMO_VOUCHERS,
  MOCK_PROMO_DEALS,
  MOCK_REWARD_TIERS,
  MOCK_PROMO_FAQS,
  MOCK_PROMO_RULES,
} from '../../../mock-data/promotions.mock';
import { CartService } from '../../../core/services/cart.service';
import { MOCK_PERFUMES } from '../../../mock-data/perfumes.mock';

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
  readonly categories = signal(MOCK_PROMO_CATEGORIES);
  readonly vouchers = signal<PromoVoucher[]>(MOCK_PROMO_VOUCHERS);
  readonly deals = signal(MOCK_PROMO_DEALS);
  readonly tiers = signal(MOCK_REWARD_TIERS);
  readonly faqs = signal(MOCK_PROMO_FAQS);
  readonly rules = signal(MOCK_PROMO_RULES);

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
      v.discountType === 'percentage'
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
        v.name ||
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
      ) ||
      MOCK_PERFUMES.find(
        (p) =>
          p.name.toLowerCase().includes(deal.name.toLowerCase().slice(0, 8)) ||
          p.brand.toLowerCase().includes(deal.brand.toLowerCase())
      ) ||
      liveProducts[0] ||
      MOCK_PERFUMES[0];

    const decantVariant =
      matchedPerfume.variants.find((v) => v.volumeMl === 10) || matchedPerfume.variants[0];

    this.cartService.addItem(matchedPerfume, decantVariant, 1);
    this.showToast(`Đã thêm "${deal.name}" vào giỏ hàng ưu đãi!`);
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
