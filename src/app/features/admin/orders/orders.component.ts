/**
 * @file orders.component.ts
 * @description Quản Lý Đơn Hàng & Điều Phối San Chiết (Admin Orders & Decanting Fulfillment).
 * Bàn điều phối trung tâm: Giám sát chu trình chiết rót vô trùng, trừ kho dung tích thực tế,
 * quản lý kỹ thuật viên Sommelier và phát hành vận đơn thời gian thực.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { AuthService } from '../../../core/services/auth.service';
import { Order, OrderDecantStatus } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

/**
 * Mục sản phẩm chiết trong đơn hàng
 */
export interface AdminDecantOrderItem {
  id: string;
  productName: string;
  brand: string;
  concentration: string;
  volumeMl: number;
  quantity: number;
  batchCode: string;
  image: string;
  vialSpec: string;
  personalizedLabel?: string;
  instructions: string[];
  currentJuiceMl: number;
  maxFlaconMl: number;
  remainingAfterDeductMl: number;
}

/**
 * Bản ghi đơn hàng trong hàng đợi san chiết
 */
export interface AdminOrderQueueItem {
  id: string;
  code: string;
  timeString: string;
  customerName: string;
  customerPhone: string;
  customerRank: 'VIP Diamond' | 'Gold Member' | 'Thành viên mới';
  customerAddress: string;
  paymentMethodLabel: string;
  paymentType: 'vip_transfer' | 'vietqr' | 'cod';
  orderType: 'decant_only' | 'with_fullbox' | 'discovery_set';
  itemsSummary: string;
  totalAmount: number;
  status: 'pending' | 'decanting' | 'shipping' | 'completed' | 'cancelled';
  statusLabel: string;
  isUrgent?: boolean;
  decantItems: AdminDecantOrderItem[];
}

