import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { PrintService } from '../../../core/services/print.service';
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
  private readonly apiService = inject(ApiService);
  private readonly printService = inject(PrintService);

  readonly order = signal<Order | null>(null);

  constructor() {
    this.route.paramMap
      .pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const orderId = params.get('orderId');
        const found = (orderId ? this.apiService.getOrderById(orderId) : undefined) ?? this.apiService.orders()[0];
        this.order.set(found);
      });
  }

  printReceipt(): void {
    const currentOrder = this.order();
    if (currentOrder) {
      this.apiService.recordReceiptPrint(currentOrder.id);
    }
    this.printService.printReceipt();
  }
}
