/**
 * @file orders.component.ts
 * @description Quản Lý Đơn Hàng & Giao Nhận (Admin Orders Management).
 * Tuân thủ 100% Sơ đồ ERD 17 bảng:
 * - Bảng 3.1 `payment_methods`: Phương thức thanh toán
 * - Bảng 3.2 `vouchers`: Mã ưu đãi áp dụng
 * - Bảng 3.3 `orders`: Vòng đời trạng thái, thanh toán (`payment_status`), tài chính, `cancel_reason`
 * - Bảng 3.4 `order_details`: Danh sách món snapshot (đơn giá, dung tích, số lượng)
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { Order, OrderDecantStatus, PaymentStatus, normalizeOrderStatus } from '../../../core/models/order.model';
import { PaymentMethod } from '../../../core/models/payment-method.model';
import { Product } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { OrderDetailModalComponent } from './components/order-detail-modal/order-detail-modal.component';

export type AdminOrderStatusKey = 'pending' | 'preparing' | 'shipping' | 'completed' | 'cancelled';

export interface AdminOrderLineItem {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  concentration: string;
  volumeMl: number;
  isDecant: boolean;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  image: string;
  initials: string;
}

export interface ParsedOrderNote {
  label: string;
  text: string;
  icon: string;
}

export interface AdminOrderRecord {
  id: string;
  code: string;
  channel: 'ONLINE' | 'POS';
  createdAtIso: string;
  timeString: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerNote: string;
  parsedNotes: ParsedOrderNote[];
  paymentMethodCode: string;
  paymentMethodLabel: string;
  paymentStatus: PaymentStatus;
  paymentStatusLabel: string;
  subtotal: number;
  discountAmount: number;
  voucherCode: string;
  shippingFee: number;
  totalAmount: number;
  rawStatus: OrderDecantStatus;
  statusKey: AdminOrderStatusKey;
  statusLabel: string;
  stepIndex: number;
  trackingNumber: string;
  cancelReason: string;
  isUrgent: boolean;
  itemsSummary: string;
  items: AdminOrderLineItem[];
}

@Component({
  selector: 'app-admin-orders',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PaginationComponent, OrderDetailModalComponent],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeOrderDrawer()',
  },
})
export class OrdersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly rawOrders = signal<Order[]>([]);
  readonly productsCatalog = signal<Product[]>([]);
  readonly paymentMethodsList = signal<PaymentMethod[]>([]);
  readonly brokenImageIds = signal<Set<string>>(new Set());
  private readonly pendingOpenOrderId = signal<string | null>(null);

  // Bộ lọc & phân trang
  readonly selectedOrderId = signal<string>('');
  readonly isDetailDrawerOpen = signal<boolean>(false);
  readonly lifecycleTab = signal<'all' | AdminOrderStatusKey>('all');
  readonly searchQuery = signal<string>('');
  readonly paymentMethodFilter = signal<string>('all');
  readonly paymentStatusFilter = signal<'all' | PaymentStatus>('all');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(6);

  // Thao tác cập nhật trạng thái / hủy đơn / mã vận đơn
  readonly isUpdating = signal<boolean>(false);
  readonly trackingInput = signal<string>('');
  readonly showCancelBox = signal<boolean>(false);
  readonly cancelReasonInput = signal<string>('');
  readonly toastMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const q = (params.get('q') || '').trim();
        if (q) {
          this.searchQuery.set(q);
          this.currentPage.set(1);
        }

        const orderId = (params.get('orderId') || '').trim();
        if (orderId) {
          this.pendingOpenOrderId.set(orderId);
          this.tryOpenPendingOrder();
        }
      });

    const cachedProducts = this.apiService.products();
    if (cachedProducts?.length) {
      this.productsCatalog.set(cachedProducts);
    }
    this.apiService
      .fetchProducts({ includeInactive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods?.length) {
          this.productsCatalog.set(prods);
        }
      });

    this.apiService
      .fetchPaymentMethods(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((methods) => {
        if (methods?.length) {
          this.paymentMethodsList.set(methods);
        }
      });

    const cachedOrders = this.apiService.orders();
    if (cachedOrders?.length) {
      this.rawOrders.set(cachedOrders);
      this.selectOrder(cachedOrders[0].id);
      this.tryOpenPendingOrder();
    }

    this.refreshOrders(false);
  }

  private tryOpenPendingOrder(): void {
    const target = this.pendingOpenOrderId();
    if (!target) return;
    const found = this.rawOrders().find((o) => o.id === target || o.orderCode === target);
    if (found) {
      this.pendingOpenOrderId.set(null);
      this.openOrderDrawer(found.id);
    }
  }

  refreshOrders(showFeedback = true): void {
    this.apiService
      .fetchOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((orders) => {
        if (orders) {
          this.rawOrders.set(orders);
          if (orders.length > 0 && !orders.some((o) => o.id === this.selectedOrderId())) {
            this.selectOrder(orders[0].id);
          }
          this.tryOpenPendingOrder();
          if (showFeedback) {
            this.showToast(`Đã đồng bộ ${orders.length} đơn hàng mới nhất từ MongoDB.`);
          }
        }
      });
  }

  /** Map dữ liệu đơn hàng MongoDB sang ViewModel chuẩn ERD Bảng 3.3 & 3.4 */
  readonly ordersList = computed<AdminOrderRecord[]>(() => {
    const catalog = this.productsCatalog();
    const broken = this.brokenImageIds();

    return this.rawOrders().map((order) => {
      const code = order.orderCode || order.id;
      const timeDate = order.createdAt ? new Date(order.createdAt) : new Date();
      const timeString = `${timeDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${timeDate.toLocaleDateString('vi-VN')}`;

      const pmRaw = (order.paymentMethod || 'COD').toUpperCase();
      const paymentMethodLabel =
        pmRaw === 'COD'
          ? 'COD (Tiền mặt)'
          : pmRaw === 'VIETQR'
            ? 'VietQR'
            : pmRaw === 'MOMO'
              ? 'Ví MoMo'
              : pmRaw === 'VNPAY'
                ? 'VNPay'
                : pmRaw === 'CARD'
                  ? 'Thẻ ngân hàng'
                  : pmRaw === 'CASH'
                    ? 'Tiền mặt tại quầy'
                    : order.paymentMethod;

      const paymentStatus: PaymentStatus = order.paymentStatus || 'UNPAID';
      const paymentStatusLabel =
        paymentStatus === 'PAID'
          ? 'Đã thanh toán'
          : paymentStatus === 'REFUNDED'
            ? 'Đã hoàn tiền'
            : 'Chưa thanh toán';

      const canonicalStatus = normalizeOrderStatus(order.status);
      let statusKey: AdminOrderStatusKey = 'pending';
      let statusLabel = 'Chờ xác nhận';
      if (canonicalStatus === 'CONFIRMED') {
        statusKey = 'preparing';
        statusLabel = 'Đã xác nhận';
      } else if (canonicalStatus === 'SHIPPING') {
        statusKey = 'shipping';
        statusLabel = 'Đang giao hàng';
      } else if (canonicalStatus === 'COMPLETED' && paymentStatus === 'PAID') {
        statusKey = 'completed';
        statusLabel = 'Hoàn tất';
      } else if (canonicalStatus === 'COMPLETED') {
        statusKey = 'shipping';
        statusLabel = 'Đã giao · Chờ nhận tiền';
      } else if (canonicalStatus === 'CANCELLED') {
        statusKey = 'cancelled';
        statusLabel = 'Đã hủy';
      }

      const items: AdminOrderLineItem[] = (order.items || []).map((item, idx) => {
        const matchedProd = catalog.find(
          (p) =>
            p.id === item.productId ||
            p.name.trim().toLowerCase() === (item.productName || '').trim().toLowerCase()
        );
        const itemId = item.itemId || `${order.id}-item-${idx + 1}`;
        // Ưu tiên ảnh snapshot & đơn giá tại thời điểm mua (ERD Bảng 3.4: order_details.image & price_at_purchase)
        const candidateImg = item.image || matchedProd?.thumbnail || matchedProd?.images?.[0] || '';
        const image = candidateImg && !broken.has(itemId) ? candidateImg : '';
        const snapshotUnitPrice = item.priceAtPurchase ?? item.unitPrice ?? 0;

        return {
          id: itemId,
          productId: item.productId,
          productName: item.productName,
          brand: item.brand || matchedProd?.brand || 'Authentic',
          concentration: item.concentration || 'EDP',
          volumeMl: item.volumeMl,
          isDecant: item.isDecant !== false && item.volumeMl < 50,
          quantity: item.quantity,
          unitPrice: snapshotUnitPrice,
          totalPrice: item.totalPrice || snapshotUnitPrice * item.quantity,
          image,
          initials: this.buildInitials(item.productName),
        };
      });

      const itemsSummary =
        items.map((i) => `${i.quantity}× ${i.productName} (${i.volumeMl}ml)`).join(', ') || 'Đơn hàng Authentic';

      const addressParts = [order.customer?.shippingAddress, order.customer?.city].filter(
        (part) => Boolean(part && part.trim())
      );

      const customerNote = (order.customer?.customerNote || '').trim();
      const stepIndex =
        statusKey === 'pending'
          ? 1
          : statusKey === 'preparing'
            ? 2
            : canonicalStatus === 'COMPLETED' && paymentStatus !== 'PAID'
              ? 4
              : statusKey === 'shipping'
                ? 3
                : statusKey === 'completed'
                  ? 5
                  : 0;

      return {
        id: order.id,
        code,
        channel: order.orderChannel || 'ONLINE',
        createdAtIso: order.createdAt || new Date().toISOString(),
        timeString,
        customerName: order.customer?.name || 'Khách hàng',
        customerPhone: order.customer?.phone || 'Chưa có SĐT',
        customerAddress: addressParts.join(', ') || 'Nhận trực tiếp tại Salon',
        customerNote,
        parsedNotes: this.parseCustomerNote(customerNote),
        paymentMethodCode: pmRaw,
        paymentMethodLabel,
        paymentStatus,
        paymentStatusLabel,
        subtotal: order.subtotal || 0,
        discountAmount: order.discountAmount || 0,
        voucherCode: order.voucherCode || '',
        shippingFee: order.shippingFee || 0,
        totalAmount: order.finalTotal ?? Math.max(0, (order.subtotal || 0) - (order.discountAmount || 0) + (order.shippingFee || 0)),
        rawStatus: order.status || 'PENDING_DECANT',
        statusKey,
        statusLabel,
        stepIndex,
        trackingNumber: order.trackingNumber || '',
        cancelReason: order.cancelReason || '',
        isUrgent:
          order.shippingMethod === 'express_2h' ||
          customerNote.toUpperCase().includes('HỎA TỐC'),
        itemsSummary,
        items,
      };
    });
  });

  // --- 4 CHỈ SỐ KPI THỰC TẾ TỪ MONGODB `orders` ---
  readonly totalOrdersCount = computed(() => this.ordersList().length);
  readonly pendingCount = computed(() => this.ordersList().filter((o) => o.statusKey === 'pending').length);
  readonly preparingCount = computed(() => this.ordersList().filter((o) => o.statusKey === 'preparing').length);
  readonly shippingCount = computed(() => this.ordersList().filter((o) => o.statusKey === 'shipping').length);
  readonly completedCount = computed(() => this.ordersList().filter((o) => o.statusKey === 'completed').length);
  readonly cancelledCount = computed(() => this.ordersList().filter((o) => o.statusKey === 'cancelled').length);

  readonly completionRate = computed(() => {
    const total = this.totalOrdersCount();
    if (total === 0) return 0;
    return Math.round((this.completedCount() / total) * 100);
  });

  readonly validOrdersCount = computed(() => this.ordersList().filter((o) => o.statusKey !== 'cancelled').length);

  /** Doanh thu thực thu (chỉ tính đơn PAID và chưa hủy) */
  readonly paidOrdersCount = computed(
    () => this.ordersList().filter((o) => o.statusKey !== 'cancelled' && o.paymentStatus === 'PAID').length
  );

  readonly paidRevenue = computed(() =>
    this.ordersList()
      .filter((o) => o.statusKey !== 'cancelled' && o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + o.totalAmount, 0)
  );

  /** Số tiền chờ thu (đơn hợp lệ chưa hủy nhưng đang UNPAID, chủ yếu COD / chờ CK) */
  readonly unpaidPendingRevenue = computed(() =>
    this.ordersList()
      .filter((o) => o.statusKey !== 'cancelled' && o.paymentStatus === 'UNPAID')
      .reduce((sum, o) => sum + o.totalAmount, 0)
  );

  readonly activeRevenue = computed(() =>
    this.ordersList()
      .filter((o) => o.statusKey !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0)
  );

  // --- DANH SÁCH LỌC & PHÂN TRANG ---
  readonly paymentMethodFilterOptions = computed<Array<{ id: string; code: string; name: string }>>(() => {
    const base = this.paymentMethodsList().map((pm) => ({
      id: pm.id,
      code: pm.code.toUpperCase(),
      name: pm.name,
    }));
    if (!base.some((pm) => pm.code === 'CASH')) {
      base.push({ id: 'pm-cash-pos', code: 'CASH', name: 'Tiền mặt tại quầy (POS)' });
    }
    return base;
  });

  readonly activeFilterCount = computed<number>(() => {
    let count = 0;
    if (this.searchQuery().trim()) count++;
    if (this.paymentMethodFilter() !== 'all') count++;
    if (this.paymentStatusFilter() !== 'all') count++;
    if (this.lifecycleTab() !== 'all') count++;
    return count;
  });

  /** 3 tab xử lý đang mở ưu tiên xếp FIFO (đơn cũ nhất lên trước để tránh trễ đơn) */
  readonly isOldestFirstTab = computed<boolean>(() => {
    const tab = this.lifecycleTab();
    return tab === 'pending' || tab === 'preparing' || tab === 'shipping';
  });

  readonly filteredOrders = computed<AdminOrderRecord[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const tab = this.lifecycleTab();
    const pm = this.paymentMethodFilter();
    const ps = this.paymentStatusFilter();

    const filtered = this.ordersList().filter((order) => {
      const matchQ =
        !q ||
        order.code.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q) ||
        order.itemsSummary.toLowerCase().includes(q);

      const matchTab = tab === 'all' || order.statusKey === tab;
      const matchMethod = pm === 'all' || order.paymentMethodCode === pm.toUpperCase();
      const matchPaymentStatus = ps === 'all' || order.paymentStatus === ps;

      return matchQ && matchTab && matchMethod && matchPaymentStatus;
    });

    const oldestFirst = tab === 'pending' || tab === 'preparing' || tab === 'shipping';
    return [...filtered].sort((a, b) => {
      const timeA = new Date(a.createdAtIso).getTime();
      const timeB = new Date(b.createdAtIso).getTime();
      return oldestFirst ? timeA - timeB : timeB - timeA;
    });
  });

  readonly pagedOrders = computed<AdminOrderRecord[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredOrders().slice(start, start + this.pageSize());
  });

  readonly selectedOrder = computed<AdminOrderRecord | null>(() => {
    const list = this.ordersList();
    if (list.length === 0) return null;
    return list.find((o) => o.id === this.selectedOrderId()) || list[0];
  });

  selectOrder(orderId: string): void {
    this.selectedOrderId.set(orderId);
    this.showCancelBox.set(false);
    this.cancelReasonInput.set('');
    const found = this.rawOrders().find((o) => o.id === orderId);
    this.trackingInput.set(found?.trackingNumber || '');
  }

  readonly selectedRawOrder = computed<Order | null>(() => {
    if (!this.isDetailDrawerOpen()) return null;
    const id = this.selectedOrderId();
    if (!id) return null;
    return this.rawOrders().find((o) => o.id === id) ?? null;
  });

  onOrderUpdatedFromModal(updated: Order): void {
    this.rawOrders.update((list) => list.map((o) => (o.id === updated.id ? updated : o)));
  }

  openOrderDrawer(orderId: string): void {
    this.selectOrder(orderId);
    this.isDetailDrawerOpen.set(true);
  }

  closeOrderDrawer(): void {
    this.isDetailDrawerOpen.set(false);
    this.showCancelBox.set(false);
  }

  copyText(value: string, label: string): void {
    if (!value) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    this.showToast(`Đã sao chép ${label}: ${value}`);
  }

  /** Tách chuỗi ghi chú checkout (phân tách bởi `|`) thành các thẻ nghiệp vụ trực quan cho khâu đóng gói */
  private parseCustomerNote(note: string): ParsedOrderNote[] {
    if (!note) return [];
    return note
      .split('|')
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const clean = part.replace(/^\[|\]$/g, '').trim();
        const upper = clean.toUpperCase();
        if (upper.includes('HỎA TỐC') || upper.includes('BẢO ÔN')) {
          return { label: 'Vận chuyển', text: clean, icon: 'bolt' };
        }
        if (upper.includes('GÓI QUÀ') || upper.includes('HỘP NHUNG')) {
          return { label: 'Gói quà', text: clean, icon: 'redeem' };
        }
        if (upper.startsWith('THIỆP')) {
          return { label: 'Thiệp chúc', text: clean.replace(/^Thiệp[^:]*:\s*/i, '').trim() || clean, icon: 'mail' };
        }
        if (upper.startsWith('MẪU THỬ')) {
          return { label: 'Mẫu thử tặng kèm', text: clean.replace(/^Mẫu thử[^:]*:\s*/i, '').trim() || clean, icon: 'science' };
        }
        if (upper.startsWith('DẶN DÒ')) {
          return { label: 'Dặn dò giao hàng', text: clean.replace(/^Dặn dò:\s*/i, '').trim() || clean, icon: 'sticky_note_2' };
        }
        return { label: 'Ghi chú', text: clean, icon: 'notes' };
      });
  }

  setLifecycleTab(tab: 'all' | AdminOrderStatusKey): void {
    this.lifecycleTab.set(tab);
    this.currentPage.set(1);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.currentPage.set(1);
  }

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.paymentMethodFilter.set('all');
    this.paymentStatusFilter.set('all');
    this.lifecycleTab.set('all');
    this.currentPage.set(1);
  }

  onItemImageError(itemId: string): void {
    this.brokenImageIds.update((prev) => {
      const next = new Set(prev);
      next.add(itemId);
      return next;
    });
  }

  /** Cập nhật trạng thái đơn hàng hoặc thanh toán xuống MongoDB (PATCH /api/v1/orders/:id/status) */
  updateOrderWorkflow(
    order: AdminOrderRecord,
    payload: {
      status?: OrderDecantStatus;
      paymentStatus?: PaymentStatus;
      cancelReason?: string;
      trackingNumber?: string;
    },
    successMsg: string
  ): void {
    if (this.isUpdating()) return;
    this.isUpdating.set(true);

    this.apiService
      .updateOrderWorkflowApi(order.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        this.isUpdating.set(false);
        if (updated) {
          this.rawOrders.update((list) => list.map((o) => (o.id === order.id ? updated : o)));
          this.showCancelBox.set(false);
          this.cancelReasonInput.set('');
          this.showToast(successMsg);
        } else {
          this.showToast('Không thể cập nhật đơn hàng lên máy chủ. Vui lòng kiểm tra kết nối Backend.');
        }
      });
  }

  advanceOrderStatus(order: AdminOrderRecord): void {
    if (order.statusKey === 'pending') {
      this.updateOrderWorkflow(
        order,
        { status: 'CONFIRMED' },
        `Đã xác nhận đơn ${order.code} (CONFIRMED).`
      );
    } else if (order.statusKey === 'preparing') {
      this.updateOrderWorkflow(
        order,
        { status: 'SHIPPING' },
        `Đơn ${order.code} đã bàn giao vận chuyển → Đang giao hàng (SHIPPING).`
      );
    } else if (order.statusKey === 'shipping') {
      if (order.paymentStatus !== 'PAID') {
        this.showToast(
          `Chưa thể hoàn tất đơn ${order.code}: vui lòng xác nhận Đã nhận tiền (PAID) trước khi chốt hoàn tất (áp dụng cho cả QR & COD).`
        );
        return;
      }
      this.updateOrderWorkflow(
        order,
        { status: 'COMPLETED' },
        `Đơn ${order.code} đã nhận đủ tiền và giao hàng thành công → Hoàn tất!`
      );
    }
  }

  /**
   * Kiểm tra luật chuyển trạng thái thanh toán hợp lệ theo ma trận nghiệp vụ (Payment Guardrails)
   */
  canSetPaymentStatus(order: AdminOrderRecord, target: PaymentStatus): boolean {
    if (order.paymentStatus === target) return true;
    if (order.paymentStatus === 'REFUNDED') return false;

    if (target === 'REFUNDED') {
      return order.paymentStatus === 'PAID' && (order.statusKey === 'cancelled' || order.statusKey === 'completed');
    }
    if (target === 'UNPAID') {
      return order.statusKey !== 'completed' && order.statusKey !== 'cancelled';
    }
    if (target === 'PAID') {
      return order.statusKey !== 'cancelled';
    }
    return false;
  }

  getPaymentStatusTooltip(order: AdminOrderRecord, target: PaymentStatus): string {
    if (order.paymentStatus === target) return 'Trạng thái thanh toán hiện tại';
    if (order.paymentStatus === 'REFUNDED') return 'Đơn đã chốt hoàn tiền, không thể đổi ngược';
    if (target === 'REFUNDED') {
      if (order.paymentStatus !== 'PAID') return 'Chỉ hoàn tiền khi đơn đã thanh toán';
      if (order.statusKey !== 'cancelled' && order.statusKey !== 'completed') {
        return 'Chỉ hoàn tiền khi đơn đã hủy hoặc đã hoàn thành';
      }
      return 'Xác nhận đã hoàn tiền lại cho khách hàng';
    }
    if (target === 'UNPAID' && order.statusKey === 'completed') {
      return 'Đơn đã hoàn thành không thể chuyển về Chưa thanh toán';
    }
    if (target === 'PAID' && order.statusKey === 'cancelled') {
      return 'Không thể đánh dấu Đã thanh toán trên đơn đã hủy';
    }
    return '';
  }

  updatePaymentStatus(order: AdminOrderRecord, nextPaymentStatus: PaymentStatus): void {
    if (order.paymentStatus === nextPaymentStatus || !this.canSetPaymentStatus(order, nextPaymentStatus)) return;
    const label =
      nextPaymentStatus === 'PAID'
        ? 'Đã thanh toán'
        : nextPaymentStatus === 'REFUNDED'
          ? 'Đã hoàn tiền'
          : 'Chưa thanh toán';
    this.updateOrderWorkflow(
      order,
      { paymentStatus: nextPaymentStatus },
      `Đã cập nhật thanh toán đơn ${order.code} sang "${label}".`
    );
  }

  saveTrackingNumber(order: AdminOrderRecord): void {
    const code = this.trackingInput().trim();
    if (!code) {
      this.showToast('Vui lòng nhập mã vận đơn trước khi lưu.');
      return;
    }
    this.updateOrderWorkflow(
      order,
      { trackingNumber: code },
      `Đã lưu mã vận đơn "${code}" cho đơn ${order.code}.`
    );
  }

  confirmCancelOrder(order: AdminOrderRecord): void {
    const reason = this.cancelReasonInput().trim();
    if (!reason) {
      this.showToast('Vui lòng nhập lý do hủy đơn trước khi xác nhận.');
      return;
    }
    this.updateOrderWorkflow(
      order,
      { status: 'CANCELLED', cancelReason: reason },
      `Đã hủy đơn ${order.code} và tự động hoàn trả tồn kho biến thể.`
    );
  }

  printOrderSlip(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  /** Xuất danh sách đơn hàng đã lọc ra tệp CSV chuẩn UTF-8 */
  exportOrdersCsv(): void {
    const list = this.filteredOrders();
    const rows = [
      [
        'Mã đơn',
        'Ngày đặt',
        'Kênh',
        'Khách hàng',
        'SĐT',
        'Phương thức TT',
        'Trạng thái TT',
        'Trạng thái đơn',
        'Tạm tính',
        'Giảm giá',
        'Phí ship',
        'Tổng thanh toán',
      ],
      ...list.map((o) => [
        o.code,
        o.timeString,
        o.channel,
        o.customerName,
        o.customerPhone,
        o.paymentMethodLabel,
        o.paymentStatusLabel,
        o.statusLabel,
        String(o.subtotal),
        String(o.discountAmount),
        String(o.shippingFee),
        String(o.totalAmount),
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `authentic-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Đã xuất file CSV gồm ${list.length} đơn hàng!`);
  }

  private buildInitials(name: string): string {
    const parts = (name || 'AU').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return (parts[0] || 'AU').slice(0, 2).toUpperCase();
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
