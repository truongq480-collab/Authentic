/**
 * @file admin-login.component.ts
 * @description Trang Đăng Nhập Quản Trị Viên (Admin Authentication Portal).
 * Kết nối trực tiếp với MongoDB Auth API qua AuthService, xác thực vai trò ADMIN/CASHIER
 * và điều hướng an toàn vào Bảng Điều Khiển Quản Trị (/admin/dashboard).
 */

import { Component, ChangeDetectionStrategy, inject, signal, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-login',
  imports: [CommonModule, FormsModule, RouterLink, NgOptimizedImage],
  templateUrl: './admin-login.component.html',
  styleUrl: './admin-login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLoginComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly email = signal<string>('admin@authentic.vn');
  readonly password = signal<string>('Authentic@2026');
  readonly rememberMe = signal<boolean>(true);
  readonly showPassword = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  ngOnInit(): void {
    // Nếu phiên hiện tại đã là Admin hoặc Cashier, tự động điều hướng đúng phân hệ
    const user = this.authService.currentUser();
    const role = user?.role?.toLowerCase();
    if (role === 'admin') {
      const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/admin/dashboard';
      this.router.navigateByUrl(returnUrl);
    } else if (role === 'cashier') {
      const returnUrl = this.route.snapshot.queryParams['returnUrl'];
      const target = typeof returnUrl === 'string' && returnUrl.startsWith('/pos') ? returnUrl : '/pos';
      this.router.navigateByUrl(target);
    }
  }

  toggleShowPassword(): void {
    this.showPassword.update((v) => !v);
  }

  fillDemoCredentials(targetRole: 'admin' | 'cashier' = 'admin'): void {
    if (targetRole === 'cashier') {
      this.email.set('pos@authentic.vn');
      this.password.set('Authentic@2026');
    } else {
      this.email.set('admin@authentic.vn');
      this.password.set('Authentic@2026');
    }
    this.errorMessage.set(null);
  }

  onSubmit(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const emailVal = this.email().trim();
    const passwordVal = this.password().trim();

    if (!emailVal || !passwordVal) {
      this.errorMessage.set('Vui lòng nhập đầy đủ Email và Mật khẩu nhân viên!');
      return;
    }

    this.isLoading.set(true);

    this.authService
      .login({
        identifier: emailVal,
        password: passwordVal,
        rememberMe: this.rememberMe(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        this.isLoading.set(false);

        if (result.success) {
          const user = this.authService.currentUser();
          const role = user?.role?.toLowerCase();

          if (role === 'admin') {
            this.successMessage.set('Xác thực Quản trị viên thành công! Đang mở Bảng Điều Hành...');
            const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/admin/dashboard';
            this.router.navigateByUrl(returnUrl);
          } else if (role === 'cashier') {
            this.successMessage.set('Xác thực Thu ngân thành công! Đang mở Quầy POS...');
            const returnUrl = this.route.snapshot.queryParams['returnUrl'];
            const target = typeof returnUrl === 'string' && returnUrl.startsWith('/pos') ? returnUrl : '/pos';
            this.router.navigateByUrl(target);
          } else {
            this.authService.logout();
            this.errorMessage.set('Tài khoản này là Khách hàng thông thường, không có thẩm quyền truy cập hệ thống nội bộ!');
          }
        } else {
          this.errorMessage.set(result.message);
        }
      });
  }
}
