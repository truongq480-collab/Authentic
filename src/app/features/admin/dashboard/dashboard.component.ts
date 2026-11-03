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
export type RevenueChartMode = 'weekly' | 'yearly' | 'monthly';

export interface MonthlyRevenueData {
  month: string;
  monthNum: number;
  decantRevenue: number;
  fullboxRevenue: number;
  totalRevenue: number;
  ordersCount: number;
  growthYoY: string;
}

export interface DailyRevenueData {
  day: string;
  revenue: number;
  orders: number;
  aov: number;
}

export interface TopWishlistProduct {
  name: string;
  brand: string;
  image: string;
  favoriteCount: number;
  percentage: number;
  flaconStatus: string;
  flaconStatusTone: 'error' | 'warning' | 'normal';
}

export interface CustomerWishlistItem {
  productId: string;
  productName: string;
  brand: string;
  image: string;
  decantPrice10ml: number;
  fullboxPrice: number;
  addedDate: string;
}

export interface CustomerWishlistAccount {
  customerId: string;
  code: string;
  name: string;
  avatar: string;
  email: string;
  phone: string;
  tier: 'VIP Diamond' | 'Gold Member' | 'Silver Member' | 'Member';
  wishlistCount: number;
  wishlistItems: CustomerWishlistItem[];
}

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

export interface WeeklyRevenuePoint {
  weekLabel: string;
  decantRevenue: number;
  fullboxRevenue: number;
  decantHeightPercent: number;
  fullboxHeightPercent: number;
  isCurrent?: boolean;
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

  // Sparkline points for revenue (computed SVG path for silky smooth vector curve)
  readonly revenueHistory = signal<number[]>([42, 58, 36, 68, 52, 78, 64, 88, 72, 96]);

