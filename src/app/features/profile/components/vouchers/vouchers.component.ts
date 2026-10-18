/**
 * @file vouchers.component.ts
 * @description Component hiển thị các mã ưu đãi & Voucher độc quyền của Thượng Khách VIP.
 */

import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { VoucherItem } from '../../profile.types';

@Component({
  selector: 'app-profile-vouchers',
  imports: [CommonModule, RouterLink],
  templateUrl: './vouchers.component.html',
  styleUrl: './vouchers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VouchersComponent {
  readonly vouchers = input<VoucherItem[]>([
    {
      code: 'PRIVE200K',
      discountLabel: '-200.000₫',
      typeLabel: 'Voucher Chào Mừng',
      description: 'Áp dụng cho mọi đơn từ 1.000.000₫',
      isGold: false,
    },
    {
      code: 'BIRTHDAY500K',
      discountLabel: '-500.000₫',
      typeLabel: 'Đặc Quyền Sinh Nhật',
      description: 'Áp dụng trong tháng sinh nhật của bạn',
      isGold: true,
    },
    {
      code: 'NICHE50K',
      discountLabel: '-50.000₫',
      typeLabel: 'Trải Nghiệm Decant',
      description: 'Áp dụng cho đơn hàng chiết 10ml',
      isGold: false,
    },
    {
      code: 'FREESHIP20C',
      discountLabel: 'FREE',
      typeLabel: 'Bảo Ôn Hỏa Tốc',
      description: 'Miễn phí xe lạnh bảo ôn 20°C cho đơn từ 2.000.000₫',
      isGold: true,
    },
  ]);
}
