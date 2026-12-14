/**
 * @file auth.guard.ts
 * @description Functional Guard bảo vệ các trang dữ liệu cá nhân (Salon Privé, Profile, Checkout).
 * Ngăn chặn người dùng chưa đăng nhập truy cập dữ liệu nhạy cảm.
 * Tự động kích hoạt Auth Modal để người dùng đăng nhập/đăng ký và điều hướng an toàn.
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  const isCheckout = state.url.includes('checkout');
  const isCart = state.url.startsWith('/cart');
  const message = isCheckout
    ? 'Vui lòng đăng nhập tài khoản để tiến hành thanh toán đơn hàng.'
    : isCart
      ? 'Vui lòng đăng nhập tài khoản để xem và thao tác với giỏ hàng.'
      : 'Vui lòng đăng nhập tài khoản để tiếp tục.';

  // Thông báo và mở Modal Đăng nhập
  authService.showToast(message, 'info');
  authService.openLogin();

  return router.createUrlTree(['/'], {
    queryParams: { returnUrl: state.url },
  });
};
