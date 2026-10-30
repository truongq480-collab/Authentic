/**
 * @file orders.component.ts
 * @description Component Lịch Sử & Theo Dõi Đơn Hàng Thượng Khách (Haute Parfumerie Order Tracking).
 * Cung cấp:
 * - Thống kê nhanh 3 chỉ số (Tổng đơn, 100% Niche, Đơn xe lạnh)
 * - Bộ lọc 6 trạng thái đơn hàng (Tất cả, Chờ xác nhận, Chiết Lab ISO, Đang giao hỏa tốc, Đã giao, Đã hủy)
 * - Thẻ Live Stepper 4 bước thời gian thực với thùng xe điều hòa 19.5°C & định vị bưu tá
 * - Kho lưu trữ đơn hoàn tất với tính năng Mua lại 1 chạm & Xem chứng thư chính hãng
 * - Cam kết chuẩn chiết vô trùng y khoa & bảo hành rò rỉ 1-đổi-1
 */

import { Component, ChangeDetectionStrategy, input, output, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CartService } from '../../../../core/services/cart.service';
import { ApiService } from '../../../../core/services/api.service';
import { CurrencyVndPipe } from '../../../../shared/pipes/currency-vnd.pipe';
import { MOCK_PERFUMES } from '../../../../mock-data/perfumes.mock';
import { Order } from '../../../../core/models/order.model';

export type OrderStatusFilter = 'all' | 'pending' | 'lab' | 'shipping' | 'completed' | 'cancelled';

export interface OrderTrackingStep {
  step: number;
  titleLines: [string, string];
  badge: string;
  badgeType: 'success' | 'active' | 'default';
  time: string;
  icon: string;
  status: 'completed' | 'active' | 'pending';
}

export interface ActiveShipmentItem {
  brand: string;
  name: string;
  volume: string;
  batchCode: string;
  specs: string;
  price: number;
  quantity: number;
}

export interface CompletedArchiveOrder {
  id: string;
  completedDate: string;
  verifiedLabel: string;
  totalPrice: number;
  itemCount: number;
  bonusPoints?: number;
  items: {
    brand: string;
    name: string;
    details: string;
    price: number;
    isFullbox?: boolean;
    batchCode?: string;
  }[];
}

export interface CertificateData {
  orderId: string;
  sealCode: string;
  inspector: string;
  location: string;
  purity: string;
  date: string;
}

