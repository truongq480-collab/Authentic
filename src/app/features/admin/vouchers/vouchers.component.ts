/**
 * @file vouchers.component.ts
 * @description Quản lý Chiến Dịch Khuyến Mãi & Mã Giảm Giá Salon (Admin Vouchers & Promotions).
 */

import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

export interface AdminVoucher {
  code: string;
  name: string;
  type: 'fixed' | 'percent' | 'freeship';
  value: number;
  minOrderValue: number;
  startDate: string;
  endDate: string;
  totalLimit: number;
  usedCount: number;
  status: 'active' | 'scheduled' | 'expired';
}

@Component({
  selector: 'app-admin-vouchers',
  imports: [CommonModule, FormsModule, CurrencyVndPipe],
  templateUrl: './vouchers.component.html',
  styleUrl: './vouchers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VouchersComponent {
  readonly toastMessage = signal<string | null>(null);

  readonly vouchers = signal<AdminVoucher[]>([
    {
      code: 'ELIXIR200',
      name: 'Ưu đãi nước hoa chiết 10ml',
      type: 'fixed',
      value: 200000,
      minOrderValue: 1500000,
      startDate: '01/01/2025',
      endDate: '30/11/2025',
      totalLimit: 500,
      usedCount: 238,
      status: 'active',
    },
    {
      code: 'FREESHIPVIP',
      name: 'Miễn phí vận chuyển bảo ôn 20°C',
      type: 'freeship',
      value: 0,
      minOrderValue: 0,
      startDate: '01/01/2024',
      endDate: 'Không giới hạn',
      totalLimit: 10000,
      usedCount: 1840,
      status: 'active',
    },
    {
      code: 'DISCOVERY15',
      name: 'Giảm 15% Combo 3 Ống Chiết',
      type: 'percent',
      value: 15,
      minOrderValue: 1200000,
      startDate: '01/03/2025',
      endDate: '15/12/2025',
      totalLimit: 300,
      usedCount: 94,
      status: 'active',
    },
    {
      code: 'BIRTHDAYVIP',
      name: 'Đặc quyền sinh nhật Thượng Khách',
      type: 'fixed',
      value: 500000,
      minOrderValue: 2000000,
      startDate: '01/01/2025',
      endDate: '31/12/2025',
      totalLimit: 1000,
      usedCount: 142,
      status: 'active',
    },
  ]);

  toggleVoucherStatus(v: AdminVoucher): void {
    const next = v.status === 'active' ? 'expired' : 'active';
    this.vouchers.update(list =>
      list.map(item => item.code === v.code ? { ...item, status: next } : item)
    );
    this.showToast(`Đã chuyển trạng thái mã ${v.code} sang: ${next === 'active' ? 'Đang kích hoạt' : 'Tạm dừng'}`);
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3000);
  }
}
