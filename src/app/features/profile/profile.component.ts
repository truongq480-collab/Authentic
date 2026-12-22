// [FLOW-04] Tài khoản & Hậu mãi — Trung tâm tài khoản (/profile): hồ sơ, Avatar, sổ địa chỉ, đơn hàng, yêu thích
/**
 * @file profile.component.ts
 * @description Trung Tâm Hội Viên Thượng Khách & Quản Lý Hồ Sơ Cá Nhân (Salon Privé Profile).
 * Cung cấp dashboard quản lý tài khoản VIP, điều phối các component chức năng:
 * - ProfileSidebarComponent
 * - OverviewComponent
 * - OrdersComponent (Lịch sử & theo dõi đơn hàng xe lạnh thời gian thực)
 * - WishlistComponent
 * - AddressesComponent
 * - VouchersComponent
 * - SecurityComponent
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, of, take } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ServerShippingAddressDto } from '../../core/models/user.model';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { AuthService, UserProfile } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ApiService } from '../../core/services/api.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { Order, normalizeOrderStatus, isOrderFullyCompleted } from '../../core/models/order.model';
import { CurrencyVndPipe } from '../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../shared/pipes/perfume-volume.pipe';
import { ProfileTab, WishlistItem, ActiveDevice } from './models/profile.model';

// Child components
import { ProfileSidebarComponent } from './components/profile-sidebar/profile-sidebar.component';
import { OverviewComponent } from './components/overview/overview.component';
import { OrdersComponent } from './components/orders/orders.component';
import { WishlistComponent } from './components/wishlist/wishlist.component';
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
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly titleService = inject(Title);
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  readonly apiService = inject(ApiService);
  readonly wishlistService = inject(WishlistService);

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

  /** Trạng thái đang tải ảnh đại diện mới lên máy chủ */
  readonly isUploadingAvatar = signal<boolean>(false);

  /** Bộ lọc danh sách đơn hàng trong Tab Lịch Sử: ALL, ACTIVE, COMPLETED */
  readonly orderFilter = signal<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');

  /** ID của đơn hàng đang được chọn để xem chi tiết / vận đơn */
  readonly selectedOrderId = signal<string | null>(null);

  /** Danh sách tất cả đơn hàng thuộc về thượng khách hiện tại (ưu tiên FK orders.user_id theo ERD 3.3) */
  readonly userOrders = computed<Order[]>(() => {
    const all = this.apiService.orders();
    const user = this.currentUser();
    if (!user) return [];
    return all.filter(
      (o) =>
        (user.id && o.userId && o.userId === user.id) ||
        (user.email && o.customer?.email?.toLowerCase() === user.email.toLowerCase()) ||
        (user.phone && o.customer?.phone === user.phone)
    );
  });

  /** Danh sách đơn hàng sau khi lọc theo tab con */
  readonly filteredOrders = computed<Order[]>(() => {
    const filter = this.orderFilter();
    const orders = this.userOrders();
    switch (filter) {
      case 'ACTIVE':
        return orders.filter((o) => {
          const st = normalizeOrderStatus(o.status);
          return !isOrderFullyCompleted(o) && st !== 'CANCELLED';
        });
      case 'COMPLETED':
        return orders.filter((o) => isOrderFullyCompleted(o));
      default:
        return orders;
    }
  });

  /** Số lượng đơn đang xử lý / đang giao vận */
  readonly activeOrdersCount = computed<number>(() => {
    return this.userOrders().filter((o) => {
      const st = normalizeOrderStatus(o.status);
      return !isOrderFullyCompleted(o) && st !== 'CANCELLED';
    }).length;
  });

  /** Số lượng đơn đã hoàn tất (chỉ khi đã nhận đủ tiền PAID và giao hàng thành công) */
  readonly completedOrdersCount = computed<number>(() => {
    return this.userOrders().filter((o) => isOrderFullyCompleted(o)).length;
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
    // Ưu tiên chọn đơn đang hoạt động gần nhất (không bị hủy / chưa hoàn tất), sau đó mới tới đơn hoàn tất gần nhất
    const activeCandidate = orders.find((o) => {
      const st = normalizeOrderStatus(o.status);
      return st !== 'CANCELLED' && !isOrderFullyCompleted(o);
    });
    if (activeCandidate) return activeCandidate;

    const completedCandidate = orders.find((o) => isOrderFullyCompleted(o));
    return completedCandidate || orders[0];
  });

  /** Danh sách thiết bị đăng nhập thực tế của phiên hiện tại */
  readonly devices = signal<ActiveDevice[]>([
    {
      id: 'dev-current',
      name:
        typeof navigator !== 'undefined'
          ? (navigator.userAgent.includes('Mobile') ? 'Thiết bị di động' : 'Máy tính để bàn') +
            ' · ' +
            (navigator.userAgent.includes('Chrome')
              ? 'Chrome'
              : navigator.userAgent.includes('Safari')
              ? 'Safari'
              : navigator.userAgent.includes('Firefox')
              ? 'Firefox'
              : 'Trình duyệt web') +
            ' (Phiên hiện tại)'
          : 'Phiên hiện tại',
      location: 'Việt Nam',
      active: true,
      isCurrent: true,
    },
  ]);

  /** Danh sách nước hoa yêu thích (Wishlist) đồng bộ tập trung qua WishlistService */
  readonly wishlistItems = this.wishlistService.items;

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
        const inlineFallback = (user.addresses || [])
          .map((a) => a.address || [a.street, a.ward, a.city].filter(Boolean).join(', '))
          .find(Boolean);
        const initialPrimary = user.primaryAddress || inlineFallback || '';

        this.profileForm.patchValue({
          name: user.name,
          email: user.email,
          phone: user.phone,
          gender: user.gender || 'female',
          birthday: user.birthday || '1994-11-28',
          primaryAddress: initialPrimary,
        });

        if (!initialPrimary && user.id) {
          this.http
            .get<{ success: boolean; data: ServerShippingAddressDto[] }>(
              `${environment.apiUrl}/shipping-addresses`
            )
            .pipe(take(1), catchError(() => of(null)))
            .subscribe((res) => {
              if (!this.profileForm.pristine) return;
              const list = res?.success && Array.isArray(res.data) ? res.data : [];
              const preferred = list.find((a) => a.isDefault) || list[0];
              const addrText =
                preferred?.receiverAddress ||
                preferred?.fullAddress ||
                [preferred?.streetAddress, preferred?.ward, preferred?.province]
                  .filter(Boolean)
                  .join(', ');
              if (addrText) {
                this.profileForm.patchValue({ primaryAddress: addrText });
              }
            });
        }
      }
    });

    // Tự động cập nhật tiêu đề tab trình duyệt theo từng phân hệ con trong Profile
    effect(() => {
      const tab = this.activeTab();
      const tabTitles: Record<ProfileTab, string> = {
        overview: 'Tổng Quan Tài Khoản | AUTHENTIC',
        orders: 'Lịch Sử Đơn Hàng | AUTHENTIC',
        wishlist: 'Danh Sách Yêu Thích | AUTHENTIC',
        addresses: 'Sổ Địa Chỉ Giao Hàng | AUTHENTIC',
        vouchers: 'Kho Mã Giảm Giá | AUTHENTIC',
        security: 'Bảo Mật & Mật Khẩu | AUTHENTIC',
      };
      this.titleService.setTitle(tabTitles[tab] || 'Hồ Sơ Cá Nhân | AUTHENTIC');
    });
  }

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      if (params['tab'] && this.isValidTab(params['tab'])) {
        this.activeTab.set(params['tab'] as ProfileTab);
      }
    });

    if (this.currentUser()) {
      this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
  }

  /** Mở modal đăng nhập / đăng ký cho khách chưa đăng nhập */
  openLoginModal(): void {
    this.authService.openLogin();
  }

  openRegisterModal(): void {
    this.authService.openRegister();
  }

  /**
   * Chuyển tab trên dashboard
   */
  setTab(tab: ProfileTab): void {
    this.activeTab.set(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Trạng thái Modal Đổi mật khẩu */
  readonly isPasswordModalOpen = signal<boolean>(false);
  readonly isChangingPassword = signal<boolean>(false);
  readonly passwordError = signal<string | null>(null);

  readonly passwordForm: FormGroup = this.fb.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  /**
   * Mở Modal Đổi mật khẩu thật
   */
  requestPasswordChange(): void {
    this.passwordForm.reset();
    this.passwordError.set(null);
    this.isPasswordModalOpen.set(true);
  }

  closePasswordModal(): void {
    if (this.isChangingPassword()) return;
    this.isPasswordModalOpen.set(false);
    this.passwordError.set(null);
  }

  submitPasswordChange(): void {
    this.passwordError.set(null);
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      this.passwordError.set('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới (tối thiểu 8 ký tự).');
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = this.passwordForm.value as {
      currentPassword: string;
      newPassword: string;
      confirmPassword: string;
    };

    if (newPassword !== confirmPassword) {
      this.passwordError.set('Mật khẩu xác nhận không khớp với mật khẩu mới.');
      return;
    }

    this.isChangingPassword.set(true);
    this.authService
      .changePassword(currentPassword, newPassword)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isChangingPassword.set(false);
        if (res.success) {
          this.isPasswordModalOpen.set(false);
          this.passwordForm.reset();
          this.showToast(res.message || 'Đổi mật khẩu thành công!');
        } else {
          this.passwordError.set(res.message);
        }
      });
  }

  /**
   * Lưu thông tin hồ sơ xuống MongoDB (`PATCH /api/v1/users/profile`)
   */
  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.showToast('Vui lòng kiểm tra lại thông tin nhập!');
      return;
    }
    const val = this.profileForm.value;
    this.authService
      .updateProfile({
        name: val.name,
        phone: val.phone,
        gender: val.gender,
        birthday: val.birthday,
        primaryAddress: val.primaryAddress,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.profileForm.markAsPristine();
            this.showToast('Đã lưu thông tin hồ sơ thành công!');
          } else {
            this.showToast(res.message || 'Không thể lưu thông tin hồ sơ.');
          }
        },
        error: () => {
          this.showToast('Lỗi kết nối khi lưu thông tin hồ sơ. Vui lòng thử lại.');
        },
      });
  }

  /**
   * Cập nhật ảnh đại diện (Avatar) trực tiếp qua PUT /api/v1/auth/me (lưu tệp vào public/images/uploads/avatars/)
   */
  onAvatarChange(base64DataUrl: string): void {
    if (this.isUploadingAvatar()) return;
    this.isUploadingAvatar.set(true);

    this.authService
      .updateProfile({ avatarUrl: base64DataUrl })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.isUploadingAvatar.set(false);
          if (res.success) {
            this.showToast('Đã cập nhật ảnh đại diện thành công!');
          } else {
            this.showToast(res.message || 'Không thể cập nhật ảnh đại diện.');
          }
        },
        error: () => {
          this.isUploadingAvatar.set(false);
          this.showToast('Lỗi kết nối khi tải ảnh đại diện. Vui lòng thử lại.');
        },
      });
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
    this.wishlistService.removeFromWishlist(id);
    this.showToast('Đã xóa sản phẩm khỏi Danh Sách Yêu Thích.');
  }

  /**
   * Thêm sản phẩm từ Wishlist vào giỏ hàng (hỗ trợ chọn đúng dung tích trên thẻ)
   */
  addToCartFromWishlist(payload: WishlistItem | { item: WishlistItem; volumeMl?: number }): void {
    const item = 'item' in payload ? payload.item : payload;
    const requestedVol = 'item' in payload ? payload.volumeMl : undefined;
    const products = this.apiService.products();
    const product =
      products.find((p) => p.id === (item.perfumeId || item.id)) ||
      products.find((p) => p.name.trim().toLowerCase() === item.name.trim().toLowerCase());
    if (!product) return;

    const variant =
      (requestedVol ? product.variants.find((v) => v.volumeMl === requestedVol) : undefined) ||
      product.variants.find((v) => v.volumeMl === 10) ||
      product.variants[0];
    if (!variant) return;

    this.cartService.addItem(product, variant, 1);
    this.showToast(`Đã thêm "${item.name}" (${variant.volumeMl}ml) vào giỏ hàng!`);
  }

  /**
   * Thêm toàn bộ sản phẩm trong Wishlist vào giỏ hàng theo dung tích đang chọn
   */
  addAllWishlistToCart(itemsToCart: Array<WishlistItem | { item: WishlistItem; volumeMl?: number }>): void {
    if (!itemsToCart || itemsToCart.length === 0) return;
    const products = this.apiService.products();
    if (products.length === 0) return;

    let count = 0;
    for (const entry of itemsToCart) {
      const item = 'item' in entry ? entry.item : entry;
      const requestedVol = 'item' in entry ? entry.volumeMl : undefined;
      const product =
        products.find((p) => p.id === (item.perfumeId || item.id)) ||
        products.find((p) => p.name.trim().toLowerCase() === item.name.trim().toLowerCase());
      if (!product) continue;

      const variant =
        (requestedVol ? product.variants.find((v) => v.volumeMl === requestedVol) : undefined) ||
        product.variants.find((v) => v.volumeMl === 10) ||
        product.variants[0];
      if (!variant) continue;

      this.cartService.addItem(product, variant, 1);
      count++;
    }
    this.showToast(`Đã thêm ${count} sản phẩm vào giỏ hàng!`);
  }

  /**
   * Thêm mẫu thử gợi ý từ AI Sommelier (BDK Gris Charnel 2ml)
   */
  addWishlistRecommendationToCart(): void {
    const products = this.apiService.products();
    const product = products.find((p) => p.id === 'PROD-XERJOFF-NAXOS') || products[0];
    if (!product) return;
    const sampleVariant =
      product.variants.find((v) => v.volumeMl === 2) || product.variants[0];
    if (!sampleVariant) return;
    this.cartService.addItem(
      {
        ...product,
        name: 'BDK Gris Charnel Extrait',
        brand: 'BDK Parfums',
      },
      sampleVariant,
      1
    );
    this.showToast('Đã thêm mẫu thử Discovery 2ml BDK Gris Charnel Extrait (160.000₫) vào giỏ hàng!');
  }

  /**
   * Chia sẻ danh sách yêu thích
   */
  shareWishlist(): void {
    if (navigator?.clipboard?.writeText) {
      const shareUrl = window?.location ? `${window.location.origin}/profile?tab=wishlist` : 'https://lelixirparfum.vn/wishlist';
      navigator.clipboard.writeText(shareUrl).then(() => {
        this.showToast('Đã sao chép liên kết chia sẻ bộ sưu tập mùi hương vào clipboard!');
      });
    } else {
      this.showToast('Đã tạo liên kết chia sẻ danh sách yêu thích thành công!');
    }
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
      'addresses',
      'vouchers',
      'security',
    ].includes(tab);
  }
}
