/**
 * @file cart.service.ts
 * @description Service quản lý giỏ hàng trực tuyến (E-commerce Online Cart)
 * dựa trên Angular Signals và đồng bộ tự động với LocalStorage.
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { take, catchError, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { ApiService } from './api.service';
import { StoreConfigService } from './store-config.service';
import { CartItem, ServerCartItemDto } from '../models/cart.model';
import { Product, PerfumeVariant } from '../models/product.model';
import { GiftBoxType, CalligraphyStyle } from '../models/order.model';

/** Thông tin một mã ưu đãi tải trực tiếp từ collection `vouchers` trong MongoDB (ERD 3.2) */
export interface AvailableVoucher {
  id?: string;
  code: string;
  discount: number;
  label: string;
  desc: string;
  discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue?: number;
  minOrderValue?: number;
  maxDiscount?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  usedCount?: number;
  isActive?: boolean;
  isExclusive?: boolean; // Đặc quyền độc quyền Hội Viên Privé Club
}

/** Kết quả đánh giá điều kiện áp dụng thật của một mã Voucher theo giỏ hàng hiện tại */
export interface VoucherEligibilityResult {
  eligible: boolean;
  reason: string;
  discountAmount: number;
}

/** Sự kiện phản hồi trực quan khi vừa thêm sản phẩm vào giỏ hàng */
export interface CartAddedNotification {
  id: number;
  productName: string;
  brand: string;
  variantLabel: string;
  thumbnail: string;
  price: number;
  quantity: number;
  timestamp: number;
}

