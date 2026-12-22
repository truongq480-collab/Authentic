// [FLOW-05] Nội dung & Khuyến mãi — Trang Ưu đãi & Săn mã Voucher (/promotions)
import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  DestroyRef,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { Voucher } from '../../../core/models/voucher.model';
import { PromoVoucher } from '../models/promotion.model';
import { PROMO_FAQS, PROMO_RULES } from '../constants/promotions.constant';

/**
 * @component PromotionsPageComponent
 * @description Trang Khuyến Mãi & Kho Mã Ưu Đãi — hiển thị 100% mã giảm giá thật từ bảng `vouchers` (ERD Bảng 3.2).
 */
@Component({
  selector: 'app-promotions-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './promotions-page.component.html',
  styleUrl: './promotions-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromotionsPageComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly apiService = inject(ApiService);

  readonly vouchers = signal<PromoVoucher[]>([]);
  readonly faqs = signal(PROMO_FAQS);
  readonly rules = signal(PROMO_RULES);

  readonly activeFaqId = signal<number | null>(null);
  readonly isRulesModalOpen = signal<boolean>(false);

  readonly isToastVisible = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  private toastTimeout: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    this.loadVouchersFromApi();
    this.destroyRef.onDestroy(() => {
      if (this.toastTimeout) {
        clearTimeout(this.toastTimeout);
      }
    });
  }

  private loadVouchersFromApi(): void {
    this.apiService
      .fetchVouchers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((apiVouchers) => {
        if (Array.isArray(apiVouchers)) {
          const activeOnly = apiVouchers.filter((v) => v.isActive !== false);
          this.vouchers.set(activeOnly.map((v) => this.mapVoucherToPromo(v)));
        }
      });
  }

  private mapVoucherToPromo(v: Voucher): PromoVoucher {
    const isPercent = v.discountType === 'PERCENTAGE' || (v.discountType as string) === 'PERCENT';
    const discountDisplay = isPercent
      ? `GIẢM ${v.discountValue}%`
      : `${v.discountValue.toLocaleString('vi-VN')}₫`;
    const usedPercentage =
      v.usageLimit && v.usageLimit > 0
        ? Math.min(100, Math.round((v.usedCount / v.usageLimit) * 100))
        : 0;
    const remainingText = v.usageLimit
      ? `Còn ${Math.max(0, v.usageLimit - v.usedCount)} lượt`
      : 'Không giới hạn';

    return {
      code: v.code,
      categoryTag: v.minOrderValue >= 2000000 ? 'ĐƠN GIÁ TRỊ CAO' : 'MÃ ƯU ĐÃI',
      expiryDate: v.endDate ? new Date(v.endDate).toLocaleDateString('vi-VN') : 'Đang áp dụng',
      discountDisplay,
      description:
        v.description ||
        v.title ||
        `Giảm ngay ${discountDisplay} cho đơn hàng từ ${v.minOrderValue.toLocaleString('vi-VN')}₫`,
      usedPercentage,
      remainingText,
      isVipOnly: v.minOrderValue >= 3000000,
    };
  }

  toggleFaq(id: number): void {
    this.activeFaqId.update((current) => (current === id ? null : id));
  }

  openRulesModal(): void {
    this.isRulesModalOpen.set(true);
  }

  closeRulesModal(): void {
    this.isRulesModalOpen.set(false);
  }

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
}
