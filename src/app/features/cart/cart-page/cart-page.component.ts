import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MOCK_PERFUMES } from '../../../mock-data/perfumes.mock';
import { CartItem } from '../../../core/models/cart.model';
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
  readonly items = signal<CartItem[]>([
    {
      cartItemId: 'item-1',
      product: MOCK_PERFUMES[0],
      selectedVariant: MOCK_PERFUMES[0].variants[2], // 10ml
      quantity: 1,
      unitPrice: MOCK_PERFUMES[0].variants[2].price,
      subtotal: MOCK_PERFUMES[0].variants[2].price,
    },
    {
      cartItemId: 'item-2',
      product: MOCK_PERFUMES[1],
      selectedVariant: MOCK_PERFUMES[1].variants[1], // 5ml
      quantity: 2,
      unitPrice: MOCK_PERFUMES[1].variants[1].price,
      subtotal: MOCK_PERFUMES[1].variants[1].price * 2,
    },
  ]);

  readonly subtotal = computed<number>(() => {
    return this.items().reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  });

  readonly shippingFee = computed<number>(() => {
    return this.subtotal() >= 1000000 ? 0 : 35000;
  });

  readonly totalAmount = computed<number>(() => {
    return this.subtotal() + this.shippingFee();
  });

  updateQuantity(index: number, newQty: number): void {
    if (newQty <= 0) {
      this.removeItem(index);
      return;
    }
    this.items.update((list) => {
      const copy = [...list];
      copy[index] = {
        ...copy[index],
        quantity: newQty,
        subtotal: copy[index].unitPrice * newQty,
      };
      return copy;
    });
  }

  removeItem(index: number): void {
    this.items.update((list) => list.filter((_, i) => i !== index));
  }
}