  readonly revenueSparklinePath = computed(() => {
    const data = this.revenueHistory();
    const width = 220;
    const height = 36;
    const padding = 4;
    const min = 30;
    const max = 100;
    const step = (width - padding * 2) / (data.length - 1);

    const points = data.map((val, idx) => {
      const x = padding + idx * step;
      const y = height - padding - ((val - min) / (max - min)) * (height - padding * 2);
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    if (points.length === 0) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cpX = Number(((p0.x + p1.x) / 2).toFixed(1));
      d += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  });

  readonly revenueSparklineArea = computed(() => {
    const linePath = this.revenueSparklinePath();
    if (!linePath) return '';
    const width = 220;
    const height = 40;
    return `${linePath} L ${width - 4} ${height} L 4 ${height} Z`;
  });

  // Dynamic order pipeline segments derived from live orders
  readonly pipelineStats = computed(() => {
    const orders = this.apiService.orders();
    const pendingDecant = orders.filter((o) => o.status === 'PENDING_DECANT' || o.status === 'DECANTING').length;
    const shipping = orders.filter((o) => o.status === 'SHIPPING' || o.status === 'DECANTED_COMPLETED').length;
    const completed = orders.filter((o) => o.status === 'COMPLETED').length;
    const total = pendingDecant + shipping + completed;

    return {
      pendingDecant,
      shipping,
      completed,
      pendingPercent: total > 0 ? Math.round((pendingDecant / total) * 100) : 0,
      shippingPercent: total > 0 ? Math.round((shipping / total) * 100) : 0,
      completedPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  // Revenue Chart Mode switch
  readonly revenueChartMode = signal<RevenueChartMode>('weekly');
  readonly showYearlyTable = signal<boolean>(false);

  // Dynamic weekly revenue comparison data (4 Weeks)
  readonly weeklyRevenue = signal<WeeklyRevenuePoint[]>([
    {
      weekLabel: 'Tuần 1',
      decantRevenue: 18200000,
      fullboxRevenue: 11500000,
      decantHeightPercent: 55,
      fullboxHeightPercent: 35,
    },
    {
      weekLabel: 'Tuần 2',
      decantRevenue: 23400000,
      fullboxRevenue: 13800000,
      decantHeightPercent: 70,
      fullboxHeightPercent: 42,
    },
    {
      weekLabel: 'Tuần 3',
      decantRevenue: 20800000,
      fullboxRevenue: 15200000,
      decantHeightPercent: 62,
      fullboxHeightPercent: 46,
    },
    {
      weekLabel: 'Tuần 4 (Hiện tại)',
      decantRevenue: 28650000,
      fullboxRevenue: 18000000,
      decantHeightPercent: 88,
      fullboxHeightPercent: 54,
      isCurrent: true,
    },
  ]);

  // 12-Month Yearly Revenue Data
  readonly yearlyRevenueData = signal<MonthlyRevenueData[]>([
    { month: 'Tháng 1', monthNum: 1, decantRevenue: 340000000, fullboxRevenue: 580000000, totalRevenue: 920000000, ordersCount: 380, growthYoY: '+15.2%' },
    { month: 'Tháng 2', monthNum: 2, decantRevenue: 410000000, fullboxRevenue: 640000000, totalRevenue: 1050000000, ordersCount: 412, growthYoY: '+18.5%' },
    { month: 'Tháng 3', monthNum: 3, decantRevenue: 365000000, fullboxRevenue: 590000000, totalRevenue: 955000000, ordersCount: 395, growthYoY: '+12.1%' },
    { month: 'Tháng 4', monthNum: 4, decantRevenue: 390000000, fullboxRevenue: 610000000, totalRevenue: 1000000000, ordersCount: 405, growthYoY: '+14.6%' },
    { month: 'Tháng 5', monthNum: 5, decantRevenue: 420000000, fullboxRevenue: 680000000, totalRevenue: 1100000000, ordersCount: 430, growthYoY: '+16.8%' },
    { month: 'Tháng 6', monthNum: 6, decantRevenue: 450000000, fullboxRevenue: 720000000, totalRevenue: 1170000000, ordersCount: 455, growthYoY: '+19.2%' },
    { month: 'Tháng 7', monthNum: 7, decantRevenue: 380000000, fullboxRevenue: 610000000, totalRevenue: 990000000, ordersCount: 390, growthYoY: '+11.4%' },
    { month: 'Tháng 8', monthNum: 8, decantRevenue: 415000000, fullboxRevenue: 670000000, totalRevenue: 1085000000, ordersCount: 425, growthYoY: '+15.7%' },
    { month: 'Tháng 9', monthNum: 9, decantRevenue: 440000000, fullboxRevenue: 710000000, totalRevenue: 1150000000, ordersCount: 445, growthYoY: '+17.9%' },
    { month: 'Tháng 10', monthNum: 10, decantRevenue: 490000000, fullboxRevenue: 795400000, totalRevenue: 1285400000, ordersCount: 480, growthYoY: '+21.4%' },
    { month: 'Tháng 11', monthNum: 11, decantRevenue: 460000000, fullboxRevenue: 745000000, totalRevenue: 1205000000, ordersCount: 460, growthYoY: '+18.0%' },
    { month: 'Tháng 12', monthNum: 12, decantRevenue: 520000000, fullboxRevenue: 850000000, totalRevenue: 1370000000, ordersCount: 520, growthYoY: '+24.5%' },
  ]);

  // 30-Day Daily Revenue Sample Data
  readonly monthlyDaysRevenue = signal<DailyRevenueData[]>([
    { day: '01/10', revenue: 42000000, orders: 16, aov: 2625000 },
    { day: '05/10', revenue: 58000000, orders: 22, aov: 2636000 },
    { day: '10/10', revenue: 65000000, orders: 24, aov: 2708000 },
    { day: '15/10', revenue: 48000000, orders: 19, aov: 2526000 },
    { day: '20/10', revenue: 76000000, orders: 28, aov: 2714000 },
    { day: '25/10', revenue: 52000000, orders: 20, aov: 2600000 },
    { day: '30/10', revenue: 84000000, orders: 31, aov: 2709000 },
  ]);

  // Total Year Revenue
  readonly totalYearRevenue = computed(() => {
    return this.yearlyRevenueData().reduce((acc, curr) => acc + curr.totalRevenue, 0);
  });

  readonly totalDecantYearRevenue = computed(() => {
    return this.yearlyRevenueData().reduce((acc, curr) => acc + curr.decantRevenue, 0);
  });

  readonly totalFullboxYearRevenue = computed(() => {
    return this.yearlyRevenueData().reduce((acc, curr) => acc + curr.fullboxRevenue, 0);
  });

  // Top Most Favorited Fragrances in Customer Wishlists
  readonly topWishlistProducts = signal<TopWishlistProduct[]>([
    {
      name: 'Baccarat Rouge 540 Extrait',
      brand: 'Maison Francis Kurkdjian',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDYEa1Iw0RElNp2ZlzrnhWy5yClQI1e-4UWhCX14iaT-RrtvZRfKXB3o5Jk22UrsYMxdJAso-Q-94Y8GOUg2juacTScyWnT7wLQdDHwe0ItskE7OhC7kQUABQrX5EUgtl1svHHC0SFq-KzZ4In7TY5TCM6OiFqoWA0qj5pdMZ6lEslElpHz4IHDR9o3tTaVZ5Rb4603i_WzJ0knAZmvv-NPT2YXnIYb2fO0oCNZcxDiWfMZfwQ-S9dq1Q',
      favoriteCount: 482,
      percentage: 92,
      flaconStatus: 'Chai mẹ còn 12ml (Cận đáy)',
      flaconStatusTone: 'error',
    },
    {
      name: 'Creed Aventus Batch 2024',
      brand: 'Creed Fragrances',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBNfbZxsU1YucxoKhE_EpJ4Nz-rLznbxyREFD3qrCdY0Ks8c63w7h3RhrKxP8JKo01WBU71V1fokpTh7DYjXoKmIZ2vzRS46RmNHhIDJWBfQ8Mx7_jEVYtZ-yUjNq2xA_2R0ryIei9yFpggf9A1ZVbg29pO6Xv-H8c91-ww8DtTFioxPgJFJdiqyzR9t3oRhlXtWIwqiasZeIa-wT1heRKO6pVHtGDc4ZgZxxi2s8O8hFb5JfI7jUbJgA',
      favoriteCount: 395,
      percentage: 78,
      flaconStatus: 'Chai mẹ còn 8ml (Rất nguy cấp)',
      flaconStatusTone: 'error',
    },
    {
      name: 'Santal 33 Eau de Parfum',
      brand: 'Le Labo Fragrances',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDMcD_OIYAKxaTIOpaadKfVh04G-GEeiu1Qo3RtgL3rIDO0Z_OsvFzGyS9l4V2rSdFrCJGnDERNmHe8qDn3bb8l4C64hS7j1UvOO42m625dl5MCyUsvUKJmLJ89vrBFJAetmPdRkmbqph012lXlRU7vZ1VNo-NYUTukaaiKh9MOO5otzpyXOOrTlX7xzm81Q8eeBGyptfh5EsrOGYrLkLpeMQoZ0yK82DaMDDNzisQ8icDXbJGKSty0Aw',
      favoriteCount: 310,
      percentage: 65,
      flaconStatus: 'Chai mẹ còn 14ml (Sắp cạn)',
      flaconStatusTone: 'warning',
    },
    {
      name: "Angels' Share by Kilian",
      brand: 'Kilian Paris',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB68ULd_Apd3-5U873JcrqDity07omHIamXvdk2GNmjf73QVCnpPETmCdMnVIUaeaZv8JE4gEIIUmAYYPySCtgyhCE2k3pAz-Xp_nFn2mJsjs0B458qqF_AFWp1aHR1ZDXYmsgpFk7aROr9agOo_3EssNBCDgPH9B9RMP9JnS029X44QBbH_KL__H0vAV4tP1ssT8AfuUEDKKRNk1VtmbmORylanx3J1b2Ui3xsuKmjeSDgMFqwUxrLUw',
      favoriteCount: 285,
      percentage: 58,
      flaconStatus: 'Chai mẹ còn 6ml (Rất nguy cấp)',
      flaconStatusTone: 'error',
    },
    {
      name: 'Gris Charnel Extrait',
      brand: 'BDK Parfums',
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBrBvBnPSNegs2HsOQOnt_vThPdmp69EyvHhRn-w9UJGerWcncQu7vKLzCdzWbaBFNc4SMtM-jbSb4EsAq349BtwYLk2f1XvbCcLCzP30rhpEtcGXiUgiFstfDPI8u4oF3gR09o7xrstBQjRftQsjvHkjoHJRZWuG4n7v-f1YummatDk1S0gwFO6vFu6W_Sga-HMJFtS-Zd0ZaCEBpLdAoltXjLHj-x-mk7dGP8uQhA_exYUiEXHqpxRA',
      favoriteCount: 210,
      percentage: 44,
      flaconStatus: 'Chai mẹ còn 65ml (Ổn định)',
      flaconStatusTone: 'normal',
    },
  ]);

  // Customer Wishlist summaries
  readonly customerWishlists = signal<CustomerWishlistAccount[]>([
    {
      customerId: 'CUST-8921',
      code: '#KH-8921',
      name: 'Nguyễn Hoàng Nam',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAazUNlPLLpr3bYtl8qf-Mpj0vI1FjYhHNtcYl0DOiTcobOyhrFPKLsumzYZ_XOs3oRfZxVOvkXhrTMyM4PEmV-lI8788DmYybkX86KyuAEGEr02fhkGttVusjsGrJdkif1qap2gTikoieVSWI87WyZcy-eDIK9PW4NpxCIJzovydnXIUwZ6Tsu2MY6dnIVvK9qWZiGNP8s2nIkuPDWYbEQcf7_UWzpOQmKk2BwZGXkTIsRhpHCC5jKmg',
      email: 'hoangnam.invest@corp.vn',
      phone: '0908 123 456',
      tier: 'VIP Diamond',
      wishlistCount: 6,
      wishlistItems: [
        {
          productId: 'PROD-01',
          productName: 'Baccarat Rouge 540 Extrait',
          brand: 'Maison Francis Kurkdjian',
          image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDYEa1Iw0RElNp2ZlzrnhWy5yClQI1e-4UWhCX14iaT-RrtvZRfKXB3o5Jk22UrsYMxdJAso-Q-94Y8GOUg2juacTScyWnT7wLQdDHwe0ItskE7OhC7kQUABQrX5EUgtl1svHHC0SFq-KzZ4In7TY5TCM6OiFqoWA0qj5pdMZ6lEslElpHz4IHDR9o3tTaVZ5Rb4603i_WzJ0knAZmvv-NPT2YXnIYb2fO0oCNZcxDiWfMZfwQ-S9dq1Q',
          decantPrice10ml: 950000,
          fullboxPrice: 9800000,
          addedDate: '12/10/2026',
        },
        {
          productId: 'PROD-02',
          productName: 'Creed Aventus Batch 2024',
          brand: 'Creed Fragrances',
          image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBNfbZxsU1YucxoKhE_EpJ4Nz-rLznbxyREFD3qrCdY0Ks8c63w7h3RhrKxP8JKo01WBU71V1fokpTh7DYjXoKmIZ2vzRS46RmNHhIDJWBfQ8Mx7_jEVYtZ-yUjNq2xA_2R0ryIei9yFpggf9A1ZVbg29pO6Xv-H8c91-ww8DtTFioxPgJFJdiqyzR9t3oRhlXtWIwqiasZeIa-wT1heRKO6pVHtGDc4ZgZxxi2s8O8hFb5JfI7jUbJgA',
          decantPrice10ml: 780000,
          fullboxPrice: 8500000,
          addedDate: '10/10/2026',
        },
      ],
    },
    {
      customerId: 'CUST-6624',
      code: '#KH-6624',
      name: 'Lê Thảo Vy',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBpKJKtMAIylFbAf2pYmX95E633k5Y7hah1gsngpw5s39MOCVBpsLppZMTPkUVgMYxm-jApQoHdj5trBfAPo-Mf2X8x4MpgQV9lwUVMQujaw3VN_sMJm33TrIhutF4j8oOHBfg-GbkHqm01Afxdg_2KDqzXcPBgUMVXTFIcwwZYfIwbGXLXlJGrcbuWKdf_DYJgtPm2aGHuf371VtUudRm6wZPT2jL1P9tunPmz7Q6vQbbpkaKAGkKG0A',
      email: 'thaovy.gallery@design.vn',
      phone: '0912 889 911',
      tier: 'Gold Member',
      wishlistCount: 4,
      wishlistItems: [
        {
          productId: 'PROD-04',
          productName: "Angels' Share by Kilian",
          brand: 'Kilian Paris',
          image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB68ULd_Apd3-5U873JcrqDity07omHIamXvdk2GNmjf73QVCnpPETmCdMnVIUaeaZv8JE4gEIIUmAYYPySCtgyhCE2k3pAz-Xp_nFn2mJsjs0B458qqF_AFWp1aHR1ZDXYmsgpFk7aROr9agOo_3EssNBCDgPH9B9RMP9JnS029X44QBbH_KL__H0vAV4tP1ssT8AfuUEDKKRNk1VtmbmORylanx3J1b2Ui3xsuKmjeSDgMFqwUxrLUw',
          decantPrice10ml: 720000,
          fullboxPrice: 6500000,
          addedDate: '05/10/2026',
        },
      ],
    },
  ]);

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
   * Chuyển đổi chế độ biểu đồ doanh thu
   */
  setRevenueChartMode(mode: RevenueChartMode): void {
    this.revenueChartMode.set(mode);
  }

  /**
   * Ẩn/Hiện bảng chi tiết 12 tháng
   */
  toggleYearlyTable(): void {
    this.showYearlyTable.update((v) => !v);
  }

  /**
   * Gửi thông báo ưu đãi cho khách hàng có lưu sản phẩm vào Wishlist
   */
  notifyWishlistCustomer(customer: CustomerWishlistAccount, perfumeName: string): void {
    this.actionToast.set(`Đã gửi thông báo ưu đãi suất chiết sớm cho ${customer.name} (${perfumeName}) qua Zalo/Email.`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }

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
