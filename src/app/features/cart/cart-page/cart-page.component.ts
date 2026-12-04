/**
 * @file cart-page.component.ts
 * @description Trình điều khiển Giỏ Hàng Tuyển Chọn (Haute Parfumerie Master Cart).
 * Quản lý 100% dữ liệu thật: Danh sách sản phẩm kèm đổi dung tích trực tiếp,
 * hệ thống mã ưu đãi Voucher từ MongoDB, phí vận chuyển động và điều hướng thanh toán.
 */

import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { CartItem } from '../../../core/models/cart.model';
import { PerfumeVariant } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-cart-page',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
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
  readonly shippingFee = this.cartService.selectedShippingFee;
  readonly appliedVoucher = this.cartService.appliedVoucher;
  readonly voucherDiscountAmount = this.cartService.selectedVoucherDiscount;
  readonly finalTotal = this.cartService.selectedFinalTotal;
  readonly totalSavings = this.cartService.selectedTotalSavings;
  readonly availableVouchers = this.cartService.availableVouchers;

  // --- TRẠNG THÁI LOCAL ---
  readonly voucherInput = signal<string>('');
  readonly voucherFeedback = signal<{ isError: boolean; message: string } | null>(null);
  readonly toastMessage = signal<string | null>(null);

  /**
   * Lấy danh sách biến thể dung tích mới nhất của sản phẩm (ưu tiên từ catalog MongoDB)
   */
  getProductVariants(item: CartItem): PerfumeVariant[] {
    const liveProduct = this.apiService.products().find((p) => p.id === item.product.id);
    const list = liveProduct?.variants?.length ? liveProduct.variants : item.product.variants || [];
    const active = list.filter((v) => v.isAvailable !== false);
    return active.length > 0 ? active : list;
  }

  /**
   * Nhãn ngắn gọn cho nút chọn dung tích (Set 3 × 10ml cho bộ quà, 10ml / 100ml cho nước hoa lẻ)
   */
  getVariantButtonLabel(item: CartItem, variant: PerfumeVariant): string {
    if (item.product.categoryId === 'CAT-COFFRET' && variant.label) {
      return variant.label;
    }
    if (variant.volumeMl > 0) {
      return `${variant.volumeMl}ml`;
    }
    return variant.label || 'Tiêu chuẩn';
  }

  /**
   * Đổi dung tích trực tiếp ngay trên dòng sản phẩm trong giỏ hàng
   */
  selectVariant(item: CartItem, variant: PerfumeVariant): void {
    if (item.selectedVariant.id === variant.id) return;
    if (variant.stock !== undefined && variant.stock <= 0) {
      this.showToast('Dung tích này hiện tạm hết hàng tại salon.');
      return;
    }
    this.cartService.changeItemVariant(item.cartItemId, variant);
    const label = this.getVariantButtonLabel(item, variant);
    this.showToast(`Đã đổi ${item.product.name} sang dung tích ${label}.`);
  }

  /**
   * Cập nhật số lượng của một sản phẩm
   */
  updateQuantity(cartItemId: string, newQty: number): void {
    if (newQty < 1) {
      this.removeItem(cartItemId);
      return;
    }
    this.cartService.updateQuantity(cartItemId, newQty);
  }

  increaseQty(cartItemId: string, currentQty: number): void {
    this.updateQuantity(cartItemId, currentQty + 1);
  }

  decreaseQty(cartItemId: string, currentQty: number): void {
    this.updateQuantity(cartItemId, currentQty - 1);
  }

  removeItem(cartItemId: string): void {
    this.cartService.removeItem(cartItemId);
    this.showToast('Đã xóa sản phẩm khỏi giỏ hàng.');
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

  applyVoucher(codeToApply?: string): void {
    const code = codeToApply || this.voucherInput();
    const result = this.cartService.applyVoucher(code);
    this.voucherFeedback.set({
      isError: !result.success,
      message: result.message,
    });
    if (result.success) {
      this.showToast(result.message);
    }
  }

  removeVoucher(): void {
    this.cartService.removeVoucher();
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
      this.showToast('Giỏ hàng của quý khách đang trống.');
      return;
    }
    if (this.selectedItems().length === 0) {
      this.showToast('Quý khách vui lòng tích chọn ít nhất 1 sản phẩm để thanh toán.');
      return;
    }
    if (!this.authService.isLoggedIn()) {
      this.authService.openLogin();
      this.showToast('Quý khách vui lòng đăng nhập tài khoản để tiến hành thanh toán.');
      return;
    }
    this.router.navigate(['/checkout']);
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3500);
  }
}
