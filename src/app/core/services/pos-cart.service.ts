// [FLOW-06] Bán hàng tại quầy POS — Service giỏ hàng tại quầy & tạm giữ đơn POS
/**
 * @file pos-cart.service.ts
 * @description Service quản lý giỏ hàng bán lẻ tại quầy POS (Cashier Terminal),
 * hỗ trợ tính tiền nhanh, chiết khấu, thối tiền thừa, tạm treo đơn (Hold Orders)
 * và tự sinh mã VietQR động theo chuẩn Napas247.
 */

import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { StoreConfigService } from './store-config.service';
import { PosCartItem, PosPaymentMethod, HoldOrder, VietQrData } from '../models/pos.model';
import { Product, PerfumeVariant } from '../models/product.model';

@Injectable({
  providedIn: 'root',
})
export class PosCartService {
  private readonly storage = inject(StorageService);
  private readonly storeConfig = inject(StoreConfigService);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * Trạng thái kết nối mạng tại quầy POS (Online / Offline).
   * Hỗ trợ lưu trữ đệm ngoại tuyến an toàn khi mạng Wi-Fi boutique bị ngắt.
   */
  readonly isOnline = signal<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  constructor() {
    if (typeof window !== 'undefined') {
      fromEvent(window, 'online')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.isOnline.set(true));

      fromEvent(window, 'offline')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.isOnline.set(false));
    }
  }

  /** Danh sách món hàng trong phiên tính tiền hiện tại tại quầy */
  readonly items = signal<PosCartItem[]>(
    this.storage.getItem<PosCartItem[]>(STORAGE_KEYS.POS_CURRENT_CART, [])
  );

  /** Danh sách các hóa đơn đang tạm treo tại quầy */
  readonly heldOrders = signal<HoldOrder[]>(
    this.storage.getItem<HoldOrder[]>(STORAGE_KEYS.POS_HOLD_ORDERS, [])
  );

  /** Phương thức thanh toán được chọn */
  readonly paymentMethod = signal<PosPaymentMethod>('VIETQR');

  /** Tỷ lệ chiết khấu nhanh (%) */
  readonly discountPercent = signal<number>(0);

  /** Số tiền mặt khách đưa (dùng để tính tiền thừa) */
  readonly customerPaid = signal<number>(0);

  /** Tổng tiền hàng tạm tính */
  readonly subtotal = computed<number>(() => {
    return this.items().reduce((acc, item) => acc + item.totalPrice, 0);
  });

  /** Tiền chiết khấu thực tế (VNĐ) */
  readonly discountAmount = computed<number>(() => {
    return Math.round((this.subtotal() * this.discountPercent()) / 100);
  });

  /** Tổng số tiền khách cần thanh toán */
  readonly finalTotal = computed<number>(() => {
    return Math.max(0, this.subtotal() - this.discountAmount());
  });

  /** Số tiền thối lại cho khách */
  readonly changeReturn = computed<number>(() => {
    return Math.max(0, this.customerPaid() - this.finalTotal());
  });

  /** Dữ liệu mã VietQR động chuẩn NAPAS247 đồng bộ từ StoreConfigService */
  readonly vietQrData = computed<VietQrData>(() => {
    const total = this.finalTotal();
    const cfg = this.storeConfig.config();
    const bank = this.storeConfig.activeBank();
    const orderRef = `POS-${Date.now().toString().slice(-6)}`;
    return {
      bankId: bank.code,
      accountNumber: cfg.bankAccountNumber,
      accountName: cfg.bankAccountHolder,
      amount: total,
      orderDescription: `TT ${orderRef}`,
      qrDataUrl: this.storeConfig.buildVietQrUrl({
        amount: total,
        addInfo: `TT ${orderRef}`,
        template: 'compact2',
      }),
    };
  });

  /**
   * Thêm sản phẩm và biến thể dung tích vào giỏ POS (từ thao tác bấm chạm hoặc máy quét barcode)
   */
  addVariant(product: Product, variant: PerfumeVariant, scannedBarcode?: string): void {
    const cartItemId = `pos_${product.id}_${variant.id}`;

    this.items.update((current) => {
      const idx = current.findIndex((item) => item.cartItemId === cartItemId);

      if (idx >= 0) {
        const copy = [...current];
        const existing = copy[idx];
        const newQty = existing.quantity + 1;
        copy[idx] = {
          ...existing,
          quantity: newQty,
          totalPrice: existing.unitPrice * newQty,
          scannedBarcode: scannedBarcode || existing.scannedBarcode,
        };
        return copy;
      }

      const newItem: PosCartItem = {
        cartItemId,
        product,
        selectedVariant: variant,
        quantity: 1,
        unitPrice: variant.price,
        totalPrice: variant.price,
        scannedBarcode: scannedBarcode || variant.barcode,
      };

      return [newItem, ...current];
    });

    this.saveCartToStorage();
  }

  /**
   * Tăng hoặc giảm số lượng món
   */
  updateQuantity(cartItemId: string, delta: number): void {
    this.items.update((current) => {
      const copy = [...current];
      const idx = copy.findIndex((i) => i.cartItemId === cartItemId);
      if (idx === -1) return current;

      const target = copy[idx];
      const newQty = target.quantity + delta;

      if (newQty <= 0) {
        return copy.filter((i) => i.cartItemId !== cartItemId);
      }

      copy[idx] = {
        ...target,
        quantity: newQty,
        totalPrice: target.unitPrice * newQty,
      };
      return copy;
    });

    this.saveCartToStorage();
  }

  /**
   * Xóa một món khỏi hóa đơn POS
   */
  removeItem(cartItemId: string): void {
    this.items.update((current) => current.filter((i) => i.cartItemId !== cartItemId));
    this.saveCartToStorage();
  }

  /**
   * Hủy và làm trống hóa đơn hiện tại
   */
  clearCurrentCart(): void {
    this.items.set([]);
    this.discountPercent.set(0);
    this.customerPaid.set(0);
    this.saveCartToStorage();
  }

  /**
   * Áp dụng chiết khấu nhanh theo phần trăm
   */
  setDiscount(percent: number): void {
    this.discountPercent.set(Math.max(0, Math.min(100, percent)));
  }

  /**
   * Đặt phương thức thanh toán
   */
  setPaymentMethod(method: PosPaymentMethod): void {
    this.paymentMethod.set(method);
  }

  /**
   * Đặt số tiền khách đưa
   */
  setCustomerPaid(cash: number): void {
    this.customerPaid.set(Math.max(0, cash));
  }

  /**
   * Tạm treo hóa đơn hiện tại (Hold Order) khi khách đi lấy thêm đồ
   */
  holdCurrentOrder(customerLabel: string, note?: string): boolean {
    if (this.items().length === 0) {
      return false;
    }

    const newHold: HoldOrder = {
      id: `HOLD-${Date.now().toString().slice(-4)}`,
      customerLabel: customerLabel.trim() || 'Khách tại quầy',
      items: [...this.items()],
      subtotal: this.finalTotal(),
      savedAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      note,
    };

    this.heldOrders.update((list) => [newHold, ...list]);
    this.clearCurrentCart();
    this.saveHoldOrdersToStorage();
    return true;
  }

  /**
   * Khôi phục đơn tạm treo vào màn hình tính tiền
   */
  resumeHoldOrder(holdOrderId: string): void {
    const target = this.heldOrders().find((h) => h.id === holdOrderId);
    if (!target) return;

    this.items.set([...target.items]);
    this.deleteHoldOrder(holdOrderId);
    this.saveCartToStorage();
  }

  /**
   * Xóa một đơn tạm treo
   */
  deleteHoldOrder(holdOrderId: string): void {
    this.heldOrders.update((list) => list.filter((h) => h.id !== holdOrderId));
    this.saveHoldOrdersToStorage();
  }

  private saveCartToStorage(): void {
    this.storage.setItem(STORAGE_KEYS.POS_CURRENT_CART, this.items());
  }

  private saveHoldOrdersToStorage(): void {
    this.storage.setItem(STORAGE_KEYS.POS_HOLD_ORDERS, this.heldOrders());
  }
}
