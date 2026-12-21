/**
 * @file dashboard.component.ts
 * @description Tổng quan Hoạt Động Kinh Doanh & Vận Hành (Admin Dashboard).
 * Thiết kế bám sát 100% cấu trúc ERD 17 bảng:
 * - Bảng 1.1 `user`: Thống kê tài khoản CUSTOMER, ADMIN, trạng thái `is_active`.
 * - Bảng 2.3 `product` & 2.5 `volume`: Thống kê sản phẩm, biến thể dung tích (`volume_ml`), tồn kho (`stock`) và giá khuyến mãi (`sale_price`).
 * - Bảng 3.2 `vouchers`, 3.3 `orders` & 3.4 `order_details`: Thống kê doanh thu (`subtotal`, `discount_amount`, `total_amount`), tiến độ đơn hàng và sản lượng bán ra.
 * - Bảng 3.5 `reviews`: Điểm đánh giá (`rating`) và số lượt nhận xét.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ApiService } from '../../../core/services/api.service';
import { AuthService, UserProfile } from '../../../core/services/auth.service';
import { Order } from '../../../core/models/order.model';
import type {
  TimeRangeFilter,
  RevenueChartMode,
  ProductLeaderboardTab,
  MonthlyRevenueData,
  DailyRevenueData,
  VolumeStockAlert,
  ProductLeaderboardItem,
  WeeklyRevenuePoint,
} from './models/dashboard.model';

export type {
  TimeRangeFilter,
  RevenueChartMode,
  ProductLeaderboardTab,
  MonthlyRevenueData,
  DailyRevenueData,
  VolumeStockAlert,
  ProductLeaderboardItem,
  WeeklyRevenuePoint,
};

/** Đơn hàng mới cần xử lý (ERD Bảng 3.3 orders & 3.4 order_details) */
export interface RecentOrderTask {
  id: string;
  orderCode: string;
  receiverName: string;
  receiverPhone: string;
  status: string;
  statusLabel: string;
  paymentStatus: string;
  paymentStatusLabel: string;
  itemsSummary: string;
  totalQuantity: number;
  totalAmount: number;
  createdDate: string;
  tone: 'error' | 'primary' | 'neutral';
}

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink, CurrencyVndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeOrderDetail()',
  },
})
export class DashboardComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  /** Danh sách tài khoản nạp từ bảng `user` MongoDB (ERD Bảng 1.1) */
  readonly allUsers = signal<UserProfile[]>([]);

  /** Danh sách ID đơn hàng đã xác nhận nhanh trên Dashboard */
  private readonly confirmedOrderIds = signal<string[]>([]);

  /** ID đơn hàng đang gửi yêu cầu xác nhận lên backend (chống bấm đúp) */
  readonly confirmingOrderId = signal<string | null>(null);

  /** ID đơn hàng đang mở xem chi tiết ngay trên Dashboard */
  readonly selectedOrderDetailId = signal<string | null>(null);

  /** ViewModel chi tiết đơn hàng mở trực tiếp trong Slide-over Drawer trên Dashboard */
  readonly selectedOrderDetail = computed(() => {
    const id = this.selectedOrderDetailId();
    if (!id) return null;
    const order = (this.apiService.orders() || []).find((o) => o.id === id);
    if (!order) return null;

    const confirmedIds = this.confirmedOrderIds();
    const rawStatus = confirmedIds.includes(order.id) ? 'CONFIRMED' : (order.status as string);
    let statusLabel = 'Chờ xác nhận';
    let statusTone: 'error' | 'primary' | 'neutral' = 'error';
    if (rawStatus === 'COMPLETED') {
      statusLabel = 'Hoàn tất';
      statusTone = 'neutral';
    } else if (rawStatus === 'SHIPPING' || rawStatus === 'DECANTED_COMPLETED') {
      statusLabel = 'Đang giao hàng';
      statusTone = 'primary';
    } else if (rawStatus === 'CONFIRMED' || rawStatus === 'DECANTING') {
      statusLabel = 'Đã xác nhận';
      statusTone = 'primary';
    } else if (rawStatus === 'CANCELLED') {
      statusLabel = 'Đã hủy';
      statusTone = 'neutral';
    }

    const paymentStatusLabel =
      order.paymentStatus === 'PAID'
        ? 'Đã thanh toán'
        : order.paymentStatus === 'REFUNDED'
          ? 'Đã hoàn tiền'
          : 'Chưa thanh toán';

    const pmRaw = (order.paymentMethod || 'COD').toUpperCase();
    const paymentMethodLabel =
      pmRaw === 'COD'
        ? 'COD (Tiền mặt khi nhận)'
        : pmRaw === 'VIETQR'
          ? 'Chuyển khoản VietQR'
          : pmRaw === 'MOMO'
            ? 'Ví MoMo'
            : pmRaw === 'VNPAY'
              ? 'VNPay'
              : pmRaw === 'CARD'
                ? 'Thẻ ngân hàng'
                : pmRaw === 'CASH'
                  ? 'Tiền mặt tại quầy'
                  : order.paymentMethod || 'COD';

    const catalog = this.apiService.products() || [];
    const items = (order.items || []).map((it, idx) => {
      const matched = catalog.find(
        (p) =>
          p.id === it.productId ||
          p.name.trim().toLowerCase() === (it.productName || '').trim().toLowerCase()
      );
      const unitPrice = Number(it.priceAtPurchase ?? it.unitPrice) || 0;
      const qty = Number(it.quantity) || 1;
      return {
        id: it.itemId || `${order.id}-item-${idx + 1}`,
        productName: it.productName,
        brand: it.brand || matched?.brand || 'Authentic',
        volumeMl: it.volumeMl,
        isDecant: it.isDecant !== false && it.volumeMl < 50,
        quantity: qty,
        unitPrice,
        totalPrice: Number(it.totalPrice) || unitPrice * qty,
        image: it.image || matched?.thumbnail || matched?.images?.[0] || '',
      };
    });

    const createdAtFormatted = order.createdAt
      ? `${new Date(order.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${new Date(order.createdAt).toLocaleDateString('vi-VN')}`
      : 'Mới đặt';

    return {
      id: order.id,
      orderCode: order.orderCode || order.id,
      status: rawStatus,
      statusLabel,
      statusTone,
      canQuickConfirm: rawStatus === 'PENDING' || rawStatus === 'PENDING_DECANT',
      paymentStatus: order.paymentStatus || 'UNPAID',
      paymentStatusLabel,
      paymentMethodLabel,
      createdAtFormatted,
      receiverName: order.customer?.name || 'Khách hàng',
      receiverPhone: order.customer?.phone || '—',
      receiverEmail: order.customer?.email || '',
      shippingAddress: order.customer?.shippingAddress || 'Nhận trực tiếp tại cửa hàng',
      customerNote: order.customer?.customerNote || '',
      trackingNumber: order.trackingNumber || '',
      cancelReason: order.cancelReason || '',
      voucherCode: order.voucherCode || '',
      subtotal: Number(order.subtotal) || items.reduce((s, i) => s + i.totalPrice, 0),
      discountAmount: Number(order.discountAmount) || 0,
      shippingFee: Number(order.shippingFee) || 0,
      finalTotal: Number(order.finalTotal) || 0,
      items,
    };
  });

  // Bộ lọc kỳ thời gian
  readonly activeTimeRange = signal<TimeRangeFilter>('month');

  // Thông báo Toast
  readonly actionToast = signal<string | null>(null);

  // Chế độ biểu đồ doanh thu
  readonly revenueChartMode = signal<RevenueChartMode>('weekly');
  readonly showYearlyTable = signal<boolean>(false);

  // Tab bảng xếp hạng sản phẩm (Bán chạy theo order_details vs Đánh giá cao theo reviews & is_hot)
  readonly leaderboardTab = signal<ProductLeaderboardTab>('bestsellers');

  /** Tên Quản trị viên đang đăng nhập (ERD Bảng 1.1: user.full_name) */
  readonly activeAdminName = computed<string>(() => {
    return this.authService.currentUser()?.name || 'Quản Trị Viên Authentic';
  });

  ngOnInit(): void {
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

  /** Lọc mảng đơn hàng theo kỳ thời gian đang chọn */
  private filterOrdersByTimeRange(orders: Order[], range: TimeRangeFilter): Order[] {
    if (range === 'custom' || orders.length === 0) {
      return orders;
    }

    const nowDate = new Date();
    const nowMs = nowDate.getTime();

    if (range === 'month') {
      const targetYear = nowDate.getFullYear();
      const targetMonth = nowDate.getMonth();
      return orders.filter((o) => {
        if (!o.createdAt) return false;
        const d = new Date(o.createdAt);
        return (
          Number.isFinite(d.getTime()) &&
          d.getFullYear() === targetYear &&
          d.getMonth() === targetMonth
        );
      });
    }

    const cutoffMs = range === 'today' ? 24 * 3600 * 1000 : 7 * 24 * 3600 * 1000;
    return orders.filter((o) => {
      if (!o.createdAt) return true;
      const createdMs = new Date(o.createdAt).getTime();
      return Number.isFinite(createdMs) && nowMs - createdMs <= cutoffMs;
    });
  }

  /**
   * Đơn hàng hợp lệ (không bị hủy - `orders.status != 'CANCELLED'`), lọc theo kỳ thời gian
   */
  readonly validOrders = computed<Order[]>(() => {
    const orders = (this.apiService.orders() || []).filter((o) => o.status !== 'CANCELLED');
    return this.filterOrdersByTimeRange(orders, this.activeTimeRange());
  });

  /** KPI 1 (ERD Bảng 3.3 `orders`): Tổng thanh toán (`total_amount`), Tạm tính (`subtotal`), Giảm giá (`discount_amount`) */
  readonly totalRevenueKpi = computed<number>(() => {
    return this.validOrders().reduce((sum, o) => sum + (Number(o.finalTotal) || 0), 0);
  });

  readonly totalSubtotalKpi = computed<number>(() => {
    return this.validOrders().reduce((sum, o) => sum + (Number(o.subtotal) || Number(o.finalTotal) || 0), 0);
  });

  readonly totalDiscountKpi = computed<number>(() => {
    return this.validOrders().reduce((sum, o) => sum + (Number(o.discountAmount) || 0), 0);
  });

  readonly totalShippingKpi = computed<number>(() => {
    return this.validOrders().reduce((sum, o) => sum + (Number(o.shippingFee) || 0), 0);
  });

  readonly totalValidOrdersCount = computed<number>(() => this.validOrders().length);

  readonly averageOrderValue = computed<number>(() => {
    const count = this.totalValidOrdersCount();
    return count > 0 ? Math.round(this.totalRevenueKpi() / count) : 0;
  });

  /**
   * KPI 2 (ERD Bảng 3.3 `orders.status` & `orders.payment_status`):
   * Thống kê trạng thái đơn hàng chuẩn: Chờ xử lý, Đang giao, Hoàn tất, Đã thanh toán
   */
  readonly pipelineStats = computed(() => {
    const orders = this.filterOrdersByTimeRange(
      this.apiService.orders() || [],
      this.activeTimeRange()
    );
    const pendingCount = orders.filter(
      (o) =>
        o.status === 'PENDING_DECANT' ||
        o.status === 'DECANTING' ||
        (o.status as string) === 'PENDING' ||
        (o.status as string) === 'CONFIRMED'
    ).length;
    const shippingCount = orders.filter(
      (o) => o.status === 'SHIPPING' || o.status === 'DECANTED_COMPLETED'
    ).length;
    const completedCount = orders.filter((o) => o.status === 'COMPLETED').length;
    const cancelledCount = orders.filter((o) => o.status === 'CANCELLED').length;
    const paidCount = orders.filter((o) => o.paymentStatus === 'PAID').length;

    const activeTotal = pendingCount + shippingCount + completedCount;

    return {
      total: orders.length,
      pendingCount,
      shippingCount,
      completedCount,
      cancelledCount,
      paidCount,
      pendingPercent: activeTotal > 0 ? Math.round((pendingCount / activeTotal) * 100) : 0,
      shippingPercent: activeTotal > 0 ? Math.round((shippingCount / activeTotal) * 100) : 0,
      completedPercent: activeTotal > 0 ? Math.round((completedCount / activeTotal) * 100) : 0,
    };
  });

  /**
   * KPI 3 (ERD Bảng 1.1 `user`):
   * Thống kê Tổng tài khoản, Khách hàng (`role = CUSTOMER`) và Quản trị viên (`role = ADMIN`)
   */
  readonly customerStats = computed(() => {
    const users = this.allUsers();
    const totalUsers = users.length;
    const adminCount = users.filter((u) => u.role?.toLowerCase() === 'admin').length;
    const staffCount = users.filter((u) => {
      const r = u.role?.toLowerCase();
      return r === 'cashier' || r === 'staff';
    }).length;
    const customerCount = Math.max(0, totalUsers - adminCount - staffCount);
    return {
      totalUsers,
      customerCount,
      staffCount,
      adminCount,
    };
  });

  /**
   * KPI 4 (ERD Bảng 2.3 `product` & Bảng 2.5 `volume`):
   * Tổng tồn kho biến thể (`SUM(volume.stock)`), số sản phẩm `is_active`, số biến thể `volume` và biến thể tồn kho thấp
   */
  readonly inventoryStats = computed(() => {
    const products = this.apiService.products() || [];
    const activeProducts = products.filter((p) => p.isActive !== false);
    let totalVariantsCount = 0;
    let totalVariantStock = 0;
    let lowStockVariantsCount = 0;

    for (const p of activeProducts) {
      for (const v of p.variants || []) {
        totalVariantsCount++;
        const stock = typeof v.stock === 'number' ? v.stock : 20;
        totalVariantStock += stock;
        if (stock <= 10) {
          lowStockVariantsCount++;
        }
      }
    }

    return {
      activeProductsCount: activeProducts.length,
      totalVariantsCount,
      totalVariantStock,
      lowStockVariantsCount,
    };
  });

  /**
   * Phân tích tỷ trọng doanh thu theo Biến thể Dung tích (ERD Bảng 2.5 `volume.volume_ml` & Bảng 3.4 `order_details`):
   * 1. Biến thể chiết nhỏ (`volume_ml < 50ml`)
   * 2. Biến thể chai lớn Fullbox (`volume_ml >= 50ml`)
   */
  readonly categoryBreakdown = computed(() => {
    const orders = this.validOrders();
    let decantAmount = 0;
    let fullboxAmount = 0;
    let decantUnits = 0;
    let fullboxUnits = 0;

    for (const order of orders) {
      for (const item of order.items || []) {
        const qty = Number(item.quantity) || 1;
        const lineTotal = Number(item.totalPrice) || (Number(item.unitPrice) || 0) * qty;
        const vol = Number(item.volumeMl) || 10;
        if (item.isDecant || vol < 50) {
          decantAmount += lineTotal;
          decantUnits += qty;
        } else {
          fullboxAmount += lineTotal;
          fullboxUnits += qty;
        }
      }
    }

    const total = decantAmount + fullboxAmount;
    const decantPercent = total > 0 ? Math.round((decantAmount / total) * 100) : 0;
    const fullboxPercent = total > 0 ? Math.max(0, 100 - decantPercent) : 0;

    // Chu vi hình tròn SVG r=38 là 2 * PI * 38 = 238.76
    const circumference = 238.76;
    const decantDash = Number(((decantPercent / 100) * circumference).toFixed(2));
    const fullboxDash = Number(((fullboxPercent / 100) * circumference).toFixed(2));

    const mainCategoryName =
      total === 0
        ? 'Chưa có dữ liệu'
        : fullboxPercent > decantPercent
          ? 'Chai lớn (≥ 50ml)'
          : 'Chiết nhỏ (≤ 30ml)';
    const mainCategoryPercent = total === 0 ? 0 : Math.max(decantPercent, fullboxPercent);

    return {
      total,
      decantAmount,
      fullboxAmount,
      decantUnits,
      fullboxUnits,
      decantPercent,
      fullboxPercent,
      decantDashArray: `${decantDash} ${circumference}`,
      fullboxDashArray: `${fullboxDash} ${circumference}`,
      fullboxDashOffset: -decantDash,
      mainCategoryName,
      mainCategoryPercent,
    };
  });

  /**
   * Biểu đồ 4 Tuần liên tiếp (Tuần 1 -> Tuần 4) tổng hợp từ `orders.created_at`
   * Đảm bảo luôn hiển thị đủ 4 cột trên trục thời gian, không bao giờ bị 1 cột lẻ loi.
   */
  readonly weeklyRevenue = computed<WeeklyRevenuePoint[]>(() => {
    const allOrders = this.validOrders();
    const nowDate = new Date();
    // Khi xem kỳ 'Toàn bộ', chỉ lấy đơn của tháng hiện tại để 4 tuần không bị trộn lẫn nhiều tháng
    const orders =
      this.activeTimeRange() === 'custom'
        ? allOrders.filter((o) => {
            if (!o.createdAt) return false;
            const d = new Date(o.createdAt);
            return d.getFullYear() === nowDate.getFullYear() && d.getMonth() === nowDate.getMonth();
          })
        : allOrders;
    const buckets: Array<{ label: string; decant: number; fullbox: number; count: number }> = [
      { label: 'Tuần 1 (01–07)', decant: 0, fullbox: 0, count: 0 },
      { label: 'Tuần 2 (08–14)', decant: 0, fullbox: 0, count: 0 },
      { label: 'Tuần 3 (15–21)', decant: 0, fullbox: 0, count: 0 },
      { label: 'Tuần 4 (22–Cuối tháng)', decant: 0, fullbox: 0, count: 0 },
    ];

    for (const order of orders) {
      const d = order.createdAt ? new Date(order.createdAt) : new Date();
      const dayOfMonth = d.getDate();
      const weekIdx = dayOfMonth <= 7 ? 0 : dayOfMonth <= 14 ? 1 : dayOfMonth <= 21 ? 2 : 3;
      buckets[weekIdx].count += 1;

      for (const item of order.items || []) {
        const qty = Number(item.quantity) || 1;
        const lineTotal = Number(item.totalPrice) || (Number(item.unitPrice) || 0) * qty;
        if (item.isDecant || (item.volumeMl || 10) < 50) {
          buckets[weekIdx].decant += lineTotal;
        } else {
          buckets[weekIdx].fullbox += lineTotal;
        }
      }
    }

    const maxVal = Math.max(
      1,
      ...buckets.map((b) => Math.max(b.decant, b.fullbox, b.decant + b.fullbox))
    );

    return buckets.map((b) => ({
      weekLabel: b.label,
      decantRevenue: b.decant,
      fullboxRevenue: b.fullbox,
      totalRevenue: b.decant + b.fullbox,
      ordersCount: b.count,
      decantHeightPercent: b.decant > 0 ? Math.max(12, Math.round((b.decant / maxVal) * 85)) : 0,
      fullboxHeightPercent: b.fullbox > 0 ? Math.max(12, Math.round((b.fullbox / maxVal) * 85)) : 0,
      isCurrent: b.count > 0,
    }));
  });

  /**
   * Biểu đồ 12 Tháng trong năm (T1 -> T12) tổng hợp từ `orders.created_at`
   * Luôn dựng đủ trục 12 tháng, tháng nào chưa phát sinh đơn hiển thị 0₫ trung thực.
   */
  readonly yearlyRevenueData = computed<MonthlyRevenueData[]>(() => {
    const orders = this.validOrders();
    const monthMap = new Map<
      number,
      { decantRevenue: number; fullboxRevenue: number; totalRevenue: number; ordersCount: number }
    >();

    for (let m = 1; m <= 12; m++) {
      monthMap.set(m, { decantRevenue: 0, fullboxRevenue: 0, totalRevenue: 0, ordersCount: 0 });
    }

    for (const order of orders) {
      const d = order.createdAt ? new Date(order.createdAt) : new Date();
      const m = d.getMonth() + 1;
      const current = monthMap.get(m)!;
      current.ordersCount += 1;

      for (const item of order.items || []) {
        const qty = Number(item.quantity) || 1;
        const lineTotal = Number(item.totalPrice) || (Number(item.unitPrice) || 0) * qty;
        if (item.isDecant || (item.volumeMl || 10) < 50) {
          current.decantRevenue += lineTotal;
        } else {
          current.fullboxRevenue += lineTotal;
        }
      }
      current.totalRevenue = current.decantRevenue + current.fullboxRevenue;
    }

    const entries = Array.from(monthMap.entries());
    const maxMonthRev = Math.max(1, ...entries.map(([, val]) => val.totalRevenue));

    return entries.map(([m, val]) => ({
      month: 'T' + m,
      monthNum: m,
      decantRevenue: val.decantRevenue,
      fullboxRevenue: val.fullboxRevenue,
      totalRevenue: val.totalRevenue,
      ordersCount: val.ordersCount,
      decantHeightPercent:
        val.decantRevenue > 0
          ? Math.max(12, Math.round((val.decantRevenue / maxMonthRev) * 80))
          : 0,
      fullboxHeightPercent:
        val.fullboxRevenue > 0
          ? Math.max(10, Math.round((val.fullboxRevenue / maxMonthRev) * 80))
          : 0,
    }));
  });

  readonly maxMonthlyRevenue = computed<number>(() => {
    return Math.max(1, ...this.yearlyRevenueData().map((m) => m.totalRevenue));
  });

  readonly monthlyDaysRevenue = computed<DailyRevenueData[]>(() => {
    const orders = this.validOrders();
    if (!orders || orders.length === 0) return [];

    const dayMap = new Map<string, { revenue: number; orders: number; timestamp: number }>();
    for (const order of orders) {
      const d = order.createdAt ? new Date(order.createdAt) : new Date();
      const dayKey =
        String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const current = dayMap.get(dayKey) || { revenue: 0, orders: 0, timestamp: dayStart };
      current.revenue += Number(order.finalTotal) || 0;
      current.orders += 1;
      dayMap.set(dayKey, current);
    }

    return Array.from(dayMap.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp)
      .map(([day, val]) => ({
        day,
        revenue: val.revenue,
        orders: val.orders,
        aov: val.orders > 0 ? Math.round(val.revenue / val.orders) : 0,
      }));
  });

  readonly peakDayRevenue = computed<DailyRevenueData | null>(() => {
    const days = this.monthlyDaysRevenue();
    if (days.length === 0) return null;
    return [...days].sort((a, b) => b.revenue - a.revenue)[0];
  });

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
   * Cụm Vận Hành Cột Trái: Danh sách Biến thể Dung tích có tồn kho thấp nhất (ERD Bảng 2.5: `volume.stock`)
   */
  readonly volumeStockAlerts = computed<VolumeStockAlert[]>(() => {
    const products = this.apiService.products() || [];
    const alerts: VolumeStockAlert[] = [];

    for (const p of products) {
      if (p.isActive === false) continue;
      for (const v of p.variants || []) {
        const stock = typeof v.stock === 'number' ? v.stock : 20;
        const urgency: VolumeStockAlert['urgency'] =
          stock <= 5 ? 'critical' : stock <= 10 ? 'warning' : 'normal';
        const urgencyLabel =
          stock <= 0
            ? 'Hết hàng'
            : urgency === 'critical'
              ? 'Sắp hết hàng'
              : urgency === 'warning'
                ? 'Tồn kho thấp'
                : 'Đủ tồn kho';

        alerts.push({
          id: `${p.id}_${v.id}`,
          productId: p.id,
          productName: p.name,
          brand: p.brand,
          volumeMl: v.volumeMl,
          sku: v.sku || v.barcode || v.id,
          price: v.price,
          stock,
          urgency,
          urgencyLabel,
        });
      }
    }

    return alerts.sort((a, b) => a.stock - b.stock).slice(0, 8);
  });

  formatVnNumber(value: number): string {
    return (Number(value) || 0).toLocaleString('vi-VN');
  }

  /**
   * Cụm Vận Hành Cột Phải: Danh sách Đơn hàng mới nhất từ bảng `orders` & `order_details` (ERD Bảng 3.3 & 3.4)
   */
  readonly recentOrderTasks = computed<RecentOrderTask[]>(() => {
    const orders = this.filterOrdersByTimeRange(
      this.apiService.orders() || [],
      this.activeTimeRange()
    );
    const confirmedIds = this.confirmedOrderIds();

    const getPriority = (o: Order): number => {
      const raw = confirmedIds.includes(o.id) ? 'CONFIRMED' : (o.status as string);
      if (raw === 'PENDING' || raw === 'PENDING_DECANT') return 0;
      if (raw === 'CONFIRMED' || raw === 'DECANTING') return 1;
      if (raw === 'SHIPPING' || raw === 'DECANTED_COMPLETED') return 2;
      if (raw === 'COMPLETED') return 3;
      return 4;
    };

    const prioritized = [...orders].sort((a, b) => {
      const pDiff = getPriority(a) - getPriority(b);
      if (pDiff !== 0) return pDiff;
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });

    return prioritized.slice(0, 5).map((o) => {
      const isLocallyConfirmed = confirmedIds.includes(o.id);
      const rawStatus = isLocallyConfirmed ? 'CONFIRMED' : (o.status as string);

      let statusLabel = 'Chờ xác nhận';
      let tone: RecentOrderTask['tone'] = 'error';
      if (rawStatus === 'COMPLETED') {
        statusLabel = 'Hoàn tất';
        tone = 'neutral';
      } else if (rawStatus === 'SHIPPING' || rawStatus === 'DECANTED_COMPLETED') {
        statusLabel = 'Đang giao hàng';
        tone = 'primary';
      } else if (rawStatus === 'CONFIRMED' || rawStatus === 'DECANTING') {
        statusLabel = 'Đã xác nhận';
        tone = 'primary';
      } else if (rawStatus === 'CANCELLED') {
        statusLabel = 'Đã hủy';
        tone = 'neutral';
      }

      const totalQuantity = (o.items || []).reduce(
        (sum, it) => sum + (Number(it.quantity) || 1),
        0
      );
      const itemsSummary = (o.items || [])
        .map((it) => `${it.productName} (${it.volumeMl}ml × ${it.quantity})`)
        .join(', ');

      return {
        id: o.id,
        orderCode: o.orderCode || o.id,
        receiverName: o.customer?.name || 'Khách hàng',
        receiverPhone: o.customer?.phone || '—',
        status: rawStatus,
        statusLabel,
        paymentStatus: o.paymentStatus || 'UNPAID',
        paymentStatusLabel:
          o.paymentStatus === 'PAID'
            ? 'Đã thanh toán'
            : o.paymentStatus === 'REFUNDED'
              ? 'Đã hoàn tiền'
              : 'Chưa thanh toán',
        itemsSummary: itemsSummary || 'Chi tiết đơn hàng',
        totalQuantity,
        totalAmount: Number(o.finalTotal) || 0,
        createdDate: o.createdAt
          ? new Date(o.createdAt).toLocaleDateString('vi-VN')
          : 'Mới đặt',
        tone,
      };
    });
  });

  /**
   * Bảng Xếp Hạng Sản Phẩm Toàn Chiều Ngang (ERD Bảng 2.3 `product`, 2.5 `volume`, 3.4 `order_details`, 3.5 `reviews`)
   */
  readonly productLeaderboard = computed<ProductLeaderboardItem[]>(() => {
    const products = this.apiService.products() || [];
    const orders = this.validOrders();
    const tab = this.leaderboardTab();
    if (products.length === 0) return [];

    const statsByProduct = new Map<
      string,
      { unitsSold: number; volumeMlSold: number; ordersCount: number; revenue: number }
    >();

    for (const order of orders) {
      const seenInOrder = new Set<string>();
      for (const item of order.items || []) {
        const matchedProd =
          products.find((p) => p.id === item.productId) ||
          products.find(
            (p) => p.name.toLowerCase() === (item.productName || '').toLowerCase()
          );
        const prodKey = matchedProd?.id || item.productId;
        if (!prodKey) continue;

        const current = statsByProduct.get(prodKey) || {
          unitsSold: 0,
          volumeMlSold: 0,
          ordersCount: 0,
          revenue: 0,
        };

        const qty = Number(item.quantity) || 1;
        const vol = Number(item.volumeMl) || 10;
        const lineRevenue =
          Number(item.totalPrice) || (Number(item.unitPrice) || 0) * qty;

        current.unitsSold += qty;
        current.volumeMlSold += vol * qty;
        current.revenue += lineRevenue;
        if (!seenInOrder.has(prodKey)) {
          current.ordersCount += 1;
          seenInOrder.add(prodKey);
        }

        statsByProduct.set(prodKey, current);
      }
    }

    const totalCatalogRevenue = Math.max(
      1,
      Array.from(statsByProduct.values()).reduce((sum, s) => sum + s.revenue, 0)
    );

    const items: ProductLeaderboardItem[] = products.map((p) => {
      const stat = statsByProduct.get(p.id) || {
        unitsSold: 0,
        volumeMlSold: 0,
        ordersCount: 0,
        revenue: 0,
      };
      const variants = p.variants || [];
      const totalStock = variants.reduce(
        (sum, v) => sum + (typeof v.stock === 'number' ? v.stock : 20),
        0
      );

      let stockStatus = `${totalStock} đv (${variants.length} biến thể)`;
      let stockStatusTone: ProductLeaderboardItem['stockStatusTone'] = 'normal';
      if (totalStock <= 10) {
        stockStatus = `Sắp cạn (${totalStock} đv)`;
        stockStatusTone = 'error';
      } else if (totalStock <= 30) {
        stockStatus = `Tồn vừa (${totalStock} đv)`;
        stockStatusTone = 'warning';
      }

      return {
        id: p.id,
        name: p.name,
        brand: p.brand,
        concentration: p.concentration,
        image: p.thumbnail || p.images?.[0] || '',
        imageAlt: p.name,
        isHot: Boolean(p.isFeatured),
        variantsCount: variants.length,
        unitsSold: stat.unitsSold,
        volumeMlSold: stat.volumeMlSold,
        ordersCount: stat.ordersCount,
        revenue: stat.revenue,
        revenueSharePercent:
          stat.revenue > 0 ? Math.min(100, Math.round((stat.revenue / totalCatalogRevenue) * 100)) : 0,
        rating: p.rating || 5.0,
        reviewCount: p.reviewCount || 0,
        totalStock,
        stockStatus,
        stockStatusTone,
      };
    });

    if (tab === 'toprated') {
      return items
        .sort((a, b) => {
          if (b.rating !== a.rating) return b.rating - a.rating;
          if (b.reviewCount !== a.reviewCount) return b.reviewCount - a.reviewCount;
          return b.revenue - a.revenue;
        })
        .slice(0, 6);
    }

    return items
      .filter((item) => item.revenue > 0 || item.unitsSold > 0)
      .sort((a, b) => {
        if (b.revenue !== a.revenue) return b.revenue - a.revenue;
        if (b.unitsSold !== a.unitsSold) return b.unitsSold - a.unitsSold;
        return b.reviewCount - a.reviewCount;
      })
      .slice(0, 6);
  });

  setRevenueChartMode(mode: RevenueChartMode): void {
    this.revenueChartMode.set(mode);
  }

  setLeaderboardTab(tab: ProductLeaderboardTab): void {
    this.leaderboardTab.set(tab);
  }

  toggleYearlyTable(): void {
    this.showYearlyTable.update((v) => !v);
  }

  setTimeRange(range: TimeRangeFilter): void {
    this.activeTimeRange.set(range);
  }

  openOrderDetail(orderId: string): void {
    this.selectedOrderDetailId.set(orderId);
  }

  closeOrderDetail(): void {
    this.selectedOrderDetailId.set(null);
  }

  confirmSelectedOrderDetail(): void {
    const detail = this.selectedOrderDetail();
    if (!detail || !detail.canQuickConfirm) return;
    this.confirmOrderQuick({
      id: detail.id,
      orderCode: detail.orderCode,
      receiverName: detail.receiverName,
      receiverPhone: detail.receiverPhone,
      status: detail.status,
      statusLabel: detail.statusLabel,
      paymentStatus: detail.paymentStatus,
      paymentStatusLabel: detail.paymentStatusLabel,
      itemsSummary: '',
      totalQuantity: detail.items.reduce((s, i) => s + i.quantity, 0),
      totalAmount: detail.finalTotal,
      createdDate: detail.createdAtFormatted,
      tone: detail.statusTone,
    });
  }

  /**
   * Xác nhận nhanh đơn hàng mới (gọi API PATCH /api/orders/:id/status -> CONFIRMED theo chuẩn ERD Bảng 3.3 `orders.status`)
   */
  confirmOrderQuick(task: RecentOrderTask): void {
    if (this.confirmingOrderId() === task.id) return;
    this.confirmingOrderId.set(task.id);

    this.apiService
      .updateOrderWorkflowApi(task.id, { status: 'CONFIRMED' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.confirmingOrderId.set(null);
          if (updated) {
            this.confirmedOrderIds.update((ids) => (ids.includes(task.id) ? ids : [...ids, task.id]));
            this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
            this.actionToast.set(
              `Đã xác nhận đơn hàng #${task.orderCode} của khách ${task.receiverName} và lưu vào hệ thống.`
            );
          } else {
            this.actionToast.set(`Không thể xác nhận đơn hàng #${task.orderCode}. Vui lòng thử lại.`);
          }
          setTimeout(() => this.actionToast.set(null), 4000);
        },
        error: () => {
          this.confirmingOrderId.set(null);
          this.actionToast.set(`Lỗi kết nối khi xác nhận đơn hàng #${task.orderCode}. Vui lòng thử lại.`);
          setTimeout(() => this.actionToast.set(null), 4000);
        },
      });
  }

  /**
   * Xuất báo cáo hoạt động kinh doanh định dạng CSV (UTF-8 BOM) bám sát ERD
   */
  exportReport(): void {
    const rangeLabel =
      this.activeTimeRange() === 'today'
        ? 'Hôm nay'
        : this.activeTimeRange() === '7days'
          ? '7 ngày qua'
          : this.activeTimeRange() === 'month'
            ? 'Tháng này'
            : 'Tùy chỉnh';

    const csvRows: string[] = [];
    csvRows.push(`"BÁO CÁO HOẠT ĐỘNG KINH DOANH - AUTHENTIC HAUTE PARFUMERIE"`);
    csvRows.push(`"Kỳ báo cáo: ${rangeLabel}"`);
    csvRows.push(`"Thời gian xuất: ${new Date().toLocaleString('vi-VN')}"`);
    csvRows.push('');

    csvRows.push(`"1. XẾP HẠNG SẢN PHẨM (ERD: product, volume, order_details, reviews)"`);
    csvRows.push(
      `"Mã SP","Tên Sản Phẩm","Thương Hiệu","Số Lượng Bán","Dung Tích Bán (ml)","Số Đơn","Doanh Thu (VNĐ)","Đánh Giá","Tổng Tồn Kho Biến Thể"`
    );
    for (const item of this.productLeaderboard()) {
      csvRows.push(
        `"${item.id}","${item.name}","${item.brand}","${item.unitsSold}","${item.volumeMlSold}","${item.ordersCount}","${item.revenue}","${item.rating} (${item.reviewCount})","${item.totalStock}"`
      );
    }
    csvRows.push('');

    csvRows.push(`"2. TỒN KHO BIẾN THỂ DUNG TÍCH (ERD: volume)"`);
    csvRows.push(`"Mã SP","Tên Sản Phẩm","Thương Hiệu","Dung Tích (ml)","SKU","Giá Bán","Tồn Kho (stock)","Trạng Thái"`);
    for (const v of this.volumeStockAlerts()) {
      csvRows.push(
        `"${v.productId}","${v.productName}","${v.brand}","${v.volumeMl}ml","${v.sku}","${v.price}","${v.stock}","${v.urgencyLabel}"`
      );
    }

    const csvContent = '\uFEFF' + csvRows.join('\r\n');
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `bao-cao-erd-${this.activeTimeRange()}-${new Date().toISOString().slice(0, 10)}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }

    this.actionToast.set(`Đã xuất file báo cáo kinh doanh (${rangeLabel}) thành công!`);
    setTimeout(() => this.actionToast.set(null), 4000);
  }
}
