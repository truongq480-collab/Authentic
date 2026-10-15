import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MOCK_ORDERS } from '../../../mock-data/orders.mock';
import { Order } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';

@Component({
  selector: 'app-receipt-preview',
  imports: [RouterLink, CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './receipt-preview.component.html',
  styleUrl: './receipt-preview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceiptPreviewComponent {
  private readonly route = inject(ActivatedRoute);

  readonly order = signal<Order | null>(null);

  constructor() {
    this.route.paramMap.subscribe((params) => {
      const orderId = params.get('orderId');
      const found = MOCK_ORDERS.find((o) => o.id === orderId) ?? MOCK_ORDERS[0];
      this.order.set(found);
    });
  }

  printReceipt(): void {
    window.print();
  }
}
