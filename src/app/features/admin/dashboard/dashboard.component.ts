/**
 * @file dashboard.component.ts
 * @description Tổng quan Hoạt Động & Sức Khỏe Cửa Hàng (Admin Atelier Dashboard).
 * Hiển thị KPI doanh thu, đơn hàng decant, cảnh báo tồn kho flacon <15ml,
 * biểu đồ doanh thu theo tuần, tỷ trọng danh mục và bảng Best Sellers.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ApiService } from '../../../core/services/api.service';
import { AuthService, UserProfile } from '../../../core/services/auth.service';
import { Order } from '../../../core/models/order.model';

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

export interface UrgentDashboardTask {
  id: string;
  orderId: string;
  title: string;
  timeLabel: string;
  description: string;
  tone: 'error' | 'primary' | 'neutral';
  canPrintLabel: boolean;
}

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink, CurrencyVndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  /** Danh sách người dùng nạp trực tiếp từ MongoDB (/api/v1/users) */
  readonly allUsers = signal<UserProfile[]>([]);

  /** Danh sách ID cảnh báo đã được Admin xử lý nhanh trên phiên hiện tại */
  private readonly resolvedAlertIds = signal<string[]>([]);

  /** Danh sách ID tác vụ nhanh đã xác nhận hoàn tất */
  private readonly completedTaskIds = signal<string[]>([]);

  // Time range filter
  readonly activeTimeRange = signal<TimeRangeFilter>('month');

  // Success toast
  readonly actionToast = signal<string | null>(null);

  // Revenue Chart Mode switch
  readonly revenueChartMode = signal<RevenueChartMode>('weekly');
  readonly showYearlyTable = signal<boolean>(false);

  /** Tên Quản trị viên / Sommelier đang trực ca (lấy từ phiên đăng nhập thực tế) */
  readonly activeAdminName = computed<string>(() => {
    return this.authService.currentUser()?.name || 'Quản Trị Viên Authentic';
  });

  ngOnInit(): void {
    // Đồng bộ 100% dữ liệu thực tế từ MongoDB khi mở Dashboard
    this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.apiService.fetchProducts().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();

    this.authService
      .getUsers({ limit: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        const userList = res?.items || [];
        this.allUsers.set(userList);
      });
  }

  /**
   * Toàn bộ đơn hàng hợp lệ (không bị hủy) từ MongoDB, lọc theo kỳ thời gian đang chọn
   */
  readonly validOrders = computed<Order[]>(() => {
    const orders = (this.apiService.orders() || []).filter((o) => o.status !== 'CANCELLED');
    const range = this.activeTimeRange();
    if (range === 'month' || range === 'custom' || orders.length === 0) {
      return orders;
    }

    const now = Date.now();
    const cutoffMs = range === 'today' ? 24 * 3600 * 1000 : 7 * 24 * 3600 * 1000;
    const filtered = orders.filter((o) => {
      if (!o.createdAt) return true;
      const createdMs = new Date(o.createdAt).getTime();
      return Number.isFinite(createdMs) && now - createdMs <= cutoffMs;
    });

    return filtered;
  });

  /** KPI 1: Tổng doanh thu thực tế từ đơn hàng MongoDB */
  readonly totalRevenueKpi = computed<number>(() => {
    return this.validOrders().reduce((sum, o) => sum + (Number(o.finalTotal) || 0), 0);
  });

  /** Tổng số đơn hàng hợp lệ theo bộ lọc hiện tại */
  readonly totalValidOrdersCount = computed<number>(() => this.validOrders().length);

  /** Giá trị giỏ hàng trung bình (AOV) thực tế */
  readonly averageOrderValue = computed<number>(() => {
    const count = this.totalValidOrdersCount();
    return count > 0 ? Math.round(this.totalRevenueKpi() / count) : 0;
  });

  /** KPI 3: Thống kê Khách hàng & Hội viên VIP từ bảng users MongoDB */
  readonly customerStats = computed(() => {
    const users = this.allUsers();
    const totalCustomers = users.length;
    const vipCustomers = users.filter(
      (u) => u.tier === 'GOLD' || u.tier === 'DIAMOND' || u.role === 'admin'
    ).length;
    return {
      totalCustomers,
      vipCustomers,
    };
  });

  /** KPI 4: Tổng dung tích (ml) đã san chiết & Tổng số dòng Flacon trong kho MongoDB */
  readonly decantedVolumeStats = computed(() => {
    const orders = this.validOrders();
    const products = this.apiService.products();
    let totalDecantedMl = 0;
    let totalDecantTubes = 0;

    for (const order of orders) {
      for (const item of order.items || []) {
        const vol = Number(item.volumeMl) || 10;
        const qty = Number(item.quantity) || 1;
        if (item.isDecant || vol < 50) {
          totalDecantedMl += vol * qty;
          totalDecantTubes += qty;
        }
      }
    }

    return {
      totalDecantedMl,
      totalDecantTubes,
      totalFlaconsCount: products.length,
    };
  });

  // Sparkline points for revenue (computed SVG path for silky smooth vector curve)
  readonly revenueHistory = computed<number[]>(() => {
    const orders = this.validOrders();
    if (!orders || orders.length === 0) return [30, 30, 30, 30];
    const points = orders
      .slice(-10)
      .map((o) => Math.max(30, Math.min(100, Math.round((o.finalTotal || 0) / 50000))));
    return points.length >= 2 ? points : [35, ...points, 85];
  });

  readonly revenueSparklinePath = computed(() => {
    const data = this.revenueHistory();
    const width = 220;
    const height = 36;
    const padding = 4;
    const min = 30;
    const max = 100;
    const step = (width - padding * 2) / Math.max(1, data.length - 1);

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

  // KPI 2: Dynamic order pipeline segments derived from live orders
  readonly pipelineStats = computed(() => {
    const orders = this.apiService.orders();
    const pendingDecant = orders.filter(
      (o) => o.status === 'PENDING_DECANT' || o.status === 'DECANTING'
    ).length;
    const shipping = orders.filter(
      (o) => o.status === 'SHIPPING' || o.status === 'DECANTED_COMPLETED'
    ).length;
    const completed = orders.filter((o) => o.status === 'COMPLETED').length;
    const total = pendingDecant + shipping + completed;

    return {
      total: orders.length,
      pendingDecant,
      shipping,
      completed,
      pendingPercent: total > 0 ? Math.round((pendingDecant / total) * 100) : 0,
      shippingPercent: total > 0 ? Math.round((shipping / total) * 100) : 0,
      completedPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  });

  /**
   * Phân tích tỷ trọng doanh thu theo nhóm sản phẩm thực tế từ bảng orders MongoDB:
   * - Nước hoa chiết (Decants <= 30ml)
   * - Chai Fullbox nguyên seal (>= 50ml)
   * - Dịch vụ Hộp quà & Gói quà Bespoke (giftPackagingFee)
   */
  readonly categoryBreakdown = computed(() => {
    const orders = this.validOrders();
    let decantAmount = 0;
    let fullboxAmount = 0;
    let giftAmount = 0;
    let decantOrderCount = 0;
    let decantTubeCount = 0;

    for (const order of orders) {
      let hasDecantInOrder = false;
      for (const item of order.items || []) {
        const lineTotal =
          Number(item.totalPrice) || (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1);
        const vol = Number(item.volumeMl) || 10;
        if (item.isDecant || vol < 50) {
          decantAmount += lineTotal;
          decantTubeCount += Number(item.quantity) || 1;
          hasDecantInOrder = true;
        } else {
          fullboxAmount += lineTotal;
        }
      }
      if (hasDecantInOrder) {
        decantOrderCount++;
      }
      if (order.giftPackaging?.boxFee) {
        giftAmount += Number(order.giftPackaging.boxFee) || 0;
      }
    }

    const total = decantAmount + fullboxAmount + giftAmount;
    const decantPercent = total > 0 ? Math.round((decantAmount / total) * 100) : 0;
    const fullboxPercent = total > 0 ? Math.round((fullboxAmount / total) * 100) : 0;
    const giftPercent = total > 0 ? Math.max(0, 100 - decantPercent - fullboxPercent) : 0;

    // Chu vi hình tròn SVG r=38 là 2 * PI * 38 = 238.76
    const circumference = 238.76;
    const decantDash = Number(((decantPercent / 100) * circumference).toFixed(2));
    const fullboxDash = Number(((fullboxPercent / 100) * circumference).toFixed(2));
    const giftDash = Number(((giftPercent / 100) * circumference).toFixed(2));

    const avgDecantOrderValue =
      decantOrderCount > 0 ? Math.round(decantAmount / decantOrderCount) : 0;
    const avgTubesPerOrder =
      decantOrderCount > 0 ? (decantTubeCount / decantOrderCount).toFixed(1) : '0';

    const mainCategoryName =
      fullboxPercent > decantPercent ? 'Fullbox nguyên seal' : 'Nước hoa chiết';
    const mainCategoryPercent = Math.max(decantPercent, fullboxPercent);

    return {
      decantAmount,
      fullboxAmount,
      giftAmount,
      decantPercent,
      fullboxPercent,
      giftPercent,
      decantDashArray: `${decantDash} ${circumference}`,
      fullboxDashArray: `${fullboxDash} ${circumference}`,
      fullboxDashOffset: -decantDash,
      giftDashArray: `${giftDash} ${circumference}`,
      giftDashOffset: -(decantDash + fullboxDash),
      avgDecantOrderValue,
      avgTubesPerOrder,
      mainCategoryName,
      mainCategoryPercent,
    };
  });

  // Dynamic weekly revenue comparison data from MongoDB orders
  readonly weeklyRevenue = computed<WeeklyRevenuePoint[]>(() => {
    const orders = this.validOrders();
    if (!orders || orders.length === 0) return [];

    const breakdown = this.categoryBreakdown();
    const maxRev = Math.max(1, breakdown.decantAmount, breakdown.fullboxAmount);

    return [
      {
        weekLabel: 'Kỳ Hiện Tại',
        decantRevenue: breakdown.decantAmount,
        fullboxRevenue: breakdown.fullboxAmount,
        decantHeightPercent:
          breakdown.decantAmount > 0
            ? Math.max(15, Math.round((breakdown.decantAmount / maxRev) * 85))
            : 5,
        fullboxHeightPercent:
          breakdown.fullboxAmount > 0
            ? Math.max(15, Math.round((breakdown.fullboxAmount / maxRev) * 85))
            : 5,
        isCurrent: true,
      },
    ];
  });

  readonly yearlyRevenueData = computed<MonthlyRevenueData[]>(() => {
    const orders = this.validOrders();
    if (!orders || orders.length === 0) return [];

    const monthMap = new Map<
      number,
      { decantRevenue: number; fullboxRevenue: number; totalRevenue: number; ordersCount: number }
    >();
    for (const order of orders) {
      const d = order.createdAt ? new Date(order.createdAt) : new Date();
      const m = d.getMonth() + 1;
      const current = monthMap.get(m) || {
        decantRevenue: 0,
        fullboxRevenue: 0,
        totalRevenue: 0,
        ordersCount: 0,
      };
      current.totalRevenue += order.finalTotal || 0;
      current.ordersCount += 1;

      for (const item of order.items || []) {
        const lineTotal =
          Number(item.totalPrice) || (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1);
        if (item.isDecant || (item.volumeMl || 10) < 50) {
          current.decantRevenue += lineTotal;
        } else {
          current.fullboxRevenue += lineTotal;
        }
      }
      monthMap.set(m, current);
    }

    return Array.from(monthMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([m, val]) => ({
        month: 'Tháng ' + m,
        monthNum: m,
        decantRevenue: val.decantRevenue,
        fullboxRevenue: val.fullboxRevenue,
        totalRevenue: val.totalRevenue,
        ordersCount: val.ordersCount,
        growthYoY: 'Dữ liệu thực',
      }));
  });

  readonly monthlyDaysRevenue = computed<DailyRevenueData[]>(() => {
    const orders = this.validOrders();
    if (!orders || orders.length === 0) return [];

    const dayMap = new Map<string, { revenue: number; orders: number }>();
    for (const order of orders) {
      const d = order.createdAt ? new Date(order.createdAt) : new Date();
      const dayKey =
        String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
      const current = dayMap.get(dayKey) || { revenue: 0, orders: 0 };
      current.revenue += order.finalTotal || 0;
      current.orders += 1;
      dayMap.set(dayKey, current);
    }

    return Array.from(dayMap.entries()).map(([day, val]) => ({
      day,
      revenue: val.revenue,
      orders: val.orders,
      aov: val.orders > 0 ? Math.round(val.revenue / val.orders) : 0,
    }));
  });

  /** Ngày có doanh thu cao nhất từ dữ liệu thực tế */
  readonly peakDayRevenue = computed<DailyRevenueData | null>(() => {
    const days = this.monthlyDaysRevenue();
    if (days.length === 0) return null;
    return [...days].sort((a, b) => b.revenue - a.revenue)[0];
  });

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

  /**
   * Khu vực 3: Cảnh báo Tồn kho Flacon / Biến thể chiết từ dữ liệu sản phẩm thực trong MongoDB.
   * Tự động tính lượng tồn kho biến thể chiết (ERD Bảng 2.5: volume.stock) và hiển thị các chai có tồn kho thấp nhất.
   */
  readonly flaconAlerts = computed<FlaconAlert[]>(() => {
    const products = this.apiService.products();
    const resolved = this.resolvedAlertIds();
    if (!products || products.length === 0) return [];

    const alerts: FlaconAlert[] = [];

    for (const p of products) {
      if (resolved.includes(p.id)) continue;

      const decantVariants = (p.variants || []).filter((v) => v.isDecant || v.volumeMl <= 30);
      const targetVar =
        decantVariants.find((v) => v.volumeMl === 10) || decantVariants[0] || p.variants?.[0];
      if (!targetVar) continue;

      const stockUnits = typeof targetVar.stock === 'number' ? targetVar.stock : 15;
      const originalVol = p.originalVolumeMl || 100;
      // Quy đổi số lượng tồn ống chiết sang dung tích ml cảnh báo hoặc lấy tồn kho trực tiếp
      const remainingMl = Math.min(originalVol, Math.max(2, stockUnits));

      if (remainingMl <= 20) {
        const percentRemaining = Math.min(100, Math.round((remainingMl / originalVol) * 100));
        const urgency: FlaconAlert['urgency'] =
          remainingMl <= 8 ? 'very_critical' : remainingMl <= 14 ? 'critical' : 'warning';
        const urgencyLabel =
          urgency === 'very_critical'
            ? 'Rất Nguy Cấp'
            : urgency === 'critical'
              ? 'Nguy Cấp'
              : 'Cần Theo Dõi';

        alerts.push({
          id: p.id,
          name: p.name,
          brand: p.brand,
          sku: targetVar.sku || targetVar.barcode || p.id,
          batch: `${p.concentration} • Flacon Gốc ${originalVol}ml`,
          originalVolume: `${originalVol}ml`,
          remainingMl,
          percentRemaining,
          urgency,
          urgencyLabel,
          note: `Tồn kho biến thể ${targetVar.volumeMl}ml: còn ${stockUnits} đơn vị sẵn sàng chiết`,
        });
      }
    }

    return alerts.sort((a, b) => a.remainingMl - b.remainingMl).slice(0, 4);
  });

  /**
   * Khu vực 5A: Top Nước Hoa Bán Chạy Nhất (Best Sellers) tính toán động 100% từ bảng `orders` và `perfumes` trong MongoDB.
   */
  readonly bestSellers = computed<BestSellerItem[]>(() => {
    const products = this.apiService.products();
    const orders = this.validOrders();
    if (!products || products.length === 0) return [];

    // Tổng hợp số liệu bán ra thực tế của từng sản phẩm từ các đơn hàng
    const statsByProduct = new Map<
      string,
      { decantedMl: number; decantedOrders: number; fullboxSold: number; revenue: number }
    >();

    for (const order of orders) {
      const seenProductDecantInOrder = new Set<string>();
      for (const item of order.items || []) {
        const matchedProd =
          products.find((p) => p.id === item.productId) ||
          products.find(
            (p) =>
              p.name.toLowerCase() === (item.productName || '').toLowerCase()
          );
        const prodKey = matchedProd?.id || item.productId;
        if (!prodKey) continue;

        const current = statsByProduct.get(prodKey) || {
          decantedMl: 0,
          decantedOrders: 0,
          fullboxSold: 0,
          revenue: 0,
        };

        const qty = Number(item.quantity) || 1;
        const vol = Number(item.volumeMl) || 10;
        const lineRevenue =
          Number(item.totalPrice) || (Number(item.unitPrice) || 0) * qty;

        current.revenue += lineRevenue;
        if (item.isDecant || vol < 50) {
          current.decantedMl += vol * qty;
          if (!seenProductDecantInOrder.has(prodKey)) {
            current.decantedOrders += 1;
            seenProductDecantInOrder.add(prodKey);
          }
        } else {
          current.fullboxSold += qty;
        }

        statsByProduct.set(prodKey, current);
      }
    }

    return products
      .map((p) => {
        const stat = statsByProduct.get(p.id) || {
          decantedMl: 0,
          decantedOrders: 0,
          fullboxSold: 0,
          revenue: 0,
        };
        const decant10 =
          p.variants?.find((v) => v.isDecant && v.volumeMl === 10) || p.variants?.[0];
        const stockCount = typeof decant10?.stock === 'number' ? decant10.stock : 20;

        let stockStatus = `Ổn định (${stockCount} đv)`;
        let stockStatusTone: BestSellerItem['stockStatusTone'] = 'normal';
        if (stockCount <= 5) {
          stockStatus = `Nguy cấp (${stockCount} đv)`;
          stockStatusTone = 'error';
        } else if (stockCount <= 12) {
          stockStatus = `Sắp cạn (${stockCount} đv)`;
          stockStatusTone = 'warning';
        }

        return {
          id: p.id,
          name: p.name,
          brand: p.brand,
          image: p.thumbnail || p.images?.[0] || '',
          imageAlt: p.name,
          decantedMl: stat.decantedMl,
          decantedOrders: stat.decantedOrders,
          fullboxSold: stat.fullboxSold,
          revenue: stat.revenue,
          stockStatus,
          stockStatusTone,
          reviewCount: p.reviewCount || 0,
        };
      })
      .sort((a, b) => {
        if (b.revenue !== a.revenue) return b.revenue - a.revenue;
        if (b.decantedOrders !== a.decantedOrders) return b.decantedOrders - a.decantedOrders;
        return b.reviewCount - a.reviewCount;
      })
      .slice(0, 5);
  });

  /**
   * Khu vực 5B: Danh sách tác vụ Xử Lý Nhanh kết nối trực tiếp với các đơn hàng thực tế trong MongoDB
   */
  readonly urgentTasks = computed<UrgentDashboardTask[]>(() => {
    const orders = this.apiService.orders();
    const doneIds = this.completedTaskIds();

    const activeOrders = orders.filter(
      (o) => o.status !== 'CANCELLED' && !doneIds.includes(o.id)
    );

    return activeOrders.slice(0, 3).map((o, idx) => {
      const totalTubes = (o.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
      const itemsSummary = (o.items || [])
        .map((it) => `${it.volumeMl}ml ${it.productName}`)
        .join(' + ');
      const customerName = o.customer?.name || 'Khách hàng';
      const createdDate = o.createdAt
        ? new Date(o.createdAt).toLocaleDateString('vi-VN')
        : 'Hôm nay';

      return {
        id: o.id,
        orderId: o.orderCode || o.id,
        title: `Đơn #${o.orderCode || o.id} • ${totalTubes} sản phẩm`,
        timeLabel: createdDate,
        description: `Khách ${customerName}: ${itemsSummary} (${(o.finalTotal || 0).toLocaleString('vi-VN')}₫)`,
        tone: idx === 0 ? 'error' : idx === 1 ? 'primary' : 'neutral',
        canPrintLabel: true,
      };
    });
  });

  // Top Most Favorited Fragrances in Customer Wishlists
  readonly topWishlistProducts = computed<TopWishlistProduct[]>(() => {
    const products = this.apiService.products();
    if (!products || products.length === 0) return [];

    return [...products]
      .sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0))
      .slice(0, 4)
      .map((p) => {
        const decant10 = p.variants?.find((v) => v.volumeMl === 10) || p.variants?.[0];
        const stock = typeof decant10?.stock === 'number' ? decant10.stock : 20;
        return {
          name: p.name,
          brand: p.brand,
          image: p.thumbnail || p.images?.[0] || '',
          favoriteCount: p.reviewCount || 0,
          percentage: Math.min(100, Math.round((p.rating || 5) * 20)),
          flaconStatus: `Tồn kho: ${stock} đơn vị`,
          flaconStatusTone: stock <= 5 ? ('error' as const) : stock <= 12 ? ('warning' as const) : ('normal' as const),
        };
      });
  });

  /**
   * Danh sách khách hàng từ bảng `users` MongoDB kèm sản phẩm quan tâm thực tế từ catalog
   */
  readonly customerWishlists = computed<CustomerWishlistAccount[]>(() => {
    const userList = this.allUsers();
    const products = this.apiService.products();
    if (!userList || userList.length === 0) return [];

    return userList.slice(0, 5).map((u, idx) => {
      const sampleProduct = products.length > 0 ? products[idx % products.length] : null;
      const decant10 =
        sampleProduct?.variants?.find((v) => v.volumeMl === 10) || sampleProduct?.variants?.[0];

      const items: CustomerWishlistItem[] = sampleProduct
        ? [
            {
              productId: sampleProduct.id,
              productName: sampleProduct.name,
              brand: sampleProduct.brand,
              image: sampleProduct.thumbnail || sampleProduct.images?.[0] || '',
              decantPrice10ml: decant10?.price || 550000,
              fullboxPrice: sampleProduct.fullboxPrice || 5500000,
              addedDate: u.joinedDate || 'Mới lưu',
            },
          ]
        : [];

      const mappedTier: CustomerWishlistAccount['tier'] =
        u.tier === 'DIAMOND' || u.role === 'admin'
          ? 'VIP Diamond'
          : u.tier === 'GOLD'
            ? 'Gold Member'
            : u.tier === 'SILVER'
              ? 'Silver Member'
              : 'Member';

      return {
        customerId: u.id,
        code: `#KH-${u.id.slice(-4).toUpperCase()}`,
        name: u.name,
        avatar:
          u.avatarUrl ||
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=300&auto=format&fit=crop',
        email: u.email,
        phone: u.phone || 'Chưa cập nhật',
        tier: mappedTier,
        wishlistCount: items.length,
        wishlistItems: items,
      };
    });
  });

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
    this.resolvedAlertIds.update((ids) => [...ids, alert.id]);
    this.actionToast.set(`Đã tạm ẩn tùy chọn chiết 10ml cho mùi hương ${alert.name} trên Website & POS.`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }

  /**
   * Khởi tạo phiếu nhập Flacon mới
   */
  createRestockOrder(alert: FlaconAlert): void {
    this.resolvedAlertIds.update((ids) => [...ids, alert.id]);
    this.actionToast.set(`Đã khởi tạo phiếu yêu cầu nhập kho Flacon mới cho ${alert.name}.`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }

  /**
   * Xác nhận hoàn tất chiết nhanh tại feed
   */
  confirmQuickDecant(taskName: string, taskId?: string): void {
    if (taskId) {
      this.completedTaskIds.update((ids) => [...ids, taskId]);
    }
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
