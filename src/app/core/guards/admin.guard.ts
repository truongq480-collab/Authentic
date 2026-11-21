/**
 * @file admin.guard.ts
 * @description Functional Guard bảo vệ phân hệ Quản trị (/admin/*).
 * Chỉ cho phép Quản trị viên (ADMIN). Nhân viên Thu ngân (CASHIER) sẽ được tự động điều hướng về /pos.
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

  if (user.isActive === false) {
    authService.logout();
    authService.showToast('Tài khoản của bạn hiện đang bị tạm khóa.', 'error');
    return router.createUrlTree(['/admin/login']);
  }

  const role = user.role?.toLowerCase();
  if (role === 'admin') {
    return true;
  }

  if (role === 'cashier') {
    authService.showToast('Tài khoản Thu ngân chỉ có quyền làm việc tại Quầy POS.', 'info');
    return router.createUrlTree(['/pos']);
  }

  authService.showToast('Tài khoản của quý khách không có thẩm quyền truy cập Phân hệ Quản trị.', 'error');
  return router.createUrlTree(['/']);
};
