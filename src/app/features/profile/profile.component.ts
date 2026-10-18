/**
 * @file profile.component.ts
 * @description Trung Tâm Hội Viên Thượng Khách & Quản Lý Hồ Sơ Cá Nhân (Salon Privé Profile).
 * Cung cấp dashboard quản lý tài khoản VIP, điều phối các component chức năng:
 * - ProfileSidebarComponent
 * - OverviewComponent
 * - OrdersComponent (Lịch sử & theo dõi đơn hàng xe lạnh thời gian thực)
 * - WishlistComponent
 * - WardrobeComponent
 * - AddressesComponent
 * - VouchersComponent
 * - SecurityComponent
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService, UserProfile } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ApiService } from '../../core/services/api.service';
import { Order, OrderDecantStatus } from '../../core/models/order.model';
import { CurrencyVndPipe } from '../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../shared/pipes/perfume-volume.pipe';
import { ProfileTab, WishlistItem, ActiveDevice } from './profile.types';
import { MOCK_PERFUMES } from '../../mock-data/perfumes.mock';

// Child components
import { ProfileSidebarComponent } from './components/profile-sidebar/profile-sidebar.component';
import { OverviewComponent } from './components/overview/overview.component';
import { OrdersComponent } from './components/orders/orders.component';
import { WishlistComponent } from './components/wishlist/wishlist.component';
import { WardrobeComponent } from './components/wardrobe/wardrobe.component';
import { AddressesComponent } from './components/addresses/addresses.component';
import { VouchersComponent } from './components/vouchers/vouchers.component';
import { SecurityComponent } from './components/security/security.component';

export type { ProfileTab, WishlistItem, ActiveDevice };

@Component({
  selector: 'app-profile',
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    ProfileSidebarComponent,
    OverviewComponent,
    OrdersComponent,
    WishlistComponent,
    WardrobeComponent,
    AddressesComponent,
    VouchersComponent,
    SecurityComponent,
  ],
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
  readonly apiService = inject(ApiService);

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

  /** Bộ lọc danh sách đơn hàng trong Tab Lịch Sử: ALL, ACTIVE, COMPLETED */
  readonly orderFilter = signal<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');

  /** ID của đơn hàng đang được chọn để xem chi tiết / vận đơn */
  readonly selectedOrderId = signal<string | null>(null);

  /** Danh sách tất cả đơn hàng thuộc về thượng khách hiện tại (đồng bộ từ ApiService) */
  readonly userOrders = computed<Order[]>(() => {
    const all = this.apiService.orders();
    const user = this.currentUser();
    if (!user) return all;
    return all.filter(
      (o) =>
        o.customer.email === user.email ||
        o.customer.phone === user.phone ||
        !o.customer.phone
    );
  });

  /** Danh sách đơn hàng sau khi lọc theo tab con */
  readonly filteredOrders = computed<Order[]>(() => {
    const filter = this.orderFilter();
    const orders = this.userOrders();
    switch (filter) {
      case 'ACTIVE':
        return orders.filter(
          (o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED'
        );
      case 'COMPLETED':
        return orders.filter((o) => o.status === 'COMPLETED');
      default:
        return orders;
    }
  });

  /** Số lượng đơn đang xử lý / đang giao vận */
  readonly activeOrdersCount = computed<number>(() => {
    return this.userOrders().filter(
      (o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED'
    ).length;
  });

  /** Số lượng đơn đã hoàn tất */
  readonly completedOrdersCount = computed<number>(() => {
    return this.userOrders().filter((o) => o.status === 'COMPLETED').length;
  });

  /** Đơn hàng đang được xem theo dõi chi tiết (Active Order / Waybill) */
  readonly activeOrder = computed<Order | null>(() => {
    const orders = this.userOrders();
    if (orders.length === 0) return null;
    const selectedId = this.selectedOrderId();
    if (selectedId) {
      const found = orders.find((o) => o.id === selectedId);
      if (found) return found;
    }
    // Mặc định chọn đơn hàng đầu tiên (mới nhất)
    return orders[0];
  });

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

  /** Reactive Form chỉnh sửa thông tin cá nhân */
  readonly profileForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required]],
    gender: ['female'],
    birthday: ['1994-11-28'],
    primaryAddress: [''],
  });

  /**
   * Sao chép thông tin vào clipboard
   */
  copyCode(code: string, label: string = 'Mã'): void {
    if (!code) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(() => {
          this.showToast(`Đã sao chép ${label}: ${code}`);
        })
        .catch(() => {
          this.fallbackCopy(code, label);
        });
    } else {
      this.fallbackCopy(code, label);
    }
  }

  private fallbackCopy(code: string, label: string): void {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.showToast(`Đã sao chép ${label}: ${code}`);
    } catch {
      this.showToast(`${label}: ${code}`);
    }
  }

  constructor() {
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
   * Gửi yêu cầu đổi mật khẩu
   */
  requestPasswordChange(): void {
    const email = this.profileForm.get('email')?.value || this.currentUser()?.email || 'email của quý khách';
    this.showToast(`Đã gửi liên kết thay đổi mật khẩu an toàn tới ${email}. Vui lòng kiểm tra hộp thư!`);
  }

  /**
   * Đăng ký nhận mẫu thử Sommelier VIP
   */
  requestTasting(): void {
    this.showToast(
      'Đã tiếp nhận yêu cầu gửi mẫu thử 2ml. Chuyên viên Sommelier sẽ liên hệ quý khách trong vòng 30 phút!'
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
    const val = this.profileForm.value;
    this.authService.updateProfile({
      name: val.name,
      phone: val.phone,
      gender: val.gender,
      birthday: val.birthday,
      primaryAddress: val.primaryAddress,
    });
    this.profileForm.markAsPristine();
    this.showToast('Đã lưu thông tin hồ sơ thành công!');
  }

  /**
   * Bật/Tắt xác thực 2 lớp (2FA)
   */
  toggleTwoFactor(): void {
    const nextState = !this.twoFactorEnabled();
    this.twoFactorEnabled.set(nextState);
    if (nextState) {
      this.showToast('Đã kích hoạt xác thực hai yếu tố (2FA) qua SMS!');
    } else {
      this.showToast('Đã tắt xác thực hai yếu tố (2FA).');
    }
  }

  /**
   * Đăng xuất các thiết bị khác
   */
  logoutOtherDevices(): void {
    this.devices.update((devs) => devs.filter((d) => d.isCurrent));
    this.showToast('Đã đăng xuất khỏi tất cả các thiết bị khác thành công!');
  }

  /**
   * Xóa sản phẩm khỏi Wishlist
   */
  removeFromWishlist(id: string): void {
    this.wishlistItems.update((items) => items.filter((i) => i.id !== id));
    this.showToast('Đã xóa sản phẩm khỏi Danh Sách Yêu Thích.');
  }

  /**
   * Thêm sản phẩm từ Wishlist vào giỏ hàng
   */
  addToCartFromWishlist(item: WishlistItem): void {
    const product =
      this.apiService.products().find((p) => p.id === item.perfumeId) ||
      MOCK_PERFUMES[0];
    const variant =
      product.variants.find((v) => v.volumeMl === 10) || product.variants[0];
    this.cartService.addItem(product, variant, 1);
    this.showToast(`Đã thêm flacon chiết 10ml "${item.name}" vào giỏ hàng!`);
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
  showToast(message: string): void {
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
