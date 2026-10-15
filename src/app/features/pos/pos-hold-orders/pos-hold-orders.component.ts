import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HoldOrder } from '../../../core/models/pos.model';
import { MOCK_HOLD_ORDERS } from '../../../mock-data/orders.mock';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-pos-hold-orders',
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './pos-hold-orders.component.html',
  styleUrl: './pos-hold-orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosHoldOrdersComponent {
  readonly holdOrders = signal<HoldOrder[]>(MOCK_HOLD_ORDERS);

  resumeOrder(id: string): void {
    alert(`Khôi phục đơn tạm #${id} vào máy POS thành công!`);
  }

  deleteOrder(id: string): void {
    this.holdOrders.update((list) => list.filter((item) => item.id !== id));
  }
}
