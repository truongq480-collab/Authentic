// [FLOW-04] Tài khoản & Hậu mãi — Service Yêu thích (Guest localStorage & tự gộp lên MongoDB khi đăng nhập)
/**
 * @file wishlist.service.ts
 * @description Centralized Reactive Wishlist Service cho Authentic Haute Parfumerie.
 * Quản lý danh sách mùi hương yêu thích toàn cục (Header Badge, Profile Wishlist, PDP Heart Button).
 * Tự động đồng bộ và lưu trữ LocalStorage an toàn (SSR-safe).
 */

import { Injectable, inject, signal, computed, effect } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { of, catchError, take } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { AuthService } from './auth.service';
import { WishlistItem, ServerFavoriteDto } from '../models/wishlist.model';

export const INITIAL_WISHLIST_ITEMS: WishlistItem[] = [];

/** Sự kiện phản hồi Rich Card khi bấm nút yêu thích trên thẻ / trang chi tiết sản phẩm */
export interface WishlistToastNotification {
  id: number;
  action: 'added' | 'removed';
  productName: string;
  brand: string;
  thumbnail: string;
  price: number;
  timestamp: number;
}

@Injectable({
  providedIn: 'root',
})
export class WishlistService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly authService = inject(AuthService);

  /** ID của tài khoản đang kích hoạt Wishlist ('guest' nếu chưa đăng nhập) */
  private readonly currentUserId = signal<string>('guest');
  private lastSyncedUserId: string | null = null;

  /**
   * Danh sách sản phẩm trong Wishlist (Reactive Signal cho tài khoản hiện tại)
   */
  readonly items = signal<WishlistItem[]>([]);

  /**
   * Tổng số lượng sản phẩm yêu thích (Derived Computed Signal đồng bộ thời gian thực)
   */
  readonly count = computed<number>(() => this.items().length);

  /** Thông báo Rich Card Loại 1 khi người dùng bấm yêu thích trên sản phẩm */
  readonly lastFavoriteNotification = signal<WishlistToastNotification | null>(null);
  private favoriteToastTick = 0;
  private favoriteToastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Tự động phân tách và chuyển đổi Wishlist theo từng tài khoản đăng nhập (Multi-tenant User Scoping)
    effect(() => {
      const user = this.authService.currentUser();
      const nextId = user ? user.id : 'guest';
      const prevId = this.lastSyncedUserId ?? 'guest';

      if (this.lastSyncedUserId === nextId) {
        return;
      }

      this.lastSyncedUserId = nextId;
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

        // Đồng bộ dữ liệu lên máy chủ MongoDB (Bảng 1.3 ERD: favorites)
        const syncPayload = guestItems.map((item) => ({
          productId: item.perfumeId || item.id,
          perfumeId: item.perfumeId || item.id,
          name: item.name,
          brand: item.brand,
          notes: item.notes || '',
          tag: item.tag || '',
          decantPrice: item.decantPrice || 0,
          image: item.image || '',
        }));

        this.http
          .post<{ success: boolean; data: ServerFavoriteDto[] }>(`${environment.apiUrl}/favorites/sync`, {
            items: syncPayload,
          })
          .pipe(take(1), catchError(() => of(null)))
          .subscribe((res) => {
            if (res && res.success && Array.isArray(res.data)) {
              this.reconcileWithServerFavorites(res.data);
            }
          });
        return;
      }
    }

    // Tải danh sách riêng của tài khoản từ LocalStorage trước để UI hiển thị tức thì
    const loaded = this.loadStoredWishlist(newUserId);
    this.items.set(loaded);

    // Nếu đã đăng nhập, tải thêm bản snapshot mới nhất từ máy chủ MongoDB
    if (newUserId !== 'guest') {
      this.http
        .get<{ success: boolean; data: ServerFavoriteDto[] }>(`${environment.apiUrl}/favorites`)
        .pipe(take(1), catchError(() => of(null)))
        .subscribe((res) => {
          if (res && res.success && Array.isArray(res.data)) {
            this.reconcileWithServerFavorites(res.data);
          }
        });
    }
  }

  /**
   * Đồng bộ dữ liệu từ máy chủ với bộ nhớ cục bộ, bảo toàn các trường giao diện mở rộng
   */
  private reconcileWithServerFavorites(serverData: ServerFavoriteDto[]): void {
    if (!Array.isArray(serverData)) return;

    const currentMap = new Map(this.items().map((i) => [i.perfumeId || i.id, i]));
    const reconciled: WishlistItem[] = [];

    for (const s of serverData) {
      const key = s.perfumeId || s.productId || s.id;
      const existing = currentMap.get(key);

      if (existing) {
        reconciled.push({
          ...existing,
          name: s.name || existing.name,
          brand: s.brand || existing.brand,
          decantPrice: s.decantPrice ?? existing.decantPrice,
        });
        currentMap.delete(key);
      } else {
        reconciled.push({
          id: s.productId || s.id,
          perfumeId: s.perfumeId || s.productId || s.id,
          name: s.name,
          brand: s.brand,
          notes: s.notes || '',
          tag: s.tag || '',
          decantPrice: s.decantPrice || 0,
          image: s.image || '',
        });
      }
    }

    // Giữ lại các mục cục bộ chưa kịp ghi nhận lên server
    for (const leftover of currentMap.values()) {
      reconciled.push(leftover);
    }

    this.items.set(reconciled);
    this.saveToStorage();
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

    // Đồng bộ lên máy chủ nếu đã đăng nhập (Bảng 1.3 ERD: favorites)
    const userId = this.currentUserId();
    if (userId !== 'guest') {
      const payload = {
        userId,
        productId: item.perfumeId || item.id,
        perfumeId: item.perfumeId || item.id,
        name: item.name,
        brand: item.brand,
        notes: item.notes || '',
        tag: item.tag || '',
        decantPrice: item.decantPrice || 0,
        image: item.image || '',
      };

      this.http
        .post(`${environment.apiUrl}/favorites`, payload)
        .pipe(take(1), catchError(() => of(null)))
        .subscribe();
    }
  }

  /**
   * Xóa sản phẩm khỏi danh sách yêu thích của tài khoản hiện tại
   */
  removeFromWishlist(idOrPerfumeId: string): void {
    this.items.update((list) =>
      list.filter((item) => item.id !== idOrPerfumeId && item.perfumeId !== idOrPerfumeId)
    );
    this.saveToStorage();

    // Đồng bộ xóa trên máy chủ nếu đã đăng nhập
    const userId = this.currentUserId();
    if (userId !== 'guest') {
      this.http
        .delete(`${environment.apiUrl}/favorites/${idOrPerfumeId}?userId=${userId}`)
        .pipe(take(1), catchError(() => of(null)))
        .subscribe();
    }
  }

  /**
   * Đảo trạng thái yêu thích (Thêm nếu chưa có, Xóa nếu đã có)
   * và phát tín hiệu Rich Card (Loại 1) cho nút yêu thích trên sản phẩm.
   * @returns true nếu vừa thêm vào, false nếu vừa gỡ bỏ
   */
  toggleWishlist(item: WishlistItem): boolean {
    const exists = this.isWishlisted(item.perfumeId || item.id);
    if (exists) {
      this.removeFromWishlist(item.perfumeId || item.id);
      this.triggerFavoriteNotification(item, 'removed');
      return false;
    } else {
      this.addToWishlist(item);
      this.triggerFavoriteNotification(item, 'added');
      return true;
    }
  }

  dismissFavoriteNotification(): void {
    if (this.favoriteToastTimer) {
      clearTimeout(this.favoriteToastTimer);
      this.favoriteToastTimer = null;
    }
    this.lastFavoriteNotification.set(null);
  }

  private triggerFavoriteNotification(item: WishlistItem, action: 'added' | 'removed'): void {
    this.favoriteToastTick += 1;
    this.lastFavoriteNotification.set({
      id: this.favoriteToastTick,
      action,
      productName: item.name,
      brand: item.brand,
      thumbnail: item.image || '/images/hero-main-authentic.jpg',
      price: item.decantPrice || 0,
      timestamp: Date.now(),
    });

    if (this.favoriteToastTimer) {
      clearTimeout(this.favoriteToastTimer);
    }
    this.favoriteToastTimer = setTimeout(() => {
      this.lastFavoriteNotification.set(null);
      this.favoriteToastTimer = null;
    }, 3400);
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
