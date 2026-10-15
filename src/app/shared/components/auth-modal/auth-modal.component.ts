/**
 * @file auth-modal.component.ts
 * @description Standalone Component điều khiển Cửa Sổ Đăng Nhập & Đăng Ký Hội Viên Privé (Auth Modal Overlay).
 * Tích hợp đăng nhập mạng xã hội (Google & Facebook), đo độ mạnh mật khẩu 4 tiêu chí thời gian thực,
 * trường ngày sinh nhận quà VIP, và tự động nạp Voucher chào mừng PRIVE200K.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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

  // --- TRẠNG THÁI HIỂN THỊ MẬT KHẨU ---
  readonly showLoginPassword = signal<boolean>(false);
  readonly showRegPassword = signal<boolean>(false);

  // --- FORM ĐĂNG NHẬP ---
  readonly loginIdentifier = signal<string>('quyco.niche@authentic.vn');
  readonly loginPassword = signal<string>('Authentic@2026');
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
   * Xử lý submit Đăng Nhập
   */
  onLoginSubmit(): void {
    this.loginError.set(null);
    const result = this.authService.login({
      identifier: this.loginIdentifier(),
      password: this.loginPassword(),
      rememberMe: this.loginRememberMe(),
    });

    if (!result.success) {
      this.loginError.set(result.message);
    }
  }

  /**
   * Đăng nhập demo nhanh với tài khoản VIP Gold Ngọc Trâm
   */
  quickDemoLogin(): void {
    this.loginIdentifier.set('tram.nguyen@hautefragrance.vn');
    this.loginPassword.set('AuthenticVIP2026!');
    this.onLoginSubmit();
  }

  /**
   * Đăng nhập mạng xã hội (Google / Facebook)
   */
  onSocialLogin(provider: 'google' | 'facebook'): void {
    this.authService.loginSocial(provider);
  }

  /**
   * Xử lý submit Đăng Ký Mới
   */
  onRegisterSubmit(): void {
    this.regSubmitted.set(true);
    this.regError.set(null);

    // Kiểm tra checkbox điều khoản bắt buộc
    if (!this.regAgreed()) {
      this.regError.set('Quý khách vui lòng đánh dấu đồng ý với Điều khoản & nhận đặc quyền Privé!');
      return;
    }

    const result = this.authService.register({
      name: this.regName(),
      phone: this.regPhone(),
      email: this.regEmail(),
      birthday: this.regBirthday(),
      password: this.regPassword(),
      agreedToTerms: this.regAgreed(),
    });

    if (!result.success) {
      this.regError.set(result.message);
    }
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
