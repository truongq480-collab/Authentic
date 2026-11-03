/**
 * @file customers.component.ts
 * @description Quản Lý Hồ Sơ Giác Quan Khách Hàng (Clientèle & Olfactory Scent Codex).
 * Phân hệ Atelier CRM Haute Parfumerie: Theo dõi tập tính khứu giác, tỷ lệ chuyển đổi chiết sang Fullbox,
 * quản lý phân tầng VIP Privé và ghi chú chuyên môn của Sommelier nước hoa.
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { AuthService, UserProfile } from '../../../core/services/auth.service';
import { Order } from '../../../core/models/order.model';

/**
 * Phân bổ nốt hương theo thuật toán AI Atelier
 */
export interface OlfactoryRadarItem {
  name: string;
  percent: number;
  colorType: 'primary' | 'tertiary' | 'secondary' | 'outline';
}

/**
 * Lịch sử mua sắm chuyển đổi chiết sang chai nguyên
 */
export interface CustomerJourneyItem {
  brand: string;
  perfume: string;
  stageBadge1: string;
  stageBadge2?: string;
  hasConversionArrow?: boolean;
  timeAgo: string;
}

/**
 * Hồ sơ khách hàng thượng khách Haute Parfumerie
 */
export interface HauteCustomer {
  id: string;
  code: string;
  name: string;
  avatar?: string;
  initials?: string;
  tier: 'VIP Diamond' | 'Gold Member' | 'Thành viên mới' | 'Đã Khóa';
  city: string;
  phone: string;
  email: string;
  ltv: number;
  decantCount: number;
  fullboxCount: number;
  isBlacklisted?: boolean;
  riskNote?: string;
  olfactoryFamilies: string[];
  lastActive: string;
  status: 'active' | 'new' | 'blacklisted';
  statusLabel: string;
  joinDate: string;
  branch: string;
  loyaltyTierLabel: string;
  rewardPoints: number;
  aov: number;
  olfactoryDistribution: OlfactoryRadarItem[];
  journeyHistory: CustomerJourneyItem[];
  sommelierNotes: {
    author: string;
    quote: string;
  };
}

