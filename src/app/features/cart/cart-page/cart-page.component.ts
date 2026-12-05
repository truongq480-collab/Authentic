/**
 * @file cart-page.component.ts
 * @description Trình điều khiển Giỏ Hàng Tuyển Chọn (Haute Parfumerie Master Cart).
 * Gom nhóm nhiều dung tích của cùng 1 chai nước hoa vào chung 1 thẻ, hỗ trợ bật/tắt nhanh
 * nhiều mức ml trực tiếp, tích chọn thanh toán từng dòng/cả chai, voucher thật từ MongoDB
 * và popup góc dưới-phải 4 trạng thái kèm nút Hoàn tác.
 */

import { Component, ChangeDetectionStrategy, computed, effect, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { CartItem } from '../../../core/models/cart.model';
import { PerfumeVariant, Product } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import {
  CartProductGroup,
  CartToastKind,
  CartToastState,
  CartVoucherModalItem,
} from '../models/cart-page.model';

@Component({
  selector: 'app-cart-page',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeVoucherModal()',
  },
})
export class CartPageComponent {
  private readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);

  // --- THÔNG TIN HỘI VIÊN AUTHENTIC PRIVÉ ---
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly currentUser = this.authService.currentUser;

  // --- SIGNALS TỪ CART SERVICE (100% DỮ LIỆU THẬT, TÍNH THEO SẢN PHẨM ĐƯỢC TÍCH CHỌN) ---
  readonly items = this.cartService.items;
  readonly selectedItems = this.cartService.selectedItems;
  readonly selectedQuantityCount = this.cartService.selectedQuantityCount;
  readonly isAllSelected = this.cartService.isAllSelected;
  readonly isPartiallySelected = this.cartService.isPartiallySelected;
  readonly subtotal = this.cartService.selectedSubtotal;
  readonly originalSubtotal = this.cartService.selectedOriginalSubtotal;
  readonly directDiscountAmount = this.cartService.selectedDirectDiscount;
  readonly appliedVoucher = this.cartService.appliedVoucher;
  readonly voucherDiscountAmount = this.cartService.selectedVoucherDiscount;
  readonly availableVouchers = this.cartService.availableVouchers;

  /** Tổng tiền tạm tính ở trang giỏ hàng (đã trừ giảm giá trực tiếp & voucher, chưa gồm phí vận chuyển) */
  readonly finalTotal = computed<number>(() => {
    const selSub = this.subtotal();
    if (selSub <= 0) return 0;
    return Math.max(0, selSub - this.voucherDiscountAmount());
  });

  /** Tổng tiền tiết kiệm được ở trang giỏ hàng (Giảm giá trực tiếp + Voucher) */
  readonly totalSavings = computed<number>(() => {
    if (this.subtotal() <= 0) return 0;
    return this.directDiscountAmount() + this.voucherDiscountAmount();
  });

  // --- TRẠNG THÁI LOCAL ---
  readonly voucherInput = signal<string>(this.appliedVoucher()?.code ?? '');
  readonly voucherFeedback = signal<{ isError: boolean; message: string } | null>(null);
  readonly isVoucherModalOpen = signal<boolean>(false);
  readonly toastState = signal<CartToastState | null>(null);
  private toastTick = 0;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  /** True khi ô nhập đang hiển thị đúng mã voucher đang được áp dụng */
  readonly isShowingAppliedVoucher = computed<boolean>(() => {
    const activeCode = this.appliedVoucher()?.code?.trim().toUpperCase();
    if (!activeCode) return false;
    return this.voucherInput().trim().toUpperCase() === activeCode;
  });

  constructor() {
    effect(() => {
      const activeCode = this.appliedVoucher()?.code ?? '';
      this.voucherInput.set(activeCode);
    });
  }

  /**
   * Danh sách Voucher từ MongoDB đã đánh giá đủ / chưa đủ điều kiện theo tổng tiền sản phẩm chọn,
   * tự sắp xếp mã đủ điều kiện và giảm nhiều nhất lên đầu cho Popup Modal giữa màn hình.
   */
  readonly modalVouchers = computed<CartVoucherModalItem[]>(() => {
    const selSub = this.subtotal();
    const activeCode = this.appliedVoucher()?.code?.toUpperCase() || '';

    return this.availableVouchers()
      .map((voucher) => {
        const evalRes = this.cartService.evaluateVoucherEligibility(voucher, selSub);
        const isPercent = voucher.discountType === 'PERCENTAGE';
        const badgeText = isPercent
          ? `-${voucher.discountValue ?? 0}%`
          : `-${Math.round((voucher.discountValue ?? voucher.discount ?? 0) / 1000)}K`;
        const remainingCount =
          typeof voucher.usageLimit === 'number' && voucher.usageLimit > 0
            ? Math.max(0, voucher.usageLimit - (voucher.usedCount ?? 0))
            : null;

        return {
          voucher,
          eligible: evalRes.eligible,
          reason: evalRes.reason,
          discountAmount: evalRes.discountAmount,
          badgeText,
          remainingCount,
          isSelected: activeCode === voucher.code.toUpperCase(),
        };
      })
      .sort((a, b) => {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        return b.discountAmount - a.discountAmount;
      });
  });

  readonly eligibleVoucherCount = computed<number>(() => {
    return this.modalVouchers().filter((item) => item.eligible).length;
  });

  /**
   * Gom các dòng CartItem của cùng 1 sản phẩm (product.id) vào chung 1 thẻ chai,
   * giữ nguyên thứ tự xuất hiện đầu tiên của từng sản phẩm và sắp xếp biến thể tăng dần theo ml.
   */
  readonly groupedItems = computed<CartProductGroup[]>(() => {
    const allItems = this.items();
    const catalog = this.apiService.products();
    const selectedSet = new Set(this.selectedItems().map((it) => it.cartItemId));
    const map = new Map<string, CartItem[]>();

    for (const item of allItems) {
      const key = item.product.id;
      const bucket = map.get(key);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(key, [item]);
      }
    }

    const groups: CartProductGroup[] = [];
    for (const [productId, groupItems] of map.entries()) {
      const liveProduct = catalog.find((p) => p.id === productId);
      const product = liveProduct || groupItems[0].product;
      const rawVariants = liveProduct?.variants?.length
        ? liveProduct.variants
        : groupItems[0].product.variants || [];
      const activeVariants = rawVariants.filter((v) => v.isAvailable !== false);
      const variants = activeVariants.length > 0 ? activeVariants : rawVariants;

      const sortedItems = [...groupItems].sort(
        (a, b) => (a.selectedVariant.volumeMl || 0) - (b.selectedVariant.volumeMl || 0)
      );
      const selectedInGroup = sortedItems.filter((it) => selectedSet.has(it.cartItemId)).length;

      groups.push({
        productId,
        product,
        items: sortedItems,
        variants,
        isAllSelected: sortedItems.length > 0 && selectedInGroup === sortedItems.length,
        isPartiallySelected: selectedInGroup > 0 && selectedInGroup < sortedItems.length,
      });
    }

    return groups;
  });

  /**
   * Kiểm tra một dòng trong giỏ có khớp biến thể dung tích hay không
   * (khớp ưu tiên theo id, fallback theo volumeMl + isDecant cho giỏ tải từ MongoDB).
   */
  isVariantMatched(item: CartItem, variant: PerfumeVariant): boolean {
    const selected = item.selectedVariant;
    if (!selected) return false;
    if (selected.id === variant.id) return true;
    return (
      selected.volumeMl === variant.volumeMl &&
      Boolean(selected.isDecant !== false) === Boolean(variant.isDecant !== false)
    );
  }

  /** Kiểm tra 1 biến thể dung tích có đang bật trong thẻ sản phẩm gom nhóm hay chưa */
  isVariantInGroup(group: CartProductGroup, variant: PerfumeVariant): boolean {
    return group.items.some((item) => this.isVariantMatched(item, variant));
  }

  /** Nhãn phân loại hiển thị trên dòng con (ví dụ: "Chiết 10ml", "Chai 100ml", "Set 3 × 10ml") */
  getVariantDisplayLabel(product: Product, variant: PerfumeVariant): string {
    if (!variant) return 'Tiêu chuẩn';
    if (product.categoryId === 'CAT-COFFRET') {
      return variant.label || 'Bộ quà tặng';
    }
    const vol = variant.volumeMl;
    const isDecant = variant.isDecant ?? (vol > 0 && vol < 50);
    if (vol > 0) {
      return isDecant ? `Chiết ${vol}ml` : `Chai ${vol}ml`;
    }
    return variant.label || 'Tiêu chuẩn';
  }

  getSelectedVariantLabel(item: CartItem): string {
    return this.getVariantDisplayLabel(item.product, item.selectedVariant);
  }

  /** Nhãn gọn trên nút bật/tắt dung tích (2ml / 5ml / 10ml / 20ml / 100ml hoặc nhãn bộ quà) */
  getVariantButtonLabel(product: Product, variant: PerfumeVariant): string {
    if (product.categoryId === 'CAT-COFFRET' && variant.label) {
      return variant.label;
    }
    if (variant.volumeMl > 0) {
      return `${variant.volumeMl}ml`;
    }
    return variant.label || 'Tiêu chuẩn';
  }

  isVariantOutOfStock(variant: PerfumeVariant): boolean {
    return variant.stock !== undefined && variant.stock <= 0;
  }

  /**
   * Bật / tắt trực tiếp một dung tích ngay trong thẻ sản phẩm gom nhóm (Ý tưởng 1):
   * - Hết hàng -> báo lỗi.
   * - Chưa có -> thêm 1 dòng con mới (giữ nguyên các mức ml đang có).
   * - Đang có & là dòng cuối cùng -> giữ nguyên, nhắc dùng nút thùng rác để xóa hẳn chai.
   * - Đang có & còn mức ml khác -> gỡ dòng đó kèm popup có nút Hoàn tác.
   */
  toggleGroupVariant(group: CartProductGroup, variant: PerfumeVariant): void {
    const btnLabel = this.getVariantButtonLabel(group.product, variant);
    if (this.isVariantOutOfStock(variant)) {
      this.showToast(`Dung tích ${btnLabel} hiện tạm hết hàng tại salon.`, 'error', undefined, 3000);
      return;
    }

    const existing = group.items.find((it) => this.isVariantMatched(it, variant));
    if (existing) {
      if (group.items.length === 1) {
        this.showToast(
          'Nhấn biểu tượng thùng rác nếu quý khách muốn xóa hẳn sản phẩm này.',
          'info',
          undefined,
          3200
        );
        return;
      }
      const label = this.getSelectedVariantLabel(existing);
      this.cartService.removeItem(existing.cartItemId);
      this.showToast(`Đã bỏ ${label} khỏi giỏ hàng.`, 'success', existing, 3800);
      return;
    }

    this.cartService.addItem(group.product, variant, 1);
    const displayLabel = this.getVariantDisplayLabel(group.product, variant);
    this.showToast(`Đã thêm ${displayLabel} (${group.product.name}).`, 'success', undefined, 2600);
  }

  toggleGroupSelection(group: CartProductGroup): void {
    const ids = group.items.map((it) => it.cartItemId);
    this.cartService.setGroupSelection(ids, !group.isAllSelected);
  }

  updateQuantity(item: CartItem, newQty: number): void {
    if (newQty < 1) {
      this.showToast(
        'Số lượng tối thiểu là 1. Nhấn biểu tượng thùng rác nếu quý khách muốn xóa sản phẩm.',
        'info',
        undefined,
        3200
      );
      return;
    }
    const maxStock = item.selectedVariant?.stock;
    if (typeof maxStock === 'number' && maxStock > 0 && newQty > maxStock) {
      this.cartService.updateQuantity(item.cartItemId, maxStock);
      this.showToast(`Số lượng tối đa hiện có tại salon là ${maxStock} chai.`, 'info', undefined, 3000);
      return;
    }
    this.cartService.updateQuantity(item.cartItemId, newQty);
  }

  increaseQty(item: CartItem): void {
    this.updateQuantity(item, item.quantity + 1);
  }

  decreaseQty(item: CartItem): void {
    if (item.quantity <= 1) {
      this.showToast(
        'Số lượng tối thiểu là 1. Nhấn biểu tượng thùng rác nếu quý khách muốn xóa sản phẩm.',
        'info',
        undefined,
        3200
      );
      return;
    }
    this.updateQuantity(item, item.quantity - 1);
  }

  /** Xử lý khi khách nhập trực tiếp số lượng vào ô input */
  onQuantityInputCommit(item: CartItem, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) return;

    const raw = input.value.trim();
    const parsed = Number.parseInt(raw, 10);

    if (!raw || Number.isNaN(parsed) || parsed < 1) {
      input.value = String(item.quantity);
      this.showToast(
        'Số lượng tối thiểu là 1. Nhấn biểu tượng thùng rác nếu quý khách muốn xóa sản phẩm.',
        'info',
        undefined,
        3200
      );
      return;
    }

    const maxStock = item.selectedVariant?.stock;
    if (typeof maxStock === 'number' && maxStock > 0 && parsed > maxStock) {
      input.value = String(maxStock);
      this.cartService.updateQuantity(item.cartItemId, maxStock);
      this.showToast(`Số lượng tối đa hiện có tại salon là ${maxStock} chai.`, 'info', undefined, 3000);
      return;
    }

    input.value = String(parsed);
    if (parsed !== item.quantity) {
      this.cartService.updateQuantity(item.cartItemId, parsed);
    }
  }

  removeItem(item: CartItem): void {
    const group = this.groupedItems().find((g) => g.productId === item.product.id);
    const isLastInGroup = !group || group.items.length <= 1;
    this.cartService.removeItem(item.cartItemId);
    const msg = isLastInGroup
      ? `Đã xóa ${item.product.name} khỏi giỏ hàng.`
      : `Đã bỏ ${this.getSelectedVariantLabel(item)} khỏi giỏ hàng.`;
    this.showToast(msg, 'success', item, 3800);
  }

  undoRemove(): void {
    const current = this.toastState();
    const removed = current?.undoItem;
    if (!removed) return;

    this.cartService.addItem(
      removed.product,
      removed.selectedVariant,
      removed.quantity,
      removed.customNote
    );
    const label = this.getSelectedVariantLabel(removed);
    this.showToast(`Đã khôi phục ${label} vào giỏ hàng.`, 'success', undefined, 2200);
  }

  isItemSelected(cartItemId: string): boolean {
    return this.cartService.isItemSelected(cartItemId);
  }

  toggleItemSelection(cartItemId: string): void {
    this.cartService.toggleItemSelection(cartItemId);
  }

  toggleSelectAll(): void {
    this.cartService.toggleSelectAll();
  }

  clearAll(): void {
    if (confirm('Quý khách có chắc chắn muốn xóa toàn bộ sản phẩm trong giỏ hàng?')) {
      this.cartService.clearCart();
      this.showToast('Đã làm trống giỏ hàng.');
    }
  }

  openVoucherModal(): void {
    this.cartService.refreshVouchers();
    this.isVoucherModalOpen.set(true);
  }

  closeVoucherModal(): void {
    if (this.isVoucherModalOpen()) {
      this.isVoucherModalOpen.set(false);
    }
  }

  toggleVoucherFromModal(item: CartVoucherModalItem): void {
    if (!item.eligible) return;
    if (item.isSelected) {
      this.removeVoucher();
      return;
    }
    const result = this.cartService.applyVoucher(item.voucher.code);
    this.voucherFeedback.set({
      isError: !result.success,
      message: result.message,
    });
    if (result.success) {
      this.voucherInput.set(item.voucher.code);
      this.isVoucherModalOpen.set(false);
      this.showToast(result.message, 'success');
    } else {
      this.showToast(result.message, 'error');
    }
  }

  applyVoucher(codeToApply?: string): void {
    const code = codeToApply || this.voucherInput();
    const result = this.cartService.applyVoucher(code);
    this.voucherFeedback.set({
      isError: !result.success,
      message: result.message,
    });
    if (result.success) {
      this.voucherInput.set(this.appliedVoucher()?.code || code.trim().toUpperCase());
      this.showToast(result.message, 'success');
    } else {
      this.showToast(result.message, 'error');
    }
  }

  removeVoucher(): void {
    this.cartService.removeVoucher();
    this.voucherInput.set('');
    this.voucherFeedback.set(null);
    this.showToast('Đã hủy áp dụng mã ưu đãi.');
  }

  /**
   * Chuyển sang trang thanh toán (yêu cầu đăng nhập tài khoản trước khi đặt đơn trực tuyến)
   */
  proceedToCheckout(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    if (this.items().length === 0) {
      this.showToast('Giỏ hàng của quý khách đang trống.', 'info');
      return;
    }
    if (this.selectedItems().length === 0) {
      this.showToast('Quý khách vui lòng tích chọn ít nhất 1 sản phẩm để thanh toán.', 'info');
      return;
    }
    if (!this.authService.isLoggedIn()) {
      this.authService.openLogin();
      this.showToast('Quý khách vui lòng đăng nhập tài khoản để tiến hành thanh toán.', 'info');
      return;
    }
    this.router.navigate(['/checkout']);
  }

  private showToast(
    message: string,
    kind: CartToastKind = 'success',
    undoItem?: CartItem,
    durationMs: number = 3200
  ): void {
    this.toastTick += 1;
    const id = this.toastTick;
    this.toastState.set({ id, message, kind, undoItem });

    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => {
      if (this.toastState()?.id === id) {
        this.toastState.set(null);
      }
      this.toastTimer = null;
    }, durationMs);
  }
}
