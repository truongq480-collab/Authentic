/**
 * @file cart.service.ts
 * @description Service quản lý giỏ hàng trực tuyến (E-commerce Online Cart)
 * dựa trên Angular Signals và đồng bộ tự động với LocalStorage.
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { CartItem } from '../models/cart.model';
import { Product, PerfumeVariant } from '../models/product.model';
import { MOCK_PERFUMES } from '../../mock-data/perfumes.mock';

const INITIAL_CART_SAMPLE: CartItem[] = [
  {
    cartItemId: `${MOCK_PERFUMES[0].id}_${MOCK_PERFUMES[0].variants[2].id}`,
    product: MOCK_PERFUMES[0],
    selectedVariant: MOCK_PERFUMES[0].variants[2],
    quantity: 1,
    unitPrice: MOCK_PERFUMES[0].variants[2].price,
    subtotal: MOCK_PERFUMES[0].variants[2].price,
  },
  {
    cartItemId: `${MOCK_PERFUMES[1].id}_${MOCK_PERFUMES[1].variants[1].id}`,
    product: MOCK_PERFUMES[1],
    selectedVariant: MOCK_PERFUMES[1].variants[1],
    quantity: 2,
    unitPrice: MOCK_PERFUMES[1].variants[1].price,
    subtotal: MOCK_PERFUMES[1].variants[1].price * 2,
  },
];

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly storage = inject(StorageService);

  /** Danh sách các món trong giỏ hàng Online */
  readonly items = signal<CartItem[]>(
    this.storage.getItem<CartItem[]>(STORAGE_KEYS.CLIENT_CART, INITIAL_CART_SAMPLE)
  );

  /** Tổng số lượng sản phẩm trong giỏ */
  readonly itemCount = computed<number>(() => {
    return this.items().reduce((total, item) => total + item.quantity, 0);
  });

  /** Tổng tiền hàng tạm tính (VNĐ) */
  readonly subtotal = computed<number>(() => {
    return this.items().reduce((total, item) => total + item.subtotal, 0);
  });

  /**
   * Phí vận chuyển ước tính:
   * Miễn phí giao hàng toàn quốc cho đơn từ 1.000.000đ; dưới 1 triệu phí 35.000đ.
   */
  readonly shippingFee = computed<number>(() => {
    const currentSubtotal = this.subtotal();
    if (currentSubtotal === 0 || currentSubtotal >= 1000000) {
      return 0;
    }
    return 35000;
  });

  /** Tổng số tiền thanh toán cuối cùng */
  readonly finalTotal = computed<number>(() => {
    return this.subtotal() + this.shippingFee();
  });

  /**
   * Thêm sản phẩm cùng biến thể dung tích vào giỏ hàng
   */
  addItem(product: Product, variant: PerfumeVariant, quantity: number = 1, customNote?: string): void {
    if (quantity <= 0) return;

    const cartItemId = `${product.id}_${variant.id}`;

    this.items.update((currentItems) => {
      const existingIndex = currentItems.findIndex((item) => item.cartItemId === cartItemId);

      if (existingIndex >= 0) {
        const copy = [...currentItems];
        const existing = copy[existingIndex];
        const newQty = existing.quantity + quantity;
        copy[existingIndex] = {
          ...existing,
          quantity: newQty,
          subtotal: existing.unitPrice * newQty,
          customNote: customNote || existing.customNote,
        };
        return copy;
      }

      const newItem: CartItem = {
        cartItemId,
        product,
        selectedVariant: variant,
        quantity,
        unitPrice: variant.price,
        subtotal: variant.price * quantity,
        customNote,
      };

      return [...currentItems, newItem];
    });

    this.saveToStorage();
  }

  /**
   * Cập nhật số lượng của một món trong giỏ
   */
  updateQuantity(cartItemId: string, newQuantity: number): void {
    if (newQuantity <= 0) {
      this.removeItem(cartItemId);
      return;
    }

    this.items.update((currentItems) => {
      return currentItems.map((item) => {
        if (item.cartItemId === cartItemId) {
          return {
            ...item,
            quantity: newQuantity,
            subtotal: item.unitPrice * newQuantity,
          };
        }
        return item;
      });
    });

    this.saveToStorage();
  }

  /**
   * Xóa một món ra khỏi giỏ
   */
  removeItem(cartItemId: string): void {
    this.items.update((currentItems) =>
      currentItems.filter((item) => item.cartItemId !== cartItemId)
    );
    this.saveToStorage();
  }

  /**
   * Xóa toàn bộ giỏ hàng
   */
  clearCart(): void {
    this.items.set([]);
    this.saveToStorage();
  }

  private saveToStorage(): void {
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART, this.items());
  }
}
