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
  private readonly destroyRef = inject(DestroyRef);

  // Danh sách khách hàng Atelier CRM (kết nối trực tiếp dữ liệu đơn hàng & khách hàng MongoDB)
  readonly customersList = signal<HauteCustomer[]>([
    {
      id: 'cust-8921',
      code: '#KH-8921',
      name: 'Nguyễn Hoàng Nam',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAazUNlPLLpr3bYtl8qf-Mpj0vI1FjYhHNtcYl0DOiTcobOyhrFPKLsumzYZ_XOs3oRfZxVOvkXhrTMyM4PEmV-lI8788DmYybkX86KyuAEGEr02fhkGttVusjsGrJdkif1qap2gTikoieVSWI87WyZcy-eDIK9PW4NpxCIJzovydnXIUwZ6Tsu2MY6dnIVvK9qWZiGNP8s2nIkuPDWYbEQcf7_UWzpOQmKk2BwZGXkTIsRhpHCC5jKmg',
      tier: 'VIP Diamond',
      city: 'Sài Gòn Q.1',
      phone: '0908 123 456',
      email: 'hoangnam.invest@corp.vn',
      ltv: 84650000,
      decantCount: 6,
      fullboxCount: 4,
      olfactoryFamilies: ['Amber Boisé', 'Oudh'],
      lastActive: 'Hôm qua, 18:20',
      status: 'active',
      statusLabel: 'Hoạt động',
      joinDate: '03/2023',
      branch: 'Q.1 Salon Privé',
      loyaltyTierLabel: 'Diamond Privé',
      rewardPoints: 4280,
      aov: 8465000,
      olfactoryDistribution: [
        { name: 'Hổ phách & Gỗ (Amber & Woody)', percent: 45, colorType: 'primary' },
        { name: 'Gia vị phương Đông (Spicy Oriental)', percent: 30, colorType: 'tertiary' },
        { name: 'Da thuộc quý phái (Leather / Cuir)', percent: 15, colorType: 'secondary' },
        { name: 'Cam chanh tươi mát (Citrus Fresh)', percent: 10, colorType: 'outline' },
      ],
      journeyHistory: [
        {
          brand: 'Maison Francis Kurkdjian',
          perfume: 'Baccarat Rouge 540 Extrait',
          stageBadge1: 'Chiết 10ml x2 lần',
          hasConversionArrow: true,
          stageBadge2: 'Lên Fullbox 70ml',
          timeAgo: 'Hôm qua',
        },
        {
          brand: 'Creed Parfums Paris',
          perfume: 'Aventus Millésime EDP',
          stageBadge1: 'Chiết cao cấp 5ml (Đang thẩm hương)',
          timeAgo: '2 tuần trước',
        },
        {
          brand: 'Roja Parfums London',
          perfume: 'Elysium Pour Homme Parfum Cologne',
          stageBadge1: 'Lọ chiết 10ml (Tái đặt lần 3)',
          timeAgo: 'Tháng 08/2024',
        },
      ],
      sommelierNotes: {
        author: 'Ngọc Trâm',
        quote:
          'Khách thích mùi đậm, có độ bám tỏa trên 8 tiếng, hương vị dày dặn có chiều sâu. Thường mua tặng đối tác VIP vào dịp cuối tuần. Tuyệt đối không giới thiệu các nốt hương hoa ngọt gắt hoặc quá nữ tính. Đang để mắt đến chai Roja Diaghilev.',
      },
    },
    {
      id: 'cust-7740',
      code: '#KH-7740',
      name: 'Lê Thanh Thảo',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDRYoxqDg4nBspGp47F5eSPT6xYyfxXmBw9u9Flg_ZfjsVoBD5R1Zu6c-1qE--4V7uZwq434HoszIcazzGpSWcmBBbrl16X1KpDCx4ypxKc2fvr62NFTX5eJSAQOEX-Xk37reHQZN238f1aeZ1wITPR8BAdRkSGE7xIGfC3be6F2FmTineUIjvIpbeTjNpbvJTHHL-xNeAkgepAIRT6EIFphGJ3xojPQPGf8jIywrIUn8-8VCsy5e8KUA',
      tier: 'Gold Member',
      city: 'Hà Nội Hoàn Kiếm',
      phone: '0982 445 889',
      email: 'thao.le@artgallery.vn',
      ltv: 39200000,
      decantCount: 11,
      fullboxCount: 2,
      olfactoryFamilies: ['Rose Damask', 'Iris'],
      lastActive: '3 ngày trước',
      status: 'active',
      statusLabel: 'Hoạt động',
      joinDate: '07/2023',
      branch: 'Tràng Tiền Boutique',
      loyaltyTierLabel: 'Gold Privé',
      rewardPoints: 2150,
      aov: 3266000,
      olfactoryDistribution: [
        { name: 'Hoa hồng & Iris Grasse', percent: 55, colorType: 'tertiary' },
        { name: 'Xạ hương trắng (White Musk)', percent: 25, colorType: 'primary' },
        { name: 'Trái cây ngọt ngào (Fruity)', percent: 20, colorType: 'secondary' },
      ],
      journeyHistory: [
        {
          brand: 'Frederic Malle',
          perfume: 'Portrait of a Lady',
          stageBadge1: 'Chiết 10ml',
          hasConversionArrow: true,
          stageBadge2: 'Lên Fullbox 100ml',
          timeAgo: '1 tháng trước',
        },
        {
          brand: 'Diptyque Paris',
          perfume: 'Fleur de Peau EDP',
          stageBadge1: 'Chiết 10ml x3 lần',
          timeAgo: 'Tháng 06/2024',
        },
      ],
      sommelierNotes: {
        author: 'Ngọc Trâm',
        quote:
          'Khách là nhà sưu tập nghệ thuật, cực kỳ chuộng note hoa hồng đen huyền bí và xạ hương nhung mịn. Ưu tiên gửi sample các dòng niche limited edition của Pháp.',
      },
    },
    {
      id: 'cust-6502',
      code: '#KH-6502',
      name: 'Trần Minh Quân',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBWLzkGqZONJkzB55IFRhdmkINl8xDC_iXov7ciuuNFh86O6vIJ4i1xKDMBX6AOOoXTIHM6N-YZrAp3ag6d8zIMu4G5e7tOGs5H2DS_yssnCpMS6iM987vOQfLGE3O3qnqm0wtQpAQrQ96QXgK-DUBRnAMpZGzS4CR_AT9y7RU5eDCVnRAIstYzMaU8ZfSa6liKH7RN4GZqXFqgpjHMtc8SlPfc8BT7vLL8XlEIn_23zYvxCrAS2XHpdg',
      tier: 'VIP Diamond',
      city: 'Đà Nẵng Sơn Trà',
      phone: '0913 778 991',
      email: 'quan.tran@architect.vn',
      ltv: 71400000,
      decantCount: 4,
      fullboxCount: 5,
      olfactoryFamilies: ['Smoky Wood', 'Vetiver'],
      lastActive: '04/10/2024',
      status: 'active',
      statusLabel: 'Hoạt động',
      joinDate: '11/2022',
      branch: 'Đà Nẵng Lounge',
      loyaltyTierLabel: 'Diamond Privé',
      rewardPoints: 3890,
      aov: 7930000,
      olfactoryDistribution: [
        { name: 'Khói & Gỗ sồi (Smoky & Oak)', percent: 50, colorType: 'primary' },
        { name: 'Cỏ hương bài (Vetiver)', percent: 35, colorType: 'secondary' },
        { name: 'Hổ phách khô (Dry Amber)', percent: 15, colorType: 'tertiary' },
      ],
      journeyHistory: [
        {
          brand: 'Le Labo',
          perfume: 'Santal 33 EDP',
          stageBadge1: 'Chiết 10ml',
          hasConversionArrow: true,
          stageBadge2: 'Lên Fullbox 100ml',
          timeAgo: '04/10/2024',
        },
      ],
      sommelierNotes: {
        author: 'Jean-Paul Vũ',
        quote:
          'Kiến trúc sư trưởng, yêu thích các cấu trúc mùi khô ráo, mùi gỗ xẻ và hương khói thiền định. Thường mua flacon dung tích lớn để trưng bày tại văn phòng thiết kế.',
      },
    },
    {
      id: 'cust-5119',
      code: '#KH-5119',
      name: 'Vũ Đức Trọng',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD9p_ccMoJ2o2zv0RXXZOuifKqfhlqe5v_91e1Nxqwm4V9-b4VmJdMMTKoxDkMA0BkFAtcQ5obIwg8tjjgMKOqhTuXp_shRg5pPo4pITrdtHDZngs94xNLJIRi_J0bYOzpwFLP9Yg-qjVVUhdUwEmqg4TapkAas2R3qYA-y2giU3MEuAQJdm6zn6SJgFKs6nCdXHvB5SdI_bRB7av80czCYfPW7kQTACYZ6krL0QGRKmdypD1hj9HXQSg',
      tier: 'VIP Diamond',
      city: 'Sài Gòn Q.2',
      phone: '0938 901 223',
      email: 'trong.vu@designlab.co',
      ltv: 54800000,
      decantCount: 8,
      fullboxCount: 3,
      olfactoryFamilies: ['Cuir Leather', 'Encens'],
      lastActive: '28/09/2024',
      status: 'active',
      statusLabel: 'Hoạt động',
      joinDate: '01/2023',
      branch: 'Q.1 Salon Privé',
      loyaltyTierLabel: 'Diamond Privé',
      rewardPoints: 2940,
      aov: 4980000,
      olfactoryDistribution: [
        { name: 'Da thuộc Ý (Italian Leather)', percent: 40, colorType: 'secondary' },
        { name: 'Nhang trầm (Incense / Encens)', percent: 35, colorType: 'primary' },
        { name: 'Rượu Cognac & Thuốc lá', percent: 25, colorType: 'tertiary' },
      ],
      journeyHistory: [
        {
          brand: 'Kilian Paris',
          perfume: "Angels' Share EDP",
          stageBadge1: 'Discovery Set 4 món',
          hasConversionArrow: true,
          stageBadge2: 'Lên Fullbox 50ml Caron',
          timeAgo: '28/09/2024',
        },
      ],
      sommelierNotes: {
        author: 'Ngọc Trâm',
        quote:
          'Giám đốc sáng tạo, phong cách quý tộc tối giản. Thích các nốt mùi da yên ngựa hòa quyện khói trầm hương. Thường xuyên đặt lịch thẩm hương riêng sau 20h.',
      },
    },
    {
      id: 'cust-9042',
      code: '#KH-9042',
      name: 'Hoàng Yến',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD7kLaxq0_qEyiUCc_A42F2HYIVK4tXW5CPLT1q_1twQe0XL25_cGfOdcdWsdaZLzpC8kGXYom3WBBkmgIsT69wJltokZtU90RZYPeKDdk3l2UfqTa1NU9mwiyNGlCl9clMiWu-4eCluZ5xg5JI6EPR0ZW887AmKHDiSPqzes-2CXLhRxNVwCW-KQqQWQQI-bEvbTagTe6e1rEur2uicfrdi3RwAiGAVlkXLHB_60y2ILm1gbtPBDUE8w',
      tier: 'Thành viên mới',
      city: 'Sài Gòn Q.3',
      phone: '0977 114 990',
      email: 'hoangyen.aud@gmail.com',
      ltv: 3850000,
      decantCount: 3,
      fullboxCount: 0,
      olfactoryFamilies: ['Gourmand', 'Vanille'],
      lastActive: 'Hôm nay, 10:15',
      status: 'new',
      statusLabel: 'Mới đăng ký',
      joinDate: '10/2024',
      branch: 'Online Concierge',
      loyaltyTierLabel: 'Discovery Tier',
      rewardPoints: 380,
      aov: 1283000,
      olfactoryDistribution: [
        { name: 'Vani & Hạnh nhân (Gourmand)', percent: 60, colorType: 'tertiary' },
        { name: 'Hoa cam ngọt dịu', percent: 25, colorType: 'primary' },
        { name: 'Xạ hương bông gòn', percent: 15, colorType: 'outline' },
      ],
      journeyHistory: [
        {
          brand: 'Maison Tahité',
          perfume: 'Vanille 2 EDP',
          stageBadge1: 'Lọ chiết 10ml',
          timeAgo: 'Hôm nay, 10:15',
        },
      ],
      sommelierNotes: {
        author: 'Ngọc Trâm',
        quote:
          'Khách hàng trẻ tiềm năng. Rất thích các dòng ngọt béo Gourmand cao cấp không cồn gắt. Đang tiếp cận bước thử mẫu mini trước khi quyết định mua Fullbox.',
      },
    },
    {
      id: 'cust-1049',
      code: '#KH-1049',
      name: 'Đặng Quốc Bảo',
      initials: 'ĐB',
      tier: 'Đã Khóa',
      city: 'Bom hàng 3 lần liên tiếp',
      phone: '0944 662 331',
      email: 'bao.dang@riskyuser.net',
      ltv: 0,
      decantCount: 3,
      fullboxCount: 0,
      isBlacklisted: true,
      riskNote: '3 Đơn bom / 0 Nhận',
      olfactoryFamilies: ['Không xác định'],
      lastActive: '20/09/2024',
      status: 'blacklisted',
      statusLabel: 'Blacklist',
      joinDate: '08/2024',
      branch: 'COD Ship tỉnh',
      loyaltyTierLabel: 'Tài khoản khóa',
      rewardPoints: 0,
      aov: 0,
      olfactoryDistribution: [
        { name: 'Chưa có dữ liệu thẩm hương', percent: 100, colorType: 'outline' },
      ],
      journeyHistory: [
        {
          brand: 'Hệ thống cảnh báo tự động',
          perfume: '3 đơn COD đặt chiết không nhận hàng và từ chối nghe máy shipper',
          stageBadge1: 'Bom hàng',
          timeAgo: '20/09/2024',
        },
      ],
      sommelierNotes: {
        author: 'Ban Giám Sát',
        quote:
          'Tài khoản có dấu hiệu gian lận đặt đơn chiết đắt tiền qua COD rồi hủy cọc/từ chối nhận hàng. Đã chuyển trạng thái Blacklist toàn chuỗi Salon.',
      },
    },
  ]);

  // Bộ lọc & Tìm kiếm
  readonly selectedCustomerId = signal<string>('cust-8921');
  readonly searchQuery = signal<string>('Nguyễn Hoàng Nam');
  readonly segmentFilter = signal<string>('all');
  readonly olfactoryFilter = signal<string>('all');
  readonly statusFilter = signal<string>('all');
  readonly activeQuickTag = signal<string | null>(null);

  // Thông báo Toast tương tác
  readonly toastMessage = signal<string | null>(null);

  // Thượng khách đang được chọn xem hồ sơ chuyên sâu
  readonly selectedCustomer = computed(() => {
    return (
      this.customersList().find((c) => c.id === this.selectedCustomerId()) ||
      this.customersList()[0]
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
    this.apiService
      .fetchOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((orders) => {
        if (orders && orders.length > 0) {
          this.syncCustomersFromOrders(orders);
        }
      });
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
    this.showToast(`Đã tạo lịch hẹn thẩm hương tại Salon Privé Q.1 cho quý khách ${cust.name}!`);
  }

  sendExclusiveVoucher(cust?: HauteCustomer): void {
    const target = cust || this.selectedCustomer();
    this.showToast(`Đã phát hành mã Voucher độc quyền -15% gửi đến ${target.name} (${target.phone})!`);
  }

  toggleAccountLock(cust?: HauteCustomer): void {
    const target = cust || this.selectedCustomer();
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