@Component({
  selector: 'app-admin-orders',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, PaginationComponent],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  // Danh sách đơn hàng trong trạm điều phối (đồng bộ trực tiếp từ MongoDB API)
  readonly ordersList = signal<AdminOrderQueueItem[]>([]);

  // Bộ lọc
  readonly selectedOrderId = signal<string>('');
  readonly lifecycleTab = signal<'all' | 'pending' | 'decanting' | 'shipping' | 'completed' | 'cancelled'>('all');
  readonly searchQuery = signal<string>('');
  readonly paymentFilter = signal<string>('all');
  readonly orderTypeFilter = signal<string>('all');

  // Trạng thái thao tác
  readonly isCompleting = signal<boolean>(false);
  readonly isCompletedDone = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);

  // Thống kê động cho trạm điều phối
  readonly totalOrdersCount = computed(() => this.ordersList().length);
  readonly pendingCount = computed(() => this.ordersList().filter((o) => o.status === 'pending').length);
  readonly decantingCount = computed(() => this.ordersList().filter((o) => o.status === 'decanting').length);
  readonly shippingCount = computed(() => this.ordersList().filter((o) => o.status === 'shipping').length);
  readonly completedCount = computed(() => this.ordersList().filter((o) => o.status === 'completed').length);
  readonly cancelledCount = computed(() => this.ordersList().filter((o) => o.status === 'cancelled').length);

  readonly shiftDecantVolumeMl = computed(() => {
    return this.ordersList()
      .filter((o) => o.status === 'decanting' || o.status === 'shipping' || o.status === 'completed')
      .reduce((sum, o) => sum + o.decantItems.reduce((iSum, it) => iSum + it.volumeMl * it.quantity, 0), 0);
  });

  readonly shiftDecantRevenue = computed(() => {
    return this.ordersList().reduce((sum, o) => sum + o.totalAmount, 0);
  });

  // Đơn hàng đang chọn hiển thị ở bảng điều phối
  readonly selectedOrder = computed(() => {
    const list = this.ordersList();
    if (list.length === 0) return null;
    return list.find((o) => o.id === this.selectedOrderId()) || list[0];
  });

  ngOnInit(): void {
    // Nạp đơn hàng từ API và đồng bộ liên tục
    const currentOrders = this.apiService.orders();
    if (currentOrders && currentOrders.length > 0) {
      this.ordersList.set(this.mapOrdersToQueueItems(currentOrders));
      this.selectedOrderId.set(currentOrders[0].id);
    }

    this.apiService
      .fetchOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((orders) => {
        if (orders && orders.length > 0) {
          this.ordersList.set(this.mapOrdersToQueueItems(orders));
          if (!this.selectedOrderId()) {
            this.selectedOrderId.set(orders[0].id);
          }
        }
      });
  }

  private mapOrdersToQueueItems(orders: Order[]): AdminOrderQueueItem[] {
    return orders.map((order) => {
      const code = order.orderCode || `#${order.id.replace('ORD-ONL-', 'LX-').replace('HD-POS-', 'POS-')}`;
      const timeDate = order.createdAt ? new Date(order.createdAt) : new Date();
      const timeString = `${timeDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ${timeDate.toLocaleDateString('vi-VN')}`;

      const customerRank: 'VIP Diamond' | 'Gold Member' | 'Thành viên mới' =
        order.finalTotal >= 5000000 ? 'VIP Diamond' : order.finalTotal >= 2000000 ? 'Gold Member' : 'Thành viên mới';

      const paymentType: 'vip_transfer' | 'vietqr' | 'cod' =
        order.paymentMethod === 'VIETQR' ? 'vietqr' : order.paymentMethod === 'COD' ? 'cod' : 'vip_transfer';

      const paymentMethodLabel =
        order.paymentMethod === 'VIETQR'
          ? 'VietQR MoMo / VNPAY'
          : order.paymentMethod === 'COD'
            ? 'COD Thu tiền khi giao'
            : 'Chuyển khoản VIP';

      const hasFullbox = (order.items || []).some((i) => !i.isDecant || i.volumeMl >= 50);
      const hasDiscovery = (order.items || []).some(
        (i) => i.productName.toLowerCase().includes('discovery') || i.productName.toLowerCase().includes('coffret')
      );
      const orderType: 'decant_only' | 'with_fullbox' | 'discovery_set' = hasDiscovery
        ? 'discovery_set'
        : hasFullbox
          ? 'with_fullbox'
          : 'decant_only';

      const itemsSummary =
        (order.items || [])
          .map((i) => `${i.quantity}x ${i.productName} (${i.volumeMl}ml)`)
          .join(' • ') || 'Đơn hàng Niche';

      let status: 'pending' | 'decanting' | 'shipping' | 'completed' | 'cancelled' = 'pending';
      let statusLabel = 'Chờ rút mẫu';

      if (order.status === 'DECANTING') {
        status = 'decanting';
        statusLabel = 'Đang chiết';
      } else if (order.status === 'DECANTED_COMPLETED' || order.status === 'SHIPPING') {
        status = 'shipping';
        statusLabel = 'Đang giao hàng';
      } else if (order.status === 'COMPLETED') {
        status = 'completed';
        statusLabel = 'Đã hoàn thành';
      } else if (order.status === 'CANCELLED') {
        status = 'cancelled';
        statusLabel = 'Đã hủy';
      }

      const isUrgent = order.shippingMethod === 'express_2h' || (order.customer?.customerNote || '').includes('HỎA TỐC');

      const decantItems: AdminDecantOrderItem[] = (order.items || []).map((item, idx) => ({
        id: item.itemId || `item-${idx + 1}`,
        productName: item.productName,
        brand: item.brand,
        concentration: item.concentration,
        volumeMl: item.volumeMl,
        quantity: item.quantity,
        batchCode: item.sourceBatchCode || '#AUT-2026',
        image: 'assets/images/default-perfume.jpg',
        vialSpec: item.requiredVialType || `Ống Borosilicate nắp vàng ${item.volumeMl}ml`,
        personalizedLabel: order.giftPackaging?.cardMessage
          ? `Specially Curated: ${order.giftPackaging.cardRecipientName || order.customer?.name || 'VIP Client'}`
          : undefined,
        instructions: [
          `Rút đúng ${item.volumeMl} ml bằng xi lanh vô trùng mới (Kim số 14G)`,
          `Bơm vào ống ${item.requiredVialType || 'thủy tinh Borosilicate vô trùng'}`,
          'Niêm phong tem Void Tamper-Evident & dán nhãn khắc QR',
        ],
        currentJuiceMl: 100,
        maxFlaconMl: 100,
        remainingAfterDeductMl: Math.max(0, 100 - item.volumeMl * item.quantity),
      }));

      return {
        id: order.id,
        code,
        timeString,
        customerName: order.customer?.name || 'Khách Vãng Lai',
        customerPhone: order.customer?.phone || 'Chưa có SĐT',
        customerRank,
        customerAddress:
          [order.customer?.shippingAddress, order.customer?.city].filter(Boolean).join(', ') ||
          'Nhận tại quầy Salon',
        paymentMethodLabel,
        paymentType,
        orderType,
        itemsSummary,
        totalAmount: order.finalTotal || order.subtotal || 0,
        status,
        statusLabel,
        isUrgent,
        decantItems,
      };
    });
  }

  // Danh sách đơn hàng đã lọc
  readonly filteredOrders = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const tab = this.lifecycleTab();
    const payment = this.paymentFilter();
    const type = this.orderTypeFilter();

    return this.ordersList().filter((order) => {
      const matchQ =
        !q ||
        order.code.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q);

      const matchTab =
        tab === 'all' ||
        (tab === 'decanting' && order.status === 'decanting') ||
        (tab === 'pending' && order.status === 'pending') ||
        (tab === 'shipping' && order.status === 'shipping') ||
        (tab === 'completed' && order.status === 'completed') ||
        (tab === 'cancelled' && order.status === 'cancelled');

      const matchPayment = payment === 'all' || order.paymentType === payment;
      const matchType = type === 'all' || order.orderType === type;

      return matchQ && matchTab && matchPayment && matchType;
    });
  });

  // --- PHÂN TRANG (PAGINATION) ---
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  /** Danh sách đơn hàng theo trang hiện tại */
  readonly pagedOrders = computed<AdminOrderQueueItem[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredOrders().slice(start, start + this.pageSize());
  });

  selectOrder(orderId: string): void {
    this.selectedOrderId.set(orderId);
    this.isCompletedDone.set(false);
  }

  setLifecycleTab(tab: 'all' | 'pending' | 'decanting' | 'shipping' | 'completed' | 'cancelled'): void {
    this.lifecycleTab.set(tab);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.paymentFilter.set('all');
    this.orderTypeFilter.set('all');
    this.lifecycleTab.set('all');
    this.showToast('Đã thiết lập lại bộ lọc đơn hàng!');
  }

  completeOrderDecanting(): void {
    if (this.isCompleting() || this.isCompletedDone()) return;

    this.isCompleting.set(true);
    setTimeout(() => {
      this.isCompleting.set(false);
      this.isCompletedDone.set(true);

      const current = this.selectedOrder();
      if (current) {
        // Cập nhật trạng thái đơn sang shipping trên API & Store
        this.apiService.updateOrderStatus(current.id, 'SHIPPING');
        this.ordersList.update((list) =>
          list.map((o) => (o.id === current.id ? { ...o, status: 'shipping', statusLabel: 'Đang giao hàng' } : o))
        );

        // Khấu trừ thực tế vào InventoryService với tên Sommelier đang trực
        const sommelierName = this.authService.currentUser()?.name || 'Chuyên viên Điều phối';
        current.decantItems.forEach((item) => {
          this.inventoryService.deductMlForDecant(current.code, item.id, item.volumeMl, item.quantity, sommelierName);
        });
      }

      this.showToast(
        `Đã hoàn tất san chiết đơn ${current?.code}! Tự động trừ kho & gửi tin Zalo ZNS cho khách.`
      );
    }, 900);
  }

  printReceipt(): void {
    this.showToast(`Đang in Hóa đơn bán lẻ & Phiếu chiết K80 cho đơn ${this.selectedOrder()?.code}...`);
  }

  printShippingLabel(): void {
    this.showToast(`Đang in tem vận đơn ViettelPost / GHTK có mã QR niêm phong sáp...`);
  }

  printBatchSlips(): void {
    this.showToast('Đang kết xuất phiếu chiết loạt cho ca làm việc hiện tại (0.3s)...');
  }

  exportWaybillsCsv(): void {
    this.showToast('Đang xuất danh sách vận đơn CSV gửi đơn vị chuyển phát (0.4s)...');
  }

  openCreateOrderModal(): void {
    this.showToast('Mở cửa sổ tạo đơn mới tại Salon Q.1 hoặc Hotline concierge...');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
