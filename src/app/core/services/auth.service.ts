/**
 * @file auth.service.ts
 * @description Centralized Authentication & Privé Club Membership Service cho Authentic Haute Parfumerie.
 * Quản lý trạng thái đăng nhập, hồ sơ hội viên, mở/đóng Auth Modal, và cấp voucher chào mừng 200.000₫.
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, tap } from 'rxjs';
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
  twoFactorEnabled?: boolean;
  tierTargetPoints?: number;
  nextTierName?: string;
  lifetimeDiscount?: number;
  totalOrdersCount?: number;
  perfumeWardrobeCount?: number;
  role?: 'admin' | 'cashier' | 'customer';
}

/** Dữ liệu đăng ký tài khoản hội viên mới */
export interface RegisterDto {
  name: string;
  phone: string;
  email: string;
  birthday?: string;
  password: string;
  agreedToTerms: boolean;
}

/** Dữ liệu đăng nhập */
export interface LoginDto {
  identifier: string; // Email hoặc Số điện thoại
  password: string;
  rememberMe?: boolean;
}

/** Thông tin hội viên VIP mẫu mặc định (Nguyễn Ngọc Trâm - VIP Gold) */
export const MOCK_USER_NGOC_TRAM: UserProfile = {
  id: 'USR-VIP-8899',
  memberCode: 'VIP-GOLD-8829',
  name: 'Nguyễn Ngọc Trâm',
  email: 'tram.nguyen@hauteparfum.vn',
  phone: '0988 345 392',
  birthday: '1994-11-28',
  gender: 'female',
  tier: 'GOLD',
  tierLabel: 'VIP Gold',
  role: 'customer',
  avatarUrl:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBt8EEOOjgvjbDpK9CKaQvcji3VUGYtuoYKPw5BMLnbz5VE8Bz7oND4g1k0nEw-GrTRolfjztoINyFlvh67soRZfENqeih7_-qjC45CNvMGGpK72bNd6G04dWvSTjtwe8GNGg1gHt1MM6Y0kmFj_9GlUBiBLiLZuTzjZoW6JQd_BqInukIsI5HmBh_eHzqI46HwRnr43-7o27a3yxgF8Ts6Dh5KO-X21uYENyhYHXXhterGZAGhdBq9XQ',
  points: 4850,
  tierTargetPoints: 5000,
  nextTierName: 'Platinum',
  lifetimeDiscount: 5,
  joinedDate: '10/2023',
  city: 'TP. Hồ Chí Minh',
  primaryAddress: 'Villa 18, Khu Đô Thị Sala, Phường An Lợi Đông, TP. Thủ Đức, TP. HCM',
  twoFactorEnabled: true,
  totalOrdersCount: 12,
  perfumeWardrobeCount: 8,
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly cartService = inject(CartService);

  /** Trạng thái mở / đóng của Cửa sổ Auth Modal */
  readonly isModalOpen = signal<boolean>(false);

  /** Tab đang kích hoạt trong Modal: 'login' hoặc 'register' */
  readonly activeTab = signal<'login' | 'register'>('login');

  /** Thông tin người dùng hiện tại (null nếu là khách vãng lai) */
  readonly currentUser = signal<UserProfile | null>(
    this.storage.getItem<UserProfile | null>(STORAGE_KEYS.USER_SESSION, MOCK_USER_NGOC_TRAM)
  );

  /** Kiểm tra trạng thái đã đăng nhập */
  readonly isLoggedIn = computed<boolean>(() => this.currentUser() !== null);

  /** Tên hiển thị người dùng hoặc Khách Vãng Lai */
  readonly userName = computed<string>(() => this.currentUser()?.name ?? 'Khách Vãng Lai');

  /** Thông báo phản hồi Toast nhanh */
  readonly authToast = signal<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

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
   * Đăng nhập với Email/SĐT và Mật khẩu
   */
  login(dto: LoginDto): { success: boolean; message: string } {
    const trimmedId = dto.identifier.trim();
    if (!trimmedId) {
      return { success: false, message: 'Vui lòng nhập Email hoặc Số điện thoại!' };
    }
    if (!dto.password || dto.password.length < 6) {
      return { success: false, message: 'Mật khẩu phải từ 6 ký tự trở lên!' };
    }

    const lowerId = trimmedId.toLowerCase();
    let user: UserProfile;

    // 1. Tài khoản Quản Trị Viên (Admin)
    if (lowerId.includes('admin')) {
      user = {
        id: 'USR-ADMIN-01',
        memberCode: 'VIP-ADMIN-001',
        name: 'Quản Trị Viên Authentic',
        email: trimmedId.includes('@') ? trimmedId : 'admin@authentic.vn',
        phone: '0901 888 999',
        tier: 'DIAMOND',
        tierLabel: 'Quản Trị Viên',
        role: 'admin',
        points: 10000,
        joinedDate: '01/2023',
        city: 'TP. Hồ Chí Minh',
        primaryAddress: 'Boutique Flagship Authentic, Quận 1, TP. HCM',
        twoFactorEnabled: true,
      };
    }
    // 2. Tài khoản Thu Ngân POS Boutique
    else if (lowerId.includes('pos') || lowerId.includes('cashier')) {
      user = {
        id: 'USR-CASHIER-01',
        memberCode: 'POS-CASHIER-01',
        name: 'Trần Thu Ngân (POS #01)',
        email: trimmedId.includes('@') ? trimmedId : 'pos@authentic.vn',
        phone: '0902 333 444',
        tier: 'SILVER',
        tierLabel: 'Thu Ngân POS',
        role: 'cashier',
        points: 0,
        joinedDate: '03/2024',
        city: 'TP. Hồ Chí Minh',
      };
    }
    // 3. Khách hàng VIP Nguyễn Ngọc Trâm (Tài khoản mẫu có sẵn)
    else if (lowerId.includes('tram') || lowerId === '0988 345 392' || lowerId === '0988345392') {
      user = {
        ...MOCK_USER_NGOC_TRAM,
        role: 'customer',
      };
    }
    // 4. Các tài khoản khách hàng cá nhân khác nhau (Tạo ID và Profile riêng biệt)
    else {
      const slug = lowerId.replace(/[^a-z0-9]/g, '').slice(0, 12) || 'user';
      const displayName = trimmedId.includes('@')
        ? trimmedId.split('@')[0]
        : 'Quý Khách';

      user = {
        id: `USR-CUST-${slug}`,
        memberCode: `VIP-MBR-${Math.floor(1000 + Math.random() * 9000)}`,
        name: displayName.charAt(0).toUpperCase() + displayName.slice(1),
        email: trimmedId.includes('@') ? trimmedId : `${slug}@customer.authentic.vn`,
        phone: !trimmedId.includes('@') ? trimmedId : '0918 345 678',
        gender: 'female',
        tier: 'SILVER',
        tierLabel: 'Hội Viên Privé Silver',
        role: 'customer',
        points: 500,
        tierTargetPoints: 2000,
        nextTierName: 'VIP Gold',
        lifetimeDiscount: 0,
        joinedDate: new Date().toLocaleDateString('vi-VN'),
        city: 'TP. Hồ Chí Minh',
        twoFactorEnabled: false,
        totalOrdersCount: 0,
        perfumeWardrobeCount: 0,
      };
    }

    this.currentUser.set(user);
    if (dto.rememberMe !== false) {
      this.storage.setItem(STORAGE_KEYS.USER_SESSION, user);
    }

    // Đồng bộ và tải giỏ hàng riêng của tài khoản
    this.cartService.handleUserLogin(user.id);

    this.closeModal();
    this.showToast(`Chào mừng ${user.name} trở lại AUTHENTIC Privé!`, 'success');
    return { success: true, message: 'Đăng nhập thành công!' };
  }

  /**
   * Đăng nhập nhanh 1-chạm qua Mạng Xã Hội (Google hoặc Facebook)
   */
  loginSocial(provider: 'google' | 'facebook'): void {
    const providerName = provider === 'google' ? 'Google' : 'Facebook';
    const socialUser: UserProfile = {
      id: `USR-${provider.toUpperCase()}-${Date.now().toString().slice(-4)}`,
      name: provider === 'google' ? 'Ngọc Trâm (Google)' : 'Ngọc Trâm (Facebook)',
      email: 'tram.nguyen@hautefragrance.vn',
      phone: '0918 345 678',
      birthday: '1995-10-24',
      tier: 'GOLD',
      tierLabel: 'VIP Gold',
      avatarUrl: MOCK_USER_NGOC_TRAM.avatarUrl,
      points: 1850,
      joinedDate: new Date().toISOString().slice(0, 10),
    };

    this.currentUser.set(socialUser);
    this.storage.setItem(STORAGE_KEYS.USER_SESSION, socialUser);

    // Đồng bộ giỏ hàng cá nhân của người dùng mạng xã hội
    this.cartService.handleUserLogin(socialUser.id);

    this.closeModal();
    this.showToast(`Đăng nhập thành công qua ${providerName}! Chào mừng bạn.`, 'success');
  }

  /**
   * Đăng ký tài khoản hội viên mới & Tự động kích hoạt Voucher PRIVE200K
   */
  register(dto: RegisterDto): { success: boolean; message: string } {
    if (!dto.name.trim()) {
      return { success: false, message: 'Vui lòng nhập họ và tên quý khách!' };
    }
    if (!dto.phone.trim() || dto.phone.trim().length < 9) {
      return { success: false, message: 'Vui lòng nhập số điện thoại hợp lệ để tích điểm hội viên!' };
    }
    if (!dto.email.trim() || !dto.email.includes('@')) {
      return { success: false, message: 'Vui lòng nhập địa chỉ email hợp lệ!' };
    }
    if (!dto.password || dto.password.length < 8) {
      return { success: false, message: 'Mật khẩu bảo mật phải có tối thiểu 8 ký tự!' };
    }
    if (!dto.agreedToTerms) {
      return { success: false, message: 'Quý khách vui lòng đồng ý với Điều khoản dịch vụ & Nhận quà VIP!' };
    }

    const newUser: UserProfile = {
      id: `USR-PRIVE-${Date.now().toString().slice(-4)}`,
      name: dto.name.trim(),
      email: dto.email.trim(),
      phone: dto.phone.trim(),
      birthday: dto.birthday?.trim() || undefined,
      tier: 'SILVER',
      tierLabel: 'Hội Viên Privé Silver',
      role: 'customer',
      points: 200, // Thưởng 200 điểm chào mừng
      joinedDate: new Date().toISOString().slice(0, 10),
    };

    this.currentUser.set(newUser);
    this.storage.setItem(STORAGE_KEYS.USER_SESSION, newUser);

    // Đồng bộ giỏ hàng cho tài khoản mới
    this.cartService.handleUserLogin(newUser.id);

    // Tự động nạp Voucher chào mừng 200.000₫ (PRIVE200K) vào giỏ hàng
    this.cartService.applyWelcomeVoucher();

    this.closeModal();
    this.showToast(
      `Chúc mừng ${newUser.name} đã gia nhập AUTHENTIC Privé Club! Đã kích hoạt Voucher 200.000₫.`,
      'success'
    );

    return { success: true, message: 'Đăng ký thành công!' };
  }

  /**
   * Đăng xuất & chuyển về trạng thái khách vãng lai
   */
  logout(): void {
    // Lưu và dọn sạch giỏ hàng của tài khoản đang đăng xuất
    this.cartService.handleUserLogout();

    this.currentUser.set(null);
    this.storage.removeItem(STORAGE_KEYS.USER_SESSION);
    this.showToast('Đã đăng xuất khỏi AUTHENTIC Privé.', 'info');
  }

  /**
   * Cập nhật thông tin hồ sơ người dùng
   */
  updateProfile(updated: Partial<UserProfile>): void {
    const current = this.currentUser();
    if (!current) return;
    const merged: UserProfile = {
      ...current,
      ...updated,
    };
    this.currentUser.set(merged);
    this.storage.setItem(STORAGE_KEYS.USER_SESSION, merged);
    this.showToast('Đã lưu thay đổi hồ sơ thành công!', 'success');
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

  // ==========================================
  // REST API ASYNCHRONOUS AUTH INTEGRATION
  // ==========================================

  /**
   * Đăng nhập qua REST API Backend với fallback ngoại tuyến
   */
  loginViaApi(
    dto: LoginDto
  ): Observable<{ success: boolean; user?: UserProfile; token?: string; message?: string }> {
    return this.http
      .post<{ success: boolean; user: UserProfile; token: string; message?: string }>(
        `${environment.apiUrl}/auth/login`,
        dto
      )
      .pipe(
        tap((res) => {
          if (res && res.user) {
            const userWithToken = { ...res.user, token: res.token };
            this.currentUser.set(userWithToken);
            if (dto.rememberMe !== false) {
              this.storage.setItem(STORAGE_KEYS.USER_SESSION, userWithToken);
            }
            this.cartService.handleUserLogin(res.user.id);
            this.closeModal();
            this.showToast(`Chào mừng ${res.user.name} trở lại AUTHENTIC Privé!`, 'success');
          }
        }),
        catchError((err) => {
          console.warn(
            '[AuthService] Không thể kết nối API Đăng nhập, chuyển sang xác thực cục bộ:',
            err.message
          );
          const fallback = this.login(dto);
          return of({
            success: fallback.success,
            user: this.currentUser() ?? undefined,
            message: fallback.message,
          });
        })
      );
  }
}