export const DEFAULT_AVAILABLE_VOUCHERS: AvailableVoucher[] = [];

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly apiService = inject(ApiService, { optional: true });
  private readonly storeConfig = inject(StoreConfigService);

  constructor() {
    this.syncVouchersFromApi();
    const initialUser = this.resolveInitialUserId();
    if (initialUser !== 'guest') {
      this.fetchServerCart(initialUser);
    }
  }

  /** Làm mới danh sách voucher trực tiếp từ MongoDB (GET /api/v1/vouchers) */
  refreshVouchers(): void {
    this.syncVouchersFromApi();
  }

  private syncVouchersFromApi(): void {
    if (!this.apiService) return;
    this.apiService
      .fetchVouchers()
      .pipe(take(1))
      .subscribe({
        next: (vouchers) => {
          if (Array.isArray(vouchers)) {
            const apiList: AvailableVoucher[] = vouchers
              .filter((v) => v.isActive)
              .map((v) => {
                const isPercent = v.discountType === 'PERCENTAGE';
                return {
                  id: v.id,
                  code: v.code.trim().toUpperCase(),
                  discount: isPercent ? 0 : v.discountValue,
                  label: `${v.code} (${isPercent ? `Giảm ${v.discountValue}%` : `-${v.discountValue.toLocaleString('vi-VN')}₫`})`,
                  desc: v.title || v.description || v.code,
                  discountType: v.discountType,
                  discountValue: v.discountValue,
                  minOrderValue: v.minOrderValue ?? 0,
                  maxDiscount: v.maxDiscount,
                  startDate: v.startDate,
                  endDate: v.endDate,
                  usageLimit: v.usageLimit,
                  usedCount: v.usedCount ?? 0,
                  isActive: v.isActive,
                  isExclusive: v.isDecantOffset,
                };
              });
            this.availableVouchers.set(apiList);
            this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_available_vouchers', apiList);
          }
        },
        error: () => {},
      });
  }

  /** ID của tài khoản đang kích hoạt giỏ hàng ('guest' nếu chưa đăng nhập) */
  readonly currentUserId = signal<string>(this.resolveInitialUserId());

  /** Danh sách các món trong giỏ hàng Online (theo từng User Scope) */
  readonly items = signal<CartItem[]>(
    this.loadItemsForUser(this.resolveInitialUserId())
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
   * Danh sách cartItemId đang bị bỏ tích chọn thanh toán (Opt-out Selection):
   * Mọi sản phẩm mặc định đều được tích chọn sẵn khi thêm mới hoặc tải lại trang.
   */
  private readonly unselectedItemIds = signal<string[]>([]);

  /** Danh sách các món đang được tích chọn để thanh toán */
  readonly selectedItems = computed<CartItem[]>(() => {
    const excluded = new Set(this.unselectedItemIds());
    return this.items().filter((item) => !excluded.has(item.cartItemId));
  });

  /** Tổng số lượng chai/sản phẩm trong nhóm được tích chọn */
  readonly selectedQuantityCount = computed<number>(() => {
    return this.selectedItems().reduce((total, item) => total + item.quantity, 0);
  });

  /** Trạng thái đã tích chọn tất cả sản phẩm trong giỏ */
  readonly isAllSelected = computed<boolean>(() => {
    const all = this.items();
    return all.length > 0 && this.selectedItems().length === all.length;
  });

  /** Trạng thái tích chọn một phần (dùng cho indeterminate của checkbox Chọn tất cả) */
  readonly isPartiallySelected = computed<boolean>(() => {
    const selectedCount = this.selectedItems().length;
    return selectedCount > 0 && selectedCount < this.items().length;
  });

  /** Tạm tính chỉ của các sản phẩm đang được tích chọn (VNĐ — đã trừ giảm giá trực tiếp nếu có) */
  readonly selectedSubtotal = computed<number>(() => {
    return this.selectedItems().reduce((total, item) => total + item.subtotal, 0);
  });

  /** Tổng tiền hàng theo giá niêm yết gốc của các sản phẩm đang được tích chọn (VNĐ) */
  readonly selectedOriginalSubtotal = computed<number>(() => {
    return this.selectedItems().reduce((total, item) => {
      const listPrice = Math.max(item.selectedVariant?.price || 0, item.unitPrice);
      return total + listPrice * item.quantity;
    }, 0);
  });

  /** Tổng giảm giá trực tiếp trên sản phẩm (khi biến thể có salePrice < price) */
  readonly selectedDirectDiscount = computed<number>(() => {
    return Math.max(0, this.selectedOriginalSubtotal() - this.selectedSubtotal());
  });

  /** Mã voucher đang áp dụng */
  readonly appliedVoucher = signal<{ id?: string; code: string; discount: number; label: string } | null>(
    this.storage.getItem<{ id?: string; code: string; discount: number; label: string } | null>(
      STORAGE_KEYS.CLIENT_CART + '_voucher',
      null
    )
  );

  /** Bộ mã ưu đãi độc quyền sẵn sàng áp dụng (Voucher Wallet / Exclusive Vouchers) */
  readonly availableVouchers = signal<AvailableVoucher[]>(
    this.initAvailableVouchers()
  );

  /** Mẫu thử 2ml miễn phí được chọn */
  readonly selectedComplimentaryVial = signal<string>(
    this.storage.getItem<string>(STORAGE_KEYS.CLIENT_CART + '_sample', '')
  );

  // --- DỊCH VỤ GÓI QUÀ BESPOKE & THIỆP NIÊM PHONG SÁP ĐỎ (FT-05) ---
  /** Loại hộp quà tặng được chọn: mặc định 'standard_velvet' (0₫, không thu phụ phí ẩn) */
  readonly selectedGiftBox = signal<GiftBoxType>(
    this.storage.getItem<GiftBoxType>(STORAGE_KEYS.CLIENT_CART + '_gift_box', 'standard_velvet')
  );

  /** Tùy chọn niêm phong con dấu sáp đỏ thủ công Authentic */
  readonly hasWaxSeal = signal<boolean>(
    this.storage.getItem<boolean>(STORAGE_KEYS.CLIENT_CART + '_wax_seal', true)
  );

  /** Tùy chọn gửi kèm thiệp chúc mừng viết tay */
  readonly hasHandwrittenCard = signal<boolean>(
    this.storage.getItem<boolean>(STORAGE_KEYS.CLIENT_CART + '_handwritten_card', true)
  );

  /** Dịp chúc mừng của thiệp */
  readonly cardOccasion = signal<string>(
    this.storage.getItem<string>(STORAGE_KEYS.CLIENT_CART + '_card_occasion', 'BIRTHDAY')
  );

  /** Tên người nhận trên thiệp */
  readonly cardRecipientName = signal<string>(
    this.storage.getItem<string>(STORAGE_KEYS.CLIENT_CART + '_card_recipient', '')
  );

  /** Tên người gửi / người tặng */
  readonly cardSenderName = signal<string>(
    this.storage.getItem<string>(STORAGE_KEYS.CLIENT_CART + '_card_sender', '')
  );

  /** Phong cách nét chữ Calligraphy: Nhũ vàng hoàng gia hoặc Mực nâu cổ điển */
  readonly cardCalligraphyStyle = signal<CalligraphyStyle>(
    this.storage.getItem<CalligraphyStyle>(STORAGE_KEYS.CLIENT_CART + '_calligraphy_style', 'royal_gold')
  );

  /** Lời chúc thiệp viết tay theo yêu cầu */
  readonly giftNote = signal<string>(
    this.storage.getItem<string>(STORAGE_KEYS.CLIENT_CART + '_gift_note', '')
  );

  /**
   * Phụ phí dịch vụ hộp quà tặng Bespoke:
   * Hộp sơn mài thủ công trị giá 150.000₫ nhưng TẶNG 0₫ cho đơn hàng từ 1.500.000₫.
   */
  readonly giftPackagingFee = computed<number>(() => {
    if (this.selectedGiftBox() === 'bespoke_lacquer') {
      return this.subtotal() >= 1500000 ? 0 : 150000;
    }
    return 0;
  });

  /** Tỷ lệ chiết khấu VIP (mặc định 0 — không áp mức VIP Gold 5% cứng cho khách chưa đạt hạng) */
  readonly vipDiscountRate = signal<number>(0);

  /** Số tiền chiết khấu VIP (VNĐ) */
  readonly vipDiscountAmount = computed<number>(() => {
    return Math.round(this.subtotal() * this.vipDiscountRate());
  });

  /** Số tiền giảm giá từ Voucher (VNĐ) */
  readonly voucherDiscountAmount = computed<number>(() => {
    return this.appliedVoucher()?.discount || 0;
  });

  /**
   * Phí vận chuyển ước tính đồng bộ động từ StoreConfigService (/admin/settings).
   * Miễn phí giao hàng toàn quốc khi đạt freeshipThreshold; thấp hơn áp dụng standardShippingRate.
   */
  readonly shippingFee = computed<number>(() => {
    const currentSubtotal = this.subtotal();
    const { freeshipThreshold, standardShippingRate } = this.storeConfig.config();
    if (currentSubtotal === 0 || currentSubtotal >= freeshipThreshold) {
      return 0;
    }
    return standardShippingRate;
  });

  /** Tổng số tiền thanh toán cuối cùng */
  readonly finalTotal = computed<number>(() => {
    const discounted = this.subtotal() - this.vipDiscountAmount() - this.voucherDiscountAmount();
    return Math.max(0, discounted) + this.shippingFee() + this.giftPackagingFee();
  });

  /**
   * Tổng số tiền tiết kiệm được thực tế (100% dữ liệu thật, không cộng cứng):
   * bằng Giảm giá Voucher + Chiết khấu VIP (nếu có) + Phí vận chuyển được miễn khi đạt ngưỡng Freeship.
   */
  readonly totalSavings = computed<number>(() => {
    const currentSubtotal = this.subtotal();
    if (currentSubtotal <= 0) return 0;
    const voucherAndVipSaving = this.vipDiscountAmount() + this.voucherDiscountAmount();
    const { freeshipThreshold, standardShippingRate } = this.storeConfig.config();
    const shippingSaving = currentSubtotal >= freeshipThreshold ? standardShippingRate : 0;
    return voucherAndVipSaving + shippingSaving;
  });

  /**
   * Tính số tiền giảm thực tế của một mã Voucher MongoDB trên tổng tạm tính hiện tại.
   */
  calculateVoucherDiscount(voucher: AvailableVoucher, targetSubtotal: number): number {
    if (targetSubtotal <= 0) return 0;
    if (voucher.discountType === 'PERCENTAGE') {
      const pct = voucher.discountValue ?? 0;
      const raw = Math.round(targetSubtotal * (pct / 100));
      const capped = voucher.maxDiscount && voucher.maxDiscount > 0 ? Math.min(voucher.maxDiscount, raw) : raw;
      return Math.min(targetSubtotal, capped);
    }
    const fixed = voucher.discountValue ?? voucher.discount ?? 0;
    return Math.min(targetSubtotal, Math.max(0, fixed));
  }

  /**
   * Đánh giá điều kiện áp dụng thật của 1 mã Voucher từ MongoDB:
   * isActive, thời gian hiệu lực (startDate..endDate), lượt dùng (usageLimit), và đơn tối thiểu (minOrderValue).
   */
  evaluateVoucherEligibility(voucher: AvailableVoucher, targetSubtotal: number): VoucherEligibilityResult {
    const discountAmount = this.calculateVoucherDiscount(voucher, targetSubtotal);

    if (voucher.isActive === false) {
      return { eligible: false, reason: 'Mã ưu đãi hiện đã tạm ngưng kích hoạt.', discountAmount: 0 };
    }

    const now = Date.now();
    if (voucher.startDate) {
      const startMs = new Date(voucher.startDate).getTime();
      if (!Number.isNaN(startMs) && now < startMs) {
        return { eligible: false, reason: 'Mã ưu đãi chưa đến thời gian áp dụng.', discountAmount: 0 };
      }
    }
    if (voucher.endDate) {
      const endMs = new Date(voucher.endDate).getTime();
      if (!Number.isNaN(endMs) && now > endMs) {
        return { eligible: false, reason: 'Mã ưu đãi đã hết hạn sử dụng.', discountAmount: 0 };
      }
    }

    if (
      typeof voucher.usageLimit === 'number' &&
      voucher.usageLimit > 0 &&
      (voucher.usedCount ?? 0) >= voucher.usageLimit
    ) {
      return { eligible: false, reason: 'Mã ưu đãi đã hết lượt sử dụng.', discountAmount: 0 };
    }

    const minOrder = voucher.minOrderValue ?? 0;
    if (targetSubtotal <= 0) {
      return { eligible: false, reason: 'Vui lòng chọn ít nhất 1 sản phẩm để áp dụng mã.', discountAmount: 0 };
    }
    if (minOrder > 0 && targetSubtotal < minOrder) {
      const missing = (minOrder - targetSubtotal).toLocaleString('vi-VN');
      return {
        eligible: false,
        reason: `Mua thêm ${missing} ₫ để đủ điều kiện (đơn từ ${minOrder.toLocaleString('vi-VN')} ₫).`,
        discountAmount: 0,
      };
    }

    return { eligible: true, reason: '', discountAmount };
  }

  /** Giảm giá voucher áp dụng động cho nhóm sản phẩm đang tích chọn (100% theo quy tắc MongoDB) */
  readonly selectedVoucherDiscount = computed<number>(() => {
    const selSub = this.selectedSubtotal();
    const applied = this.appliedVoucher();
    if (selSub <= 0 || !applied) return 0;

    const liveMatch = this.availableVouchers().find(
      (v) => v.code.toUpperCase() === applied.code.toUpperCase()
    );
    if (liveMatch) {
      const check = this.evaluateVoucherEligibility(liveMatch, selSub);
      return check.eligible ? check.discountAmount : 0;
    }

    return Math.min(selSub, applied.discount || 0);
  });

  /** Phí vận chuyển tính theo tổng giá trị sản phẩm đang tích chọn */
  readonly selectedShippingFee = computed<number>(() => {
    const selSub = this.selectedSubtotal();
    const { freeshipThreshold, standardShippingRate } = this.storeConfig.config();
    if (selSub === 0 || selSub >= freeshipThreshold) {
      return 0;
    }
    return standardShippingRate;
  });

  /** Phụ phí hộp quà tính theo nhóm sản phẩm đang tích chọn */
  readonly selectedGiftPackagingFee = computed<number>(() => {
    const selSub = this.selectedSubtotal();
    if (selSub <= 0) return 0;
    if (this.selectedGiftBox() === 'bespoke_lacquer') {
      return selSub >= 1500000 ? 0 : 150000;
    }
    return 0;
  });

  /** Tổng thanh toán cuối cùng của các sản phẩm đang tích chọn */
  readonly selectedFinalTotal = computed<number>(() => {
    const selSub = this.selectedSubtotal();
    if (selSub <= 0) return 0;
    const vipDisc = Math.round(selSub * this.vipDiscountRate());
    const discounted = selSub - vipDisc - this.selectedVoucherDiscount();
    return Math.max(0, discounted) + this.selectedShippingFee() + this.selectedGiftPackagingFee();
  });

  /** Tổng tiết kiệm thực tế của các sản phẩm đang tích chọn (Voucher + VIP + Freeship) */
  readonly selectedTotalSavings = computed<number>(() => {
    const selSub = this.selectedSubtotal();
    if (selSub <= 0) return 0;
    const vipDisc = Math.round(selSub * this.vipDiscountRate());
    const voucherAndVipSaving = vipDisc + this.selectedVoucherDiscount();
    const { freeshipThreshold, standardShippingRate } = this.storeConfig.config();
    const shippingSaving = selSub >= freeshipThreshold ? standardShippingRate : 0;
    return voucherAndVipSaving + shippingSaving;
  });

  /** Mốc thăng hạng quà tặng: 1.950.000đ */
  readonly nextTierThreshold = 1950000;

  /** Số tiền cần mua thêm để đạt mốc hộp nhung */
  readonly amountNeededForNextTier = computed<number>(() => {
    return Math.max(0, this.nextTierThreshold - this.subtotal());
  });

  /** Tiến trình % đến mốc hộp nhung (tối đa 100%) */
  readonly tierProgressPercent = computed<number>(() => {
    if (this.subtotal() === 0) return 0;
    return Math.min(100, Math.round((this.subtotal() / this.nextTierThreshold) * 100));
  });

  /** Điểm thưởng tích lũy dự kiến (10% quy đổi điểm) */
  readonly loyaltyPointsEarned = computed<number>(() => {
    return Math.round(this.finalTotal() / 10000);
  });

  /** Trạng thái đóng/mở Mini-Cart Slide-Over Drawer (chỉ mở từ nút giỏ hàng nổi khi cuộn xuống) */
  readonly isDrawerOpen = signal<boolean>(false);

  /** Nhịp hiệu ứng báo có sản phẩm mới trên icon giỏ hàng (Header & Floating Dock) */
  readonly cartPulseTick = signal<number>(0);
  readonly isCartPulsing = signal<boolean>(false);
  readonly lastAddedQty = signal<number>(1);
  readonly lastAddedNotification = signal<CartAddedNotification | null>(null);

  private pulseTimer: ReturnType<typeof setTimeout> | null = null;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  /** Ngưỡng miễn phí giao hàng đồng bộ từ StoreConfigService (mặc định 1.000.000đ) */
  readonly freeshipThreshold = computed<number>(
    () => this.storeConfig.config().freeshipThreshold || 1000000
  );

  /** Số tiền cần mua thêm để đạt Miễn Phí Giao Hàng */
  readonly amountNeededForFreeship = computed<number>(() =>
    Math.max(0, this.freeshipThreshold() - this.subtotal())
  );

  /** Tỷ lệ tiến độ Freeship (0..1) dùng cho transform: scaleX() 60fps */
  readonly freeshipProgress = computed<number>(() => {
    const threshold = this.freeshipThreshold();
    if (threshold <= 0 || this.subtotal() <= 0) return 0;
    return Math.min(1, this.subtotal() / threshold);
  });

  openDrawer(): void {
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  toggleDrawer(): void {
    this.isDrawerOpen.update((v) => !v);
  }

  dismissAddedNotification(): void {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.lastAddedNotification.set(null);
  }

  private triggerAddedFeedback(product: Product, variant: PerfumeVariant, quantity: number): void {
    const tick = this.cartPulseTick() + 1;
    this.cartPulseTick.set(tick);
    this.lastAddedQty.set(quantity);

    // Cho phép tái kích hoạt mượt mà khi khách bấm thêm liên tiếp nhiều sản phẩm
    this.isCartPulsing.set(false);
    if (this.pulseTimer) clearTimeout(this.pulseTimer);
    setTimeout(() => {
      this.isCartPulsing.set(true);
      this.pulseTimer = setTimeout(() => {
        this.isCartPulsing.set(false);
        this.pulseTimer = null;
      }, 680);
    }, 16);

    const variantLabel =
      variant.label ||
      (variant.isDecant ? `Chiết ${variant.volumeMl}ml` : `Fullbox ${variant.volumeMl}ml`);

    this.lastAddedNotification.set({
      id: tick,
      productName: product.name,
      brand: product.brand,
      variantLabel,
      thumbnail: product.thumbnail || product.images?.[0] || '/images/hero-main-authentic.jpg',
      price: variant.price,
      quantity,
      timestamp: Date.now(),
    });

    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.lastAddedNotification.set(null);
      this.toastTimer = null;
    }, 3400);
  }

  /**
   * Thêm sản phẩm cùng biến thể dung tích vào giỏ hàng
   * (Mặc định không tự bật ngăn kéo giỏ hàng; phát tín hiệu hiệu ứng trực quan ngay lập tức)
   */
  addItem(
    product: Product,
    variant: PerfumeVariant,
    quantity: number = 1,
    customNote?: string,
    openMiniCart: boolean = false
  ): void {
    if (quantity <= 0) return;

    const cartItemId = `${product.id}_${variant.id}`;

    this.items.update((currentItems) => {
      const existingIndex = currentItems.findIndex((item) => item.cartItemId === cartItemId);

      if (existingIndex >= 0) {
        const existing = currentItems[existingIndex];
        const newQty = existing.quantity + quantity;
        const updated: CartItem = {
          ...existing,
          quantity: newQty,
          subtotal: existing.unitPrice * newQty,
          customNote: customNote || existing.customNote,
        };
        const remaining = currentItems.filter((_, idx) => idx !== existingIndex);
        return [updated, ...remaining];
      }

      const effectivePrice =
        typeof variant.salePrice === 'number' &&
        variant.salePrice > 0 &&
        variant.salePrice < variant.price
          ? variant.salePrice
          : variant.price;

      const newItem: CartItem = {
        cartItemId,
        product,
        selectedVariant: variant,
        quantity,
        unitPrice: effectivePrice,
        subtotal: effectivePrice * quantity,
        customNote,
      };

      return [newItem, ...currentItems];
    });

    // Tự động tích chọn lại sản phẩm nếu vừa thêm mới hoặc thêm lại
    this.unselectedItemIds.update((ids) => ids.filter((id) => id !== cartItemId));

    this.saveToStorage();
    this.triggerAddedFeedback(product, variant, quantity);
    if (openMiniCart) {
      this.openDrawer();
    }

    // Đồng bộ lên máy chủ MongoDB (Bảng 1.4 ERD: cart) nếu đã đăng nhập
    const userId = this.currentUserId();
    if (userId !== 'guest') {
      const syncedUnitPrice =
        typeof variant.salePrice === 'number' &&
        variant.salePrice > 0 &&
        variant.salePrice < variant.price
          ? variant.salePrice
          : variant.price;
      const payload = {
        userId,
        cartItemId,
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        volumeMl: variant.volumeMl || 10,
        isDecant: variant.isDecant !== false,
        quantity,
        unitPrice: syncedUnitPrice,
        thumbnail: product.thumbnail || product.images?.[0] || '',
      };

      this.http
        .post(`${environment.apiUrl}/cart`, payload)
        .pipe(take(1), catchError(() => of(null)))
        .subscribe();
    }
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

    // Đồng bộ cập nhật số lượng lên máy chủ
    const userId = this.currentUserId();
    if (userId !== 'guest') {
      this.http
        .put(`${environment.apiUrl}/cart/${cartItemId}`, {
          quantity: newQuantity,
          userId,
        })
        .pipe(take(1), catchError(() => of(null)))
        .subscribe();
    }
  }

  /**
   * Đổi biến thể dung tích trực tiếp ngay trên trang Giỏ hàng chi tiết (/cart).
   * - Nếu dung tích mới trùng với một món đã có sẵn trong giỏ: tự gộp số lượng và xóa dòng cũ.
   * - Nếu chưa có: cập nhật tại chỗ giữ nguyên thứ tự hiển thị và đồng bộ lên MongoDB (nếu đã đăng nhập).
   */
  changeItemVariant(cartItemId: string, newVariant: PerfumeVariant): void {
    const currentList = this.items();
    const sourceIndex = currentList.findIndex((i) => i.cartItemId === cartItemId);
    if (sourceIndex < 0) return;

    const sourceItem = currentList[sourceIndex];
    if (sourceItem.selectedVariant.id === newVariant.id) return;

    const rawVar = newVariant as PerfumeVariant & { salePrice?: number | null };
    const effectiveUnitPrice =
      typeof rawVar.salePrice === 'number' && rawVar.salePrice > 0 && rawVar.salePrice < newVariant.price
        ? rawVar.salePrice
        : newVariant.price;

    const nextCartItemId = `${sourceItem.product.id}_${newVariant.id}`;
    let syncedQty = sourceItem.quantity;

    this.items.update((items) => {
      const targetIndex = items.findIndex((i) => i.cartItemId === nextCartItemId);
      if (targetIndex >= 0 && targetIndex !== sourceIndex) {
        const mergedQty = items[targetIndex].quantity + sourceItem.quantity;
        syncedQty = mergedQty;
        return items
          .map((item, idx) =>
            idx === targetIndex
              ? {
                  ...item,
                  selectedVariant: newVariant,
                  unitPrice: effectiveUnitPrice,
                  quantity: mergedQty,
                  subtotal: effectiveUnitPrice * mergedQty,
                }
              : item
          )
          .filter((item) => item.cartItemId !== cartItemId);
      }

      return items.map((item) =>
        item.cartItemId === cartItemId
          ? {
              ...item,
              cartItemId: nextCartItemId,
              selectedVariant: newVariant,
              unitPrice: effectiveUnitPrice,
              subtotal: effectiveUnitPrice * item.quantity,
            }
          : item
      );
    });

    // Chuyển tiếp trạng thái tích chọn từ cartItemId cũ sang cartItemId mới
    this.unselectedItemIds.update((ids) => {
      if (!ids.includes(cartItemId)) return ids;
      const cleaned = ids.filter((id) => id !== cartItemId);
      return cleaned.includes(nextCartItemId) ? cleaned : [...cleaned, nextCartItemId];
    });

    this.saveToStorage();

    // Đồng bộ biến thể mới lên máy chủ MongoDB (ERD 1.4 cart) nếu đã đăng nhập
    const userId = this.currentUserId();
    if (userId !== 'guest') {
      this.http
        .delete(`${environment.apiUrl}/cart/${cartItemId}?userId=${userId}`)
        .pipe(take(1), catchError(() => of(null)))
        .subscribe(() => {
          this.http
            .post(`${environment.apiUrl}/cart`, {
              userId,
              cartItemId: nextCartItemId,
              productId: sourceItem.product.id,
              productName: sourceItem.product.name,
              brand: sourceItem.product.brand,
              volumeMl: newVariant.volumeMl || 10,
              isDecant: newVariant.isDecant !== false,
              quantity: syncedQty,
              unitPrice: effectiveUnitPrice,
              thumbnail: sourceItem.product.thumbnail || sourceItem.product.images?.[0] || '',
            })
            .pipe(take(1), catchError(() => of(null)))
            .subscribe();
        });
    }
  }

  /**
   * Xóa một món ra khỏi giỏ
   */
  removeItem(cartItemId: string): void {
    this.items.update((currentItems) =>
      currentItems.filter((item) => item.cartItemId !== cartItemId)
    );
    this.unselectedItemIds.update((ids) => ids.filter((id) => id !== cartItemId));
    this.saveToStorage();

    // Đồng bộ xóa trên máy chủ
    const userId = this.currentUserId();
    if (userId !== 'guest') {
      this.http
        .delete(`${environment.apiUrl}/cart/${cartItemId}?userId=${userId}`)
        .pipe(take(1), catchError(() => of(null)))
        .subscribe();
    }
  }

  /**
   * Kiểm tra một sản phẩm trong giỏ có đang được tích chọn để thanh toán hay không
   */
  isItemSelected(cartItemId: string): boolean {
    return !this.unselectedItemIds().includes(cartItemId);
  }

  /**
   * Đảo trạng thái tích chọn thanh toán của một sản phẩm
   */
  toggleItemSelection(cartItemId: string): void {
    this.unselectedItemIds.update((ids) =>
      ids.includes(cartItemId) ? ids.filter((id) => id !== cartItemId) : [...ids, cartItemId]
    );
  }

  /**
   * Tích chọn hoặc bỏ chọn đồng loạt một nhóm sản phẩm (dùng cho checkbox cha của thẻ chai gom nhóm)
   */
  setGroupSelection(cartItemIds: string[], selected: boolean): void {
    const idSet = new Set(cartItemIds);
    this.unselectedItemIds.update((ids) => {
      const filtered = ids.filter((id) => !idSet.has(id));
      return selected ? filtered : [...filtered, ...cartItemIds];
    });
  }

  /**
   * Tích chọn tất cả hoặc bỏ chọn tất cả sản phẩm trong giỏ hàng
   */
  toggleSelectAll(): void {
    if (this.isAllSelected()) {
      this.unselectedItemIds.set(this.items().map((item) => item.cartItemId));
    } else {
      this.unselectedItemIds.set([]);
    }
  }

  /**
   * Chỉ xóa các sản phẩm đã được tích chọn sau khi đặt hàng thành công,
   * giữ nguyên các sản phẩm chưa được chọn lại trong giỏ (LocalStorage & MongoDB).
   */
  removeSelectedItems(): void {
    const toRemove = this.selectedItems();
    if (toRemove.length === 0) return;

    const removeSet = new Set(toRemove.map((item) => item.cartItemId));
    this.items.update((currentItems) =>
      currentItems.filter((item) => !removeSet.has(item.cartItemId))
    );
    this.unselectedItemIds.update((ids) => ids.filter((id) => !removeSet.has(id)));
    this.appliedVoucher.set(null);
    this.storage.removeItem(STORAGE_KEYS.CLIENT_CART + '_voucher');
    this.saveToStorage();

    const userId = this.currentUserId();
    if (userId !== 'guest') {
      if (this.items().length === 0) {
        this.http
          .delete(`${environment.apiUrl}/cart?userId=${userId}`)
          .pipe(take(1), catchError(() => of(null)))
          .subscribe();
      } else {
        for (const item of toRemove) {
          this.http
            .delete(`${environment.apiUrl}/cart/${item.cartItemId}?userId=${userId}`)
            .pipe(take(1), catchError(() => of(null)))
            .subscribe();
        }
      }
    }
  }

  /**
   * Xóa toàn bộ giỏ hàng
   */
  clearCart(): void {
    this.items.set([]);
    this.unselectedItemIds.set([]);
    this.saveToStorage();

    // Đồng bộ làm rỗng giỏ trên máy chủ
    const userId = this.currentUserId();
    if (userId !== 'guest') {
      this.http
        .delete(`${environment.apiUrl}/cart?userId=${userId}`)
        .pipe(take(1), catchError(() => of(null)))
        .subscribe();
    }
  }

  /**
   * Áp dụng mã ưu đãi / voucher — 100% tra cứu & kiểm tra điều kiện thật từ MongoDB (ERD 3.2).
   */
  applyVoucher(code: string): { success: boolean; message: string } {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      return { success: false, message: 'Vui lòng nhập mã ưu đãi!' };
    }

    const currentSubtotal = this.selectedSubtotal();
    const dynamicMatch = this.availableVouchers().find(
      (v) => v.code.toUpperCase() === trimmed
    );

    if (!dynamicMatch) {
      return { success: false, message: 'Mã ưu đãi không tồn tại hoặc đã ngừng áp dụng.' };
    }

    const check = this.evaluateVoucherEligibility(dynamicMatch, currentSubtotal);
    if (!check.eligible) {
      return { success: false, message: check.reason };
    }

    const voucher = {
      id: dynamicMatch.id,
      code: dynamicMatch.code,
      discount: check.discountAmount,
      label: dynamicMatch.label,
    };
    this.appliedVoucher.set(voucher);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_voucher', voucher);
    return {
      success: true,
      message: `Đã áp dụng mã ${dynamicMatch.code} (-${check.discountAmount.toLocaleString('vi-VN')} ₫).`,
    };
  }

  /**
   * Hủy bỏ mã voucher đang áp dụng
   * Lưu ý: Voucher PRIVE200K (hoặc các voucher khác) vẫn tiếp tục được lưu giữ
   * trong Bộ Mã Ưu Đãi Độc Quyền (availableVouchers) để người dùng có thể nhấp chọn lại.
   */
  removeVoucher(): void {
    this.appliedVoucher.set(null);
    this.storage.removeItem(STORAGE_KEYS.CLIENT_CART + '_voucher');
    this.ensurePriveVoucherInList();
  }

  /**
   * Tự động áp dụng Voucher chào mừng khi có trong danh mục hợp lệ
   */
  applyWelcomeVoucher(): void {
    const list = this.availableVouchers();
    if (list.length > 0) {
      const voucher = list[0];
      this.appliedVoucher.set(voucher);
      this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_voucher', voucher);
    }
  }

  /**
   * Khởi tạo danh sách bộ mã ưu đãi độc quyền từ LocalStorage hoặc API
   */
  private initAvailableVouchers(): AvailableVoucher[] {
    const stored = this.storage.getItem<AvailableVoucher[]>(
      STORAGE_KEYS.CLIENT_CART + '_available_vouchers',
      []
    );
    return Array.isArray(stored) ? stored : [];
  }

  /**
   * Đồng bộ danh sách voucher hợp lệ
   */
  ensurePriveVoucherInList(): void {
    // Không ép cứng voucher giả lập vào danh mục
  }

  /**
   * Cập nhật mẫu thử 2ml được chọn
   */
  setComplimentaryVial(vialId: string): void {
    this.selectedComplimentaryVial.set(vialId);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_sample', vialId);
  }

  /**
   * Cập nhật lời chúc thiệp viết tay
   */
  setGiftNote(note: string): void {
    this.giftNote.set(note);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_gift_note', note);
  }

  /**
   * Cập nhật loại hộp quà tặng (standard_velvet hoặc bespoke_lacquer)
   */
  setGiftBox(box: GiftBoxType): void {
    this.selectedGiftBox.set(box);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_gift_box', box);
  }

  /**
   * Bật / tắt con dấu sáp đỏ thủ công
   */
  toggleWaxSeal(): void {
    const next = !this.hasWaxSeal();
    this.hasWaxSeal.set(next);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_wax_seal', next);
  }

  setWaxSeal(enabled: boolean): void {
    this.hasWaxSeal.set(enabled);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_wax_seal', enabled);
  }

  /**
   * Bật / tắt thiệp chúc mừng viết tay
   */
  toggleHandwrittenCard(): void {
    const next = !this.hasHandwrittenCard();
    this.hasHandwrittenCard.set(next);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_handwritten_card', next);
  }

  setHandwrittenCard(enabled: boolean): void {
    this.hasHandwrittenCard.set(enabled);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_handwritten_card', enabled);
  }

  /**
   * Cập nhật dịp chúc mừng
   */
  setCardOccasion(occ: string): void {
    this.cardOccasion.set(occ);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_card_occasion', occ);
  }

  /**
   * Cập nhật người nhận và người gửi trên thiệp
   */
  setCardRecipient(name: string): void {
    this.cardRecipientName.set(name);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_card_recipient', name);
  }

  setCardSender(name: string): void {
    this.cardSenderName.set(name);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_card_sender', name);
  }

  /**
   * Cập nhật kiểu mực / phong cách Calligraphy
   */
  setCardCalligraphyStyle(style: CalligraphyStyle): void {
    this.cardCalligraphyStyle.set(style);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART + '_calligraphy_style', style);
  }

  /**
   * Khóa lưu trữ cục bộ cho giỏ hàng theo User Scope
   */
  getCartStorageKey(userId: string): string {
    return userId === 'guest' ? 'authentic_client_cart_guest' : `authentic_client_cart_${userId}`;
  }

  /**
   * Đọc User ID khởi tạo từ phiên đăng nhập an toàn
   */
  private resolveInitialUserId(): string {
    const session = this.storage.getItem<{ id: string } | null>(STORAGE_KEYS.USER_SESSION, null);
    return session?.id || 'guest';
  }

  /**
   * Tải danh sách sản phẩm theo tài khoản
   */
  private loadItemsForUser(userId: string): CartItem[] {
    const key = this.getCartStorageKey(userId);
    const existing = this.storage.getItem<CartItem[] | null>(key, null);
    if (existing !== null) {
      return existing;
    }
    // Migration fallback cho giỏ hàng cũ chưa có phân tách key
    const legacy = this.storage.getItem<CartItem[] | null>(STORAGE_KEYS.CLIENT_CART, null);
    if (legacy && legacy.length > 0 && userId !== 'guest') {
      this.storage.setItem(key, legacy);
      return legacy;
    }
    return [];
  }

  /**
   * Xử lý đồng bộ giỏ hàng khi người dùng Đăng nhập
   * - Tự động gộp giỏ hàng khách vãng lai vừa chọn vào giỏ cá nhân của tài khoản
   * - Chuyển context sang tài khoản mới
   * - Đồng bộ hai chiều với máy chủ MongoDB (Bảng 1.4 ERD: cart)
   */
  handleUserLogin(userId: string): void {
    const guestKey = this.getCartStorageKey('guest');
    const guestItems = this.storage.getItem<CartItem[]>(guestKey, []);
    const userExistingItems = this.loadItemsForUser(userId);

    let mergedItems = [...userExistingItems];

    if (guestItems.length > 0) {
      const prependedGuestItems: CartItem[] = [];
      for (const gItem of guestItems) {
        const existingIndex = mergedItems.findIndex((item) => item.cartItemId === gItem.cartItemId);
        if (existingIndex >= 0) {
          const updatedQty = mergedItems[existingIndex].quantity + gItem.quantity;
          const updated: CartItem = {
            ...mergedItems[existingIndex],
            quantity: updatedQty,
            subtotal: mergedItems[existingIndex].unitPrice * updatedQty,
          };
          mergedItems.splice(existingIndex, 1);
          prependedGuestItems.push(updated);
        } else {
          prependedGuestItems.push(gItem);
        }
      }
      mergedItems = [...prependedGuestItems, ...mergedItems];
      this.storage.removeItem(guestKey);
    }

    this.currentUserId.set(userId);
    this.items.set(mergedItems);
    this.saveToStorage();

    // Đồng bộ lên máy chủ MongoDB (Bảng 1.4 ERD: cart)
    const syncPayload = mergedItems.map((item) => ({
      cartItemId: item.cartItemId,
      productId: item.product.id,
      productName: item.product.name,
      brand: item.product.brand,
      volumeMl: item.selectedVariant.volumeMl || 10,
      isDecant: item.selectedVariant.isDecant !== false,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      thumbnail: item.product.thumbnail || item.product.images?.[0] || '',
    }));

    this.http
      .post<{ success: boolean; data: ServerCartItemDto[] }>(`${environment.apiUrl}/cart/sync`, {
        items: syncPayload,
      })
      .pipe(take(1), catchError(() => of(null)))
      .subscribe(() => {
        this.fetchServerCart(userId);
      });
  }

  /**
   * Tải giỏ hàng từ máy chủ MongoDB và đồng bộ với bộ nhớ máy khách
   */
  private fetchServerCart(userId: string): void {
    if (userId === 'guest') return;

    this.http
      .get<{ success: boolean; data: ServerCartItemDto[] }>(`${environment.apiUrl}/cart`)
      .pipe(take(1), catchError(() => of(null)))
      .subscribe((res) => {
        if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
          this.reconcileServerCart(res.data);
        }
      });
  }

  /**
   * Khớp nối giỏ hàng máy chủ với giỏ hàng máy khách, bảo toàn đối tượng Product và Variant hoàn chỉnh
   */
  private reconcileServerCart(serverItems: ServerCartItemDto[]): void {
    const currentItems = this.items();
    const currentMap = new Map(currentItems.map((it) => [it.cartItemId, it]));
    const reconciled: CartItem[] = [];

    for (const s of serverItems) {
      const match = currentItems.find(
        (it) =>
          it.cartItemId === s.id ||
          it.cartItemId === `cart-${this.currentUserId()}-${it.cartItemId}` ||
          (it.product.id === s.productId && it.selectedVariant.volumeMl === s.volumeMl)
      );

      if (match) {
        reconciled.push({
          ...match,
          quantity: s.quantity,
          subtotal: s.subtotal || match.unitPrice * s.quantity,
        });
        currentMap.delete(match.cartItemId);
      } else {
        const isDecant = s.isDecant !== false;
        const volumeMl = s.volumeMl || 10;
        const variantId = `v-${volumeMl}ml-${isDecant ? 'decant' : 'full'}`;
        const cartItemId = `${s.productId}_${variantId}`;

        const fallbackVariant: PerfumeVariant = {
          id: variantId,
          label: `${volumeMl}ml ${isDecant ? 'Chiết' : 'Fullbox'}`,
          volumeMl,
          isDecant,
          price: s.unitPrice,
          costPrice: Math.round(s.unitPrice * 0.5),
          barcode: `${s.productId}-${volumeMl}ML`,
          multiplier: 1.5,
          accessoryCost: 0,
          isAvailable: true,
        };

        const fallbackProduct = {
          id: s.productId,
          name: s.productName,
          brand: s.brand,
          thumbnail: s.thumbnail || '',
          images: s.thumbnail ? [s.thumbnail] : [],
          variants: [fallbackVariant],
          concentration: 'EDP',
          gender: 'Unisex',
          origin: 'Pháp',
          scentFamily: ['Oriental'],
          scentNotes: { top: [], middle: [], base: [] },
          description: '',
          originalVolumeMl: 100,
          fullboxPrice: s.unitPrice * 3,
          rating: 5,
          reviewCount: 0,
          isFeatured: false,
          isActive: true,
        } as unknown as Product;

        reconciled.push({
          cartItemId,
          product: fallbackProduct,
          selectedVariant: fallbackVariant,
          quantity: s.quantity,
          unitPrice: s.unitPrice,
          subtotal: s.subtotal || s.quantity * s.unitPrice,
        });
      }
    }

    // Giữ lại các mục cục bộ đang chờ đồng bộ
    for (const leftover of currentMap.values()) {
      reconciled.push(leftover);
    }

    this.items.set(reconciled);
    this.saveToStorage();
  }

  /**
   * Xử lý khi người dùng Đăng xuất (Logout)
   * - Lưu lại giỏ hàng của tài khoản vừa thoát
   * - Chuyển ngữ cảnh về 'guest'
   * - Reset giỏ hàng trên giao diện về rỗng (bảo mật quyền riêng tư)
   */
  handleUserLogout(): void {
    const previousUserId = this.currentUserId();
    if (previousUserId !== 'guest') {
      this.storage.setItem(this.getCartStorageKey(previousUserId), this.items());
    }

    this.currentUserId.set('guest');
    this.items.set([]);
    this.unselectedItemIds.set([]);
    this.storage.setItem(this.getCartStorageKey('guest'), []);
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART, []);

    // Hủy áp dụng voucher và xóa voucher tạm
    this.appliedVoucher.set(null);
    this.storage.removeItem(STORAGE_KEYS.CLIENT_CART + '_voucher');
  }

  private saveToStorage(): void {
    const userKey = this.getCartStorageKey(this.currentUserId());
    this.storage.setItem(userKey, this.items());
    // Đồng bộ mirror với key mặc định để các logic legacy vẫn tương thích
    this.storage.setItem(STORAGE_KEYS.CLIENT_CART, this.items());
  }
}
