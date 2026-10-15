import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MOCK_PERFUMES } from '../../../mock-data/perfumes.mock';
import { Perfume, PerfumeVariant } from '../../../core/models/product.model';
import { PosCartItem, PosPaymentMethod } from '../../../core/models/pos.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';
import { AutoFocusDirective } from '../../../shared/directives/auto-focus.directive';

@Component({
  selector: 'app-pos-terminal',
  imports: [CurrencyVndPipe, PerfumeVolumePipe, AutoFocusDirective],
  templateUrl: './pos-terminal.component.html',
  styleUrl: './pos-terminal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosTerminalComponent {
  readonly perfumes = signal<Perfume[]>(MOCK_PERFUMES);
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<string>('all');

  readonly cartItems = signal<PosCartItem[]>([
    {
      cartItemId: 'pos-item-1',
      product: MOCK_PERFUMES[0],
      selectedVariant: MOCK_PERFUMES[0].variants[2], // 10ml
      quantity: 1,
      unitPrice: MOCK_PERFUMES[0].variants[2].price,
      totalPrice: MOCK_PERFUMES[0].variants[2].price,
      scannedBarcode: MOCK_PERFUMES[0].variants[2].barcode,
    },
    {
      cartItemId: 'pos-item-2',
      product: MOCK_PERFUMES[2],
      selectedVariant: MOCK_PERFUMES[2].variants[1], // 5ml
      quantity: 1,
      unitPrice: MOCK_PERFUMES[2].variants[1].price,
      totalPrice: MOCK_PERFUMES[2].variants[1].price,
      scannedBarcode: MOCK_PERFUMES[2].variants[1].barcode,
    },
  ]);

  readonly paymentMethod = signal<PosPaymentMethod>('VIETQR');
  readonly discountPercent = signal<number>(0);
  readonly customerCash = signal<number>(2000000);
  readonly showQrModal = signal<boolean>(false);
  readonly showCheckoutSuccess = signal<boolean>(false);

  readonly subtotal = computed<number>(() => {
    return this.cartItems().reduce((acc, item) => acc + item.totalPrice, 0);
  });

  readonly discountAmount = computed<number>(() => {
    return Math.round((this.subtotal() * this.discountPercent()) / 100);
  });

  readonly finalTotal = computed<number>(() => {
    return Math.max(0, this.subtotal() - this.discountAmount());
  });

  readonly changeReturn = computed<number>(() => {
    return Math.max(0, this.customerCash() - this.finalTotal());
  });

  readonly filteredPerfumes = computed<Perfume[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    return this.perfumes().filter((p) => {
      const matchName = p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
      if (this.selectedCategory() === 'decant') {
        return matchName && p.variants.some((v: PerfumeVariant) => v.isDecant);
      }
      if (this.selectedCategory() === 'fullbox') {
        return matchName && p.variants.some((v: PerfumeVariant) => !v.isDecant);
      }
      return matchName;
    });
  });

  addVariantToCart(product: Perfume, variant: PerfumeVariant): void {
    const existingIndex = this.cartItems().findIndex(
      (item) => item.product.id === product.id && item.selectedVariant.id === variant.id
    );

    if (existingIndex >= 0) {
      this.cartItems.update((items) => {
        const copy = [...items];
        const old = copy[existingIndex];
        const newQty = old.quantity + 1;
        copy[existingIndex] = {
          ...old,
          quantity: newQty,
          totalPrice: old.unitPrice * newQty,
        };
        return copy;
      });
    } else {
      const newItem: PosCartItem = {
        cartItemId: `pos-${Date.now()}-${variant.id}`,
        product,
        selectedVariant: variant,
        quantity: 1,
        unitPrice: variant.price,
        totalPrice: variant.price,
        scannedBarcode: variant.barcode,
      };
      this.cartItems.update((items) => [newItem, ...items]);
    }
  }

  updateQuantity(index: number, delta: number): void {
    this.cartItems.update((items) => {
      const copy = [...items];
      const target = copy[index];
      const newQty = target.quantity + delta;
      if (newQty <= 0) {
        return copy.filter((_, i) => i !== index);
      }
      copy[index] = {
        ...target,
        quantity: newQty,
        totalPrice: target.unitPrice * newQty,
      };
      return copy;
    });
  }

  clearCart(): void {
    this.cartItems.set([]);
  }

  setPayment(method: PosPaymentMethod): void {
    this.paymentMethod.set(method);
    if (method === 'VIETQR') {
      this.showQrModal.set(true);
    }
  }

  completeOrder(): void {
    this.showCheckoutSuccess.set(true);
    setTimeout(() => {
      this.showCheckoutSuccess.set(false);
      this.showQrModal.set(false);
      this.clearCart();
    }, 2500);
  }
}
