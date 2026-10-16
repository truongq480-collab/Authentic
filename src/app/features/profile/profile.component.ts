/**
 * @file profile.component.ts
 * @description Trung Tâm Hội Viên Thượng Khách & Quản Lý Hồ Sơ Cá Nhân (Salon Privé Profile).
 * Cung cấp dashboard quản lý tài khoản VIP, theo dõi đơn hàng thời gian thực,
 * phân tích bản đồ khứu giác Olfactory DNA, danh sách yêu thích và cài đặt bảo mật.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService, UserProfile } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { CurrencyVndPipe } from '../../shared/pipes/currency-vnd.pipe';
import { MOCK_PERFUMES } from '../../mock-data/perfumes.mock';

export type ProfileTab =
  | 'overview'
  | 'orders'
  | 'wishlist'
  | 'wardrobe'
  | 'addresses'
  | 'vouchers'
  | 'security';

export interface WishlistItem {
  id: string;
  brand: string;
  name: string;
  notes: string;
  tag: string;
  decantPrice: number;
  image: string;
  perfumeId: string;
}

export interface ActiveDevice {
  id: string;
  name: string;
  location: string;
  active: boolean;
  isCurrent: boolean;
}

@Component({
  selector: 'app-profile',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, CurrencyVndPipe],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);

  /** Tab đang kích hoạt trên Dashboard */
  readonly activeTab = signal<ProfileTab>('overview');

  /** Thông tin người dùng hiện tại từ AuthService */
  readonly currentUser = computed<UserProfile | null>(() => this.authService.currentUser());

  /** Tiến độ % tích lũy điểm thăng hạng */
  readonly tierProgressPercent = computed<number>(() => {
    const user = this.currentUser();
    if (!user) return 0;
    const target = user.tierTargetPoints || 5000;
    return Math.min(100, Math.round((user.points / target) * 100));
  });

  /** Số điểm cần tích lũy thêm để thăng hạng tiếp theo */
  readonly pointsNeededForNextTier = computed<number>(() => {
    const user = this.currentUser();
    if (!user) return 150;
    const target = user.tierTargetPoints || 5000;
    return Math.max(0, target - user.points);
  });

  /** Trạng thái hiển thị Toast thông báo */
  readonly toastMessage = signal<string | null>(null);

  /** Trạng thái bật/tắt xác thực 2 lớp (2FA) */
  readonly twoFactorEnabled = signal<boolean>(true);

  /** Danh sách thiết bị đăng nhập */
  readonly devices = signal<ActiveDevice[]>([
    {
      id: 'dev-1',
      name: 'iPhone 15 Pro Max · Safari (Phiên này)',
      location: 'TP. Hồ Chí Minh',
      active: true,
      isCurrent: true,
    },
    {
      id: 'dev-2',
      name: 'MacBook Pro 16 · Chrome',
      location: 'TP. Hồ Chí Minh',
      active: true,
      isCurrent: false,
    },
  ]);

  /** Đơn hàng đang giao thời gian thực mẫu */
  readonly activeOrder = signal({
    orderNumber: '#LX-2025-88392',
    date: '24/10/2025',
    paymentMethod: 'VNPAY QR (Đã thanh toán)',
    eta: '45 phút',
    statusStep: 3, // 1: Confirmed, 2: Decanting, 3: Shipping, 4: Delivered
    shipperName: 'Lê Văn Tú',
    shipperPhone: '0902.128.899',
    items: [
      {
        name: 'Baccarat Rouge 540 Extrait',
        brand: 'Maison Francis Kurkdjian',
        volume: 'Chiết 10ml',
        quantity: 1,
        price: 980000,
        image:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuDeKV6dmELKF9Hh4tCKgDh75yrrEbK8zzx4yRTOkRQm9iDQMzdBMvTOOX2vxe_Gklxkg1ce2r-d_ay833bDBJjyGQKqh1_Dvn3c0pwCGSauQCOinDUTKX4uoSoJk1Vwl6ghMaafsbcEKH4As0bJwqWu_WvgxJO-eXnTjO2YTB8lqTSvenOYPu-X0YPbMufSDXJ3q3OYmFXBdtT_t4nn3QIZefFi50BVith46h1gxMl8yM-t11oaLlR2jQ',
      },
      {
        name: 'Santal 33 Eau de Parfum',
        brand: 'Le Labo',
        volume: 'Chiết 10ml',
        quantity: 1,
        price: 870000,
        image:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuC6L3sjmlPXz8zNZiJxXBlHWySKsai23gGYII3CFwtHJFyCmRZmYgWL3MEBDnAQ-dwtvcHt27LrPX5iSuTFCW8mMqwR1svhdM7SWJYFUF1WkdelUTuU-PnfJBPWk0z-rgKgQGq8n56vM8mAm8DwOq88lOfcAmYAwUI1EMG2GPl-Hz9uNasZ8-YSZVst0MopahBJCbLI14oCazVg15tgGRihnf4KU4IWTqiU3C_8rPPLvRyTSwTpkxOyyQ',
      },
    ],
  });

  /** Danh sách nước hoa yêu thích (Wishlist) */
  readonly wishlistItems = signal<WishlistItem[]>([
    {
      id: 'tf-lost-cherry',
      brand: 'Tom Ford Private Blend',
      name: 'Lost Cherry EDP',
      notes: 'Anh đào đen, Rượu Liqueur, Hạnh nhân',
      tag: 'Bestseller',
      decantPrice: 890000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCAX7KHrrxC-lbiZMyFtGj0MV5z03TghhQEgt7FJx3O4yb7sYuM3c5lGO3ZJVodRbkuhzwzz7clN1FWaNGfDNoKnlPw7zt5xXYBgdNU9pU7zdh54I8mqT3_1ct-IFLbVnlJmuvoncB7pvsYN1s2C649lkP4er5ZkMggL8D7uEuvjqTPKFLiqQNJoDQsLUcxryGh1zu5TwCYN6HcqNksZSBpXrhR2FbkCbhwPKcxyc3srtUyB2fu_hp9rw',
      perfumeId: 'PROD-TF-LC',
    },
    {
      id: 'kilian-angels-share',
      brand: 'Kilian Paris',
      name: "Angels' Share EDP",
      notes: 'Rượu Cognac, Gỗ sồi, Đậu Tonka & Quế',
      tag: 'Gỗ & Rượu',
      decantPrice: 820000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuChAwS1aF8eceGH-Lzehgu1GNd5hb5-BbyiN2qTd7hxyaY7P9gBivO3q0cSQLtj-gxOTNh09sEcsIznXKlZ31LhasdZ8w5ulnmVf7UbDOqO3iuKqP6K9XrNB35fIasR36cP66dO_Ada5fzi44mkbXF0O9qJrBHYom-QKoj-JkofcWcYTadNwgHFhS49ddA9jZLPK9vR6UC8Fm4YS0XCkMICXCOmiFR-5a7C2edqyoBXh0a_mQjB91rFVw',
      perfumeId: 'PROD-KILIAN-AS',
    },
    {
      id: 'byredo-blanche',
      brand: 'Byredo Stockholm',
      name: 'Blanche Eau de Parfum',
      notes: 'Hoa hồng trắng, Aldehyde, Xạ hương',
      tag: 'Pure & Clean',
      decantPrice: 690000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAQWhYHMPlJPS8ybeNRhHAeC0YVCiF3fQ7Ng5GNxXyPsDCqkD6hdxFenVVuv8ksYZuK6t_m-aRkmhNPR0DOEG5rR1rP47wZ6GkSBme65onl-LtAjOs_HdULR1eogbkNVkpE5Uas7XEezAiebCgEoPjY5jb5lahhqw1ox1E0w6ETmLA8HiGJxPgu5PNZcTJgdYKHF8ko8sMew3UvLi8TIiXon8dxqNrYFKufmdRefFIj_FZW68lnr8jz7A',
      perfumeId: 'PROD-BYREDO-BL',
    },
  ]);

  /** Phân tích Olfactory DNA */
  readonly olfactoryDna = {
    dominant: 'Woody',
    breakdown: [
      { name: 'Gỗ Quý (Woody & Cedar)', percent: 45, colorClass: 'profile-dna__color--woody' },
      { name: 'Hổ Phách & Vani (Amber)', percent: 30, colorClass: 'profile-dna__color--amber' },
      { name: 'Hoa Trắng (White Floral)', percent: 25, colorClass: 'profile-dna__color--floral' },
    ],
    recommendedPerfume: {
      brand: 'Roja Parfums London',
      name: 'Elysium Parfum Cologne',
      description:
        'Hòa quyện hoàn hảo giữa nốt bưởi chùm sảng khoái và tầng gỗ tuyết tùng trầm ấm - chuẩn 98% gu thưởng hương của bạn.',
      privilege: 'Tặng kèm mẫu thử 2ml',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDGsNm5qUusmPctBWNpoYmkQDWQNWhwdWJERAz4QPfpbYD_9Lo4u4PC1NcorwZy6K7xXE6rKyWfULmRTDqDoJBxtNTF26YltbX4i845H9t-FIWbDH2X_kNINFoRVDnlk_WywNK-ScEPwe76FhwRsxfvUopQP_O05afxG5r0kbRPl5bEGGNJ4G0BoEHqP302b2GmOXH_43dcPxHDhPHbShMQDDefopaCx7cMAXCXG4fkGsI71NYAQMsGeg',
    },
  };

  /** Reactive Form chỉnh sửa thông tin cá nhân */
  readonly profileForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required]],
    gender: ['female'],
    birthday: ['1994-11-28'],
    primaryAddress: [''],
  });

  /** % Tiến độ đơn hàng theo statusStep */
  readonly orderProgressPercent = computed<number>(() => {
    const step = this.activeOrder().statusStep;
    switch (step) {
      case 1:
        return 15;
      case 2:
        return 45;
      case 3:
        return 75;
      case 4:
        return 100;
      default:
        return 75;
    }
  });

  constructor() {
    // Tự động đồng bộ form khi thông tin user thay đổi mà form chưa bị chỉnh sửa bẩn (pristine)
    effect(() => {
      const user = this.currentUser();
      if (user && this.profileForm.pristine) {
        this.profileForm.patchValue({
          name: user.name,
          email: user.email,
          phone: user.phone,
          gender: user.gender || 'female',
          birthday: user.birthday || '1994-11-28',
          primaryAddress: user.primaryAddress || '',
        });
      }
    });
  }

  ngOnInit(): void {
    // Đọc query param ?tab= nếu có, tự động hủy khi component destroy
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      if (params['tab'] && this.isValidTab(params['tab'])) {
        this.activeTab.set(params['tab'] as ProfileTab);
      }
    });
  }

  /**
   * Chuyển tab trên dashboard
   */
  setTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Gửi yêu cầu đổi / đặt lại mật khẩu an toàn
   */
  requestPasswordChange(): void {
    const email = this.profileForm.get('email')?.value || this.currentUser()?.email || 'email của quý khách';
    this.showToast(`Đã gửi liên kết thay đổi mật khẩu an toàn tới ${email}. Vui lòng kiểm tra hộp thư!`);
  }

  /**
   * Đăng ký nhận mẫu thử nếm hương Sommelier VIP
   */
  requestTasting(): void {
    const perfume = this.olfactoryDna.recommendedPerfume;
    this.showToast(
      `Đã tiếp nhận yêu cầu gửi mẫu thử 2ml "${perfume.name}". Chuyên viên Sommelier sẽ liên hệ quý khách trong vòng 30 phút!`
    );
  }

  /**
   * Lưu thông tin hồ sơ
   */
  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.showToast('Vui lòng kiểm tra lại thông tin nhập!');
      return;
    }

    const formValues = this.profileForm.value;
    this.authService.updateProfile({
      name: formValues.name,
      email: formValues.email,
      phone: formValues.phone,
      gender: formValues.gender,
      birthday: formValues.birthday,
      primaryAddress: formValues.primaryAddress,
    });
    this.showToast('Đã lưu thay đổi hồ sơ cá nhân thành công!');
  }

  /**
   * Thêm sản phẩm từ wishlist vào giỏ hàng
   */
  addToCartFromWishlist(item: WishlistItem): void {
    const product = MOCK_PERFUMES.find((p) => p.id === item.perfumeId) || MOCK_PERFUMES[0];
    const variant = product.variants.find((v) => v.volumeMl === 10) || product.variants[1];
    this.cartService.addItem(product, variant, 1);
    this.showToast(`Đã thêm "${item.name} (Chiết 10ml)" vào giỏ hàng!`);
  }

  /**
   * Bỏ yêu thích 1 sản phẩm
   */
  removeFromWishlist(id: string): void {
    this.wishlistItems.update((items) => items.filter((item) => item.id !== id));
    this.showToast('Đã xóa khỏi danh sách yêu thích.');
  }

  /**
   * Đăng xuất các thiết bị khác
   */
  logoutOtherDevices(): void {
    this.devices.update((devs) => devs.filter((d) => d.isCurrent));
    this.showToast('Đã đăng xuất an toàn khỏi tất cả thiết bị khác!');
  }

  /**
   * Chuyển đổi trạng thái 2FA
   */
  toggleTwoFactor(): void {
    const newState = !this.twoFactorEnabled();
    this.twoFactorEnabled.set(newState);
    this.showToast(
      newState
        ? 'Đã kích hoạt xác thực 2 bước (2FA) qua mã OTP SMS!'
        : 'Đã tạm tắt xác thực 2 bước.'
    );
  }

  /**
   * Đăng xuất tài khoản
   */
  logout(): void {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  /**
   * Hiển thị thông báo Toast nhanh
   */
  private showToast(message: string): void {
    this.toastMessage.set(message);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  private isValidTab(tab: string): boolean {
    return [
      'overview',
      'orders',
      'wishlist',
      'wardrobe',
      'addresses',
      'vouchers',
      'security',
    ].includes(tab);
  }
}
