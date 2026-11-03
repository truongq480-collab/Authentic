/**
 * @file wishlist.service.ts
 * @description Centralized Reactive Wishlist Service cho Authentic Haute Parfumerie.
 * Quản lý danh sách mùi hương yêu thích toàn cục (Header Badge, Profile Wishlist, PDP Heart Button).
 * Tự động đồng bộ và lưu trữ LocalStorage an toàn (SSR-safe).
 */

import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { AuthService } from './auth.service';
import { WishlistItem } from '../models/wishlist.model';

export const INITIAL_WISHLIST_ITEMS: WishlistItem[] = [];

@Injectable({
  providedIn: 'root',
})
export class WishlistService {
  private readonly storage = inject(StorageService);
  private readonly authService = inject(AuthService);

  /** ID của tài khoản đang kích hoạt Wishlist ('guest' nếu chưa đăng nhập) */
  private readonly currentUserId = signal<string>('guest');

  /**
   * Danh sách các tuyệt tác hương thơm trong Wishlist (Reactive Signal cho tài khoản hiện tại)
   */
  readonly items = signal<WishlistItem[]>([]);

  /**
   * Tổng số lượng sản phẩm yêu thích (Derived Computed Signal đồng bộ thời gian thực)
   */
  readonly count = computed<number>(() => this.items().length);

  constructor() {
    // Tự động phân tách và chuyển đổi Wishlist theo từng tài khoản đăng nhập (Multi-tenant User Scoping)
    effect(() => {
      const user = this.authService.currentUser();
      const prevId = this.currentUserId();
      const nextId = user ? user.id : 'guest';

      this.currentUserId.set(nextId);
      this.syncWishlistOnUserChange(prevId, nextId);
    });
  }

  /**
   * Đồng bộ và tải wishlist tương ứng với tài khoản người dùng
   */
  private syncWishlistOnUserChange(previousUserId: string, newUserId: string): void {
    const newKey = this.getStorageKey(newUserId);

    // Trường hợp: Khách vãng lai vừa đăng nhập vào tài khoản cá nhân
    // Tự động gộp (merge) danh sách khách đã tim trước đó vào tài khoản vừa đăng nhập
    if (previousUserId === 'guest' && newUserId !== 'guest') {
      const guestKey = this.getStorageKey('guest');
      const guestItems = this.storage.getItem<WishlistItem[]>(guestKey, []);
      const userExistingItems = this.loadStoredWishlist(newUserId);

      if (guestItems.length > 0) {
        const merged = [...userExistingItems];
        for (const item of guestItems) {
          const exists = merged.some(
            (m) => (m.perfumeId && m.perfumeId === item.perfumeId) || m.id === item.id
          );
          if (!exists) {
            merged.push(item);
          }
        }
        // Xóa danh sách tạm của guest sau khi gộp thành công
        this.storage.removeItem(guestKey);
        this.items.set(merged);
        this.storage.setItem(newKey, merged);
        return;
      }
    }

    // Tải danh sách riêng của tài khoản đó
    const loaded = this.loadStoredWishlist(newUserId);
    this.items.set(loaded);
  }

  private loadStoredWishlist(userId: string): WishlistItem[] {
    const key = this.getStorageKey(userId);
    return this.storage.getItem<WishlistItem[]>(key, []);
  }

  private getStorageKey(userId: string): string {
    return userId === 'guest' ? 'authentic_wishlist_guest' : `authentic_wishlist_${userId}`;
  }

  /**
   * Kiểm tra một sản phẩm có nằm trong danh sách yêu thích hay không
   */
  isWishlisted(perfumeId: string): boolean {
    return this.items().some((item) => item.perfumeId === perfumeId || item.id === perfumeId);
  }

  /**
   * Thêm sản phẩm vào danh sách yêu thích của tài khoản hiện tại
   */
  addToWishlist(item: WishlistItem): void {
    if (this.isWishlisted(item.perfumeId || item.id)) {
      return;
    }
    this.items.update((list) => [item, ...list]);
    this.saveToStorage();
  }

  /**
   * Xóa sản phẩm khỏi danh sách yêu thích của tài khoản hiện tại
   */
  removeFromWishlist(idOrPerfumeId: string): void {
    this.items.update((list) =>
      list.filter((item) => item.id !== idOrPerfumeId && item.perfumeId !== idOrPerfumeId)
    );
    this.saveToStorage();
  }

  /**
   * Đảo trạng thái yêu thích (Thêm nếu chưa có, Xóa nếu đã có)
   * @returns true nếu vừa thêm vào, false nếu vừa gỡ bỏ
   */
  toggleWishlist(item: WishlistItem): boolean {
    const exists = this.isWishlisted(item.perfumeId || item.id);
    if (exists) {
      this.removeFromWishlist(item.perfumeId || item.id);
      return false;
    } else {
      this.addToWishlist(item);
      return true;
    }
  }

  /**
   * Làm rỗng danh sách yêu thích của tài khoản hiện tại
   */
  clearWishlist(): void {
    this.items.set([]);
    this.saveToStorage();
  }

  private saveToStorage(): void {
    const key = this.getStorageKey(this.currentUserId());
    this.storage.setItem(key, this.items());
  }
}
