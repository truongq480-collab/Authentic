import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../../core/services/cart.service';
import { ApiService } from '../../../core/services/api.service';
import { DecantOrderItem } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, FormsModule, CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutComponent {
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);

  readonly cartItems = this.cartService.items;
  readonly subtotal = this.cartService.subtotal;
  readonly shippingFee = this.cartService.shippingFee;
  readonly finalTotal = this.cartService.finalTotal;

  readonly fullName = signal<string>('Nguyễn Hoàng Nam');
  readonly phone = signal<string>('0918 889 900');
  readonly address = signal<string>('Căn hộ 12.08, Landmark Plus, Bình Thạnh, TP.HCM');
  readonly notes = signal<string>('Vui lòng bọc hộp quà tặng cao cấp, dán tem mã QR...');

  readonly selectedPayment = signal<'vietqr' | 'cod' | 'card'>('vietqr');
  readonly isOrderPlaced = signal<boolean>(false);
  readonly orderCode = signal<string>('');
  readonly paidAmount = signal<number>(0);

  readonly vietQrUrl = computed<string>(() => {
    const code = this.orderCode();
    const amount = this.paidAmount();
    return `https://api.vietqr.io/image/970422-0901234567-compact2.jpg?amount=${amount}&addInfo=${code}&accountName=AUTHENTIC%20HAUTE%20PARFUMERIE`;
  });

  setPayment(method: 'vietqr' | 'cod' | 'card'): void {
    this.selectedPayment.set(method);
  }

  placeOrder(): void {
    const items = this.cartItems();
    if (items.length === 0) {
      alert('Giỏ hàng của quý khách đang trống!');
      return;
    }

    const orderItems: DecantOrderItem[] = items.map((ci, idx) => ({
      itemId: `ITEM-ONL-${idx + 1}`,
      productId: ci.product.id,
      productName: ci.product.name,
      brand: ci.product.brand,
      concentration: ci.product.concentration,
      volumeMl: ci.selectedVariant.volumeMl,
      isDecant: ci.selectedVariant.isDecant,
      quantity: ci.quantity,
      unitPrice: ci.unitPrice,
      totalPrice: ci.subtotal,
      sourceFlaconId: `FLACON-${ci.product.id.slice(5, 12)}-001 (#1)`,
      sourceBatchCode: '23241A',
      volumeToExtractPerUnitMl: ci.selectedVariant.volumeMl,
      totalVolumeToExtractMl: ci.selectedVariant.volumeMl * ci.quantity,
      requiredVialType: ci.selectedVariant.isDecant
        ? `Vỏ chai chiết Borosilicate ${ci.selectedVariant.volumeMl}ml + Vòi vi hạt mạ kim`
        : 'Chai gốc nguyên seal Fullbox',
      isExtracted: !ci.selectedVariant.isDecant,
    }));

    const finalAmount = this.finalTotal();
    const order = this.apiService.createOrder({
      orderChannel: 'ONLINE',
      customer: {
        name: this.fullName(),
        phone: this.phone(),
        shippingAddress: this.address(),
        customerNote: this.notes(),
      },
      items: orderItems,
      subtotal: this.subtotal(),
      shippingFee: this.shippingFee(),
      finalTotal: finalAmount,
      paymentMethod: this.selectedPayment() === 'vietqr' ? 'VIETQR' : this.selectedPayment() === 'cod' ? 'COD' : 'CARD',
      paymentStatus: 'UNPAID',
    });

    this.orderCode.set(order.id);
    this.paidAmount.set(finalAmount);
    this.isOrderPlaced.set(true);
    this.cartService.clearCart();
  }
}
