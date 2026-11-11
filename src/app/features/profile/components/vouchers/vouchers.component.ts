/**
 * @file vouchers.component.ts
 * @description Quản lý Đặc Quyền Hội Viên & Ví Voucher Ưu Đãi của Thượng Khách VIP (Privileges & Vouchers).
 * Bao gồm Digital VIP Pass hoàng gia, tiến trình thăng hạng Platinum, 4 đặc quyền kích hoạt tự động,
 * và danh mục voucher có lọc theo trạng thái (Còn hiệu lực, Đã dùng, Hết hạn).
 */

import { Component, ChangeDetectionStrategy, signal, computed, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { take } from 'rxjs';
import { AuthService } from '../../../../core/services/auth.service';
import { ApiService } from '../../../../core/services/api.service';

export type VoucherFilterTab = 'valid' | 'used' | 'expired';

export interface LuxuryVoucher {
  code: string;
  title: string;
  typeBadge: string;
  badgeTone: 'primary' | 'tertiary' | 'neutral' | 'error';
  discountAmount: string;
  description: string;
  expiryText: string;
  isPerpetual?: boolean;
  status: 'valid' | 'used' | 'expired';
  usedDate?: string;
  actionUrl?: string;
}

export interface VipPrivilege {
  icon: string;
  title: string;
  description: string;
  badge: string;
}

@Component({
  selector: 'app-profile-vouchers',
  imports: [CommonModule, RouterLink],
  templateUrl: './vouchers.component.html',
  styleUrl: './vouchers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VouchersComponent {
  private readonly authService = inject(AuthService);

  // Output for toast notifications
  readonly toastNotify = output<string>();

  // Active filter tab
  readonly activeFilterTab = signal<VoucherFilterTab>('valid');

  // Digital Pass Data
  get passInfo() {
    const user = this.authService.currentUser();
    const currentPoints = user?.points ?? 0;
    return {
      memberName: (user?.name || 'THƯỢNG KHÁCH VIP').toUpperCase(),
      tierName: (user?.tierLabel || 'VIP MEMBER').toUpperCase(),
      cardCode: `CARD #${user?.id ? user.id.slice(-4).toUpperCase() : '8829'}`,
      expiryDate: '12/2026',
      currentPoints,
      targetPoints: 5000,
      pointsRemaining: Math.max(0, 5000 - currentPoints),
      convertedValueVnd: currentPoints * 50,
    };
  }

  // 4 Active VIP Gold Privileges
  readonly privileges: VipPrivilege[] = [
    {
      icon: 'percent',
      title: 'Chiết khấu 5% Đặc Quyền',
      description: 'Tự động trừ 5% vào tổng hóa đơn cho toàn bộ sản phẩm nước hoa chiết 10ml và flacon fullbox nguyên bản.',
      badge: 'Áp dụng tự động',
    },
    {
      icon: 'electric_bolt',
      title: 'Hỏa Tốc 2H Xe Lạnh',
      description: 'Miễn phí vận chuyển bảo ôn nhiệt độ 20°C nội thành TP.HCM và Hà Nội, đảm bảo phân tử hương tinh khiết nhất.',
      badge: 'Không giới hạn đơn',
    },
    {
      icon: 'liquor',
      title: '02 Mẫu Thử Niche 2ml',
      description: 'Được tự chọn 02 ống sample 2ml của các nhà hương độc bản (Roja, Xerjoff, BDK) cho đơn hàng từ 1.000.000₫.',
      badge: 'Tặng kèm mỗi đơn',
    },
    {
      icon: 'local_activity',
      title: 'Private Scent Session',
      description: 'Thư mời độc bản tham dự buổi thử hương kín cùng Sommelier quốc tế khi ra mắt các mẻ Extrait hoàng gia.',
      badge: 'Ưu tiên xếp chỗ',
    },
  ];

  private readonly apiService = inject(ApiService);

  // Danh mục Voucher nạp động từ ApiService / MongoDB (Bảng 3.2 ERD)
  readonly vouchers = signal<LuxuryVoucher[]>([]);

  constructor() {
    this.apiService
      .fetchVouchers()
      .pipe(take(1))
      .subscribe((dbVouchers) => {
        if (dbVouchers && dbVouchers.length > 0) {
          const mapped: LuxuryVoucher[] = dbVouchers.map((v) => {
            const isExpired = v.endDate ? new Date(v.endDate).getTime() < Date.now() : false;
            return {
              code: v.code,
              title: v.title || (v.discountType === 'PERCENTAGE' ? `Giảm ${v.discountValue}%` : `Giảm ${v.discountValue.toLocaleString('vi-VN')}₫`),
              typeBadge: v.isDecantOffset ? 'Khấu trừ chiết' : 'Ưu đãi Haute Parfumerie',
              badgeTone: isExpired ? 'error' : 'primary',
              discountAmount: v.discountType === 'PERCENTAGE' ? `${v.discountValue}%` : `${v.discountValue.toLocaleString('vi-VN')}₫`,
              description: v.description || `Áp dụng cho đơn hàng từ ${v.minOrderValue.toLocaleString('vi-VN')}₫.`,
              expiryText: v.endDate ? `Hạn: ${new Date(v.endDate).toLocaleDateString('vi-VN')}` : 'Vô thời hạn',
              status: isExpired ? 'expired' : (v.isActive ? 'valid' : 'expired'),
              actionUrl: '/products',
            };
          });
          this.vouchers.set(mapped);
        } else {
          this.vouchers.set([]);
        }
      });
  }

  // Counts per tab
  readonly validCount = computed(() => this.vouchers().filter(v => v.status === 'valid').length);
  readonly usedCount = computed(() => this.vouchers().filter(v => v.status === 'used').length);
  readonly expiredCount = computed(() => this.vouchers().filter(v => v.status === 'expired').length);

  // Filtered vouchers according to active tab
  readonly filteredVouchers = computed(() => {
    return this.vouchers().filter(v => v.status === this.activeFilterTab());
  });

  /**
   * Chuyển tab lọc voucher
   */
  setFilterTab(tab: VoucherFilterTab): void {
    this.activeFilterTab.set(tab);
  }

  /**
   * Sao chép mã voucher vào clipboard
   */
  copyVoucherCode(code: string): void {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => {
        this.toastNotify.emit(`Đã sao chép mã ưu đãi "${code}" vào clipboard!`);
      });
    } else {
      this.toastNotify.emit(`Mã ưu đãi: ${code}`);
    }
  }
}
