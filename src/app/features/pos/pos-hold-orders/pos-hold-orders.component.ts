import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PosCartService } from '../../../core/services/pos-cart.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-pos-hold-orders',
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './pos-hold-orders.component.html',
  styleUrl: './pos-hold-orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosHoldOrdersComponent {
  private readonly posCartService = inject(PosCartService);
  private readonly router = inject(Router);

  readonly holdOrders = this.posCartService.heldOrders;

  resumeOrder(id: string): void {
    this.posCartService.resumeHoldOrder(id);
    this.router.navigate(['/pos']);
  }

  deleteOrder(id: string): void {
    this.posCartService.deleteHoldOrder(id);
  }
}
