/**
 * @file dashboard.component.ts
 * @description Tổng quan Hoạt Động & Sức Khỏe Cửa Hàng (Admin Atelier Dashboard).
 * Hiển thị KPI doanh thu, đơn hàng decant, cảnh báo tồn kho flacon <15ml,
 * biểu đồ doanh thu theo tuần, tỷ trọng danh mục và bảng Best Sellers.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';

export type TimeRangeFilter = 'today' | '7days' | 'month' | 'custom';

export interface FlaconAlert {
  id: string;
  name: string;
  brand: string;
  sku: string;
  batch: string;
  originalVolume: string;
  remainingMl: number;
  percentRemaining: number;
  urgency: 'critical' | 'very_critical' | 'warning';
  urgencyLabel: string;
  note: string;
}

export interface BestSellerItem {
  id: string;
  name: string;
  brand: string;
  image: string;
  imageAlt: string;
  decantedMl: number;
  decantedOrders: number;
  fullboxSold: number;
  revenue: number;
  stockStatus: string;
  stockStatusTone: 'error' | 'warning' | 'normal';
}

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink, CurrencyVndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  // Time range filter
  readonly activeTimeRange = signal<TimeRangeFilter>('month');

  // Success toast
  readonly actionToast = signal<string | null>(null);

  // Flacon critical inventory alerts (<15ml)
  readonly flaconAlerts = signal<FlaconAlert[]>([
    {
      id: 'cr-avn',
      name: 'Creed Aventus',
      brand: 'Creed Fragrances',
      sku: 'CRD-AVN-24',
      batch: 'Batch 2024 • Flacon 100ml',
      originalVolume: '100ml',
      remainingMl: 8,
      percentRemaining: 8,
      urgency: 'very_critical',
      urgencyLabel: 'Rất Nguy Cấp',
      note: 'Chỉ đủ chiết 4 ống 2ml hoặc 1 ống 5ml',
    },
    {
      id: 'mfk-br540',
      name: 'MFK Baccarat 540',
      brand: 'Maison Francis Kurkdjian',
      sku: 'MFK-BR540-EX',
      batch: 'Extrait de Parfum • Flacon Mẹ 250ml',
      originalVolume: '250ml',
      remainingMl: 12,
      percentRemaining: 4.8,
      urgency: 'critical',
      urgencyLabel: 'Nguy Cấp',
      note: 'Đang có 2 khách đặt decant 10ml chờ xác nhận',
    },
    {
      id: 'llb-san33',
      name: 'Le Labo Santal 33',
      brand: 'Le Labo Fragrances',
      sku: 'LLB-SAN-33',
      batch: 'Eau de Parfum • Chai Gốc 100ml',
      originalVolume: '100ml',
      remainingMl: 14,
      percentRemaining: 14,
      urgency: 'warning',
      urgencyLabel: 'Sắp Cạn',
      note: 'Đủ 1 ống 10ml + 2 vial mẫu test 2ml',
    },
    {
      id: 'kln-ang',
      name: "Kilian Angels' Share",
      brand: 'Kilian Paris',
      sku: 'KLN-ANG-SHR',
      batch: 'The Liquors • Chai Gốc 50ml',
      originalVolume: '50ml',
      remainingMl: 6,
      percentRemaining: 12,
      urgency: 'very_critical',
      urgencyLabel: 'Rất Nguy Cấp',
      note: 'Không đủ ống 10ml, chỉ chiết được 5ml',
    },
  ]);

  // Best Sellers Ranking
  readonly bestSellers = signal<BestSellerItem[]>([
    {
      id: 'bs-1',
      name: 'Baccarat Rouge 540 Extrait',
      brand: 'Maison Francis Kurkdjian',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDYEa1Iw0RElNp2ZlzrnhWy5yClQI1e-4UWhCX14iaT-RrtvZRfKXB3o5Jk22UrsYMxdJAso-Q-94Y8GOUg2juacTScyWnT7wLQdDHwe0ItskE7OhC7kQUABQrX5EUgtl1svHHC0SFq-KzZ4In7TY5TCM6OiFqoWA0qj5pdMZ6lEslElpHz4IHDR9o3tTaVZ5Rb4603i_WzJ0knAZmvv-NPT2YXnIYb2fO0oCNZcxDiWfMZfwQ-S9dq1Q',
      imageAlt: 'Baccarat Rouge 540 Extrait',
      decantedMl: 340,
      decantedOrders: 48,
      fullboxSold: 3,
      revenue: 36400000,
      stockStatus: 'Cận tồn (12ml)',
      stockStatusTone: 'error',
    },
    {
      id: 'bs-2',
      name: 'Santal 33 Eau de Parfum',
      brand: 'Le Labo',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDMcD_OIYAKxaTIOpaadKfVh04G-GEeiu1Qo3RtgL3rIDO0Z_OsvFzGyS9l4V2rSdFrCJGnDERNmHe8qDn3bb8l4C64hS7j1UvOO42m625dl5MCyUsvUKJmLJ89vrBFJAetmPdRkmbqph012lXlRU7vZ1VNo-NYUTukaaiKh9MOO5otzpyXOOrTlX7xzm81Q8eeBGyptfh5EsrOGYrLkLpeMQoZ0yK82DaMDDNzisQ8icDXbJGKSty0Aw',
      imageAlt: 'Santal 33 Eau de Parfum',
      decantedMl: 280,
      decantedOrders: 39,
      fullboxSold: 5,
      revenue: 28950000,
      stockStatus: 'Sắp cạn (14ml)',
      stockStatusTone: 'warning',
    },
    {
      id: 'bs-3',
      name: 'Aventus Batch 2024',
      brand: 'Creed Fragrances',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBNfbZxsU1YucxoKhE_EpJ4Nz-rLznbxyREFD3qrCdY0Ks8c63w7h3RhrKxP8JKo01WBU71V1fokpTh7DYjXoKmIZ2vzRS46RmNHhIDJWBfQ8Mx7_jEVYtZ-yUjNq2xA_2R0ryIei9yFpggf9A1ZVbg29pO6Xv-H8c91-ww8DtTFioxPgJFJdiqyzR9t3oRhlXtWIwqiasZeIa-wT1heRKO6pVHtGDc4ZgZxxi2s8O8hFb5JfI7jUbJgA',
      imageAlt: 'Aventus Creed',
      decantedMl: 220,
      decantedOrders: 27,
      fullboxSold: 2,
      revenue: 24100000,
      stockStatus: 'Nguy cấp (8ml)',
      stockStatusTone: 'error',
    },
    {
      id: 'bs-4',
      name: "Angels' Share",
      brand: 'Kilian Paris',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB68ULd_Apd3-5U873JcrqDity07omHIamXvdk2GNmjf73QVCnpPETmCdMnVIUaeaZv8JE4gEIIUmAYYPySCtgyhCE2k3pAz-Xp_nFn2mJsjs0B458qqF_AFWp1aHR1ZDXYmsgpFk7aROr9agOo_3EssNBCDgPH9B9RMP9JnS029X44QBbH_KL__H0vAV4tP1ssT8AfuUEDKKRNk1VtmbmORylanx3J1b2Ui3xsuKmjeSDgMFqwUxrLUw',
      imageAlt: "Angels Share Kilian",
      decantedMl: 190,
      decantedOrders: 32,
      fullboxSold: 4,
      revenue: 19800000,
      stockStatus: 'Nguy cấp (6ml)',
      stockStatusTone: 'error',
    },
    {
      id: 'bs-5',
      name: 'Gris Charnel Extrait',
      brand: 'BDK Parfums',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBrBvBnPSNegs2HsOQOnt_vThPdmp69EyvHhRn-w9UJGerWcncQu7vKLzCdzWbaBFNc4SMtM-jbSb4EsAq349BtwYLk2f1XvbCcLCzP30rhpEtcGXiUgiFstfDPI8u4oF3gR09o7xrstBQjRftQsjvHkjoHJRZWuG4n7v-f1YummatDk1S0gwFO6vFu6W_Sga-HMJFtS-Zd0ZaCEBpLdAoltXjLHj-x-mk7dGP8uQhA_exYUiEXHqpxRA',
      imageAlt: 'Gris Charnel Extrait',
      decantedMl: 160,
      decantedOrders: 22,
      fullboxSold: 1,
      revenue: 14650000,
      stockStatus: 'Ổn định (65ml)',
      stockStatusTone: 'normal',
    },
  ]);

  /**
   * Chuyển đổi bộ lọc thời gian
   */
  setTimeRange(range: TimeRangeFilter): void {
    this.activeTimeRange.set(range);
  }

  /**
   * Tạm ẩn tùy chọn chiết 10ml khi chai gốc cận đáy
   */
  hideDecantOption(alert: FlaconAlert): void {
    this.actionToast.set(`Đã tạm ẩn tùy chọn chiết 10ml cho mùi hương ${alert.name} trên Website & POS.`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }

  /**
   * Khởi tạo phiếu nhập Flacon mới
   */
  createRestockOrder(alert: FlaconAlert): void {
    this.actionToast.set(`Đã khởi tạo phiếu yêu cầu nhập kho Flacon mới cho ${alert.name}.`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }

  /**
   * Xác nhận hoàn tất chiết nhanh tại feed
   */
  confirmQuickDecant(taskName: string): void {
    this.actionToast.set(`Đã xác nhận hoàn tất thao tác chiết: ${taskName}`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }

  /**
   * Xuất báo cáo hoạt động kinh doanh định dạng CSV (UTF-8 BOM)
   */
  exportReport(): void {
    const rangeLabel = this.activeTimeRange() === 'today' ? 'Hôm nay' :
                       this.activeTimeRange() === '7days' ? '7 ngày qua' :
                       this.activeTimeRange() === 'month' ? 'Tháng này' : 'Tùy chỉnh';

    const csvRows: string[] = [];
    csvRows.push(`"BÁO CÁO HOẠT ĐỘNG KINH DOANH - AUTHENTIC HAUTE PARFUMERIE"`);
    csvRows.push(`"Kỳ báo cáo: ${rangeLabel}"`);
    csvRows.push(`"Thời gian xuất: ${new Date().toLocaleString('vi-VN')}"`);
    csvRows.push('');

    // Phần 1: Top Best Sellers
    csvRows.push(`"DANH SÁCH SẢN PHẨM BÁN CHẠY NHẤT"`);
    csvRows.push(`"Mã","Tên Mùi Hương","Nhà Hương","Đã Chiết (ml)","Số Đơn Chiết","Fullbox Đã Bán","Doanh Thu (VNĐ)","Trạng Thái Kho"`);
    for (const item of this.bestSellers()) {
      csvRows.push(`"${item.id}","${item.name}","${item.brand}","${item.decantedMl}","${item.decantedOrders}","${item.fullboxSold}","${item.revenue}","${item.stockStatus}"`);
    }
    csvRows.push('');

    // Phần 2: Flacon Alerts
    csvRows.push(`"DANH SÁCH FLACON CẬN ĐÁY CẦN BÙ KHO (<15ML)"`);
    csvRows.push(`"Mã","Tên Flacon","Nhà Hương","SKU","Lô Batch","Dung Tích Còn (ml)","Tỷ Lệ (%)","Mức Cảnh Báo","Ghi Chú"`);
    for (const alert of this.flaconAlerts()) {
      csvRows.push(`"${alert.id}","${alert.name}","${alert.brand}","${alert.sku}","${alert.batch}","${alert.remainingMl}","${alert.percentRemaining}%","${alert.urgencyLabel}","${alert.note}"`);
    }

    const csvContent = '\uFEFF' + csvRows.join('\r\n');
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `bao-cao-kinh-doanh-${this.activeTimeRange()}-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    this.actionToast.set(`Đã xuất file báo cáo kinh doanh (${rangeLabel}) thành công!`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }

  /**
   * Gửi lệnh in tem nhãn mã vạch chiết rót cho đơn hàng
   */
  printLabels(taskName: string = 'Đơn #LX-9428'): void {
    this.actionToast.set(`Đang kết nối máy in tem mã vạch... Đã in nhãn ống chiết cho ${taskName}!`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }
}
