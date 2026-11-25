/**
 * @file pos-terminal.component.ts
 * @description Trạm Thu Ngân POS Atelier (POS Terminal #01).
 * Kết nối trực tiếp MongoDB: tồn kho thật theo từng biến thể, tìm kiếm khách hàng nội bộ
 * không dùng window.prompt(), áp dụng Voucher thật, tạo đơn POS (POST /api/v1/orders)
 * kèm khấu trừ tồn kho tự động, tạm treo đơn đồng bộ PosCartService và phím tắt F1–F9.
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  OnDestroy,
  DestroyRef,
  ElementRef,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, CreateOrderDto } from '../../../core/services/api.service';
import { AuthService, UserProfile } from '../../../core/services/auth.service';
import { Product, PerfumeVariant, PerfumeConcentration } from '../../../core/models/product.model';
import { DecantOrderItem } from '../../../core/models/order.model';
import { PosCartService } from '../../../core/services/pos-cart.service';
import { BarcodeService } from '../../../core/services/barcode.service';
import { PrintService } from '../../../core/services/print.service';
import { StoreConfigService } from '../../../core/services/store-config.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

export interface PosVariantOption {
  variantId: string;
  volumeLabel: string;
  volumeMl: number;
  specTitle: string;
  price: number;
  priceShort: string;
  stock: number;
  sku: string;
  isDecant: boolean;
  isHot?: boolean;
  isFull?: boolean;
}

export interface PosPerfumeCard {
  id: string;
  name: string;
  brand: string;
  brandShort: string;
  concentration: PerfumeConcentration;
  totalStock: number;
  stockStatus: 'safe' | 'low' | 'refill';
  notes: string;
  categoryId: string;
  categoryTag: string;
  lotCode: string;
  image: string;
  category: 'nam' | 'nu' | 'unisex' | 'coffret' | 'accessory';
  isHot: boolean;
  variants: PosVariantOption[];
  rawProduct: Product;
}

export interface PosCartLineItem {
  id: string;
  productId: string;
  variantId: string;
  perfumeName: string;
  brand: string;
  concentration: PerfumeConcentration;
  volumeMl: number;
  isDecant: boolean;
  volumeLabel: string;
  specTitle: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  rawProduct: Product;
  rawVariant: PerfumeVariant;
}

export interface PosCustomerSelection {
  userId: string | null;
  phone: string;
  email: string;
  name: string;
  tier: string;
  tierBadge: string;
  points: number;
  discountRate: number;
}

const DEFAULT_GUEST_CUSTOMER: PosCustomerSelection = {
  userId: null,
  phone: '0900000000',
  email: '',
  name: 'Khách Vãng Lai (Quầy)',
  tier: 'Khách tại quầy',
  tierBadge: 'GUEST',
  points: 0,
  discountRate: 0,
};

@Component({
  selector: 'app-pos-terminal',
  imports: [CommonModule, FormsModule, CurrencyVndPipe],
  templateUrl: './pos-terminal.component.html',
  styleUrl: './pos-terminal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleGlobalKeydown($event)',
  },
})
export class PosTerminalComponent implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly posCartService = inject(PosCartService);
  private readonly barcodeService = inject(BarcodeService);
  private readonly printService = inject(PrintService);
  private readonly storeConfigService = inject(StoreConfigService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  readonly perfumes = signal<PosPerfumeCard[]>([]);
  readonly searchKeyword = signal<string>('');
  readonly selectedCategory = signal<string>('all');
  readonly selectedBrand = signal<string>('all');

  /** Danh sách thương hiệu động từ dữ liệu sản phẩm thật */
  readonly availableBrands = computed<string[]>(() => {
    const set = new Set<string>();
    for (const p of this.perfumes()) {
      if (p.brand) set.add(p.brand);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  /** Tra cứu khách hàng không dùng window.prompt() */
  readonly customerSearchQuery = signal<string>('');
  readonly customerSearchResults = signal<UserProfile[]>([]);
  readonly isSearchingCustomer = signal<boolean>(false);
  readonly showCustomerDropdown = signal<boolean>(false);
  readonly currentVip = signal<PosCustomerSelection>({ ...DEFAULT_GUEST_CUSTOMER });

  /** Giỏ hàng hiện tại quầy */
  readonly cartItems = signal<PosCartLineItem[]>([]);

  /** Mã giảm giá (Voucher) */
  readonly voucherInput = signal<string>('');
  readonly appliedVoucher = signal<{ id: string; code: string; discountAmount: number } | null>(null);
  readonly voucherError = signal<string | null>(null);

  /** Phương thức thanh toán: 'cash' | 'qr' | 'pos' */
  readonly payMethod = signal<'cash' | 'qr' | 'pos'>('cash');

  /** Thông tin ngân hàng thụ hưởng VietQR đồng bộ từ /admin/settings */
  readonly posBankInfo = computed(() => this.storeConfigService.config());

  /** Ảnh mã VietQR thật chuẩn NAPAS247 cho hóa đơn hiện tại tại quầy POS */
  readonly posVietQrUrl = computed<string>(() => {
    return this.storeConfigService.buildVietQrUrl({
      amount: this.grandTotal(),
      addInfo: 'POS AUTHENTIC',
      template: 'compact',
    });
  });

  /** Tiền khách đưa */
  readonly cashGiven = signal<number>(0);
  readonly cashGivenInputString = signal<string>('0');

  /** Trạng thái xử lý đơn */
  readonly isSubmitting = signal<boolean>(false);
  readonly lastCreatedOrderId = signal<string | null>(null);
  readonly toastMessage = signal<string | null>(null);

  /** Tính toán tiền giỏ hàng */
  readonly subtotal = computed<number>(() => {
    return this.cartItems().reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
  });

  readonly vipDiscountAmount = computed<number>(() => {
    return Math.round(this.subtotal() * this.currentVip().discountRate);
  });

  readonly voucherDiscountAmount = computed<number>(() => {
    return this.appliedVoucher()?.discountAmount ?? 0;
  });

  readonly totalDiscountAmount = computed<number>(() => {
    return Math.min(this.subtotal(), this.vipDiscountAmount() + this.voucherDiscountAmount());
  });

  readonly grandTotal = computed<number>(() => {
    return Math.max(0, this.subtotal() - this.totalDiscountAmount());
  });

  readonly changeReturn = computed<number>(() => {
    return Math.max(0, this.cashGiven() - this.grandTotal());
  });

  /** Gợi ý mệnh giá tiền mặt động theo tổng hóa đơn */
  readonly quickCashOptions = computed<number[]>(() => {
    const total = this.grandTotal();
    if (total <= 0) return [500000, 1000000, 2000000];
    const round100k = Math.ceil(total / 100000) * 100000;
    const round500k = Math.ceil(total / 500000) * 500000;
    const opts = new Set<number>([
      round100k === total ? total + 100000 : round100k,
      round500k <= round100k ? round100k + 500000 : round500k,
      round500k + 500000,
    ]);
    return Array.from(opts).slice(0, 3);
  });

  readonly filteredPerfumes = computed<PosPerfumeCard[]>(() => {
    const q = this.searchKeyword().toLowerCase().trim();
    const cat = this.selectedCategory();
    const br = this.selectedBrand().toLowerCase();

    return this.perfumes().filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q) ||
        p.lotCode.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q));

      let matchCat = true;
      if (cat === 'hot') matchCat = p.isHot;
      else if (cat === 'nam') matchCat = p.category === 'nam';
      else if (cat === 'nu') matchCat = p.category === 'nu';
      else if (cat === 'unisex') matchCat = p.category === 'unisex';
      else if (cat === 'fullbox') matchCat = p.variants.some((v) => v.isFull);
      else if (cat === 'coffret') matchCat = p.category === 'coffret';
      else if (cat === 'accessory') matchCat = p.category === 'accessory';

      const matchBrand = br === 'all' || p.brand.toLowerCase() === br;

      return matchSearch && matchCat && matchBrand;
    });
  });

  ngOnInit(): void {
    const currentProds = this.apiService.products();
    if (currentProds && currentProds.length > 0) {
      this.perfumes.set(currentProds.map((p) => this.mapProductToPosCard(p)));
    }
    this.reloadProducts();

    // Khôi phục đơn tạm giữ nếu nhân viên vừa bấm "Tiếp tục đơn" từ /pos/hold-orders
    const resumedItems = this.posCartService.items();
    if (resumedItems.length > 0) {
      this.cartItems.set(
        resumedItems.map((it) => ({
          id: it.cartItemId,
          productId: it.product.id,
          variantId: it.selectedVariant.id,
          perfumeName: it.product.name,
          brand: it.product.brand,
          concentration: it.product.concentration || 'EDP',
          volumeMl: it.selectedVariant.volumeMl,
          isDecant: it.selectedVariant.isDecant,
          volumeLabel: it.selectedVariant.isDecant
            ? `${it.selectedVariant.volumeMl}ml`
            : `${it.selectedVariant.volumeMl}ml Full`,
          specTitle: it.selectedVariant.isDecant
            ? `Ống chiết ${it.selectedVariant.volumeMl}ml borosilicate`
            : `${it.selectedVariant.volumeMl}ml Fullbox Seal`,
          sku: it.selectedVariant.sku || `${it.product.id}-${it.selectedVariant.volumeMl}ML`,
          unitPrice: it.unitPrice,
          quantity: it.quantity,
          maxStock: Math.max(it.quantity, it.selectedVariant.stock || 0),
          rawProduct: it.product,
          rawVariant: it.selectedVariant,
        }))
      );
      this.posCartService.clearCurrentCart();
    }

    this.barcodeService.setGlobalActive(true);
    this.barcodeService.barcodeScanned$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((scannedCode) => {
        this.handleBarcodeScan(scannedCode);
      });
  }

  ngOnDestroy(): void {
    this.barcodeService.setGlobalActive(false);
  }

  reloadProducts(): void {
    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods && prods.length > 0) {
          this.perfumes.set(prods.map((p) => this.mapProductToPosCard(p)));
        }
      });
  }

  private mapProductToPosCard(p: Product): PosPerfumeCard {
    const brandShort = p.brand.split(' ')[0] || p.brand;
    const totalStock = (p.variants || []).reduce((sum, v) => sum + Math.max(0, v.stock || 0), 0);
    const stockStatus: 'safe' | 'low' | 'refill' =
      totalStock <= 0 ? 'refill' : totalStock <= 5 ? 'low' : 'safe';

    const notesSummary =
      [
        ...(p.scentNotes?.top || []).slice(0, 1),
        ...(p.scentNotes?.middle || []).slice(0, 1),
        ...(p.scentNotes?.base || []).slice(0, 1),
      ].join(', ') || (p.categoryId === 'CAT-ACCESSORY' ? 'Phụ kiện san chiết' : 'Nốt hương Niche');

    let cat: PosPerfumeCard['category'] = 'unisex';
    if (p.categoryId === 'CAT-COFFRET') cat = 'coffret';
    else if (p.categoryId === 'CAT-ACCESSORY') cat = 'accessory';
    else if (p.gender === 'Men') cat = 'nam';
    else if (p.gender === 'Women') cat = 'nu';

    const variants: PosVariantOption[] = (p.variants || []).map((v) => {
      const isFull = !v.isDecant || v.volumeMl >= 50;
      const priceShort =
        v.price >= 1000000
          ? `${(v.price / 1000000).toFixed(2).replace(/\.00$/, '')}tr`
          : `${Math.round(v.price / 1000)}k`;

      return {
        variantId: v.id,
        volumeLabel: isFull ? `${v.volumeMl}ml` : `${v.volumeMl}ml`,
        volumeMl: v.volumeMl,
        specTitle: isFull
          ? `${v.volumeMl}ml Chai Fullbox Seal`
          : `Ống chiết ${v.volumeMl}ml borosilicate`,
        price: v.price,
        priceShort,
        stock: Math.max(0, v.stock || 0),
        sku: v.sku || `${p.id}-${v.volumeMl}ML`,
        isDecant: v.isDecant,
        isHot: v.volumeMl === 10 && v.isDecant,
        isFull,
      };
    });

    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      brandShort,
      concentration: p.concentration || 'EDP',
      totalStock,
      stockStatus,
      notes: notesSummary,
      categoryId: p.categoryId || 'CAT-DECANT',
      categoryTag:
        p.categoryId === 'CAT-COFFRET'
          ? 'Discovery Set'
          : p.categoryId === 'CAT-ACCESSORY'
            ? 'Phụ Kiện'
            : p.isFeatured
              ? 'Signature'
              : 'Atelier Niche',
      lotCode: (p.variants && p.variants[0]?.sku) || `SKU-${p.id.slice(-4)}`,
      image: p.images && p.images.length > 0 ? p.images[0] : '',
      category: cat,
      isHot: p.isFeatured,
      variants,
      rawProduct: p,
    };
  }

  /** 1-Touch Thêm biến thể vào giỏ POS (kiểm tra tồn kho thật) */
  quickAddToCart(perfume: PosPerfumeCard, variant: PosVariantOption): void {
    if (variant.stock <= 0) {
      this.showToast(`Biến thể ${perfume.name} (${variant.volumeLabel}) hiện đã hết hàng.`);
      return;
    }

    const existing = this.cartItems().find(
      (it) => it.productId === perfume.id && it.variantId === variant.variantId
    );

    if (existing) {
      if (existing.quantity >= variant.stock) {
        this.showToast(`Đã đạt tối đa tồn kho hiện có (${variant.stock} sản phẩm).`);
        return;
      }
      this.updateQuantity(existing.id, 1);
    } else {
      const rawVariant =
        perfume.rawProduct.variants.find((v) => v.id === variant.variantId) ||
        perfume.rawProduct.variants[0];

      const newItem: PosCartLineItem = {
        id: `pos-${perfume.id}-${variant.variantId}`,
        productId: perfume.id,
        variantId: variant.variantId,
        perfumeName: perfume.name,
        brand: perfume.brand,
        concentration: perfume.concentration,
        volumeMl: variant.volumeMl,
        isDecant: variant.isDecant,
        volumeLabel: variant.volumeLabel,
        specTitle: variant.specTitle,
        sku: variant.sku,
        unitPrice: variant.price,
        quantity: 1,
        maxStock: variant.stock,
        rawProduct: perfume.rawProduct,
        rawVariant,
      };

      this.cartItems.update((items) => [newItem, ...items]);
    }

    if (this.payMethod() === 'cash') {
      this.setCashGivenExact();
    }
    this.showToast(`Đã thêm ${perfume.name} (${variant.volumeLabel}) vào hóa đơn.`);
  }

  updateQuantity(itemId: string, delta: number): void {
    this.cartItems.update((items) =>
      items
        .map((it) => {
          if (it.id === itemId) {
            const newQty = it.quantity + delta;
            if (newQty > it.maxStock) {
              this.showToast(`Tồn kho chỉ còn ${it.maxStock} sản phẩm.`);
              return it;
            }
            return newQty > 0 ? { ...it, quantity: newQty } : null;
          }
          return it;
        })
        .filter((it): it is PosCartLineItem => it !== null)
    );
    if (this.payMethod() === 'cash') {
      this.setCashGivenExact();
    }
  }

  removeItem(itemId: string): void {
    this.cartItems.update((items) => items.filter((it) => it.id !== itemId));
    if (this.payMethod() === 'cash') {
      this.setCashGivenExact();
    }
  }

  /** Tìm kiếm khách hàng trực tiếp từ MongoDB (không dùng prompt) */
  searchCustomers(): void {
    const q = this.customerSearchQuery().trim();
    if (!q) {
      this.customerSearchResults.set([]);
      this.showCustomerDropdown.set(false);
      return;
    }

    this.isSearchingCustomer.set(true);
    this.showCustomerDropdown.set(true);
    this.authService
      .getUsers({ search: q, role: 'CUSTOMER', limit: 6 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isSearchingCustomer.set(false);
        this.customerSearchResults.set(res.items || []);
      });
  }

  selectCustomer(user: UserProfile): void {
    const tier = (user.tier || 'STANDARD').toUpperCase();
    const discountRate = tier === 'DIAMOND' ? 0.1 : tier === 'PLATINUM' ? 0.07 : tier === 'GOLD' ? 0.05 : 0;

    this.currentVip.set({
      userId: user.id,
      phone: user.phone || '0900000000',
      email: user.email || '',
      name: user.name,
      tier: tier === 'DIAMOND' ? 'VIP Diamond' : tier === 'GOLD' ? 'VIP Gold' : 'Thành viên',
      tierBadge: tier,
      points: user.points || 0,
      discountRate,
    });
    this.customerSearchQuery.set('');
    this.customerSearchResults.set([]);
    this.showCustomerDropdown.set(false);
    this.showToast(`Đã gắn khách hàng: ${user.name}`);
  }

  resetGuestCustomer(): void {
    this.currentVip.set({ ...DEFAULT_GUEST_CUSTOMER });
    this.customerSearchQuery.set('');
    this.customerSearchResults.set([]);
    this.showCustomerDropdown.set(false);
    this.showToast('Đã chuyển về Khách Vãng Lai.');
  }

  /** Áp dụng Voucher thật từ Backend */
  applyVoucherCode(): void {
    const code = this.voucherInput().trim().toUpperCase();
    this.voucherError.set(null);
    if (!code) return;

    this.apiService
      .fetchVouchers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((vouchers) => {
        const match = vouchers.find((v) => v.code.trim().toUpperCase() === code);
        if (!match) {
          this.appliedVoucher.set(null);
          this.voucherError.set(`Không tìm thấy mã ưu đãi "${code}".`);
          return;
        }
        if (match.isActive === false) {
          this.appliedVoucher.set(null);
          this.voucherError.set(`Mã "${code}" hiện đang tạm ngưng.`);
          return;
        }
        const sub = this.subtotal();
        if (match.minOrderValue && sub < match.minOrderValue) {
          this.appliedVoucher.set(null);
          this.voucherError.set(
            `Đơn tối thiểu ${match.minOrderValue.toLocaleString('vi-VN')}đ để dùng mã này.`
          );
          return;
        }
        const rawDiscount =
          match.discountType === 'PERCENTAGE'
            ? Math.round((sub * match.discountValue) / 100)
            : match.discountValue;
        const discountAmount = Math.min(sub, Math.max(0, rawDiscount));

        this.appliedVoucher.set({
          id: match.id,
          code: match.code,
          discountAmount: Math.min(sub, Math.max(0, discountAmount)),
        });
        this.showToast(
          `Đã áp dụng mã ${match.code} (-${discountAmount.toLocaleString('vi-VN')}đ)`
        );
      });
  }

  removeVoucher(): void {
    this.appliedVoucher.set(null);
    this.voucherInput.set('');
    this.voucherError.set(null);
  }

  setPaymentMethod(method: 'cash' | 'qr' | 'pos'): void {
    this.payMethod.set(method);
    if (method === 'cash') {
      this.setCashGivenExact();
    }
  }

  onCashInputChange(val: string): void {
    const rawNum = parseInt(val.replace(/[^0-9]/g, ''), 10) || 0;
    this.cashGiven.set(rawNum);
    this.cashGivenInputString.set(rawNum.toLocaleString('vi-VN'));
  }

  setCashQuick(amount: number | 'exact'): void {
    const target = amount === 'exact' ? this.grandTotal() : amount;
    this.cashGiven.set(target);
    this.cashGivenInputString.set(target.toLocaleString('vi-VN'));
  }

  setCashGivenExact(): void {
    this.setCashQuick('exact');
  }

  /** Tạm giữ đơn (Hold Bill F3) đồng bộ với PosCartService để hiển thị ở /pos/hold-orders */
  holdBill(): void {
    if (this.cartItems().length === 0) {
      this.showToast('Giỏ hàng trống, không có đơn để tạm treo.');
      return;
    }

    this.posCartService.clearCurrentCart();
    for (const item of this.cartItems()) {
      for (let i = 0; i < item.quantity; i++) {
        this.posCartService.addVariant(item.rawProduct, item.rawVariant, item.sku);
      }
    }

    this.posCartService.holdCurrentOrder(
      this.currentVip().name,
      this.currentVip().phone !== '0900000000' ? `SĐT: ${this.currentVip().phone}` : undefined
    );

    this.cartItems.set([]);
    this.removeVoucher();
    this.setCashQuick(0);
    this.showToast('Đã lưu đơn vào mục "Đơn Tạm Giữ". Sẵn sàng phục vụ khách tiếp theo.');
  }

  createNewBill(): void {
    if (this.cartItems().length > 0) {
      this.holdBill();
    } else {
      this.resetGuestCustomer();
      this.showToast('Sẵn sàng tạo hóa đơn mới.');
    }
  }

  /** Thanh toán thật: Lưu MongoDB (POST /api/v1/orders), trừ tồn kho & mở in hóa đơn K80 */
  completeCheckout(): void {
    if (this.isSubmitting()) return;
    if (this.cartItems().length === 0) {
      this.showToast('Vui lòng thêm sản phẩm vào hóa đơn trước khi thanh toán.');
      return;
    }

    if (this.payMethod() === 'cash' && this.cashGiven() < this.grandTotal()) {
      this.setCashGivenExact();
    }

    this.isSubmitting.set(true);
    const currentUser = this.authService.currentUser();
    const vip = this.currentVip();
    const paymentMethodMap: Record<'cash' | 'qr' | 'pos', 'CASH' | 'VIETQR' | 'CARD'> = {
      cash: 'CASH',
      qr: 'VIETQR',
      pos: 'CARD',
    };

    const orderItems: DecantOrderItem[] = this.cartItems().map((it) => ({
      itemId: it.id,
      productId: it.productId,
      productName: it.perfumeName,
      brand: it.brand,
      concentration: it.concentration,
      volumeMl: it.volumeMl,
      isDecant: it.isDecant,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      totalPrice: it.unitPrice * it.quantity,
      sourceBatchCode: it.sku,
      volumeToExtractPerUnitMl: it.isDecant ? it.volumeMl : 0,
      totalVolumeToExtractMl: it.isDecant ? it.volumeMl * it.quantity : 0,
      requiredVialType: it.isDecant ? `Borosilicate ${it.volumeMl}ml` : 'Fullbox Seal',
      isExtracted: true,
      technicianName: currentUser?.name || 'Thu ngân quầy',
    }));

    const dto: CreateOrderDto = {
      orderChannel: 'POS',
      userId: vip.userId || currentUser?.id || 'USR-CASHIER-01',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
      paymentMethod: paymentMethodMap[this.payMethod()],
      cashierName: currentUser?.name || 'Thu ngân quầy',
      customer: {
        name: vip.name,
        phone: vip.phone || '0900000000',
        email: vip.email || undefined,
        customerNote: `Bán trực tiếp tại quầy POS (${paymentMethodMap[this.payMethod()]})`,
      },
      items: orderItems,
      subtotal: this.subtotal(),
      discountAmount: this.totalDiscountAmount(),
      voucherId: this.appliedVoucher()?.id,
      voucherCode: this.appliedVoucher()?.code,
      shippingFee: 0,
      finalTotal: this.grandTotal(),
    };

    const createdOrder = this.apiService.createOrder(dto);
    this.lastCreatedOrderId.set(createdOrder.id);

    this.showToast(
      `Đã tạo hóa đơn ${createdOrder.id} (${createdOrder.finalTotal.toLocaleString('vi-VN')}đ) & trừ tồn kho!`
    );

    // Dọn giỏ và tải lại tồn kho mới nhất sau khi trừ kho
    this.cartItems.set([]);
    this.removeVoucher();
    this.resetGuestCustomer();
    this.setCashQuick(0);
    this.isSubmitting.set(false);

    setTimeout(() => {
      this.reloadProducts();
    }, 800);
  }

  openLastReceipt(): void {
    const id = this.lastCreatedOrderId();
    if (id) {
      this.router.navigate(['/pos/receipt', id]);
    }
  }

  printQuickReceipt(): void {
    this.printService.printReceipt();
  }

  handleBarcodeScan(code: string): void {
    const clean = code.trim().toLowerCase();
    for (const perfume of this.perfumes()) {
      const matchedVariant = perfume.variants.find((v) => v.sku.toLowerCase() === clean);
      if (matchedVariant) {
        this.quickAddToCart(perfume, matchedVariant);
        return;
      }
      if (perfume.lotCode.toLowerCase().includes(clean) || perfume.id.toLowerCase() === clean) {
        const defaultVariant = perfume.variants.find((v) => v.stock > 0) || perfume.variants[0];
        if (defaultVariant) {
          this.quickAddToCart(perfume, defaultVariant);
          return;
        }
      }
    }
    this.showToast(`Không tìm thấy sản phẩm khớp mã vạch "${code}".`);
  }

  focusSearchForScan(): void {
    const el = this.searchInputRef();
    if (el) {
      el.nativeElement.focus();
      el.nativeElement.select();
    }
    this.showToast('Sẵn sàng quét mã vạch (HID) hoặc nhập SKU vào ô tìm kiếm.');
  }

  handleGlobalKeydown(e: KeyboardEvent): void {
    if (e.key === 'F1') {
      e.preventDefault();
      this.createNewBill();
    } else if (e.key === 'F2') {
      e.preventDefault();
      const el = this.searchInputRef();
      if (el) el.nativeElement.focus();
    } else if (e.key === 'F3') {
      e.preventDefault();
      this.holdBill();
    } else if (e.key === 'F6') {
      e.preventDefault();
      this.setPaymentMethod('cash');
    } else if (e.key === 'F8') {
      e.preventDefault();
      this.setPaymentMethod('pos');
    } else if (e.key === 'F9') {
      e.preventDefault();
      this.completeCheckout();
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3500);
  }
}
