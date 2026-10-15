import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { QuantitySelectorComponent } from '../../../shared/components/quantity-selector/quantity-selector.component';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, CurrencyVndPipe, PerfumeVolumePipe, QuantitySelectorComponent],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {
  private readonly cartService = inject(CartService);

  readonly items = this.cartService.items;
  readonly subtotal = this.cartService.subtotal;
  readonly shippingFee = this.cartService.shippingFee;
  readonly totalAmount = this.cartService.finalTotal;

  updateQuantity(cartItemId: string, newQty: number): void {
    this.cartService.updateQuantity(cartItemId, newQty);
  }

  removeItem(cartItemId: string): void {
    this.cartService.removeItem(cartItemId);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }
}
