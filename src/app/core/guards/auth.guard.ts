// [FLOW-01] Xác thực & Phân quyền — Guard chặn Guest vào /checkout và mở Auth Modal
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
  const message = isCheckout
    ? 'Quý khách vui lòng đăng nhập tài khoản để tiến hành thanh toán đơn hàng (Theo chuẩn ERD Bảng 3.3)!'
    : 'Quý khách vui lòng đăng nhập để truy cập không gian cá nhân Salon Privé!';

  // Thông báo trang trọng và mở Auth Modal
  authService.showToast(message, 'info');
  authService.openLogin();

  // Điều hướng: Nếu checkout thì về /cart, còn lại về trang chủ
  const fallbackUrl = isCheckout ? '/cart' : '/';
  return router.createUrlTree([fallbackUrl], {
    queryParams: { returnUrl: state.url },
  });
};
