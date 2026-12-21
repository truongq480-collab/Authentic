/**
 * @file auth-modal.component.ts
 * @description Standalone Component điều khiển Cửa Sổ Đăng Nhập & Đăng Ký Hội Viên Privé (Auth Modal Overlay).
 * Tích hợp đăng nhập mạng xã hội (Google & Facebook), đo độ mạnh mật khẩu 4 tiêu chí thời gian thực,
 * trường ngày sinh nhận quà VIP, và kết nối trực tiếp với MongoDB Auth API.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface PasswordCriteria {
  hasLower: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  hasLength: boolean;
}

@Component({
  selector: 'app-auth-modal',
  imports: [CommonModule, FormsModule],
  templateUrl: './auth-modal.component.html',
  styleUrl: './auth-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'onEscape()',
  },
})
export class AuthModalComponent {
  readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // --- TRẠNG THÁI HIỂN THỊ MẬT KHẨU ---
  readonly showLoginPassword = signal<boolean>(false);
  readonly showRegPassword = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);

  // --- FORM ĐĂNG NHẬP ---
  readonly loginIdentifier = signal<string>('');
  readonly loginPassword = signal<string>('');
  readonly loginRememberMe = signal<boolean>(true);
  readonly loginError = signal<string | null>(null);

  // --- FORM ĐĂNG KÝ ---
  readonly regName = signal<string>('');
  readonly regPhone = signal<string>('');
  readonly regEmail = signal<string>('');
  readonly regBirthday = signal<string>('');
  readonly regPassword = signal<string>('');
  readonly regAgreed = signal<boolean>(false);
  readonly regSubmitted = signal<boolean>(false);
  readonly regError = signal<string | null>(null);

  /**
   * Phân tích các tiêu chí độ mạnh mật khẩu thời gian thực
   */
  readonly passwordCriteria = computed<PasswordCriteria>(() => {
    const pwd = this.regPassword();
    return {
      hasLower: /[a-z]/.test(pwd),
      hasUpper: /[A-Z]/.test(pwd),
      hasNumber: /[0-9]/.test(pwd),
      hasSpecial: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd),
      hasLength: pwd.length >= 8,
    };
  });

  /**
   * Tính toán điểm độ mạnh mật khẩu (0 đến 4)
   */
  readonly passwordStrengthScore = computed<number>(() => {
    const c = this.passwordCriteria();
    let score = 0;
    if (c.hasLength) score++;
    if (c.hasLower && c.hasUpper) score++;
    if (c.hasNumber) score++;
    if (c.hasSpecial) score++;
    return score;
  });

  /**
   * Nhãn mô tả độ mạnh mật khẩu
   */
  readonly passwordStrengthLabel = computed<string>(() => {
    const pwd = this.regPassword();
    if (!pwd) return '';
    const score = this.passwordStrengthScore();
    switch (score) {
      case 0:
      case 1:
        return 'Yếu (Cần thêm ký tự)';
      case 2:
        return 'Trung bình';
      case 3:
        return 'Khá an toàn';
      case 4:
        return 'Rất mạnh & An toàn';
      default:
        return '';
    }
  });

  /**
   * Xử lý phím Escape để đóng Modal
   */
  onEscape(): void {
    if (this.authService.isModalOpen()) {
      this.closeModal();
    }
  }

  /**
   * Đóng modal và reset lỗi
   */
  closeModal(): void {
    this.loginError.set(null);
    this.regError.set(null);
    this.regSubmitted.set(false);
    this.authService.closeModal();
  }

  /**
   * Chuyển tab Đăng nhập / Đăng ký
   */
  switchTab(tab: 'login' | 'register'): void {
    this.loginError.set(null);
    this.regError.set(null);
    this.regSubmitted.set(false);
    this.authService.switchTab(tab);
  }

  /**
   * Xử lý submit Đăng Nhập kết nối MongoDB API.
   * Nếu tài khoản đăng nhập là Quản trị viên (ADMIN), tự động điều hướng thẳng về /admin/dashboard.
   */
  onLoginSubmit(): void {
    this.loginError.set(null);
    this.isSubmitting.set(true);

    this.authService
      .login({
        identifier: this.loginIdentifier(),
        password: this.loginPassword(),
        rememberMe: this.loginRememberMe(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        this.isSubmitting.set(false);
        if (!result.success) {
          this.loginError.set(result.message);
          return;
        }

        const user = this.authService.currentUser();
        const role = user?.role?.toLowerCase();
        if (role === 'admin' || user?.email?.toLowerCase() === 'admin@authentic.vn') {
          this.router.navigateByUrl('/admin/dashboard');
        } else if (role === 'cashier') {
          this.router.navigateByUrl('/pos');
        }
      });
  }

  /**
   * Đăng nhập mạng xã hội (Google / Facebook)
   */
  onSocialLogin(provider: 'google' | 'facebook'): void {
    this.authService.loginSocial(provider);
  }

  /**
   * Xử lý submit Đăng Ký Mới kết nối MongoDB API
   */
  onRegisterSubmit(): void {
    this.regSubmitted.set(true);
    this.regError.set(null);

    // Kiểm tra checkbox điều khoản bắt buộc
    if (!this.regAgreed()) {
      this.regError.set('Quý khách vui lòng đánh dấu đồng ý với Điều khoản & nhận đặc quyền Privé!');
      return;
    }

    this.isSubmitting.set(true);
    this.authService
      .register({
        name: this.regName(),
        phone: this.regPhone(),
        email: this.regEmail(),
        birthday: this.regBirthday(),
        password: this.regPassword(),
        agreedToTerms: this.regAgreed(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        this.isSubmitting.set(false);
        if (!result.success) {
          this.regError.set(result.message);
        }
      });
  }

  /**
   * Bật/tắt hiển thị mật khẩu đăng nhập
   */
  toggleLoginPasswordVisibility(): void {
    this.showLoginPassword.update((v) => !v);
  }

  /**
   * Bật/tắt hiển thị mật khẩu đăng ký
   */
  toggleRegPasswordVisibility(): void {
    this.showRegPassword.update((v) => !v);
  }
}
