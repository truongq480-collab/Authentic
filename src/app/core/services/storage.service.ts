/**
 * @file storage.service.ts
 * @description Service quản lý lưu trữ ngoại tuyến LocalStorage an toàn (SSR-safe),
 * hỗ trợ lưu trữ trạng thái Giỏ hàng, Đơn tạm treo POS và Kho chai gốc Flacon.
 */

import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export const STORAGE_KEYS = {
  CLIENT_CART: 'authentic_client_cart',
  POS_CURRENT_CART: 'authentic_pos_current_cart',
  POS_HOLD_ORDERS: 'authentic_pos_hold_orders',
  FLACON_INVENTORY: 'authentic_flacon_inventory',
  VIAL_INVENTORY: 'authentic_vial_inventory',
  ORDERS_HISTORY: 'authentic_orders_history',
  PRODUCTS_CATALOG: 'authentic_products_catalog',
  USER_SESSION: 'authentic_user_session',
  PENDING_ORDERS_SYNC: 'authentic_pending_orders_sync',
  INVENTORY_DEDUCTION_LOGS: 'authentic_inventory_deduction_logs',
  WISHLIST: 'authentic_wishlist_items',
  USER_ADDRESSES: 'authentic_user_addresses',
};

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

@Injectable({
  providedIn: 'root',
})
export class StorageService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  /**
   * Đọc dữ liệu từ LocalStorage với fallback mặc định nếu chạy trên SSR hoặc chưa có dữ liệu
   */
  getItem<T>(key: string, defaultValue: T): T {
    if (!this.isBrowser) {
      return defaultValue;
    }

    try {
      const serialized = localStorage.getItem(key);
      if (serialized === null) {
        return defaultValue;
      }
      return JSON.parse(serialized) as T;
    } catch (error) {
      console.warn(`[StorageService] Lỗi khi đọc key "${key}" từ LocalStorage:`, error);
      return defaultValue;
    }
  }

  /**
   * Lưu dữ liệu vào LocalStorage an toàn
   */
  setItem<T>(key: string, value: T): void {
    if (!this.isBrowser) {
      return;
    }

    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
    } catch (error) {
      console.warn(`[StorageService] Lỗi khi ghi key "${key}" vào LocalStorage:`, error);
    }
  }

  /**
   * Xóa một mục khỏi LocalStorage
   */
  removeItem(key: string): void {
    if (!this.isBrowser) {
      return;
    }

    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn(`[StorageService] Lỗi khi xóa key "${key}" khỏi LocalStorage:`, error);
    }
  }

  /**
   * Xóa toàn bộ dữ liệu ứng dụng Authentic khỏi LocalStorage
   */
  clear(): void {
    if (!this.isBrowser) {
      return;
    }

    try {
      Object.values(STORAGE_KEYS).forEach((key) => {
        localStorage.removeItem(key);
      });
    } catch (error) {
      console.warn('[StorageService] Lỗi khi dọn dẹp LocalStorage:', error);
    }
  }
}
