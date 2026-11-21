/**
 * @file pos.guard.ts
 * @description Functional Guard bảo vệ phân hệ Quầy Thu Ngân POS (/pos).
 * Cho phép nhân viên Thu ngân (CASHIER) và Quản trị viên (ADMIN) truy cập.
 */

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const posGuard: CanActivateFn = (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.currentUser();

  if (!user) {
    authService.showToast('Vui lòng đăng nhập tài khoản Nhân viên POS hoặc Quản trị viên!', 'error');
    return router.createUrlTree(['/admin/login'], {
      queryParams: { returnUrl: state.url },
    });
  }

  if (user.isActive === false) {
    authService.logout();
    authService.showToast('Tài khoản nhân viên đã bị tạm khóa. Vui lòng liên hệ Quản trị viên.', 'error');
    return router.createUrlTree(['/admin/login']);
  }

  const role = user.role?.toLowerCase();
  if (role === 'cashier' || role === 'admin') {
    return true;
  }

  authService.showToast('Tài khoản Khách hàng không có quyền truy cập Quầy Thu Ngân POS.', 'error');
  return router.createUrlTree(['/']);
};
