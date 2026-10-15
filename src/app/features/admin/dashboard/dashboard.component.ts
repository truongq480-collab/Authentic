import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  readonly recentOrders = this.apiService.orders;

  readonly todayRevenue = computed<number>(() => {
    return this.recentOrders()
      .filter((o) => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + o.finalTotal, 0);
  });

  readonly pendingDecants = computed<number>(() => {
    return this.recentOrders().filter(
      (o) => o.status === 'PENDING_DECANT' || o.status === 'DECANTING'
    ).length;
  });

  readonly lowFlacons = computed<number>(() => {
    return this.inventoryService.nearEmptyAlerts().length;
  });

  readonly completedToday = computed<number>(() => {
    return this.recentOrders()
      .filter((o) => o.status === 'COMPLETED' || o.status === 'DECANTED_COMPLETED')
      .reduce((sum, o) => sum + o.items.reduce((acc, item) => acc + item.quantity, 0), 0);
  });
}
