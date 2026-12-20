/**
 * @file admin-layout.component.ts
 * @description Layout Shell chuẩn cho Không Gian Quản Trị Authentic Haute Parfumerie.
 * Tích hợp Sidebar định tuyến, Tìm kiếm nhanh toàn cục, Trung tâm Thông báo vận hành thực tế từ MongoDB,
 * nút Mở Máy POS và Menu tài khoản sổ xuống từ Avatar.
 */

import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  ElementRef,
  OnInit,
  DestroyRef,
} from '@angular/core';
import {
  RouterOutlet,
  RouterLink,
  RouterLinkActive,
  Router,
} from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { CustomerReview } from '../../core/models/review.model';
import {
  AdminNotificationItem,
  AdminQuickSearchResult,
  ADMIN_NAV_SHORTCUTS,
} from './models/admin-layout.model';

const LOW_STOCK_THRESHOLD = 5;

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgOptimizedImage],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeAllPopovers()',
  },
})
export class AdminLayoutComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  // Dữ liệu đánh giá đang chờ duyệt từ MongoDB
  private readonly pendingReviews = signal<CustomerReview[]>([]);

  // Trạng thái các hộp thoại Topbar
  readonly isProfileMenuOpen = signal<boolean>(false);
  readonly isNotificationsOpen = signal<boolean>(false);
  readonly isSearchOpen = signal<boolean>(false);
  readonly searchQuery = signal<string>('');

  // Danh sách đơn hàng đang chờ xử lý thực tế
  readonly pendingOrders = computed(() => {
    const orders = this.apiService.orders() || [];
    return orders.filter(
      (o) =>
        o.status === 'PENDING_DECANT' ||
        o.status === 'DECANTING' ||
        (o.status as string) === 'PENDING'
    );
  });

  readonly pendingOrdersCount = computed<number>(() => this.pendingOrders().length);

  /**
   * Tổng hợp Trung tâm Thông báo thực tế từ 3 nguồn MongoDB:
   * 1. Đơn hàng chờ xử lý (orders)
   * 2. Biến thể dung tích sắp hết / hết tồn kho <= 5 (products.variants)
   * 3. Đánh giá khách hàng chờ duyệt (reviews?status=pending)
   */
  readonly notifications = computed<AdminNotificationItem[]>(() => {
    const items: AdminNotificationItem[] = [];

    // 1. Đơn hàng chờ xử lý
    for (const order of this.pendingOrders().slice(0, 5)) {
      const code = order.orderCode || order.id;
      const customerName = order.customer?.name || 'Khách hàng';
      items.push({
        id: `notif-order-${order.id}`,
        type: 'order',
        title: `Đơn hàng ${code} cần xử lý`,
        subtitle: `${customerName} • ${(order.finalTotal ?? 0).toLocaleString('vi-VN')}đ`,
        route: '/admin/orders',
        badgeText: 'Chờ xử lý',
        severity: 'urgent',
      });
    }

    // 2. Cảnh báo tồn kho thấp / hết hàng
    const products = this.apiService.products() || [];
    let stockAlertsAdded = 0;
    for (const product of products) {
      if (stockAlertsAdded >= 5) break;
      for (const variant of product.variants || []) {
        if (stockAlertsAdded >= 5) break;
        const stock = variant.stock;
        if (typeof stock === 'number' && stock <= LOW_STOCK_THRESHOLD) {
          items.push({
            id: `notif-stock-${product.id}-${variant.id}`,
            type: 'stock',
            title: `${product.name} (${variant.volumeMl}ml)`,
            subtitle:
              stock === 0
                ? 'Biến thể đã hết tồn kho — Cần nhập bổ sung'
                : `Tồn kho thấp: chỉ còn ${stock} sản phẩm`,
            route: '/admin/products',
            badgeText: stock === 0 ? 'Hết hàng' : `Còn ${stock}`,
            severity: stock === 0 ? 'urgent' : 'warning',
          });
          stockAlertsAdded += 1;
        }
      }
    }

    // 3. Đánh giá đang ẩn (ERD Bảng 3.5 `reviews.is_active = false`)
    for (const review of this.pendingReviews().slice(0, 4)) {
      items.push({
        id: `notif-review-${review.id}`,
        type: 'review',
        title: `Đánh giá ${review.rating}★ từ ${review.userName}`,
        subtitle: review.comment?.slice(0, 72) || 'Đánh giá đang ở trạng thái ẩn',
        route: '/admin/reviews',
        badgeText: 'Đang ẩn',
        severity: 'info',
      });
    }

    return items;
  });

  readonly totalNotificationsCount = computed<number>(
    () => this.notifications().length
  );

  /**
   * Kết quả tìm kiếm nhanh toàn cục (không phân biệt dấu tiếng Việt)
   * trên Đơn hàng, Sản phẩm/SKU và Phân hệ quản trị
   */
  readonly searchResults = computed<AdminQuickSearchResult[]>(() => {
    const rawQuery = this.searchQuery().trim();
    if (!rawQuery) return [];

    const normalizedQuery = this.normalizeText(rawQuery);
    const results: AdminQuickSearchResult[] = [];

    // 1. Tìm trong Đơn hàng
    const orders = this.apiService.orders() || [];
    for (const order of orders) {
      if (results.length >= 4) break;
      const code = order.orderCode || order.id;
      const customerName = order.customer?.name || '';
      const phone = order.customer?.phone || '';
      const haystack = this.normalizeText(`${code} ${order.id} ${customerName} ${phone}`);

      if (haystack.includes(normalizedQuery)) {
        results.push({
          id: `sr-order-${order.id}`,
          category: 'Đơn hàng',
          title: `Đơn ${code}`,
          subtitle: `${customerName || 'Khách lẻ'}${phone ? ' • ' + phone : ''} • ${(order.finalTotal ?? 0).toLocaleString('vi-VN')}đ`,
          route: `/admin/orders?q=${encodeURIComponent(code)}`,
        });
      }
    }

    // 2. Tìm trong Sản phẩm & Biến thể (SKU / Barcode / Tên)
    const products = this.apiService.products() || [];
    let productCount = 0;
    for (const product of products) {
      if (productCount >= 4) break;
      const variantText = (product.variants || [])
        .map((v) => `${v.sku || ''} ${v.barcode || ''} ${v.label || ''} ${v.volumeMl}ml`)
        .join(' ');
      const haystack = this.normalizeText(
        `${product.name} ${product.brand} ${product.id} ${variantText}`
      );

      if (haystack.includes(normalizedQuery)) {
        results.push({
          id: `sr-prod-${product.id}`,
          category: 'Sản phẩm',
          title: product.name,
          subtitle: `${product.brand} • ${(product.variants || []).length} biến thể dung tích`,
          route: `/admin/products?q=${encodeURIComponent(product.name)}`,
        });
        productCount += 1;
      }
    }

    // 3. Tìm trong Danh mục phân hệ quản trị
    for (const nav of ADMIN_NAV_SHORTCUTS) {
      if (results.length >= 9) break;
      const haystack = this.normalizeText(`${nav.title} ${nav.subtitle} ${nav.keywords}`);
      if (haystack.includes(normalizedQuery)) {
        results.push({
          id: `sr-nav-${nav.id}`,
          category: 'Trang quản trị',
          title: nav.title,
          subtitle: nav.subtitle,
          route: nav.route,
        });
      }
    }

    return results.slice(0, 8);
  });

  readonly adminUser = computed<string>(
    () => this.authService.currentUser()?.name ?? 'Quản trị viên'
  );
  readonly adminEmail = computed<string>(
    () => this.authService.currentUser()?.email ?? 'admin@authentic.vn'
  );
  readonly adminRole = computed<string>(() => {
    const role = this.authService.currentUser()?.role;
    if (role === 'admin') return 'Quản trị viên';
    if (role === 'cashier') return 'Thu ngân POS';
    return 'Nhân viên hệ thống';
  });

  ngOnInit(): void {
    this.apiService
      .getAllReviews('hidden')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((reviews) => {
        this.pendingReviews.set(reviews);
      });
  }

  toggleNotifications(event: MouseEvent): void {
    event.stopPropagation();
    const nextState = !this.isNotificationsOpen();
    this.isNotificationsOpen.set(nextState);
    if (nextState) {
      this.isProfileMenuOpen.set(false);
      this.isSearchOpen.set(false);
    }
  }

  toggleProfileMenu(event: MouseEvent): void {
    event.stopPropagation();
    const nextState = !this.isProfileMenuOpen();
    this.isProfileMenuOpen.set(nextState);
    if (nextState) {
      this.isNotificationsOpen.set(false);
      this.isSearchOpen.set(false);
    }
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
    this.isSearchOpen.set(value.trim().length > 0);
    if (value.trim().length > 0) {
      this.isNotificationsOpen.set(false);
      this.isProfileMenuOpen.set(false);
    }
  }

  onSearchFocus(): void {
    if (this.searchQuery().trim().length > 0) {
      this.isSearchOpen.set(true);
    }
  }

  onSearchEnter(): void {
    const first = this.searchResults()[0];
    if (first) {
      this.navigateFromSearch(first.route);
    }
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.isSearchOpen.set(false);
  }

  navigateFromSearch(route: string): void {
    this.searchQuery.set('');
    this.isSearchOpen.set(false);
    this.router.navigateByUrl(route);
  }

  navigateFromNotification(route: string): void {
    this.isNotificationsOpen.set(false);
    this.router.navigateByUrl(route);
  }

  closeProfileMenu(): void {
    if (this.isProfileMenuOpen()) {
      this.isProfileMenuOpen.set(false);
    }
  }

  closeAllPopovers(): void {
    this.isProfileMenuOpen.set(false);
    this.isNotificationsOpen.set(false);
    this.isSearchOpen.set(false);
  }

  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    if (this.isProfileMenuOpen()) {
      const profileWrap = this.hostRef.nativeElement.querySelector(
        '.admin-layout__profile-wrap'
      );
      if (profileWrap && !profileWrap.contains(target)) {
        this.isProfileMenuOpen.set(false);
      }
    }

    if (this.isNotificationsOpen()) {
      const notifWrap = this.hostRef.nativeElement.querySelector(
        '.admin-layout__notif-wrap'
      );
      if (notifWrap && !notifWrap.contains(target)) {
        this.isNotificationsOpen.set(false);
      }
    }

    if (this.isSearchOpen()) {
      const searchBox = this.hostRef.nativeElement.querySelector(
        '.admin-layout__search-box'
      );
      if (searchBox && !searchBox.contains(target)) {
        this.isSearchOpen.set(false);
      }
    }
  }

  onLogout(): void {
    this.closeAllPopovers();
    this.authService.logout();
    this.authService.showToast(
      'Đã đăng xuất phiên làm việc Quản trị viên.',
      'info'
    );
    this.router.navigateByUrl('/admin/login');
  }

  private normalizeText(input: string): string {
    return input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase();
  }
}
