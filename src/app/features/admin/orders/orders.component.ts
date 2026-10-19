/**
 * @file orders.component.ts
 * @description Quản lý Đơn Hàng & Trạm San Chiết Phòng Lab (Admin Orders Management).
 * Cho phép theo dõi quy trình từ lúc khách đặt, đưa vào phòng Lab vô trùng chiết rót,
 * in tem niêm phong sáp ong và chuyển phát xe lạnh.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { Order } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';

@Component({
  selector: 'app-admin-orders',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  readonly orders = this.apiService.orders;
  readonly selectedOrder = signal<Order | null>(this.orders()[0] ?? null);
  readonly statusFilter = signal<string>('all');
  readonly searchQuery = signal<string>('');
  readonly toastMessage = signal<string | null>(null);

  // Filtered orders
  readonly filteredOrders = computed(() => {
    const filter = this.statusFilter();
    const q = this.searchQuery().toLowerCase().trim();

    return this.orders().filter(o => {
      const matchFilter = filter === 'all' || o.status === filter;
      const matchQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        (o.customer.shippingAddress && o.customer.shippingAddress.toLowerCase().includes(q));

      return matchFilter && matchQuery;
    });
  });

  selectOrder(order: Order): void {
    this.selectedOrder.set(order);
  }

  startDecanting(orderId: string): void {
    this.apiService.updateOrderStatus(orderId, 'DECANTING');
    const updated = this.apiService.getOrderById(orderId);
    if (updated) {
      this.selectedOrder.set(updated);
    }
    this.showToast('Đã bắt đầu quy trình chiết xuất vô trùng tại phòng Lab!');
  }

  completeDecanting(orderId: string): void {
    const order = this.apiService.getOrderById(orderId);
    if (!order) return;

    let totalMlDeducted = 0;
    for (const item of order.items) {
      if (item.volumeMl > 0) {
        this.inventoryService.deductMlForDecant(
          orderId,
          item.productId,
          item.volumeMl,
          item.quantity,
          'Kỹ thuật viên Lab'
        );
        totalMlDeducted += item.volumeMl * item.quantity;
      }
    }

    this.apiService.updateOrderStatus(orderId, 'DECANTED_COMPLETED');
    const updated = this.apiService.getOrderById(orderId);
    if (updated) {
      this.selectedOrder.set(updated);
    }

    this.showToast(`Hoàn tất chiết xuất! Đã trừ ${totalMlDeducted}ml từ các Flacon gốc.`);
  }

  printVialLabel(orderNumber: string): void {
    this.showToast(`Đã gửi lệnh in tem niêm phong K80 có mã QR cho đơn ${orderNumber}.`);
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