@Component({
  selector: 'app-profile-orders',
  imports: [CommonModule, FormsModule, CurrencyVndPipe],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersComponent {
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);

  /** Nhận đơn hàng thực tế đang hoạt động và toàn bộ đơn của khách từ Profile/Checkout */
  readonly activeOrder = input<Order | null>(null);
  readonly userOrders = input<Order[]>([]);

  readonly statusFilter = signal<OrderStatusFilter>('shipping');
  readonly searchQuery = signal<string>('');
  readonly selectedYear = signal<string>('2025');
  readonly filterDecantOnly = signal<boolean>(false);

  /** Modal trạng thái định vị GPS và Chứng thư */
  readonly isGpsModalOpen = signal<boolean>(false);
  readonly isCertModalOpen = signal<boolean>(false);
  readonly currentCertData = signal<CertificateData | null>(null);

  /** Sự kiện sao chép mã hoặc thông báo cho component cha */
  readonly toastNotify = output<string>();

  /** Đơn hàng mẫu mặc định khi chưa có đơn thực tế (Đồng bộ nguyên bản Checkout) */
  private readonly fallbackOrder = {
    id: 'LX-2025-88392',
    orderTime: '08:45, Hôm nay (14/05/2025)',
    shippingType: 'Hỏa tốc xe lạnh 2H',
    etaNotice: 'Dự kiến giao: Trong 45 phút',
    stepper: [
      {
        step: 1,
        titleLines: ['Tiếp Nhận Đơn', '& Ghi Sổ Boutique'],
        badge: 'Đã Tiếp Nhận Đơn',
        badgeType: 'success',
        time: 'Vừa xong • Hoàn tất',
        icon: 'check',
        status: 'completed',
      },
      {
        step: 2,
        titleLines: ['Nghệ Thuật Chiết', '& Niêm Phong Khí Trơ'],
        badge: 'Đang Chuẩn Bị Hàng',
        badgeType: 'active',
        time: 'Đang xử lý tại Lab...',
        icon: 'science',
        status: 'active',
      },
      {
        step: 3,
        titleLines: ['Hành Trình Bảo Ôn', 'Tiêu Chuẩn 20°C'],
        badge: 'Đang Giao Hàng',
        badgeType: 'default',
        time: 'Dự kiến theo lịch trình',
        icon: 'ac_unit',
        status: 'pending',
      },
      {
        step: 4,
        titleLines: ['Bàn Giao Bưu Kiện', 'Tận Tay Quý Khách'],
        badge: 'Giao Hàng Xong',
        badgeType: 'default',
        time: 'Chờ giao đến',
        icon: 'home_pin',
        status: 'pending',
      },
      {
        step: 5,
        titleLines: ['Khai Mở Mùi Hương', '& Kích Hoạt Bảo Hành'],
        badge: 'Đơn Hàng Hoàn Tất',
        badgeType: 'default',
        time: 'Đặc quyền VIP',
        icon: 'verified',
        status: 'pending',
      },
    ] as OrderTrackingStep[],
    shipper: {
      name: 'Lê Văn Tú',
      division: 'Đội xe chuyên dụng L\'Élixir',
      tempCelsius: '19.5°C',
      tempStandard: 'Chuẩn tinh dầu 18-22°C',
      licensePlate: '59-P1 839.22',
      phone: '0908 839 221',
    },
    items: [
      {
        brand: 'Maison Francis Kurkdjian',
        name: 'Baccarat Rouge 540 Extrait de Parfum',
        volume: '10ml',
        batchCode: 'Batch #24B01',
        specs: 'Vỏ nhôm vàng Champagne • Khắc laser tem bảo hộ #BR-9901 • Vòi xịt vi hạt Pháp',
        price: 980000,
        quantity: 1,
      },
      {
        brand: 'Le Labo',
        name: 'Santal 33 Eau de Parfum',
        volume: '10ml',
        batchCode: 'Batch #23A99',
        specs: 'Vỏ kim loại đen nhám Matte • Tem niêm phong #LL-3342 • Nắp nam châm hít',
        price: 870000,
        quantity: 1,
      },
    ] as ActiveShipmentItem[],
    totalPrice: 1850000,
    paymentMethod: 'Đã thanh toán qua Thẻ VIP Visa Signature',
  };

  /**
   * Dữ liệu Đơn Hàng Đang Giao Thời Gian Thực:
   * Tự động đồng bộ với đơn hàng thực tế vừa đặt từ Checkout theo đúng bộ nhãn nguyên bản của Checkout
   */
  get liveOrder() {
    const active = this.activeOrder();
    if (active) {
      const isExpress = active.shippingMethod === 'express_2h';
      const orderDateStr = active.createdAt
        ? new Date(active.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
          ', Hôm nay'
        : '08:45, Hôm nay';

      // Tạo stepper 5 bước 2 tầng chuẩn xác theo bộ nhãn nguyên bản của Checkout
      const status = active.status;
      let stepper: OrderTrackingStep[];

      if (status === 'SHIPPING' || status === 'DECANTED_COMPLETED') {
        stepper = [
          {
            step: 1,
            titleLines: ['Tiếp Nhận Đơn', '& Ghi Sổ Boutique'],
            badge: 'Đã Tiếp Nhận Đơn',
            badgeType: 'success',
            time: 'Vừa xong • Hoàn tất',
            icon: 'check',
            status: 'completed',
          },
          {
            step: 2,
            titleLines: ['Nghệ Thuật Chiết', '& Niêm Phong Khí Trơ'],
            badge: 'Đang Chuẩn Bị Hàng',
            badgeType: 'success',
            time: '10:30 • Hoàn tất',
            icon: 'science',
            status: 'completed',
          },
          {
            step: 3,
            titleLines: ['Hành Trình Bảo Ôn', 'Tiêu Chuẩn 20°C'],
            badge: 'Đang Giao Hàng',
            badgeType: 'active',
            time: '11:15 • Thùng xe 19.5°C',
            icon: 'ac_unit',
            status: 'active',
          },
          {
            step: 4,
            titleLines: ['Bàn Giao Bưu Kiện', 'Tận Tay Quý Khách'],
            badge: 'Giao Hàng Xong',
            badgeType: 'default',
            time: 'Chờ giao đến',
            icon: 'home_pin',
            status: 'pending',
          },
          {
            step: 5,
            titleLines: ['Khai Mở Mùi Hương', '& Kích Hoạt Bảo Hành'],
            badge: 'Đơn Hàng Hoàn Tất',
            badgeType: 'default',
            time: 'Đặc quyền VIP',
            icon: 'verified',
            status: 'pending',
          },
        ];
      } else if (status === 'COMPLETED') {
        stepper = [
          {
            step: 1,
            titleLines: ['Tiếp Nhận Đơn', '& Ghi Sổ Boutique'],
            badge: 'Đã Tiếp Nhận Đơn',
            badgeType: 'success',
            time: 'Vừa xong • Hoàn tất',
            icon: 'check',
            status: 'completed',
          },
          {
            step: 2,
            titleLines: ['Nghệ Thuật Chiết', '& Niêm Phong Khí Trơ'],
            badge: 'Đang Chuẩn Bị Hàng',
            badgeType: 'success',
            time: 'Đã hoàn tất',
            icon: 'science',
            status: 'completed',
          },
          {
            step: 3,
            titleLines: ['Hành Trình Bảo Ôn', 'Tiêu Chuẩn 20°C'],
            badge: 'Đang Giao Hàng',
            badgeType: 'success',
            time: 'Đã hoàn tất',
            icon: 'ac_unit',
            status: 'completed',
          },
          {
            step: 4,
            titleLines: ['Bàn Giao Bưu Kiện', 'Tận Tay Quý Khách'],
            badge: 'Giao Hàng Xong',
            badgeType: 'success',
            time: 'Đã nhận hàng',
            icon: 'home_pin',
            status: 'completed',
          },
          {
            step: 5,
            titleLines: ['Khai Mở Mùi Hương', '& Kích Hoạt Bảo Hành'],
            badge: 'Đơn Hàng Hoàn Tất',
            badgeType: 'active',
            time: 'Đặc quyền VIP',
            icon: 'verified',
            status: 'active',
          },
        ];
      } else {
        // Mặc định hoặc PENDING_DECANT: Bước 2 active y hệt ảnh Checkout của quý khách!
        stepper = [
          {
            step: 1,
            titleLines: ['Tiếp Nhận Đơn', '& Ghi Sổ Boutique'],
            badge: 'Đã Tiếp Nhận Đơn',
            badgeType: 'success',
            time: 'Vừa xong • Hoàn tất',
            icon: 'check',
            status: 'completed',
          },
          {
            step: 2,
            titleLines: ['Nghệ Thuật Chiết', '& Niêm Phong Khí Trơ'],
            badge: 'Đang Chuẩn Bị Hàng',
            badgeType: 'active',
            time: 'Đang xử lý tại Lab...',
            icon: 'science',
            status: 'active',
          },
          {
            step: 3,
            titleLines: ['Hành Trình Bảo Ôn', 'Tiêu Chuẩn 20°C'],
            badge: 'Đang Giao Hàng',
            badgeType: 'default',
            time: 'Dự kiến theo lịch trình',
            icon: 'ac_unit',
            status: 'pending',
          },
          {
            step: 4,
            titleLines: ['Bàn Giao Bưu Kiện', 'Tận Tay Quý Khách'],
            badge: 'Giao Hàng Xong',
            badgeType: 'default',
            time: 'Chờ giao đến',
            icon: 'home_pin',
            status: 'pending',
          },
          {
            step: 5,
            titleLines: ['Khai Mở Mùi Hương', '& Kích Hoạt Bảo Hành'],
            badge: 'Đơn Hàng Hoàn Tất',
            badgeType: 'default',
            time: 'Đặc quyền VIP',
            icon: 'verified',
            status: 'pending',
          },
        ];
      }

      const items: ActiveShipmentItem[] = active.items.map((i) => ({
        brand: i.brand,
        name: i.productName,
        volume: `${i.volumeMl}ml`,
        batchCode: i.sourceBatchCode ? `Batch #${i.sourceBatchCode}` : 'Batch #24B01',
        specs: i.isDecant
          ? `Vỏ chai chiết Borosilicate ${i.volumeMl}ml • Khắc laser tem bảo hộ • Vòi xịt vi hạt Pháp`
          : 'Chai gốc nguyên seal Fullbox 100% chính hãng',
        price: i.totalPrice,
        quantity: i.quantity,
      }));

      return {
        id: active.trackingNumber || active.id,
        orderTime: orderDateStr,
        shippingType: isExpress ? 'Hỏa tốc xe lạnh 2H' : 'Giao nhanh tiêu chuẩn',
        etaNotice: active.estimatedDelivery ? `Dự kiến giao: ${active.estimatedDelivery}` : 'Dự kiến giao: Trong 45 phút',
        stepper,
        shipper: {
          name: active.carrierName || 'Lê Văn Tú',
          division: 'Đội xe chuyên dụng L\'Élixir',
          tempCelsius: '19.5°C',
          tempStandard: 'Chuẩn tinh dầu 18-22°C',
          licensePlate: '59-P1 839.22',
          phone: '0908 839 221',
        },
        items: items.length > 0 ? items : this.fallbackOrder.items,
        totalPrice: active.finalTotal,
        paymentMethod:
          active.paymentMethod === 'VIETQR'
            ? 'Đã thanh toán qua Chuyển Khoản VietQR 24/7'
            : active.paymentMethod === 'CARD'
            ? 'Đã thanh toán qua Thẻ VIP Visa Signature'
            : 'Thanh toán tiền mặt khi nhận hàng (COD)',
      };
    }

    return this.fallbackOrder;
  }

  /** Dữ liệu lưu trữ đơn cũ mặc định */
  private readonly initialCompletedOrders: CompletedArchiveOrder[] = [
    {
      id: 'LX-2025-81204',
      completedDate: 'Hoàn tất ngày 22/03/2025',
      verifiedLabel: 'Đã xác thực chữ ký nhận',
      totalPrice: 1370000,
      itemCount: 2,
      items: [
        {
          brand: 'Roja Parfums',
          name: 'Elysium Pour Homme Parfum Cologne',
          details: 'Chiết 10ml flacon • Vỏ xanh sapphire',
          price: 750000,
        },
        {
          brand: 'Kilian Paris',
          name: "Angels' Share Eau de Parfum",
          details: 'Chiết 5ml flacon thủy tinh Pháp',
          price: 620000,
        },
      ],
    },
    {
      id: 'LX-2024-76501',
      completedDate: 'Hoàn tất ngày 15/12/2024',
      verifiedLabel: 'Đã thẩm định Salon Tràng Tiền',
      totalPrice: 8900000,
      itemCount: 1,
      bonusPoints: 450,
      items: [
        {
          brand: 'Tom Ford Private Blend',
          name: 'Lost Cherry Eau de Parfum (Fullbox Nguyên Seal 50ml)',
          details: 'Mã Batch: A73 • Xuất xứ Boutique Paris • Tặng kèm khắc tên',
          price: 8900000,
          isFullbox: true,
          batchCode: 'A73',
        },
      ],
    },
  ];

  /** Danh sách Đơn Hàng Đã Giao Thành Công: ghép đơn đã hoàn tất từ userOrders */
  readonly completedOrders = computed<CompletedArchiveOrder[]>(() => {
    const list: CompletedArchiveOrder[] = [];
    const orders = this.userOrders();
    const completed = orders.filter((o) => o.status === 'COMPLETED');
    for (const o of completed) {
      list.push({
        id: o.id,
        completedDate: o.createdAt
          ? `Hoàn tất ngày ${new Date(o.createdAt).toLocaleDateString('vi-VN')}`
          : 'Hoàn tất gần đây',
        verifiedLabel: 'Đã thẩm định Salon Tràng Tiền',
        totalPrice: o.finalTotal,
        itemCount: o.items.length,
        bonusPoints: Math.round(o.finalTotal / 20000),
        items: o.items.map((i) => ({
          brand: i.brand,
          name: i.productName,
          details: `Chiết ${i.volumeMl}ml flacon • ${i.isDecant ? 'San chiết vô trùng' : 'Nguyên seal'}`,
          price: i.totalPrice,
          isFullbox: !i.isDecant,
          batchCode: i.sourceBatchCode,
        })),
      });
    }
    return [...list, ...this.initialCompletedOrders];
  });

  /** Đơn hàng lọc theo từ khóa, năm & dòng chiết */
  readonly filteredCompletedOrders = computed<CompletedArchiveOrder[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const year = this.selectedYear();
    const decantOnly = this.filterDecantOnly();
    let orders = this.completedOrders();

    // Lọc theo năm
    if (year !== 'Tất cả') {
      orders = orders.filter((o) => o.completedDate.includes(year) || o.id.includes(year));
    }

    // Lọc chỉ xem dòng chiết
    if (decantOnly) {
      orders = orders.filter((o) =>
        o.items.some((i) => !i.isFullbox || i.details.toLowerCase().includes('chiết'))
      );
    }

    // Lọc theo từ khóa tìm kiếm
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.items.some(
          (i) => i.name.toLowerCase().includes(q) || i.brand.toLowerCase().includes(q)
        )
    );
  });

  /** Chuyển đổi bộ lọc năm (2025 -> 2024 -> Tất cả) */
  cycleYear(): void {
    const years = ['2025', '2024', 'Tất cả'];
    const nextIdx = (years.indexOf(this.selectedYear()) + 1) % years.length;
    const newYear = years[nextIdx];
    this.selectedYear.set(newYear);
    this.toastNotify.emit(`Đang lọc đơn hàng: Năm ${newYear}`);
  }

  /** Bật/tắt bộ lọc chỉ xem đơn hàng có dòng chiết */
  toggleDecantFilter(): void {
    this.filterDecantOnly.update((v) => !v);
    this.toastNotify.emit(
      this.filterDecantOnly()
        ? 'Đã bật bộ lọc: Chỉ hiển thị đơn có sản phẩm san chiết'
        : 'Đã hiển thị tất cả các loại đơn hàng'
    );
  }

  setStatusFilter(filter: OrderStatusFilter): void {
    this.statusFilter.set(filter);
  }

  /** Mua lại toàn bộ sản phẩm của đơn hàng cũ */
  reorderArchive(order: CompletedArchiveOrder): void {
    const liveProducts = this.apiService.products();
    const defaultProduct = liveProducts[0] || MOCK_PERFUMES[0];
    for (const item of order.items) {
      const product =
        liveProducts.find((p) =>
          p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10))
        ) ||
        MOCK_PERFUMES.find((p) =>
          p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 10))
        ) ||
        defaultProduct;
      const variant =
        product.variants.find((v) => (item.isFullbox ? !v.isDecant : v.isDecant)) ||
        product.variants[0];
      this.cartService.addItem(product, variant, 1);
    }
    this.toastNotify.emit(`Đã thêm ${order.items.length} sản phẩm từ đơn #${order.id} vào giỏ hàng!`);
  }

  /** Mở popup chứng thư chính hãng */
  openCertificate(orderId: string): void {
    this.currentCertData.set({
      orderId,
      sealCode: 'AUTH-CERT-2025-' + orderId.replace(/\D/g, ''),
      inspector: 'Jean-Claude Ellena / Sommelier Trưởng',
      location: 'Phòng Kiểm Nghiệm Quang Phổ L\'Élixir',
      purity: '100% Extrait & Niche Nguyên Bản (IFRA Standard)',
      date: 'Chứng thực ngày 22/03/2025',
    });
    this.isCertModalOpen.set(true);
  }

  closeCertificate(): void {
    this.isCertModalOpen.set(false);
  }

  /** Mở popup định vị GPS xe lạnh */
  openGpsTracking(): void {
    this.isGpsModalOpen.set(true);
  }

  closeGpsTracking(): void {
    this.isGpsModalOpen.set(false);
  }

  /** Gọi bưu tá */
  callShipper(): void {
    window.location.href = `tel:${this.liveOrder.shipper.phone}`;
  }

  /** Yêu cầu hỗ trợ vòi xịt */
  requestAtomizerSupport(): void {
    this.toastNotify.emit(
      'Đã ghi nhận yêu cầu hỗ trợ vòi xịt vi hạt. Chuyên viên kỹ thuật Boutique sẽ liên hệ quý khách trong 15 phút!'
    );
  }

  /** Tải hóa đơn VAT */
  downloadInvoice(): void {
    this.toastNotify.emit('Đang kết xuất hóa đơn điện tử VAT có mã xác thực cơ quan thuế...');
  }

  /** Đánh giá note hương */
  reviewPerfume(perfumeName: string): void {
    this.toastNotify.emit(`Mở biểu mẫu cảm nhận khứu giác cho: "${perfumeName}"`);
  }
}
