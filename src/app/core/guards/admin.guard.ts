/**
 * @file admin.guard.ts
 * @description Functional Guard bảo vệ trạm điều hành Phòng Thí Nghiệm Chiết Hương & Quản trị (/admin, /pos).
 * Bắt buộc người dùng phải đăng nhập VÀ sở hữu quyền quản trị (ADMIN hoặc CASHIER).
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = (_route, _state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.currentUser();

  if (!user) {
    authService.showToast('Khu vực quản trị yêu cầu đăng nhập tài khoản có thẩm quyền!', 'error');
    authService.openLogin();
    return router.createUrlTree(['/']);
  }

  const role = user.role?.toLowerCase();
  const isAdminOrCashier = role === 'admin' || role === 'cashier' || user.tier === 'DIAMOND';

  if (isAdminOrCashier) {
    return true;
  }

  authService.showToast('Tài khoản của quý khách không có thẩm quyền truy cập Phân hệ Quản trị.', 'error');
  return router.createUrlTree(['/']);
};
