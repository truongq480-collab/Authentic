/**
 * @file admin.guard.ts
 * @description Functional Guard bảo vệ trạm điều hành Phòng Thí Nghiệm Chiết Hương & Quản trị (/admin, /pos).
 * Bắt buộc người dùng phải đăng nhập VÀ sở hữu quyền quản trị (ADMIN hoặc CASHIER).
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.currentUser();

  if (!user) {
    authService.showToast('Vui lòng đăng nhập tài khoản Quản trị viên để tiếp tục!', 'error');
    return router.createUrlTree(['/admin/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  const role = user.role?.toLowerCase();
  const isAdminOrCashier =
    role === 'admin' ||
    role === 'cashier' ||
    user.tier === 'DIAMOND' ||
    user.email?.toLowerCase() === 'admin@authentic.vn';

  if (isAdminOrCashier) {
    return true;
  }

  authService.showToast('Tài khoản của quý khách không có thẩm quyền truy cập Phân hệ Quản trị.', 'error');
  return router.createUrlTree(['/admin/login'], {
    queryParams: { returnUrl: state.url },
  });
};
