/**
 * @file vouchers.component.ts
 * @description Quản lý Đặc Quyền Hội Viên & Ví Voucher Ưu Đãi của Thượng Khách VIP (Privileges & Vouchers).
 * Bao gồm Digital VIP Pass hoàng gia, tiến trình thăng hạng Platinum, 4 đặc quyền kích hoạt tự động,
 * và danh mục voucher có lọc theo trạng thái (Còn hiệu lực, Đã dùng, Hết hạn).
 */

import { Component, ChangeDetectionStrategy, signal, computed, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';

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

  // Full Voucher Catalog
  readonly vouchers = signal<LuxuryVoucher[]>([
    {
      code: 'ELIXIR200',
      title: 'Giảm 200.000₫',
      typeBadge: 'Ưu đãi nước hoa chiết',
      badgeTone: 'primary',
      discountAmount: '200.000₫',
      description: 'Áp dụng cho mọi đơn hàng nước hoa chiết cao cấp từ 1.500.000₫.',
      expiryText: 'Hạn: 30/11/2025',
      status: 'valid',
      actionUrl: '/products',
    },
    {
      code: 'FREESHIPVIP',
      title: 'Miễn Phí Vận Chuyển',
      typeBadge: 'Đặc quyền vận chuyển',
      badgeTone: 'tertiary',
      discountAmount: 'FREE',
      description: 'Hỏa tốc xe lạnh 2H nội thành hoặc chuyển phát nhanh bảo hiểm toàn quốc mọi mức hóa đơn.',
      expiryText: 'Vô thời hạn',
      isPerpetual: true,
      status: 'valid',
      actionUrl: '/products',
    },
    {
      code: 'DISCOVERY15',
      title: 'Giảm 15% Set Discovery',
      typeBadge: 'Discovery Set',
      badgeTone: 'primary',
      discountAmount: '15%',
      description: 'Ưu đãi áp dụng khi mua combo Set Discovery 3 ống chiết 10ml bất kỳ tự chọn trong bộ sưu tập.',
      expiryText: 'Hạn: 15/12/2025',
      status: 'valid',
      actionUrl: '/products',
    },
    {
      code: 'BIRTHDAYVIP',
      title: 'Quà Sinh Nhật VIP 10ml',
      typeBadge: 'Đặc quyền sinh nhật',
      badgeTone: 'tertiary',
      discountAmount: '950.000₫',
      description: 'Tặng 1 ống chiết 10ml nốt hương độc quyền Atelier trị giá đến 950.000₫ trong tháng sinh nhật của bạn.',
      expiryText: 'Hạn: 31/10/2025',
      status: 'valid',
      actionUrl: '/products',
    },
    // Used vouchers
    {
      code: 'WELCOME100K',
      title: 'Giảm 100.000₫',
      typeBadge: 'Mừng thành viên',
      badgeTone: 'neutral',
      discountAmount: '100.000₫',
      description: 'Áp dụng cho đơn hàng đầu tiên sau khi đăng ký tài khoản.',
      expiryText: 'Đã dùng vào 15/10/2023',
      status: 'used',
      usedDate: '15/10/2023',
    },
    {
      code: 'SAMPLE2ML',
      title: 'Tặng 1 Sample Roja 2ml',
      typeBadge: 'Quà tặng Atelier',
      badgeTone: 'neutral',
      discountAmount: 'Sample',
      description: 'Mẫu thử Roja Elysium Parfum Cologne 2ml chiết chân không.',
      expiryText: 'Đã dùng vào 05/01/2024',
      status: 'used',
      usedDate: '05/01/2024',
    },
    {
      code: 'NEWYEAR24',
      title: 'Giảm 150.000₫',
      typeBadge: 'Khởi đầu năm mới',
      badgeTone: 'neutral',
      discountAmount: '150.000₫',
      description: 'Mừng năm mới 2024 cho đơn hàng từ 1.200.000₫.',
      expiryText: 'Đã dùng vào 01/01/2024',
      status: 'used',
      usedDate: '01/01/2024',
    },
    {
      code: 'VALENTINE24',
      title: 'Giảm 10% Tom Ford',
      typeBadge: 'Mùa Tình Yêu',
      badgeTone: 'neutral',
      discountAmount: '10%',
      description: 'Ưu đãi cho bộ sưu tập hương ngọt Gourmand nhân dịp Lễ Tình Nhân.',
      expiryText: 'Đã dùng vào 14/02/2024',
      status: 'used',
      usedDate: '14/02/2024',
    },
    {
      code: 'SUMMERVIBES',
      title: 'Giảm 100.000₫ Mùa Hè',
      typeBadge: 'Hương Mùa Hè',
      badgeTone: 'neutral',
      discountAmount: '100.000₫',
      description: 'Ưu đãi nhóm hương Citrus & Biển khoáng đạt cho đơn từ 1.000.000₫.',
      expiryText: 'Đã dùng vào 29/03/2024',
      status: 'used',
      usedDate: '29/03/2024',
    },
    {
      code: 'AUTUMN24',
      title: 'Giảm 250.000₫ Thu Đông',
      typeBadge: 'Thu Đông 2024',
      badgeTone: 'neutral',
      discountAmount: '250.000₫',
      description: 'Ưu đãi dành riêng cho dòng hương Trầm Hương & Hổ Phách Extrait.',
      expiryText: 'Đã dùng vào 18/09/2024',
      status: 'used',
      usedDate: '18/09/2024',
    },
    // Expired vouchers
    {
      code: 'TET2024',
      title: 'Lì Xì Thượng Khách 300K',
      typeBadge: 'Xuân Giáp Thìn',
      badgeTone: 'error',
      discountAmount: '300.000₫',
      description: 'Mã lì xì đầu xuân áp dụng cho các đơn hàng Flacon nguyên bản.',
      expiryText: 'Hết hạn ngày 28/02/2024',
      status: 'expired',
    },
    {
      code: 'BLACKFRIDAY23',
      title: 'Giảm 20% Toàn Bộ Giỏ',
      typeBadge: 'Black Friday VIP',
      badgeTone: 'error',
      discountAmount: '20%',
      description: 'Đặc quyền siêu tiệc mùi hương Black Friday thường niên.',
      expiryText: 'Hết hạn ngày 30/11/2023',
      status: 'expired',
    },
  ]);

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
