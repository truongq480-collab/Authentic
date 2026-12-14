/**
 * @file auth.service.ts
 * @description Centralized Authentication & Privé Club Membership Service cho Authentic Haute Parfumerie.
 * Kết nối 100% với REST API MongoDB (/api/v1/auth), quản lý JWT Token, vai trò RBAC và giỏ hàng cá nhân.
 */

import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, catchError, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { CartService } from './cart.service';

/** Hồ sơ hội viên câu lạc bộ Authentic Privé */
export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  birthday?: string;
  gender?: 'female' | 'male' | 'other';
  tier: 'GUEST' | 'SILVER' | 'GOLD' | 'DIAMOND';
  tierLabel: string;
  avatarUrl?: string;
  points: number;
  joinedDate: string;
  memberCode?: string;
  primaryAddress?: string;
  city?: string;
  isActive?: boolean;
  addresses?: Array<{
    street?: string;
    ward?: string;
    city?: string;
    address?: string;
  }>;
  twoFactorEnabled?: boolean;
  tierTargetPoints?: number;
  nextTierName?: string;
  lifetimeDiscount?: number;
  totalOrdersCount?: number;
  role?: 'admin' | 'cashier' | 'customer';
  token?: string;
}

/** Dữ liệu đăng ký tài khoản hội viên mới */
export interface RegisterDto {
  name: string;
  phone: string;
  email: string;
  birthday?: string;
  password: string;
  otpVerificationToken?: string;
  agreedToTerms?: boolean;
}

export interface SendRegisterOtpResponse {
  success: boolean;
  message: string;
  phone?: string;
  maskedPhone?: string;
  cooldownSeconds?: number;
  devOtpPreview?: string;
}

export interface VerifyRegisterOtpResponse {
  success: boolean;
  message: string;
  otpVerificationToken?: string;
}

/** Dữ liệu đăng nhập */
export interface LoginDto {
  identifier: string; // Email hoặc Số điện thoại
  password: string;
  rememberMe?: boolean;
}

export interface AuthApiResponse {
  success: boolean;
  data?: {
    token: string;
    user: UserProfile;
  };
  error?: string;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly storage = inject(StorageService);
  private readonly cartService = inject(CartService);
  private readonly destroyRef = inject(DestroyRef);
  private handlingUnauthorized = false;

  /** Trạng thái mở / đóng của Cửa sổ Auth Modal */
  readonly isModalOpen = signal<boolean>(false);

  /** Tab đang kích hoạt trong Modal: 'login' hoặc 'register' */
  readonly activeTab = signal<'login' | 'register'>('login');

  /** Thông tin người dùng hiện tại (null nếu là khách vãng lai hoặc JWT đã hết hạn) */
  readonly currentUser = signal<UserProfile | null>(this.loadValidInitialSession());

  /** Kiểm tra trạng thái đã đăng nhập */
  readonly isLoggedIn = computed<boolean>(() => this.currentUser() !== null);

  /** Tên hiển thị người dùng hoặc Khách Vãng Lai */
  readonly userName = computed<string>(() => this.currentUser()?.name ?? 'Khách Vãng Lai');

