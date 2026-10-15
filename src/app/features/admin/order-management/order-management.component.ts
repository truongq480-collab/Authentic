import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { MOCK_ORDERS } from '../../../mock-data/orders.mock';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-order-management',
  imports: [CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './order-management.component.html',
  styleUrl: './order-management.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderManagementComponent {
  readonly orders = signal<Order[]>(MOCK_ORDERS);
  readonly selectedOrder = signal<Order | null>(MOCK_ORDERS[0]);
  readonly successMessage = signal<string | null>(null);

  selectOrder(order: Order): void {
    this.selectedOrder.set(order);
  }

  startDecanting(orderId: string): void {
    this.orders.update((list) =>
      list.map((o) => (o.id === orderId ? { ...o, status: 'DECANTING' as const } : o))
    );
    if (this.selectedOrder()?.id === orderId) {
      this.selectedOrder.update((o) => (o ? { ...o, status: 'DECANTING' } : null));
    }
  }

  completeDecanting(orderId: string): void {
    this.orders.update((list) =>
      list.map((o) => (o.id === orderId ? { ...o, status: 'COMPLETED' as const } : o))
    );
    if (this.selectedOrder()?.id === orderId) {
      this.selectedOrder.update((o) => (o ? { ...o, status: 'COMPLETED' } : null));
    }
    this.successMessage.set(
      `Đã hoàn tất san chiết đơn #${orderId}. Đã tự động trừ dung tích chai Flacon gốc kèm 1.5% tỷ lệ hao hụt bay hơi!`
    );
    setTimeout(() => this.successMessage.set(null), 4000);
  }
}
