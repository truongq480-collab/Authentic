/**
 * @file customers.component.ts
 * @description Quản Lý Khách Hàng (Admin Customers Management).
 * Tuân thủ 100% Sơ đồ ERD 17 bảng:
 * - Bảng 1.1 `user`: Tài khoản khách hàng (`id`, `full_name`, `email`, `phone`, `role`, `is_active`, `created_at`)
 * - Bảng 1.2 `shipping_address`: Sổ địa chỉ giao hàng
 * - Bảng 3.3 `orders` & 3.4 `order_details`: Lịch sử đơn hàng, LTV thực tế & phân bổ nhóm hương từ sản phẩm đã mua
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService, UserProfile } from '../../../core/services/auth.service';
import { Order } from '../../../core/models/order.model';
import { Product } from '../../../core/models/product.model';

export interface CustomerScentPref {
  family: string;
  count: number;
  percent: number;
}

export interface CustomerOrderSummary {
  id: string;
  code: string;
  dateStr: string;
  itemsText: string;
  totalAmount: number;
  statusLabel: string;
  statusKey: 'pending' | 'preparing' | 'shipping' | 'completed' | 'cancelled';
  paymentStatusLabel: string;
}

export interface AdminCustomerRecord {
  id: string;
  isRegisteredUser: boolean;
  name: string;
  initials: string;
  avatarUrl: string;
  email: string;
  phone: string;
  tierKey: 'diamond' | 'gold' | 'member';
  tierLabel: string;
  isActive: boolean;
  joinedDate: string;
  addresses: string[];
  totalOrders: number;
  completedOrders: number;
  ltv: number;
  aov: number;
  decantCount: number;
  fullboxCount: number;
  scentPreferences: CustomerScentPref[];
  orders: CustomerOrderSummary[];
}

export interface AdminStaffRecord {
  id: string;
  name: string;
  initials: string;
  email: string;
  phone: string;
  roleLabel: string;
  isActive: boolean;
  joinedDate: string;
  posOrderCount: number;
  posRevenue: number;
}

@Component({
  selector: 'app-admin-customers',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, PaginationComponent],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeCustomerDrawer()',
  },
})
export class CustomersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly activeTab = signal<'customers' | 'staff'>('customers');

  readonly rawUsers = signal<UserProfile[]>([]);
  readonly rawStaff = signal<UserProfile[]>([]);
  readonly rawOrders = signal<Order[]>([]);
  readonly productsCatalog = signal<Product[]>([]);

  // Bộ lọc & phân trang khách hàng
  readonly searchQuery = signal<string>('');
  readonly tierFilter = signal<'all' | 'diamond' | 'gold' | 'member'>('all');
  readonly statusFilter = signal<'all' | 'active' | 'locked'>('all');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(6);

  // Bộ lọc & modal tạo nhân viên POS
  readonly staffSearchQuery = signal<string>('');
  readonly staffStatusFilter = signal<'all' | 'active' | 'locked'>('all');
  readonly isCreateStaffModalOpen = signal<boolean>(false);
  readonly isCreatingStaff = signal<boolean>(false);
  readonly staffFormName = signal<string>('');
  readonly staffFormEmail = signal<string>('');
  readonly staffFormPhone = signal<string>('');
  readonly staffFormPassword = signal<string>('');
  readonly staffFormError = signal<string | null>(null);

  // Drawer chi tiết & thao tác
  readonly selectedCustomerId = signal<string>('');
  readonly isDrawerOpen = signal<boolean>(false);
  readonly isUpdating = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);

  ngOnInit(): void {
    const cachedProducts = this.apiService.products();
    if (cachedProducts?.length) {
      this.productsCatalog.set(cachedProducts);
    }
    this.apiService
      .fetchProducts({ includeInactive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods?.length) this.productsCatalog.set(prods);
      });

    this.refreshData(false);
  }

  refreshData(showFeedback = true): void {
    this.authService
      .getUsers({ role: 'CUSTOMER', limit: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.rawUsers.set(res.items || []);
      });

    this.authService
      .getUsers({ role: 'CASHIER', limit: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.rawStaff.set(res.items || []);
      });

    this.apiService
      .fetchOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((orders) => {
        if (orders) {
          this.rawOrders.set(orders);
          if (showFeedback) {
            this.showToast(
              `Đã đồng bộ ${this.customersList().length} khách hàng & ${this.staffList().length} nhân viên từ MongoDB.`
            );
          }
        }
      });
  }

  /**
   * Tổng hợp danh sách Nhân viên Thu ngân POS (role = CASHIER) + doanh số POS thực tế
   */
  readonly staffList = computed<AdminStaffRecord[]>(() => {
    const staffUsers = this.rawStaff();
    const posOrders = this.rawOrders().filter(
      (o) => o.orderChannel === 'POS' && o.status !== 'CANCELLED'
    );

    return staffUsers.map((u) => {
      const staffOrders = posOrders.filter(
        (o) =>
          (o.cashierName && o.cashierName.toLowerCase() === u.name.toLowerCase()) ||
          o.userId === u.id
      );
      const posRevenue = staffOrders.reduce((sum, o) => sum + (o.finalTotal ?? 0), 0);
      return {
        id: u.id,
        name: u.name,
        initials: this.buildInitials(u.name),
        email: u.email,
        phone: u.phone || '—',
        roleLabel: 'Thu Ngân POS (CASHIER)',
        isActive: u.isActive !== false,
        joinedDate: u.joinedDate || 'Hệ thống',
        posOrderCount: staffOrders.length,
        posRevenue,
      };
    });
  });

  readonly filteredStaff = computed<AdminStaffRecord[]>(() => {
    const q = this.staffSearchQuery().toLowerCase().trim();
    const st = this.staffStatusFilter();

    return this.staffList().filter((s) => {
      const matchQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q);
      const matchStatus =
        st === 'all' || (st === 'active' && s.isActive) || (st === 'locked' && !s.isActive);
      return matchQuery && matchStatus;
    });
  });

  readonly totalStaffCount = computed<number>(() => this.staffList().length);
  readonly activeStaffCount = computed<number>(
    () => this.staffList().filter((s) => s.isActive).length
  );
  readonly lockedStaffCount = computed<number>(
    () => this.staffList().filter((s) => !s.isActive).length
  );
  readonly totalStaffPosRevenue = computed<number>(() =>
    this.staffList().reduce((sum, s) => sum + s.posRevenue, 0)
  );

  /**
   * Tổng hợp hồ sơ khách hàng 100% từ dữ liệu thật (`users` + `orders` + `perfumes`),
   * không sinh email/mã ảo hay số phần trăm AI giả.
   */
  readonly customersList = computed<AdminCustomerRecord[]>(() => {
    const users = this.rawUsers();
    const orders = this.rawOrders();
    const catalog = this.productsCatalog();

    const records: AdminCustomerRecord[] = [];
    const matchedOrderIds = new Set<string>();

    const buildMetricsFromOrders = (custOrders: Order[]) => {
      const validOrders = custOrders.filter((o) => o.status !== 'CANCELLED');
      const ltv = validOrders.reduce((sum, o) => sum + (o.finalTotal ?? o.subtotal ?? 0), 0);
      const completedOrders = custOrders.filter((o) => o.status === 'COMPLETED').length;
      const aov = validOrders.length > 0 ? Math.round(ltv / validOrders.length) : 0;

      let decantCount = 0;
      let fullboxCount = 0;
      const familyCounts = new Map<string, number>();
      const addressSet = new Set<string>();

      for (const o of custOrders) {
        const addr = [o.customer?.shippingAddress, o.customer?.district, o.customer?.city]
          .filter((x) => Boolean(x && x.trim()))
          .join(', ');
        if (addr) addressSet.add(addr);

        for (const item of o.items || []) {
          const isFullbox = item.isDecant === false || item.volumeMl >= 50;
          if (isFullbox) fullboxCount += item.quantity;
          else decantCount += item.quantity;

          const prod = catalog.find(
            (p) =>
              p.id === item.productId ||
              p.name.trim().toLowerCase() === (item.productName || '').trim().toLowerCase()
          );
          for (const fam of prod?.scentFamily || []) {
            familyCounts.set(fam, (familyCounts.get(fam) || 0) + item.quantity);
          }
        }
      }

      const totalFamilyHits = Array.from(familyCounts.values()).reduce((a, b) => a + b, 0);
      const scentPreferences: CustomerScentPref[] =
        totalFamilyHits > 0
          ? Array.from(familyCounts.entries())
              .sort((a, b) => b[1] - a[1])
              .slice(0, 4)
              .map(([family, count]) => ({
                family,
                count,
                percent: Math.round((count / totalFamilyHits) * 100),
              }))
          : [];

      const orderSummaries: CustomerOrderSummary[] = [...custOrders]
        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
        .map((o) => {
          const statusMap: Record<string, { key: CustomerOrderSummary['statusKey']; label: string }> = {
            PENDING_DECANT: { key: 'pending', label: 'Chờ xác nhận' },
            DECANTING: { key: 'preparing', label: 'Đang chuẩn bị' },
            DECANTED_COMPLETED: { key: 'preparing', label: 'Đang chuẩn bị' },
            SHIPPING: { key: 'shipping', label: 'Đang giao' },
            COMPLETED: { key: 'completed', label: 'Hoàn thành' },
            CANCELLED: { key: 'cancelled', label: 'Đã hủy' },
          };
          const st = statusMap[o.status] || { key: 'pending', label: 'Chờ xác nhận' };
          return {
            id: o.id,
            code: o.orderCode || o.id,
            dateStr: o.createdAt ? new Date(o.createdAt).toLocaleDateString('vi-VN') : '—',
            itemsText: (o.items || []).map((i) => `${i.quantity}× ${i.productName} (${i.volumeMl}ml)`).join(', '),
            totalAmount: o.finalTotal ?? o.subtotal ?? 0,
            statusKey: st.key,
            statusLabel: st.label,
            paymentStatusLabel:
              o.paymentStatus === 'PAID'
                ? 'Đã thanh toán'
                : o.paymentStatus === 'REFUNDED'
                  ? 'Đã hoàn tiền'
                  : 'Chưa thanh toán',
          };
        });

      return {
        ltv,
        aov,
        completedOrders,
        decantCount,
        fullboxCount,
        scentPreferences,
        addresses: Array.from(addressSet),
        orders: orderSummaries,
      };
    };

    const resolveTier = (ltv: number): { tierKey: 'diamond' | 'gold' | 'member'; tierLabel: string } => {
      if (ltv >= 10000000) return { tierKey: 'diamond', tierLabel: 'VIP Diamond' };
      if (ltv >= 3000000) return { tierKey: 'gold', tierLabel: 'Gold Member' };
      return { tierKey: 'member', tierLabel: 'Thành viên' };
    };

    // 1. Nạp từ bảng `user` (ERD 1.1)
    for (const u of users) {
      const custOrders = orders.filter(
        (o) =>
          o.userId === u.id ||
          (u.phone && o.customer?.phone?.replace(/\s+/g, '') === u.phone.replace(/\s+/g, '')) ||
          (u.email && o.customer?.email?.toLowerCase() === u.email.toLowerCase())
      );
      custOrders.forEach((o) => matchedOrderIds.add(o.id));

      const metrics = buildMetricsFromOrders(custOrders);
      const userAddresses = (u.addresses || [])
        .map((a) => [a.street, a.ward, a.district, a.city].filter(Boolean).join(', '))
        .filter(Boolean);
      const mergedAddresses = Array.from(new Set([...userAddresses, ...metrics.addresses]));
      const { tierKey, tierLabel } = resolveTier(metrics.ltv);

      records.push({
        id: u.id,
        isRegisteredUser: true,
        name: u.name,
        initials: this.buildInitials(u.name),
        avatarUrl: u.avatarUrl || '',
        email: u.email || '—',
        phone: u.phone || 'Chưa cập nhật',
        tierKey,
        tierLabel,
        isActive: u.isActive !== false,
        joinedDate: u.joinedDate || '—',
        addresses: mergedAddresses,
        totalOrders: custOrders.length,
        completedOrders: metrics.completedOrders,
        ltv: metrics.ltv,
        aov: metrics.aov,
        decantCount: metrics.decantCount,
        fullboxCount: metrics.fullboxCount,
        scentPreferences: metrics.scentPreferences,
        orders: metrics.orders,
      });
    }

    // 2. Gom các đơn hàng phát sinh có người nhận chưa có bản ghi CUSTOMER riêng trong `users`
    const orphanGroups = new Map<string, Order[]>();
    for (const o of orders) {
      if (matchedOrderIds.has(o.id)) continue;
      const key =
        o.customer?.phone?.replace(/\s+/g, '') ||
        o.customer?.email?.trim().toLowerCase() ||
        o.customer?.name?.trim().toLowerCase() ||
        o.id;
      const list = orphanGroups.get(key) || [];
      list.push(o);
      orphanGroups.set(key, list);
    }

    for (const [key, groupOrders] of orphanGroups) {
      const sample = groupOrders[0];
      const metrics = buildMetricsFromOrders(groupOrders);
      const { tierKey, tierLabel } = resolveTier(metrics.ltv);
      const name = sample.customer?.name || 'Khách đặt hàng';

      records.push({
        id: sample.userId || `GUEST-${key.slice(-6).toUpperCase()}`,
        isRegisteredUser: false,
        name,
        initials: this.buildInitials(name),
        avatarUrl: '',
        email: sample.customer?.email || 'Chưa cung cấp email',
        phone: sample.customer?.phone || 'Chưa cập nhật',
        tierKey,
        tierLabel,
        isActive: true,
        joinedDate: sample.createdAt ? new Date(sample.createdAt).toLocaleDateString('vi-VN') : '—',
        addresses: metrics.addresses,
        totalOrders: groupOrders.length,
        completedOrders: metrics.completedOrders,
        ltv: metrics.ltv,
        aov: metrics.aov,
        decantCount: metrics.decantCount,
        fullboxCount: metrics.fullboxCount,
        scentPreferences: metrics.scentPreferences,
        orders: metrics.orders,
      });
    }

    return records.sort((a, b) => b.ltv - a.ltv || b.totalOrders - a.totalOrders);
  });

  // --- 4 KPI THẬT 100% TỪ MONGODB ---
  readonly totalCustomersCount = computed(() => this.customersList().length);
  readonly activeCustomersCount = computed(() => this.customersList().filter((c) => c.isActive).length);
  readonly lockedCustomersCount = computed(() => this.customersList().filter((c) => !c.isActive).length);
  readonly buyingCustomersCount = computed(() => this.customersList().filter((c) => c.totalOrders > 0).length);

  readonly conversionRate = computed(() => {
    const total = this.totalCustomersCount();
    if (total === 0) return 0;
    return Math.round((this.buyingCustomersCount() / total) * 100);
  });

  readonly totalCustomersLtv = computed(() =>
    this.customersList().reduce((sum, c) => sum + c.ltv, 0)
  );

  readonly averageCustomerLtv = computed(() => {
    const buyers = this.buyingCustomersCount();
    if (buyers === 0) return 0;
    return Math.round(this.totalCustomersLtv() / buyers);
  });

  // --- LỌC & PHÂN TRANG ---
  readonly filteredCustomers = computed<AdminCustomerRecord[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const tier = this.tierFilter();
    const status = this.statusFilter();

    return this.customersList().filter((c) => {
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q);
      const matchTier = tier === 'all' || c.tierKey === tier;
      const matchStatus =
        status === 'all' || (status === 'active' && c.isActive) || (status === 'locked' && !c.isActive);
      return matchQ && matchTier && matchStatus;
    });
  });

  readonly pagedCustomers = computed<AdminCustomerRecord[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredCustomers().slice(start, start + this.pageSize());
  });

  readonly selectedCustomer = computed<AdminCustomerRecord | null>(() => {
    const id = this.selectedCustomerId();
    if (!id) return null;
    return this.customersList().find((c) => c.id === id) || null;
  });

  openCustomerDrawer(cust: AdminCustomerRecord): void {
    this.selectedCustomerId.set(cust.id);
    this.isDrawerOpen.set(true);
  }

  closeCustomerDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.tierFilter.set('all');
    this.statusFilter.set('all');
    this.currentPage.set(1);
  }

  /** Khóa / Mở khóa tài khoản khách hàng trực tiếp xuống MongoDB (`PATCH /api/v1/users/:id/status`) */
  toggleAccountLock(cust: AdminCustomerRecord): void {
    if (this.isUpdating()) return;
    if (!cust.isRegisteredUser) {
      this.showToast('Hồ sơ này chưa đăng ký tài khoản thành viên (chỉ phát sinh từ đơn cũ).');
      return;
    }

    const nextActive = !cust.isActive;
    this.isUpdating.set(true);

    this.authService
      .updateUserStatus(cust.id, nextActive)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        this.isUpdating.set(false);
        if (updated) {
          this.rawUsers.update((list) =>
            list.map((u) => (u.id === cust.id ? { ...u, isActive: nextActive } : u))
          );
          this.showToast(
            nextActive
              ? `Đã mở khóa tài khoản "${cust.name}" và lưu vào MongoDB.`
              : `Đã khóa tài khoản "${cust.name}" (chặn đăng nhập) và lưu vào MongoDB.`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái tài khoản. Hãy khởi động lại Backend nếu vừa thêm API.');
        }
      });
  }

  openCreateStaffModal(): void {
    this.staffFormName.set('');
    this.staffFormEmail.set('');
    this.staffFormPhone.set('');
    this.staffFormPassword.set('');
    this.staffFormError.set(null);
    this.isCreateStaffModalOpen.set(true);
  }

  closeCreateStaffModal(): void {
    this.isCreateStaffModalOpen.set(false);
  }

  submitCreateStaff(): void {
    const name = this.staffFormName().trim();
    const email = this.staffFormEmail().trim();
    const phone = this.staffFormPhone().trim();
    const password = this.staffFormPassword();

    this.staffFormError.set(null);
    if (name.length < 2) {
      this.staffFormError.set('Vui lòng nhập họ tên nhân viên (tối thiểu 2 ký tự).');
      return;
    }
    if (!email || !email.includes('@')) {
      this.staffFormError.set('Vui lòng nhập địa chỉ email hợp lệ.');
      return;
    }
    if (password.length < 6) {
      this.staffFormError.set('Mật khẩu đăng nhập POS cần tối thiểu 6 ký tự.');
      return;
    }

    this.isCreatingStaff.set(true);
    this.authService
      .createStaff({ name, email, phone, password })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isCreatingStaff.set(false);
        if (res.success && res.data) {
          this.rawStaff.update((list) => [res.data!, ...list]);
          this.isCreateStaffModalOpen.set(false);
          this.showToast(`Đã tạo tài khoản Nhân viên POS "${res.data.name}" (${res.data.email}).`);
        } else {
          this.staffFormError.set(res.message || 'Không thể tạo tài khoản nhân viên.');
        }
      });
  }

  toggleStaffStatus(staff: AdminStaffRecord): void {
    const nextActive = !staff.isActive;
    this.isUpdating.set(true);

    this.authService
      .updateUserStatus(staff.id, nextActive)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        this.isUpdating.set(false);
        if (updated) {
          this.rawStaff.update((list) =>
            list.map((u) => (u.id === staff.id ? { ...u, isActive: nextActive } : u))
          );
          this.showToast(
            nextActive
              ? `Đã mở khóa quyền POS cho nhân viên "${staff.name}".`
              : `Đã khóa quyền đăng nhập POS của nhân viên "${staff.name}".`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái nhân viên.');
        }
      });
  }

  copyText(value: string, label: string): void {
    if (!value || value === '—') return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    this.showToast(`Đã sao chép ${label}: ${value}`);
  }

  /** Xuất danh sách khách hàng thật ra file CSV chuẩn UTF-8 */
  exportCustomersCsv(): void {
    const list = this.filteredCustomers();
    const rows = [
      ['Mã KH', 'Họ tên', 'SĐT', 'Email', 'Hạng', 'Số đơn', 'Chiết', 'Fullbox', 'Tổng chi tiêu (LTV)', 'Trạng thái'],
      ...list.map((c) => [
        c.id,
        c.name,
        c.phone,
        c.email,
        c.tierLabel,
        String(c.totalOrders),
        String(c.decantCount),
        String(c.fullboxCount),
        String(c.ltv),
        c.isActive ? 'Đang hoạt động' : 'Tạm khóa',
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `authentic-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Đã xuất file CSV gồm ${list.length} khách hàng!`);
  }

  private buildInitials(name: string): string {
    const parts = (name || 'KH').trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return (parts[0] || 'KH').slice(0, 2).toUpperCase();
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