@Component({
  selector: 'app-admin-customers',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PaginationComponent],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  // Danh sách khách hàng Atelier CRM (kết nối trực tiếp dữ liệu người dùng & đơn hàng MongoDB)
  readonly customersList = signal<HauteCustomer[]>([]);

  // Bộ lọc & Tìm kiếm
  readonly selectedCustomerId = signal<string>('');
  readonly searchQuery = signal<string>('');
  readonly segmentFilter = signal<string>('all');
  readonly olfactoryFilter = signal<string>('all');
  readonly statusFilter = signal<string>('all');
  readonly activeQuickTag = signal<string | null>(null);

  // Thông báo Toast tương tác
  readonly toastMessage = signal<string | null>(null);

  // Thượng khách đang được chọn xem hồ sơ chuyên sâu
  readonly selectedCustomer = computed(() => {
    const list = this.customersList();
    if (list.length === 0) return null;
    return (
      list.find((c) => c.id === this.selectedCustomerId()) ||
      list[0]
    );
  });

  // Danh sách khách hàng đã lọc
  readonly filteredCustomers = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const seg = this.segmentFilter();
    const olf = this.olfactoryFilter();
    const status = this.statusFilter();
    const quickTag = this.activeQuickTag();

    return this.customersList().filter((c) => {
      // 1. Tìm kiếm text
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q);

      // 2. Phân hạng VIP
      let matchSeg = true;
      if (seg === 'diamond') matchSeg = c.tier === 'VIP Diamond';
      else if (seg === 'gold') matchSeg = c.tier === 'Gold Member';
      else if (seg === 'new') matchSeg = c.tier === 'Thành viên mới';

      // 3. Nhóm khứu giác
      let matchOlf = true;
      if (olf === 'woody') {
        matchOlf = c.olfactoryFamilies.some((f) =>
          /amber|boisé|oud|gỗ|trầm|smoky/i.test(f)
        );
      } else if (olf === 'floral') {
        matchOlf = c.olfactoryFamilies.some((f) => /rose|iris|hoa/i.test(f));
      } else if (olf === 'gourmand') {
        matchOlf = c.olfactoryFamilies.some((f) => /gourmand|vanille|khói thuốc/i.test(f));
      } else if (olf === 'citrus') {
        matchOlf = c.olfactoryFamilies.some((f) => /citrus|aquatic|cam chanh/i.test(f));
      }

      // 4. Trạng thái hoạt động
      let matchStatus = true;
      if (status === 'active') matchStatus = c.status === 'active' || c.status === 'new';
      else if (status === 'locked') matchStatus = c.status === 'blacklisted';

      // 5. Quick Scent Tag
      let matchQuick = true;
      if (quickTag) {
        matchQuick = c.olfactoryFamilies.some((f) =>
          f.toLowerCase().includes(quickTag.toLowerCase())
        );
      }

      return matchQ && matchSeg && matchOlf && matchStatus && matchQuick;
    });
  });

  // --- PHÂN TRANG (PAGINATION) ---
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  /** Danh sách khách hàng cắt theo trang */
  readonly pagedCustomers = computed<HauteCustomer[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredCustomers().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    // 1. Tải danh sách người dùng khách hàng từ API MongoDB
    this.authService
      .getUsers({ role: 'CUSTOMER' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        if (res.items && res.items.length > 0) {
          const mapped = res.items.map((u) => this.mapUserToCustomer(u));
          this.customersList.set(mapped);
          if (!this.selectedCustomerId()) {
            this.selectedCustomerId.set(mapped[0].id);
          }
        }
        // 2. Đồng bộ đơn hàng để cập nhật LTV và hành trình mua hàng
        this.apiService
          .fetchOrders()
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((orders) => {
            if (orders && orders.length > 0) {
              this.syncCustomersFromOrders(orders);
            }
          });
      });
  }

  private mapUserToCustomer(u: UserProfile): HauteCustomer {
    const initials = (u.name || 'KH')
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const tier: 'VIP Diamond' | 'Gold Member' | 'Thành viên mới' =
      u.tier === 'DIAMOND'
        ? 'VIP Diamond'
        : u.tier === 'GOLD'
          ? 'Gold Member'
          : 'Thành viên mới';

    return {
      id: u.id,
      code: u.memberCode || `#KH-${u.id.slice(-4)}`,
      name: u.name,
      avatar: u.avatarUrl,
      initials,
      tier,
      city: u.city || 'TP. Hồ Chí Minh',
      phone: u.phone,
      email: u.email,
      ltv: 0,
      decantCount: 0,
      fullboxCount: 0,
      isBlacklisted: false,
      olfactoryFamilies: ['Hổ phách', 'Gỗ quý'],
      lastActive: 'Hôm nay',
      status: 'active',
      statusLabel: 'Hoạt động',
      joinDate: u.joinedDate
        ? new Date(u.joinedDate).toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' })
        : '10/2026',
      branch: 'Salon Privé Q.1',
      loyaltyTierLabel: u.tierLabel || 'Privé Member',
      rewardPoints: u.points || 0,
      aov: 0,
      olfactoryDistribution: [
        { name: 'Hổ phách & Gỗ (Amber & Woody)', percent: 50, colorType: 'primary' },
        { name: 'Gia vị phương Đông (Spicy Oriental)', percent: 30, colorType: 'tertiary' },
        { name: 'Cam chanh tươi mát (Citrus Fresh)', percent: 20, colorType: 'outline' },
      ],
      journeyHistory: [],
      sommelierNotes: {
        author: 'Sommelier Atelier',
        quote: 'Hội viên đăng ký tài khoản trải nghiệm mùi hương tại Authentic.',
      },
    };
  }

  private syncCustomersFromOrders(orders: Order[]): void {
    const orderGroups = new Map<string, Order[]>();
    for (const ord of orders) {
      const key =
        ord.customer?.phone?.trim() ||
        ord.customer?.email?.trim() ||
        ord.customer?.name?.trim();
      if (!key) continue;
      const existing = orderGroups.get(key) || [];
      existing.push(ord);
      orderGroups.set(key, existing);
    }

    this.customersList.update((current) => {
      const updated = [...current];

      for (const [, custOrders] of orderGroups) {
        const first = custOrders[0];
        const custInfo = first.customer;
        const totalSpent = custOrders.reduce((sum, o) => sum + (o.finalTotal || o.subtotal || 0), 0);
        let decantCount = 0;
        let fullboxCount = 0;
        const journeys: CustomerJourneyItem[] = [];

        for (const o of custOrders) {
          for (const item of o.items || []) {
            const isFullbox = !item.isDecant || item.volumeMl >= 50;
            if (isFullbox) {
              fullboxCount += item.quantity;
            } else {
              decantCount += item.quantity;
            }
            if (journeys.length < 3) {
              journeys.push({
                brand: item.brand || 'Niche Brand',
                perfume: item.productName || 'Nước hoa Niche',
                stageBadge1: isFullbox ? 'Fullbox Seal' : `Chiết ${item.volumeMl}ml`,
                timeAgo: o.createdAt
                  ? new Date(o.createdAt).toLocaleDateString('vi-VN')
                  : 'Đơn mới',
              });
            }
          }
        }

        const matchIdx = updated.findIndex(
          (c) =>
            (custInfo.phone && c.phone === custInfo.phone) ||
            (custInfo.email && c.email.toLowerCase() === custInfo.email.toLowerCase()) ||
            c.name.toLowerCase() === (custInfo.name || '').toLowerCase()
        );

        if (matchIdx !== -1) {
          const c = updated[matchIdx];
          updated[matchIdx] = {
            ...c,
            ltv: Math.max(c.ltv, totalSpent),
            decantCount: Math.max(c.decantCount, decantCount),
            fullboxCount: Math.max(c.fullboxCount, fullboxCount),
            aov: Math.round(totalSpent / custOrders.length),
            journeyHistory: journeys.length > 0 ? journeys : c.journeyHistory,
          };
        } else {
          const custName = custInfo.name || 'Khách Hàng Mới';
          const initials =
            custName
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase() || 'KH';

          const tier: HauteCustomer['tier'] =
            totalSpent >= 50000000
              ? 'VIP Diamond'
              : totalSpent >= 10000000
                ? 'Gold Member'
                : 'Thành viên mới';

          updated.unshift({
            id: `cust-${Date.now()}-${Math.floor(Math.random() * 100)}`,
            code: `#KH-${Math.floor(1000 + Math.random() * 9000)}`,
            name: custName,
            initials,
            tier,
            city: custInfo.city || custInfo.district || custInfo.shippingAddress || 'Hà Nội / TP.HCM',
            phone: custInfo.phone || '0900 000 000',
            email: custInfo.email || `${initials.toLowerCase()}@client.vn`,
            ltv: totalSpent,
            decantCount,
            fullboxCount,
            olfactoryFamilies: ['Haute Niche', 'Atelier Decant'],
            lastActive: 'Hôm nay',
            status: 'active',
            statusLabel: 'Hoạt động',
            joinDate: new Date().toLocaleDateString('vi-VN'),
            branch: 'Online Store & Salon Privé',
            loyaltyTierLabel: tier === 'VIP Diamond' ? 'Diamond Privé' : 'Member Privé',
            rewardPoints: Math.floor(totalSpent / 10000),
            aov: Math.round(totalSpent / custOrders.length),
            olfactoryDistribution: [
              { name: 'Nước hoa Niche Privé', percent: 60, colorType: 'primary' },
              { name: 'Hương gỗ & Hổ phách', percent: 40, colorType: 'secondary' },
            ],
            journeyHistory: journeys,
            sommelierNotes: {
              author: 'Atelier CRM Synchronizer',
              quote: 'Khách hàng thượng lưu phát sinh đơn mua hàng thực tế qua hệ thống Authentic.',
            },
          });
        }
      }

      return updated;
    });
  }

  selectCustomer(cust: HauteCustomer): void {
    this.selectedCustomerId.set(cust.id);
  }

  filterByQuickTag(tag: string): void {
    if (this.activeQuickTag() === tag) {
      this.activeQuickTag.set(null);
    } else {
      this.activeQuickTag.set(tag);
      this.showToast(`Đã lọc danh sách theo nốt hương "${tag}"`);
    }
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.segmentFilter.set('all');
    this.olfactoryFilter.set('all');
    this.statusFilter.set('all');
    this.activeQuickTag.set(null);
    this.showToast('Đã thiết lập lại toàn bộ bộ lọc hồ sơ khách hàng!');
  }

  exportVipExcel(): void {
    this.showToast('Đang kết xuất danh sách Thượng Khách VIP (Excel mã hóa)... (0.3s)');
  }

  viewAllCustomerOrders(customerId?: string): void {
    const cust = this.selectedCustomer();
    if (!cust) return;
    this.showToast(`Đang tải toàn bộ lịch sử 10 đơn hàng của thượng khách ${cust.name} (#${cust.code})`);
  }

  sendPrivateSaleNotice(): void {
    this.showToast('Đã mở cổng gửi thư mời Private Sale kín qua Zalo ZNS & Email cá nhân!');
  }

  openAddCustomerModal(): void {
    this.showToast('Mở biểu mẫu tiếp nhận & ghi nhận Thượng Khách mới tại Salon...');
  }

  createSalonBooking(): void {
    const cust = this.selectedCustomer();
    if (!cust) return;
    this.showToast(`Đã tạo lịch hẹn thẩm hương tại Salon Privé Q.1 cho quý khách ${cust.name}!`);
  }

  sendExclusiveVoucher(cust?: HauteCustomer): void {
    const target = cust || this.selectedCustomer();
    if (!target) return;
    this.showToast(`Đã phát hành mã Voucher độc quyền -15% gửi đến ${target.name} (${target.phone})!`);
  }

  toggleAccountLock(cust?: HauteCustomer): void {
    const target = cust || this.selectedCustomer();
    if (!target) return;
    const isCurrentlyBlacklisted = target.status === 'blacklisted';

    this.customersList.update((list) =>
      list.map((c) => {
        if (c.id === target.id) {
          if (isCurrentlyBlacklisted) {
            return {
              ...c,
              status: 'active',
              statusLabel: 'Hoạt động',
              tier: 'Gold Member',
              isBlacklisted: false,
            };
          } else {
            return {
              ...c,
              status: 'blacklisted',
              statusLabel: 'Blacklist',
              tier: 'Đã Khóa',
              isBlacklisted: true,
            };
          }
        }
        return c;
      })
    );

    if (isCurrentlyBlacklisted) {
      this.showToast(`Đã gỡ khóa tài khoản cho khách hàng ${target.name}.`);
    } else {
      this.showToast(`Đã khóa tài khoản và đưa khách hàng ${target.name} vào danh sách Blacklist.`);
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
