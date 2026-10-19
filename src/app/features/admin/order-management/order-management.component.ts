import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-order-management',
  imports: [CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './order-management.component.html',
  styleUrl: './order-management.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderManagementComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  readonly orders = this.apiService.orders;
  readonly selectedOrder = signal<Order | null>(this.orders()[0] ?? null);
  readonly successMessage = signal<string | null>(null);

  selectOrder(order: Order): void {
    this.selectedOrder.set(order);
  }

  startDecanting(orderId: string): void {
    this.apiService.updateOrderStatus(orderId, 'DECANTING');
    const updated = this.apiService.getOrderById(orderId);
    if (updated) {
      this.selectedOrder.set(updated);
    }
  }

  completeDecanting(orderId: string): void {
    const order = this.apiService.getOrderById(orderId);
    if (!order) return;

    let totalMlDeducted = 0;
    for (const item of order.items) {
      if (item.isDecant) {
        this.inventoryService.deductMlForDecant(
          order.id,
          item.productId,
          item.volumeMl,
          item.quantity,
          'Kỹ thuật viên Lab Trương Trọng'
        );
        this.apiService.markOrderItemExtracted(order.id, item.itemId, 'Kỹ thuật viên Lab Trương Trọng');
        totalMlDeducted += item.volumeMl * item.quantity * 1.015;
      }
    }

    this.apiService.updateOrderStatus(orderId, 'COMPLETED');
    const updated = this.apiService.getOrderById(orderId);
    if (updated) {
      this.selectedOrder.set(updated);
    }

    this.successMessage.set(
      `Đã hoàn tất san chiết đơn #${orderId}! Tổng dung tích khấu trừ từ Flacon Chai #1: ${totalMlDeducted.toFixed(2)}ml (gồm 1.5% tỷ lệ hao hụt bay hơi và tráng xi-lanh).`
    );
    setTimeout(() => this.successMessage.set(null), 5000);
  }

  /**
   * In tem nhãn Borosilicate chống mờ cồn cho lọ chiết
   */
  printDecantLabel(productName: string, volumeMl: number): void {
    this.successMessage.set(
      `Đã in tem nhãn Borosilicate chống mờ cồn cho lọ "${productName} ${volumeMl}ml"!`
    );
    setTimeout(() => this.successMessage.set(null), 4000);
  }
}
