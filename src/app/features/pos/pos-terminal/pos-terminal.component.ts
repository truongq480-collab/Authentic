import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { PosCartService } from '../../../core/services/pos-cart.service';
import { BarcodeService } from '../../../core/services/barcode.service';
import { PrintService } from '../../../core/services/print.service';
import { Perfume, PerfumeVariant } from '../../../core/models/product.model';
import { PosCartItem, PosPaymentMethod } from '../../../core/models/pos.model';
import { DecantOrderItem } from '../../../core/models/order.model';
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
export class PosTerminalComponent implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly posCartService = inject(PosCartService);
  private readonly barcodeService = inject(BarcodeService);
  private readonly printService = inject(PrintService);

  private barcodeSubscription?: Subscription;

  readonly perfumes = this.apiService.products;
  readonly brands = this.apiService.brands;
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<'all' | 'decant' | 'fullbox'>('all');
  readonly selectedBrand = signal<string>('all');

  readonly cartItems = this.posCartService.items;
  readonly subtotal = this.posCartService.subtotal;
  readonly discountPercent = this.posCartService.discountPercent;
  readonly finalTotal = this.posCartService.finalTotal;
  readonly paymentMethod = this.posCartService.paymentMethod;
  readonly customerCash = this.posCartService.customerPaid;
  readonly changeReturn = this.posCartService.changeReturn;
  readonly vietQrData = this.posCartService.vietQrData;

  readonly showQrModal = signal<boolean>(false);
  readonly showCheckoutSuccess = signal<boolean>(false);

  readonly filteredPerfumes = computed<Perfume[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const brand = this.selectedBrand().toLowerCase();

    return this.perfumes().filter((p) => {
      const matchSearch = p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
      const matchBrand = brand === 'all' || p.brand.toLowerCase() === brand;
      if (!matchSearch || !matchBrand) return false;

      if (this.selectedCategory() === 'decant') {
        return p.variants.some((v: PerfumeVariant) => v.isDecant);
      }
      if (this.selectedCategory() === 'fullbox') {
        return p.variants.some((v: PerfumeVariant) => !v.isDecant);
      }
      return true;
    });
  });

  ngOnInit(): void {
    this.barcodeService.setGlobalActive(true);
    this.barcodeSubscription = this.barcodeService.barcodeScanned$.subscribe((scannedCode) => {
      const match = this.barcodeService.findMatchByBarcode(scannedCode);
      if (match) {
        this.posCartService.addVariant(match.product, match.variant, scannedCode);
      }
    });
  }

  ngOnDestroy(): void {
    this.barcodeSubscription?.unsubscribe();
  }

  onSearchInput(val: string): void {
    this.searchQuery.set(val);
    const trimmed = val.trim();
    if (trimmed.length >= 6) {
      const match = this.barcodeService.findMatchByBarcode(trimmed);
      if (match) {
        this.posCartService.addVariant(match.product, match.variant, trimmed);
        this.searchQuery.set('');
      }
    }
  }

  addVariantToCart(product: Perfume, variant: PerfumeVariant): void {
    this.posCartService.addVariant(product, variant);
  }

  updateQuantity(cartItemId: string, delta: number): void {
    this.posCartService.updateQuantity(cartItemId, delta);
  }

  clearCart(): void {
    this.posCartService.clearCurrentCart();
  }

  setDiscount(percent: number): void {
    this.posCartService.setDiscount(percent);
  }

  setPayment(method: PosPaymentMethod): void {
    this.posCartService.setPaymentMethod(method);
    if (method === 'VIETQR') {
      this.showQrModal.set(true);
    }
  }

  completeOrder(): void {
    const items = this.cartItems();
    if (items.length === 0) return;

    const orderItems: DecantOrderItem[] = items.map((it, idx) => ({
      itemId: `ITEM-POS-${idx + 1}`,
      productId: it.product.id,
      productName: it.product.name,
      brand: it.product.brand,
      concentration: it.product.concentration,
      volumeMl: it.selectedVariant.volumeMl,
      isDecant: it.selectedVariant.isDecant,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      totalPrice: it.totalPrice,
      sourceFlaconId: `FLACON-${it.product.id.slice(5, 12)}-001 (#1)`,
      sourceBatchCode: '23241A',
      volumeToExtractPerUnitMl: it.selectedVariant.volumeMl,
      totalVolumeToExtractMl: it.selectedVariant.volumeMl * it.quantity,
      requiredVialType: it.selectedVariant.isDecant
        ? `Vỏ chai chiết Borosilicate ${it.selectedVariant.volumeMl}ml + Vòi vi hạt`
        : 'Chai gốc nguyên seal Fullbox',
      isExtracted: true,
      extractedAt: new Date().toISOString(),
      technicianName: 'Thu ngân quầy POS #01',
    }));

    const createdOrder = this.apiService.createOrder({
      orderChannel: 'POS',
      customer: {
        name: 'Khách mua trực tiếp tại quầy',
        phone: '0900000000',
      },
      items: orderItems,
      subtotal: this.subtotal(),
      discountAmount: Math.round((this.subtotal() * this.discountPercent()) / 100),
      shippingFee: 0,
      finalTotal: this.finalTotal(),
      paymentMethod: this.paymentMethod(),
      paymentStatus: 'PAID',
      cashierName: 'Lê Hoàng (Quầy #01)',
    });

    this.showCheckoutSuccess.set(true);
    this.printService.printReceipt();
    this.apiService.recordReceiptPrint(createdOrder.id);

    setTimeout(() => {
      this.showCheckoutSuccess.set(false);
      this.showQrModal.set(false);
      this.clearCart();
    }, 2500);
  }
}
