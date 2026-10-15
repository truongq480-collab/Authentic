import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-checkout',
  imports: [RouterLink],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutComponent {
  readonly selectedPayment = signal<'vietqr' | 'cod' | 'card'>('vietqr');
  readonly isOrderPlaced = signal<boolean>(false);
  readonly orderCode = signal<string>('ORD-2026-ONLINE-099');

  setPayment(method: 'vietqr' | 'cod' | 'card'): void {
    this.selectedPayment.set(method);
  }

  placeOrder(): void {
    this.isOrderPlaced.set(true);
  }
}
