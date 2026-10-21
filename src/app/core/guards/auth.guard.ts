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

  // Thông báo trang trọng và mở Auth Modal
  authService.showToast(
    'Quý khách vui lòng đăng nhập để truy cập không gian cá nhân Salon Privé!',
    'info'
  );
  authService.openLogin();

  // Điều hướng về trang chủ và ghi nhớ returnUrl
  return router.createUrlTree(['/'], {
    queryParams: { returnUrl: state.url },
  });
};
