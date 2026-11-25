/**
 * @file admin-login.component.ts
 * @description Trang Đăng Nhập Quản Trị Viên (Admin Authentication Portal).
 * Kết nối trực tiếp với MongoDB Auth API qua AuthService, xác thực vai trò ADMIN/CASHIER
 * bằng Reactive Forms (chuẩn AGENTS.md) và điều hướng an toàn vào /admin/dashboard hoặc /pos.
 */

import { Component, ChangeDetectionStrategy, inject, signal, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgOptimizedImage } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule, RouterLink, NgOptimizedImage],
  templateUrl: './admin-login.component.html',
  styleUrl: './admin-login.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberMe: [true],
  });

  readonly showPassword = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  ngOnInit(): void {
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

  onSubmit(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage.set('Vui lòng nhập đúng định dạng Email và Mật khẩu nội bộ.');
      return;
    }

    const { email, password, rememberMe } = this.loginForm.getRawValue();
    this.isLoading.set(true);

    this.authService
      .login({
        identifier: email.trim(),
        password: password.trim(),
        rememberMe,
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
