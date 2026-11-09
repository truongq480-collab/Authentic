/**
 * @file cart-page.component.ts
 * @description Trình điều khiển Giỏ Hàng Tuyển Chọn & Quà Tặng Đặc Quyền (Haute Parfumerie Master Cart)
 * Quản lý các luồng: Danh sách sản phẩm chi tiết, Milestone Tier Bar thăng hạng quà tặng,
 * Bộ chọn 01 mẫu thử 2ml miễn phí, Ghi chú thiệp viết tay theo yêu cầu,
 * Hệ thống mã ưu đãi Voucher & Chiết khấu VIP Gold, và Tổng quan thanh toán.
 */

import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';

@Component({
  selector: 'app-cart-page',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, PerfumeVolumePipe, NgOptimizedImage],
  templateUrl: './cart-page.component.html',
  styleUrl: './cart-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {
  private readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  // --- THÔNG TIN HỘI VIÊN AUTHENTIC PRIVÉ (ERD BẢNG 3.3) ---
  readonly isLoggedIn = this.authService.isLoggedIn;
  readonly currentUser = this.authService.currentUser;

  // --- SIGNALS TỪ CART SERVICE ---
  readonly items = this.cartService.items;
  readonly subtotal = this.cartService.subtotal;
  readonly shippingFee = this.cartService.shippingFee;
  readonly appliedVoucher = this.cartService.appliedVoucher;
  readonly vipDiscountRate = this.cartService.vipDiscountRate;
  readonly vipDiscountAmount = this.cartService.vipDiscountAmount;
  readonly voucherDiscountAmount = this.cartService.voucherDiscountAmount;
  readonly finalTotal = this.cartService.finalTotal;
  readonly totalSavings = this.cartService.totalSavings;
  readonly loyaltyPointsEarned = this.cartService.loyaltyPointsEarned;
  readonly tierProgressPercent = this.cartService.tierProgressPercent;
  readonly amountNeededForNextTier = this.cartService.amountNeededForNextTier;
  readonly selectedComplimentaryVial = this.cartService.selectedComplimentaryVial;
  readonly giftNote = this.cartService.giftNote;
  readonly availableVouchers = this.cartService.availableVouchers;

  // --- TRẠNG THÁI LOCAL ---
  readonly voucherInput = signal<string>('');
  readonly voucherFeedback = signal<{ isError: boolean; message: string } | null>(null);
  readonly toastMessage = signal<string | null>(null);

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

  /**
   * Tăng 1 đơn vị
   */
  increaseQty(cartItemId: string, currentQty: number): void {
    this.updateQuantity(cartItemId, currentQty + 1);
  }

  /**
   * Giảm 1 đơn vị
   */
  decreaseQty(cartItemId: string, currentQty: number): void {
    this.updateQuantity(cartItemId, currentQty - 1);
  }

  /**
   * Xóa 1 sản phẩm khỏi giỏ
   */
  removeItem(cartItemId: string): void {
    this.cartService.removeItem(cartItemId);
    this.showToast('Đã xóa sản phẩm khỏi giỏ hàng.');
  }

  /**
   * Xóa toàn bộ giỏ hàng
   */
  clearAll(): void {
    if (confirm('Quý khách có chắc chắn muốn xóa toàn bộ sản phẩm trong giỏ hàng?')) {
      this.cartService.clearCart();
      this.showToast('Đã làm trống giỏ hàng.');
    }
  }

  /**
   * Áp dụng mã voucher
   */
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

  /**
   * Hủy mã voucher
   */
  removeVoucher(): void {
    this.cartService.removeVoucher();
    this.voucherFeedback.set(null);
    this.showToast('Đã hủy áp dụng mã ưu đãi.');
  }

  /**
   * Chọn mẫu thử 2ml miễn phí
   */
  setComplimentaryVial(vialId: string): void {
    this.cartService.setComplimentaryVial(vialId);
    this.showToast('Đã cập nhật mẫu thử 2ml quà tặng!');
  }

  /**
   * Cập nhật lời chúc thiệp viết tay
   */
  onGiftNoteChange(note: string): void {
    this.cartService.setGiftNote(note);
  }

  /**
   * Tiến hành chuyển sang trang thanh toán.
   * YÊU CẦU BẮT BUỘC THEO ERD (Bảng 3.3 orders.user_id NOT NULL):
   * Khách hàng bắt buộc phải đăng nhập tài khoản trước khi thanh toán đơn hàng trực tuyến.
   */
  proceedToCheckout(event?: Event): void {
    if (event) {
      event.preventDefault();
    }
    if (this.items().length === 0) {
      this.showToast('Giỏ hàng của quý khách đang trống.');
      return;
    }
    if (!this.authService.isLoggedIn()) {
      this.authService.openLogin();
      this.showToast('Quý khách vui lòng đăng nhập tài khoản để tiến hành thanh toán.');
      return;
    }
    this.router.navigate(['/checkout']);
  }

  /**
   * Mở modal đăng nhập tài khoản
   */
  openLogin(): void {
    this.authService.openLogin();
  }

  /**
   * Mở modal đăng ký tài khoản hội viên mới
   */
  openRegister(): void {
    this.authService.openRegister();
  }

  /**
   * Toast phản hồi ngắn
   */
  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
