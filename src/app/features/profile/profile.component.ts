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
import { ProfileTab, WishlistItem, ActiveDevice } from './models/profile.model';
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
    const userFiltered = all.filter(
      (o) =>
        (user.email && o.customer?.email === user.email) ||
        (user.phone && o.customer?.phone === user.phone) ||
        (user.name && o.customer?.name && o.customer.name.toLowerCase() === user.name.toLowerCase())
    );
    // Nếu là tài khoản hội viên chưa phát sinh đơn riêng, fallback về danh sách đơn hệ thống để đảm bảo trải nghiệm Live Stepper & Tra cứu
    return userFiltered.length > 0 ? userFiltered : all;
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
      subtitle: 'Hương Phương Đông Nữ Tính & Gợi Cảm',
      tag: 'Bán chạy - Chiết sẵn',
      collectionBadge: 'Extrait de Parfum',
      decantPrice: 890000,
      fullboxVolume: 'Fullbox 50ml',
      fullboxPrice: 8500000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuARHMxq1QqMkKgo-6s2ioKt5HB61DiRhjtVUTWTOarsI1Q3nrBo4XKXC2w4DZcH9w9b-hLAk2n6A_fFVEcRwQ4MNemjVv10t-la3Vv-AUTeoNNGuM0neFGkbaat8QivnDlDtozhjshSyqbLk905VVmibGrZanyEm9FIDRIUCOI40glyGhGSe20UgJ_YvynQteX-uMJVaq8LcMOXQ73k_p-vmXkr_W-mvV0vg3oK2gBIoDa1pWvQJkQ-BA',
      imageAlt: 'Tom Ford Lost Cherry EDP',
      decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
      notes: 'Anh đào đen chín mọng, Rượu Liqueur ngây ngất, Hạnh nhân đắng',
      performanceNote: 'Lưu hương: 8 - 12h • Độ tỏa: 1 cánh tay',
      performanceIcon: 'schedule',
      stockStatus: 'in_stock',
      scentGroup: 'woody_smoke',
      volumeTypes: ['decant_10ml', 'fullbox'],
      perfumeId: 'PROD-TF-LC',
    },
    {
      id: 'kilian-angels-share',
      brand: 'Kilian Paris',
      name: "Angels' Share EDP",
      subtitle: 'Hương Men Say Gỗ Quý & Rượu Sồi',
      tag: 'VIP Gold -10%',
      collectionBadge: 'The Liquors',
      decantPrice: 820000,
      originalPrice: 910000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDRnfc04fCOUtqnxKhh7rNgjhL1IsRx0-_m2plrgwGhW8ya64O3fDz84fqtTEgAFZwEkSnjdcAGTVO4LGEk4dkiTS3q_b6gESORfQbQCFB4110qg1696SMRq9vPF_pzodSYiUbAkd-D16CJRQh29OCj3Kntu7Xuym0A9PUxvhUt7lJwwxBcsiD-yWkKwljpL7pZ2c6f3vvRyMJv60tNNi-dmT93Mtjvh6jpfZ0kDs_4tAUx2JHkeGm5oQ',
      imageAlt: "Kilian Angels' Share EDP",
      decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
      notes: 'Rượu Cognac ủ thùng sồi, Quế cay, Đậu Tonka & Vani',
      performanceNote: 'Tuyệt tác best-seller mùa lễ hội',
      performanceIcon: 'award_star',
      stockStatus: 'in_stock',
      stockNote: 'Sẵn 8 ống',
      scentGroup: 'liquor_cognac',
      volumeTypes: ['decant_10ml', 'discovery_2ml'],
      perfumeId: 'PROD-KILIAN-ANGELS-SHARE',
    },
    {
      id: 'byredo-blanche',
      brand: 'Byredo Parfums',
      name: 'Blanche EDP',
      subtitle: 'Hương Khăn Bông Mới & Hoa Hồng Trắng',
      tag: 'Pure & Clean',
      collectionBadge: 'Stockholm',
      decantPrice: 690000,
      fullboxVolume: 'Fullbox 100ml',
      fullboxPrice: 6200000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCrzFBxSsHtpUhFdZvxP6V_nw5mbRmv3FWxpQzCG4Y4BsMo_U3VnRaplK8l5WmyAVvQdfVmGU5mFpgtr_bXhmNeyNXTtGJMoAxPq_B6ANLVmMA7nfAzQsXkCoyakM6qKhsW5k4fZHo6rPiMD9jwF0MiwuqLGE1xwv-Urfu1agKe9Rh6jM4Q9sv1kiyRzKlSasgONfQixRs2miG9ezPYP17L5PvMyHhWxhypedmnBpzBcE_S3RvF7JC3Rw',
      imageAlt: 'Byredo Blanche EDP',
      decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
      notes: 'Hoa hồng trắng thanh khiết, Aldehyde, Xạ hương sạch',
      performanceNote: 'Thư thái, tinh khôi & tối giản',
      performanceIcon: 'spa',
      stockStatus: 'in_stock',
      scentGroup: 'white_floral',
      volumeTypes: ['decant_10ml', 'fullbox'],
      perfumeId: 'PROD-BYREDO-BLANCHE',
    },
    {
      id: 'fm-musc-ravageur',
      brand: 'Frederic Malle',
      name: 'Musc Ravageur',
      subtitle: 'Hương Quyến Rũ Xác Thịt Đỉnh Cao',
      tag: 'Editions de Parfums',
      collectionBadge: 'Maurice Roucel',
      decantPrice: 920000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCJquj2eFMUzJw6igVEa0ZWgbCMMifeqhJwvKGdymUQYakF8YNUnvxld0U8z1BgxIfP9VfMV0yRR5IsNQXcgRuySk6HEb9XBB5qR7sxwbCAVwYzfe2jFeu3YQ7Cj4rVZo-0ifveAs3zpFh2Po-32nuAel7qqtconwN1_seXnHQTWBkG4wytupSiinC8Jl5EkBurYVhhDaOOv7uL0uinaslzRd2CcFH8n2VLo83UozciAg3AkfvMnDxBOQ',
      imageAlt: 'Frederic Malle Musc Ravageur',
      decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
      notes: 'Nồng nàn, gợi cảm, Hổ phách, Vani Bourbon & Quế',
      performanceNote: 'Độ bám tỏa vượt trội (>14h)',
      performanceIcon: 'local_fire_department',
      stockStatus: 'in_stock',
      stockNote: 'Bảo hành giọt cuối',
      scentGroup: 'amber_vanilla',
      volumeTypes: ['decant_10ml', 'discovery_2ml'],
      perfumeId: 'PROD-FM-MUSCRAVAGEUR',
    },
    {
      id: 'diptyque-tam-dao',
      brand: 'Diptyque Paris',
      name: 'Tam Dao EDP',
      subtitle: 'Hương Gỗ Đàn Hương Thiền Tịnh',
      tag: 'Hương Rừng Đông Dương',
      collectionBadge: 'Eau de Parfum',
      decantPrice: 750000,
      fullboxVolume: 'Fullbox 75ml',
      fullboxPrice: 5450000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAeKpa5jV3B0wZQK8LLaW6orQ5G0z2_cz4Bya3vyes8IP4gqd3Y9yft5NAvm501KTCxw93NgkSgs864uRI25auAW-U9553sYHlnoLEv7H_UAifzv0HwXE6cN2xtRVHJ7UhO5SHB7fY90R-xGTwVfNROOThaDryUqgWgQki7z_ltslHP-DtAeQPuH9onrr6o6ksvc8PrlyLKBc2zRPFPLIiHhHmbKXac61KVCOGTqlJROr7Py3tw6n8tAg',
      imageAlt: 'Diptyque Tam Dao EDP',
      decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
      notes: 'Gỗ đàn hương Goa, Tuyết tùng & Bách bổng bềnh',
      performanceNote: 'Tĩnh tại, sang trọng & chiều sâu',
      performanceIcon: 'forest',
      stockStatus: 'in_stock',
      scentGroup: 'woody_smoke',
      volumeTypes: ['decant_10ml', 'fullbox'],
      perfumeId: 'PROD-DIPTYQUE-TAMDAO',
    },
    {
      id: 'mm-jazz-club',
      brand: 'Maison Margiela',
      name: 'Replica Jazz Club',
      subtitle: 'Hương Quán Bar Jazz Brooklyn Cổ Điển',
      tag: 'Ký Ức Brooklyn',
      collectionBadge: 'Eau de Toilette',
      decantPrice: 620000,
      fullboxVolume: 'Fullbox 100ml',
      fullboxPrice: 3950000,
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAStAB2Bczcl-xtX0L9WrPerJe63hcvYz9gdA7Fbx_-SGWHieibMZhLf8jCxx26UFTLUIZbEj7NiIlzW-3h74J3Er3XAEieN_3dtMLBKei0Qnvg5D3Hs9ac0rk1gzcL9fTo5IKA_LtY05bZESkXU0LeOsBdnMqJ1Gw2TXA7OHcHRwWtL4vv1khNI1isFMbX2UdAGXgSw47C8SUGyBRBTOVOkWoI9dw2iC6qedVh4RZFd7ih2oC4JWGoSA',
      imageAlt: 'Maison Margiela Replica Jazz Club',
      decantLabel: 'Ống Decant Thủy Tinh Khắc Logo',
      notes: 'Khói xì gà êm ái, Rượu Rum ngọt ngào & Da thuộc',
      performanceNote: 'Hoàn hảo cho buổi tối hẹn hò',
      performanceIcon: 'nightlife',
      stockStatus: 'lab_aging',
      scentGroup: 'liquor_cognac',
      volumeTypes: ['decant_10ml', 'fullbox'],
      perfumeId: 'PROD-MM-JAZZCLUB',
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
   * Thêm toàn bộ sản phẩm trong Wishlist vào giỏ hàng
   */
  addAllWishlistToCart(itemsToCart: WishlistItem[]): void {
    if (!itemsToCart || itemsToCart.length === 0) return;
    let count = 0;
    for (const item of itemsToCart) {
      const product =
        this.apiService.products().find((p) => p.id === item.perfumeId) ||
        MOCK_PERFUMES[0];
      const variant =
        product.variants.find((v) => v.volumeMl === 10) || product.variants[0];
      this.cartService.addItem(product, variant, 1);
      count++;
    }
    this.showToast(`Đã thêm toàn bộ ${count} kiệt tác mùi hương vào giỏ hàng!`);
  }

  /**
   * Thêm mẫu thử gợi ý từ AI Sommelier (BDK Gris Charnel 2ml)
   */
  addWishlistRecommendationToCart(): void {
    const product =
      this.apiService.products().find((p) => p.id === 'PROD-XERJOFF-NAXOS') ||
      MOCK_PERFUMES[0];
    const sampleVariant =
      product.variants.find((v) => v.volumeMl === 2) || product.variants[0];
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
      'wardrobe',
      'addresses',
      'vouchers',
      'security',
    ].includes(tab);
  }
}
