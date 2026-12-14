/**
 * @file auth-modal.component.ts
 * @description Standalone Component điều khiển Cửa Sổ Đăng Nhập & Đăng Ký Hội Viên Privé (Auth Modal Overlay).
 * Tích hợp đăng nhập mạng xã hội (Google & Facebook), đo độ mạnh mật khẩu 4 tiêu chí thời gian thực,
 * trường ngày sinh nhận quà VIP, và kết nối trực tiếp với MongoDB Auth API.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap, of } from 'rxjs';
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

  // --- FORM ĐĂNG KÝ (2 BƯỚC: NHẬP THÔNG TIN -> XÁC THỰC OTP SĐT) ---
  readonly regName = signal<string>('');
  readonly regPhone = signal<string>('');
  readonly regEmail = signal<string>('');
  readonly regBirthday = signal<string>('');
  readonly regPassword = signal<string>('');
  readonly regAgreed = signal<boolean>(false);
  readonly regSubmitted = signal<boolean>(false);
  readonly regError = signal<string | null>(null);
  readonly regStep = signal<'form' | 'otp'>('form');
  readonly otpCode = signal<string>('');
  readonly otpMaskedPhone = signal<string>('');
  readonly otpCooldownSeconds = signal<number>(0);
  readonly devOtpHint = signal<string | null>(null);
  private otpCooldownTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => this.stopOtpCooldown());
  }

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
    this.resetOtpStep();
    this.authService.closeModal();
  }

  /**
   * Chuyển tab Đăng nhập / Đăng ký
   */
  switchTab(tab: 'login' | 'register'): void {
    this.loginError.set(null);
    this.regError.set(null);
    this.regSubmitted.set(false);
    this.resetOtpStep();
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
   * Bước 1 Đăng Ký: Kiểm tra thông tin và gửi mã OTP 6 chữ số về đúng số điện thoại.
   */
  onRegisterSubmit(): void {
    this.regSubmitted.set(true);
    this.regError.set(null);

    if (!this.regName().trim()) {
      this.regError.set('Vui lòng nhập họ và tên của bạn.');
      return;
    }
    if (!this.regPhone().trim() || this.regPhone().trim().length < 9) {
      this.regError.set('Vui lòng nhập số điện thoại Việt Nam hợp lệ.');
      return;
    }
    if (!this.regEmail().trim() || !this.regEmail().includes('@')) {
      this.regError.set('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (!this.regPassword() || this.regPassword().length < 6) {
      this.regError.set('Mật khẩu bảo mật phải có tối thiểu 6 ký tự.');
      return;
    }
    if (!this.regAgreed()) {
      this.regError.set('Vui lòng đánh dấu đồng ý với Điều khoản dịch vụ để tiếp tục.');
      return;
    }

    this.isSubmitting.set(true);
    this.authService
      .sendRegisterOtp(this.regPhone(), this.regEmail())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isSubmitting.set(false);
        if (!res.success) {
          this.regError.set(res.message);
          return;
        }
        this.otpMaskedPhone.set(res.maskedPhone || this.regPhone());
        this.devOtpHint.set(res.devOtpPreview || null);
        this.otpCode.set('');
        this.regStep.set('otp');
        this.startOtpCooldown(res.cooldownSeconds || 60);
      });
  }

  /**
   * Bước 2 Đăng Ký: Xác thực OTP và hoàn tất tạo tài khoản trên MongoDB.
   */
  onVerifyOtpAndRegister(): void {
    this.regError.set(null);
    const cleanOtp = this.otpCode().replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      this.regError.set('Vui lòng nhập đủ 6 chữ số OTP vừa gửi về điện thoại.');
      return;
    }

    this.isSubmitting.set(true);
    this.authService
      .verifyRegisterOtp(this.regPhone(), cleanOtp)
      .pipe(
        switchMap((otpRes) => {
          if (!otpRes.success || !otpRes.otpVerificationToken) {
            return of({ success: false, message: otpRes.message });
          }
          return this.authService.register({
            name: this.regName(),
            phone: this.regPhone(),
            email: this.regEmail(),
            birthday: this.regBirthday(),
            password: this.regPassword(),
            otpVerificationToken: otpRes.otpVerificationToken,
            agreedToTerms: this.regAgreed(),
          });
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        this.isSubmitting.set(false);
        if (!result.success) {
          this.regError.set(result.message);
          return;
        }
        this.resetOtpStep();
      });
  }

  /**
   * Gửi lại mã OTP khi hết thời gian chờ 60 giây
   */
  onResendOtp(): void {
    if (this.otpCooldownSeconds() > 0 || this.isSubmitting()) return;
    this.regError.set(null);
    this.isSubmitting.set(true);
    this.authService
      .sendRegisterOtp(this.regPhone(), this.regEmail())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isSubmitting.set(false);
        if (!res.success) {
          this.regError.set(res.message);
          return;
        }
        this.devOtpHint.set(res.devOtpPreview || null);
        this.otpCode.set('');
        this.startOtpCooldown(res.cooldownSeconds || 60);
        this.authService.showToast(`Đã gửi lại mã OTP mới tới ${this.otpMaskedPhone()}.`, 'info');
      });
  }

  /**
   * Quay lại bước 1 để sửa số điện thoại hoặc thông tin đăng ký
   */
  onBackToRegisterForm(): void {
    this.regError.set(null);
    this.resetOtpStep();
  }

  private startOtpCooldown(seconds: number): void {
    this.stopOtpCooldown();
    this.otpCooldownSeconds.set(seconds);
    this.otpCooldownTimer = setInterval(() => {
      const next = this.otpCooldownSeconds() - 1;
      if (next <= 0) {
        this.stopOtpCooldown();
      } else {
        this.otpCooldownSeconds.set(next);
      }
    }, 1000);
  }

  private stopOtpCooldown(): void {
    if (this.otpCooldownTimer) {
      clearInterval(this.otpCooldownTimer);
      this.otpCooldownTimer = null;
    }
    this.otpCooldownSeconds.set(0);
  }

  private resetOtpStep(): void {
    this.stopOtpCooldown();
    this.regStep.set('form');
    this.otpCode.set('');
    this.devOtpHint.set(null);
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
