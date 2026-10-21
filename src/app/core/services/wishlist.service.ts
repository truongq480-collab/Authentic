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

export const INITIAL_WISHLIST_ITEMS: WishlistItem[] = [
  {
    id: 'tf-lost-cherry',
    brand: 'Tom Ford Private Blend',
    name: 'Lost Cherry EDP',
    subtitle: 'Hương Phương Đông Nữ Tính & Gợi Cảm',
    tag: 'Bán chạy - Chiết sẵn',
    collectionBadge: 'Extrait de Parfum',
    decantPrice: 890000,
    fullboxVolume: 'Fullbox 50ml',
    fullboxPrice: 8500000,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuARHMxq1QqMkKgo-6s2ioKt5HB61DiRhjtVUTWTOarsI1Q3nrBo4XKXC2w4DZcH9w9b-hLAk2n6A_fFVEcRwQ4MNemjVv10t-la3Vv-AUTeoNNGuM0neFGkbaat8QivnDlDtozhjshSyqbLk905VVmibGrZanyEm9FIDRIUCOI40glyGhGSe20UgJ_YvynQteX-uMJVaq8LcMOXQ73k_p-vmXkr_W-mvV0vg3oK2gBIoDa1pWvQJkQ-BA',
    imageAlt: 'Tom Ford Lost Cherry EDP',
    decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
    notes: 'Anh đào đen chín mọng, Rượu Liqueur ngây ngất, Hạnh nhân đắng',
    performanceNote: 'Lưu hương: 8 - 12h • Độ tỏa: 1 cánh tay',
    performanceIcon: 'schedule',
    stockStatus: 'in_stock',
    scentGroup: 'woody_smoke',
    volumeTypes: ['decant_10ml', 'fullbox'],
    perfumeId: 'PROD-TF-LC',
  },
  {
    id: 'kilian-angels-share',
    brand: 'Kilian Paris',
    name: "Angels' Share EDP",
    subtitle: 'Hương Men Say Gỗ Quý & Rượu Sồi',
    tag: 'VIP Gold -10%',
    collectionBadge: 'The Liquors',
    decantPrice: 820000,
    originalPrice: 910000,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDRnfc04fCOUtqnxKhh7rNgjhL1IsRx0-_m2plrgwGhW8ya64O3fDz84fqtTEgAFZwEkSnjdcAGTVO4LGEk4dkiTS3q_b6gESORfQbQCFB4110qg1696SMRq9vPF_pzodSYiUbAkd-D16CJRQh29OCj3Kntu7Xuym0A9PUxvhUt7lJwwxBcsiD-yWkKwljpL7pZ2c6f3vvRyMJv60tNNi-dmT93Mtjvh6jpfZ0kDs_4tAUx2JHkeGm5oQ',
    imageAlt: "Kilian Angels' Share EDP",
    decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
    notes: 'Rượu Cognac ủ thùng sồi, Quế cay, Đậu Tonka & Vani',
    performanceNote: 'Tuyệt tác best-seller mùa lễ hội',
    performanceIcon: 'award_star',
    stockStatus: 'in_stock',
    stockNote: 'Sẵn 8 ống',
    scentGroup: 'liquor_cognac',
    volumeTypes: ['decant_10ml', 'discovery_2ml'],
    perfumeId: 'PROD-KILIAN-ANGELS-SHARE',
  },
  {
    id: 'byredo-blanche',
    brand: 'Byredo Parfums',
    name: 'Blanche EDP',
    subtitle: 'Hương Khăn Bông Mới & Hoa Hồng Trắng',
    tag: 'Pure & Clean',
    collectionBadge: 'Stockholm',
    decantPrice: 690000,
    fullboxVolume: 'Fullbox 100ml',
    fullboxPrice: 6200000,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCrzFBxSsHtpUhFdZvxP6V_nw5mbRmv3FWxpQzCG4Y4BsMo_U3VnRaplK8l5WmyAVvQdfVmGU5mFpgtr_bXhmNeyNXTtGJMoAxPq_B6ANLVmMA7nfAzQsXkCoyakM6qKhsW5k4fZHo6rPiMD9jwF0MiwuqLGE1xwv-Urfu1agKe9Rh6jM4Q9sv1kiyRzKlSasgONfQixRs2miG9ezPYP17L5PvMyHhWxhypedmnBpzBcE_S3RvF7JC3Rw',
    imageAlt: 'Byredo Blanche EDP',
    decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
    notes: 'Hoa hồng trắng thanh khiết, Aldehyde, Xạ hương sạch',
    performanceNote: 'Thư thái, tinh khôi & tối giản',
    performanceIcon: 'spa',
    stockStatus: 'in_stock',
    scentGroup: 'white_floral',
    volumeTypes: ['decant_10ml', 'fullbox'],
    perfumeId: 'PROD-BYREDO-BLANCHE',
  },
  {
    id: 'fm-musc-ravageur',
    brand: 'Frederic Malle',
    name: 'Musc Ravageur',
    subtitle: 'Hương Quyến Rũ Xác Thịt Đỉnh Cao',
    tag: 'Editions de Parfums',
    collectionBadge: 'Maurice Roucel',
    decantPrice: 920000,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCJquj2eFMUzJw6igVEa0ZWgbCMMifeqhJwvKGdymUQYakF8YNUnvxld0U8z1BgxIfP9VfMV0yRR5IsNQXcgRuySk6HEb9XBB5qR7sxwbCAVwYzfe2jFeu3YQ7Cj4rVZo-0ifveAs3zpFh2Po-32nuAel7qqtconwN1_seXnHQTWBkG4wytupSiinC8Jl5EkBurYVhhDaOOv7uL0uinaslzRd2CcFH8n2VLo83UozciAg3AkfvMnDxBOQ',
    imageAlt: 'Frederic Malle Musc Ravageur',
    decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
    notes: 'Nồng nàn, gợi cảm, Hổ phách, Vani Bourbon & Quế',
    performanceNote: 'Độ bám tỏa vượt trội (>14h)',
    performanceIcon: 'local_fire_department',
    stockStatus: 'in_stock',
    stockNote: 'Bảo hành giọt cuối',
    scentGroup: 'amber_vanilla',
    volumeTypes: ['decant_10ml', 'discovery_2ml'],
    perfumeId: 'PROD-FM-MUSCRAVAGEUR',
  },
  {
    id: 'diptyque-tam-dao',
    brand: 'Diptyque Paris',
    name: 'Tam Dao EDP',
    subtitle: 'Hương Gỗ Đàn Hương Thiền Tịnh',
    tag: 'Hương Rừng Đông Dương',
    collectionBadge: 'Eau de Parfum',
    decantPrice: 750000,
    fullboxVolume: 'Fullbox 75ml',
    fullboxPrice: 5450000,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAeKpa5jV3B0wZQK8LLaW6orQ5G0z2_cz4Bya3vyes8IP4gqd3Y9yft5NAvm501KTCxw93NgkSgs864uRI25auAW-U9553sYHlnoLEv7H_UAifzv0HwXE6cN2xtRVHJ7UhO5SHB7fY90R-xGTwVfNROOThaDryUqgWgQki7z_ltslHP-DtAeQPuH9onrr6o6ksvc8PrlyLKBc2zRPFPLIiHhHmbKXac61KVCOGTqlJROr7Py3tw6n8tAg',
    imageAlt: 'Diptyque Tam Dao EDP',
    decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
    notes: 'Gỗ đàn hương Goa, Tuyết tùng & Bách bổng bềnh',
    performanceNote: 'Tĩnh tại, sang trọng & chiều sâu',
    performanceIcon: 'forest',
    stockStatus: 'in_stock',
    scentGroup: 'woody_smoke',
    volumeTypes: ['decant_10ml', 'fullbox'],
    perfumeId: 'PROD-DIPTYQUE-TAMDAO',
  },
  {
    id: 'mm-jazz-club',
    brand: 'Maison Margiela',
    name: 'Replica Jazz Club',
    subtitle: 'Hương Quán Bar Jazz Brooklyn Cổ Điển',
    tag: 'Ký Ức Brooklyn',
    collectionBadge: 'Eau de Toilette',
    decantPrice: 620000,
    fullboxVolume: 'Fullbox 100ml',
    fullboxPrice: 3950000,
    image:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAStAB2Bczcl-xtX0L9WrPerJe63hcvYz9gdA7Fbx_-SGWHieibMZhLf8jCxx26UFTLUIZbEj7NiIlzW-3h74J3Er3XAEieN_3dtMLBKei0Qnvg5D3Hs9ac0rk1gzcL9fTo5IKA_LtY05bZESkXU0LeOsBdnMqJ1Gw2TXA7OHcHRwWtL4vv1khNI1isFMbX2UdAGXgSw47C8SUGyBRBTOVOkWoI9dw2iC6qedVh4RZFd7ih2oC4JWGoSA',
    imageAlt: 'Maison Margiela Replica Jazz Club',
    decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
    notes: 'Khói xì gà êm ái, Rượu Rum ngọt ngào & Da thuộc',
    performanceNote: 'Hoàn hảo cho buổi tối hẹn hò',
    performanceIcon: 'nightlife',
    stockStatus: 'lab_aging',
    scentGroup: 'liquor_cognac',
    volumeTypes: ['decant_10ml', 'fullbox'],
    perfumeId: 'PROD-MM-JAZZCLUB',
  },
];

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
    // Chỉ tài khoản mẫu VIP Nguyễn Ngọc Trâm có sẵn danh sách yêu thích demo; khách vãng lai (guest) bắt đầu với danh sách rỗng []
    const fallback = userId === 'USR-VIP-8899' ? INITIAL_WISHLIST_ITEMS : [];
    const items = this.storage.getItem<WishlistItem[]>(key, fallback);

    // Tự động dọn dẹp nếu localStorage của guest trước đây bị gán nhầm 6 mục demo INITIAL_WISHLIST_ITEMS
    if (userId === 'guest' && items.length === 6 && items[0]?.id === 'tf-lost-cherry') {
      this.storage.removeItem(key);
      return [];
    }

    return items;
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