  /** Thông báo phản hồi Toast nhanh */
  readonly authToast = signal<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  constructor() {
    // Tự động kiểm tra và làm mới thông tin tài khoản nếu đã có session token lưu trữ
    const session = this.currentUser();
    if (session?.token) {
      this.http
        .get<{ success: boolean; data: UserProfile }>(`${environment.apiUrl}/auth/me`)
        .pipe(
          catchError((err: HttpErrorResponse) => {
            if (err?.status === 401) {
              this.handleUnauthorized(this.router.url);
            }
            return of(null);
          }),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe((res) => {
          if (res && res.success && res.data) {
            const refreshed: UserProfile = { ...res.data, token: session.token };
            this.currentUser.set(refreshed);
            this.storage.setItem(STORAGE_KEYS.USER_SESSION, refreshed);
          }
        });
    }
  }

  /**
   * Kiểm tra hạn dùng của JWT trên client (decode payload base64url, SSR-safe)
   * để loại bỏ ngay token quá hạn trước khi gửi request 401 lên máy chủ.
   */
  private isJwtExpired(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3 || typeof atob !== 'function') return false;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { exp?: number };
      if (typeof payload.exp === 'number') {
        return payload.exp * 1000 <= Date.now();
      }
      return false;
    } catch {
      return true;
    }
  }

  private loadValidInitialSession(): UserProfile | null {
    const stored = this.storage.getItem<UserProfile | null>(STORAGE_KEYS.USER_SESSION, null);
    if (!stored) return null;
    if (!stored.token || this.isJwtExpired(stored.token)) {
      this.storage.removeItem(STORAGE_KEYS.USER_SESSION);
      return null;
    }
    return stored;
  }

  /**
   * Xử lý thống nhất khi phiên đăng nhập hết hạn / token không hợp lệ (HTTP 401):
   * xóa session cũ, đưa giỏ hàng về guest và điều hướng tới màn hình đăng nhập phù hợp.
   */
  handleUnauthorized(currentUrl?: string): void {
    if (this.handlingUnauthorized) return;
    this.handlingUnauthorized = true;

    const hadSession =
      this.currentUser() !== null ||
      this.storage.getItem<UserProfile | null>(STORAGE_KEYS.USER_SESSION, null) !== null;

    this.cartService.handleUserLogout();
    this.currentUser.set(null);
    this.storage.removeItem(STORAGE_KEYS.USER_SESSION);

    if (hadSession) {
      this.showToast('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục!', 'error');
    }

    const url = currentUrl || this.router.url || '/';
    if (url.startsWith('/admin') && !url.startsWith('/admin/login')) {
      this.router.navigate(['/admin/login'], { queryParams: { returnUrl: url } });
    } else if (url.startsWith('/profile') || url.startsWith('/checkout')) {
      this.openLogin();
    }

    setTimeout(() => {
      this.handlingUnauthorized = false;
    }, 1200);
  }

  /**
   * Mở Auth Modal với tab chỉ định ('login' hoặc 'register')
   */
  openModal(tab: 'login' | 'register' = 'login'): void {
    this.activeTab.set(tab);
    this.isModalOpen.set(true);
  }

  /**
   * Mở Auth Modal với tab Đăng Nhập
   */
  openLogin(): void {
    this.activeTab.set('login');
    this.isModalOpen.set(true);
  }

  /**
   * Mở Auth Modal với tab Đăng Ký Mới Privé Club
   */
  openRegister(): void {
    this.activeTab.set('register');
    this.isModalOpen.set(true);
  }

  /**
   * Đóng Auth Modal
   */
  closeModal(): void {
    this.isModalOpen.set(false);
  }

  /**
   * Chuyển tab giữa Đăng Nhập và Đăng Ký
   */
  switchTab(tab: 'login' | 'register'): void {
    this.activeTab.set(tab);
  }

  /**
   * Đăng nhập người dùng qua REST API MongoDB (/api/v1/auth/login)
   */
  login(dto: LoginDto): Observable<{ success: boolean; message: string; user?: UserProfile }> {
    const trimmedId = dto.identifier.trim();
    if (!trimmedId) {
      return of({ success: false, message: 'Vui lòng nhập Email hoặc Số điện thoại!' });
    }
    if (!dto.password || dto.password.length < 6) {
      return of({ success: false, message: 'Mật khẩu phải từ 6 ký tự trở lên!' });
    }

    return this.http
      .post<AuthApiResponse>(`${environment.apiUrl}/auth/login`, {
        identifier: trimmedId,
        password: dto.password,
        rememberMe: dto.rememberMe,
      })
      .pipe(
        tap((res) => {
          if (res && res.success && res.data?.user) {
            const userWithToken: UserProfile = {
              ...res.data.user,
              token: res.data.token,
            };
            this.currentUser.set(userWithToken);
            if (dto.rememberMe !== false) {
              this.storage.setItem(STORAGE_KEYS.USER_SESSION, userWithToken);
            }
            this.cartService.handleUserLogin(res.data.user.id);
            this.closeModal();
            this.showToast(`Chào mừng ${res.data.user.name} trở lại AUTHENTIC Privé!`, 'success');
          }
        }),
        map((res) => ({
          success: res.success,
          message: res.success ? 'Đăng nhập thành công!' : (res.error || res.message || 'Đăng nhập thất bại.'),
          user: res.data?.user,
        })),
        catchError((err) => {
          const errMsg = err.error?.error || err.error?.message || 'Email/Số điện thoại hoặc mật khẩu không chính xác!';
          return of({ success: false, message: errMsg });
        })
      );
  }

  /**
   * Đăng nhập via API (alias cho login)
   */
  loginViaApi(dto: LoginDto): Observable<{ success: boolean; message: string; user?: UserProfile }> {
    return this.login(dto);
  }

  /**
   * Đăng nhập nhanh qua Mạng Xã Hội (Google / Facebook)
   */
  loginSocial(provider: 'google' | 'facebook'): void {
    const name = provider === 'google' ? 'Google' : 'Facebook';
    this.showToast(`Đăng nhập qua ${name} đang sẵn sàng kết nối qua giao thức SSO bảo mật.`, 'info');
  }

  /**
   * Gửi mã OTP 6 chữ số về đúng số điện thoại đăng ký (/api/v1/auth/register/send-otp)
   */
  sendRegisterOtp(phone: string, email?: string): Observable<SendRegisterOtpResponse> {
    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.length < 9) {
      return of({ success: false, message: 'Vui lòng nhập số điện thoại hợp lệ!' });
    }

    return this.http
      .post<{
        success: boolean;
        data?: {
          phone: string;
          maskedPhone: string;
          cooldownSeconds: number;
          devOtpPreview?: string;
        };
        error?: string;
      }>(`${environment.apiUrl}/auth/register/send-otp`, {
        phone: cleanPhone,
        email: email?.trim() || undefined,
      })
      .pipe(
        map((res) => ({
          success: Boolean(res?.success),
          message: res?.success ? 'Đã gửi mã OTP đến số điện thoại của bạn.' : (res?.error || 'Không thể gửi mã OTP.'),
          phone: res?.data?.phone,
          maskedPhone: res?.data?.maskedPhone,
          cooldownSeconds: res?.data?.cooldownSeconds ?? 60,
          devOtpPreview: res?.data?.devOtpPreview,
        })),
        catchError((err: HttpErrorResponse) => {
          const errMsg = err.error?.error || err.error?.message || 'Không thể gửi mã OTP. Vui lòng thử lại!';
          return of({ success: false, message: errMsg });
        })
      );
  }

  /**
   * Xác thực mã OTP 6 chữ số (/api/v1/auth/register/verify-otp)
   */
  verifyRegisterOtp(phone: string, otpCode: string): Observable<VerifyRegisterOtpResponse> {
    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      return of({ success: false, message: 'Vui lòng nhập đủ 6 chữ số OTP!' });
    }

    return this.http
      .post<{
        success: boolean;
        data?: { phone: string; otpVerificationToken: string };
        error?: string;
      }>(`${environment.apiUrl}/auth/register/verify-otp`, {
        phone: phone.trim(),
        otpCode: cleanOtp,
      })
      .pipe(
        map((res) => ({
          success: Boolean(res?.success && res?.data?.otpVerificationToken),
          message: res?.success ? 'Xác thực số điện thoại thành công.' : (res?.error || 'Mã OTP không chính xác.'),
          otpVerificationToken: res?.data?.otpVerificationToken,
        })),
        catchError((err: HttpErrorResponse) => {
          const errMsg = err.error?.error || err.error?.message || 'Mã OTP không chính xác hoặc đã hết hạn!';
          return of({ success: false, message: errMsg });
        })
      );
  }

  /**
   * Đăng ký tài khoản hội viên mới qua REST API MongoDB (/api/v1/auth/register)
   */
  register(dto: RegisterDto): Observable<{ success: boolean; message: string; user?: UserProfile }> {
    if (!dto.name.trim()) {
      return of({ success: false, message: 'Vui lòng nhập họ và tên quý khách!' });
    }
    if (!dto.phone.trim() || dto.phone.trim().length < 9) {
      return of({ success: false, message: 'Vui lòng nhập số điện thoại hợp lệ!' });
    }
    if (!dto.email.trim() || !dto.email.includes('@')) {
      return of({ success: false, message: 'Vui lòng nhập địa chỉ email hợp lệ!' });
    }
    if (!dto.password || dto.password.length < 6) {
      return of({ success: false, message: 'Mật khẩu bảo mật phải có tối thiểu 6 ký tự!' });
    }
    if (!dto.otpVerificationToken) {
      return of({ success: false, message: 'Vui lòng xác thực mã OTP số điện thoại trước khi tạo tài khoản!' });
    }

    return this.http
      .post<AuthApiResponse>(`${environment.apiUrl}/auth/register`, dto)
      .pipe(
        tap((res) => {
          if (res && res.success && res.data?.user) {
            const userWithToken: UserProfile = {
              ...res.data.user,
              token: res.data.token,
            };
            this.currentUser.set(userWithToken);
            this.storage.setItem(STORAGE_KEYS.USER_SESSION, userWithToken);

            // Đồng bộ giỏ hàng cho tài khoản mới
            this.cartService.handleUserLogin(res.data.user.id);

            // Tự động nạp Voucher chào mừng 200.000₫ (PRIVE200K) vào giỏ hàng
            this.cartService.applyWelcomeVoucher();

            this.closeModal();
            this.showToast(
              `Chúc mừng ${res.data.user.name} đã gia nhập AUTHENTIC Privé Club! Đã kích hoạt Voucher 200.000₫.`,
              'success'
            );
          }
        }),
        map((res) => ({
          success: res.success,
          message: res.success ? 'Đăng ký thành công!' : (res.error || res.message || 'Đăng ký thất bại.'),
          user: res.data?.user,
        })),
        catchError((err) => {
          const errMsg = err.error?.error || err.error?.message || 'Đăng ký không thành công. Vui lòng thử lại!';
          return of({ success: false, message: errMsg });
        })
      );
  }

  /**
   * Đăng xuất & chuyển về trạng thái khách vãng lai
   */
  logout(): void {
    this.cartService.handleUserLogout();
    this.currentUser.set(null);
    this.storage.removeItem(STORAGE_KEYS.USER_SESSION);
    this.showToast('Đã đăng xuất khỏi AUTHENTIC Privé.', 'info');
  }

  /**
   * Cập nhật thông tin hồ sơ người dùng
   */
  updateProfile(updated: Partial<UserProfile>): Observable<{ success: boolean; message: string; user?: UserProfile }> {
    const current = this.currentUser();
    if (!current) {
      return of({ success: false, message: 'Chưa đăng nhập!' });
    }

    return this.http
      .put<{ success: boolean; data: UserProfile }>(`${environment.apiUrl}/auth/me`, updated)
      .pipe(
        tap((res) => {
          if (res && res.success && res.data) {
            const merged: UserProfile = { ...res.data, token: current.token };
            this.currentUser.set(merged);
            this.storage.setItem(STORAGE_KEYS.USER_SESSION, merged);
            this.showToast('Đã lưu thay đổi hồ sơ thành công!', 'success');
          }
        }),
        map((res) => ({
          success: res.success,
          message: 'Đã lưu thay đổi hồ sơ thành công!',
          user: res.data,
        })),
        catchError((err) => {
          const errMsg = err.error?.error || 'Không thể cập nhật hồ sơ. Vui lòng thử lại!';
          this.showToast(errMsg, 'error');
          return of({ success: false, message: errMsg });
        })
      );
  }

  /**
   * Đổi mật khẩu đăng nhập qua Backend API (`PUT /api/v1/auth/password`)
   */
  changePassword(currentPassword: string, newPassword: string): Observable<{ success: boolean; message: string }> {
    const current = this.currentUser();
    if (!current) {
      return of({ success: false, message: 'Vui lòng đăng nhập để đổi mật khẩu.' });
    }

    return this.http
      .put<{ success: boolean; data?: { message?: string }; error?: string }>(
        `${environment.apiUrl}/auth/password`,
        { currentPassword, newPassword }
      )
      .pipe(
        map((res) => ({
          success: Boolean(res?.success),
          message: res?.data?.message || 'Đổi mật khẩu thành công!',
        })),
        catchError((err) => {
          const errMsg = err?.error?.error || err?.error?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.';
          return of({ success: false, message: errMsg });
        })
      );
  }

  /**
   * Danh sách người dùng (dành cho Admin & Thu ngân POS)
   */
  getUsers(params?: {
    role?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Observable<{ items: UserProfile[]; total: number }> {
    let httpParams = new HttpParams();
    if (params?.role) httpParams = httpParams.set('role', params.role);
    if (params?.search) httpParams = httpParams.set('search', params.search);
    if (params?.page) httpParams = httpParams.set('page', params.page.toString());
    if (params?.limit) httpParams = httpParams.set('limit', params.limit.toString());

    return this.http
      .get<{
        success: boolean;
        data: UserProfile[] | { items: UserProfile[]; total: number };
        pagination?: { total: number };
      }>(`${environment.apiUrl}/users`, { params: httpParams })
      .pipe(
        map((res) => {
          const raw = res?.data;
          if (Array.isArray(raw)) {
            return { items: raw, total: res?.pagination?.total ?? raw.length };
          }
          return raw || { items: [], total: 0 };
        }),
        catchError(() => of({ items: [], total: 0 }))
      );
  }

  /**
   * Tạo tài khoản Nhân viên Thu ngân POS (CASHIER) — Admin only
   */
  createStaff(dto: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Observable<{ success: boolean; data?: UserProfile; message?: string }> {
    return this.http
      .post<{ success: boolean; data?: UserProfile; error?: string }>(
        `${environment.apiUrl}/users/staff`,
        dto
      )
      .pipe(
        map((res) => ({
          success: Boolean(res?.success && res?.data),
          data: res?.data,
          message: res?.success ? 'Đã tạo tài khoản Nhân viên POS thành công!' : res?.error,
        })),
        catchError((err) => {
          const msg = err?.error?.error || err?.error?.message || 'Không thể tạo tài khoản nhân viên.';
          return of({ success: false, message: msg });
        })
      );
  }

  /**
   * Khóa / Mở khóa tài khoản người dùng trên MongoDB (ERD Bảng 1.1: user.is_active)
   */
  updateUserStatus(userId: string, isActive: boolean): Observable<UserProfile | null> {
    return this.http
      .patch<{ success: boolean; data?: UserProfile }>(`${environment.apiUrl}/users/${userId}/status`, {
        isActive,
      })
      .pipe(
        map((res) => (res?.success && res?.data ? res.data : null)),
        catchError(() => of(null))
      );
  }

  /**
   * Hiển thị thông báo Toast nhanh trong 4 giây
   */
  showToast(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    this.authToast.set({ message, type });
    setTimeout(() => {
      this.clearToast();
    }, 4000);
  }

  clearToast(): void {
    this.authToast.set(null);
  }
}
