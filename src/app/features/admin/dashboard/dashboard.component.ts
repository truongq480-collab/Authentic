import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { MOCK_ORDERS } from '../../../mock-data/orders.mock';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  readonly todayRevenue = signal<number>(28650000);
  readonly pendingDecants = signal<number>(3);
  readonly lowFlacons = signal<number>(1);
  readonly completedToday = signal<number>(24);
  readonly recentOrders = signal<Order[]>(MOCK_ORDERS);
}
