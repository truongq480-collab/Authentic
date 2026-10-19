/**
 * @file orders.component.ts
 * @description Quản Lý Đơn Hàng & Điều Phối San Chiết (Admin Orders & Decanting Fulfillment).
 * Bàn điều phối trung tâm: Giám sát chu trình chiết rót vô trùng, trừ kho dung tích thực tế,
 * quản lý kỹ thuật viên Sommelier và phát hành vận đơn thời gian thực.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

/**
 * Mục sản phẩm chiết trong đơn hàng
 */
export interface AdminDecantOrderItem {
  id: string;
  productName: string;
  brand: string;
  concentration: string;
  volumeMl: number;
  quantity: number;
  batchCode: string;
  image: string;
  vialSpec: string;
  personalizedLabel?: string;
  instructions: string[];
  currentJuiceMl: number;
  maxFlaconMl: number;
  remainingAfterDeductMl: number;
}

/**
 * Bản ghi đơn hàng trong hàng đợi san chiết
 */
export interface AdminOrderQueueItem {
  id: string;
  code: string;
  timeString: string;
  customerName: string;
  customerPhone: string;
  customerRank: 'VIP Diamond' | 'Gold Member' | 'Thành viên mới';
  customerAddress: string;
  paymentMethodLabel: string;
  paymentType: 'vip_transfer' | 'vietqr' | 'cod';
  orderType: 'decant_only' | 'with_fullbox' | 'discovery_set';
  itemsSummary: string;
  totalAmount: number;
  status: 'pending' | 'decanting' | 'shipping' | 'completed' | 'cancelled';
  statusLabel: string;
  isUrgent?: boolean;
  decantItems: AdminDecantOrderItem[];
}

@Component({
  selector: 'app-admin-orders',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, PaginationComponent],
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  // Danh sách đơn hàng trong trạm điều phối
  readonly ordersList = signal<AdminOrderQueueItem[]>([
    {
      id: 'ord-8921',
      code: '#LX-8921',
      timeString: '09:14 Hôm nay',
      customerName: 'Nguyễn Hoàng Nam',
      customerPhone: '0908.***.999',
      customerRank: 'VIP Diamond',
      customerAddress: 'Giao nhanh Saigon Central',
      paymentMethodLabel: 'CK VIP (Đã thu)',
      paymentType: 'vip_transfer',
      orderType: 'decant_only',
      itemsSummary: '1x Baccarat 540 Extrait (10ml) • 1x Creed Aventus (5ml)',
      totalAmount: 2450000,
      status: 'decanting',
      statusLabel: 'Đang chiết',
      isUrgent: true,
      decantItems: [
        {
          id: 'item-1',
          productName: 'MFK Baccarat Rouge 540 Extrait',
          brand: 'Maison Francis Kurkdjian',
          concentration: 'Extrait de Parfum',
          volumeMl: 10,
          quantity: 1,
          batchCode: '#9084',
          image:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuD8kVqZDonIDRqu9emc-8Fg0-FuTw0gLakwOklyrTMiwqc_tbvUrMvIbjf4YKtifnRYJq2gU13LIRPv7-j1cDCSww55dZ07UPUl-qtObZVoUGuXaFuXe9lU2zgrCtILFwkP6gFLeAG_ClHRjWuYmiGQJIXBClnRF6MA-PHCaDOxzyy763aLb5oQz_EguKvTdT1QXgXFWft7BEZBe7Ud_6xUaJD9L9F_ao-gxmfKVITxOu63MNxXlgbToQ',
          vialSpec: 'Ống thủy tinh Borosilicate vỏ kim loại Vàng Champagne',
          personalizedLabel: 'Specially Curated for Mr. Hoang Nam',
          instructions: [
            'Rút đúng 10.0 ml bằng xi lanh vô trùng mới (Kim số 14G)',
            'Bơm vào ống thủy tinh Borosilicate vỏ kim loại Vàng Champagne',
            'Niêm phong tem Void Tamper-Evident & khắc mã laser QR',
            'Nhãn in riêng: "Specially Curated for Mr. Hoang Nam"',
          ],
          currentJuiceMl: 142,
          maxFlaconMl: 200,
          remainingAfterDeductMl: 132,
        },
        {
          id: 'item-2',
          productName: 'Creed Aventus EDP',
          brand: 'The House of Creed',
          concentration: 'Eau de Parfum',
          volumeMl: 5,
          quantity: 1,
          batchCode: '#C891',
          image:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuBYeMTvgEevSc6bhnVqg4QA2warZVAhDHljETVjZNdyvlhEAHQCbC8AN032zS0LQZDGAc7TlH-fX-izyfvroBLpR5OI5eePNrU2GE2S8Jrbm747HvakUOZR-fpBw2ujgzH6rEfM3Ed1CPT6GjobdigTPr9sIa0Ki2Uh9xWOlG1IQoLDeLY_68aa0m8ljLzCvu5PY9NUU2rclGhRxA2AtIJ8YNzrIL4GQWq1ny9olc1S9Sm7M6s65VSWpw',
          vialSpec: 'Chai trụ thủy tinh bọc nhôm Gunmetal xám khói',
          instructions: ['Rút 5ml vào chai trụ thủy tinh bọc nhôm Gunmetal xám khói.'],
          currentJuiceMl: 485,
          maxFlaconMl: 500,
          remainingAfterDeductMl: 480,
        },
      ],
    },
    {
      id: 'ord-8920',
      code: '#LX-8920',
      timeString: '08:52 Hôm nay',
      customerName: 'Lê Thanh Thảo',
      customerPhone: '0912.***.888',
      customerRank: 'Gold Member',
      customerAddress: 'Toà nhà Landmark 81, P. 22, Bình Thạnh',
      paymentMethodLabel: 'VietQR MoMo',
      paymentType: 'vietqr',
      orderType: 'decant_only',
      itemsSummary: '1x Le Labo Santal 33 (10ml) • 1x Byredo Gypsy Water (10ml)',
      totalAmount: 1890000,
      status: 'pending',
      statusLabel: 'Chờ rút mẫu',
      decantItems: [
        {
          id: 'item-201',
          productName: 'Le Labo Santal 33 EDP',
          brand: 'Le Labo',
          concentration: 'Eau de Parfum',
          volumeMl: 10,
          quantity: 1,
          batchCode: '#L2209',
          image:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuBBQ8pvOjVgnmul8Gq3K1b45yzki69nOv2xWM9_F3h4BTcwo3kO5OMvpGO6SLvpQwfd9-RqrVYEqwymKI5PbGCI-uOQmq-wd609kIQDdb3f7mhsH3RtIChMTWI5KCTcYtmFflCg0PVI3sm3YAxfIeX4-i6GmATFZjreC44Hhu6dW4iQNEdopq6XYtf87p4pcZ3d7nJh9Ebn3RyMK4vXIF-ht6T9WVL1ImwGTbBNJPiLbSpH8Zfx0rEilg',
          vialSpec: 'Vỏ xoay kim loại Matte Gray',
          instructions: ['Rút 10ml từ chai flacon mẹ đang mở, kiểm tra cặn trước khi bơm.'],
          currentJuiceMl: 11,
          maxFlaconMl: 100,
          remainingAfterDeductMl: 1,
        },
      ],
    },
    {
      id: 'ord-8919',
      code: '#LX-8919',
      timeString: '08:30 Hôm nay',
      customerName: 'Trần Minh Quân',
      customerPhone: '0988.***.333',
      customerRank: 'VIP Diamond',
      customerAddress: 'Biệt thự Thảo Điền, TP. Thủ Đức',
      paymentMethodLabel: 'CK VIP',
      paymentType: 'vip_transfer',
      orderType: 'decant_only',
      itemsSummary: '1x Roja Elysium Parfum Cologne (15ml)',
      totalAmount: 2150000,
      status: 'pending',
      statusLabel: 'Chờ rút mẫu',
      decantItems: [
        {
          id: 'item-301',
          productName: 'Roja Elysium Parfum Cologne',
          brand: 'Roja Parfums',
          concentration: 'Parfum Cologne',
          volumeMl: 15,
          quantity: 1,
          batchCode: '#R5512',
          image:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuDxXNqig2R84lQdRGrL61LAr_9udns0u465L0r0rQCvfQZv4X3UeZQoGgetnJgIXKlc0jQXCrDIIM6CfUPmnwdrr77akFVxFsA6cwWzojPzxcNwU0sD4eMKFy4OWtN-Oet8XoH0TVuW_MNXSBwk83XjmUVimmavYL33ZgjfXrx8qVQmPBhlUDJD05ZZnQN6fH5L03v4JcAqMf8K9k_8QYIuy29WAq0T6sJM6mUC6MVLw5FPXoGl61vhCQ',
          vialSpec: 'Vỏ nhôm vàng Gold mạ gương',
          instructions: ['Chiết 15ml, tặng kèm vial thử mùi Oud Wood 2ml.'],
          currentJuiceMl: 940,
          maxFlaconMl: 1000,
          remainingAfterDeductMl: 925,
        },
      ],
    },
    {
      id: 'ord-8918',
      code: '#LX-8918',
      timeString: '08:15 Hôm nay',
      customerName: 'Phạm Thị Mai Lan',
      customerPhone: '0977.***.456',
      customerRank: 'Thành viên mới',
      customerAddress: 'Quận 7, TP. Hồ Chí Minh',
      paymentMethodLabel: 'COD Cọc 500k',
      paymentType: 'cod',
      orderType: 'decant_only',
      itemsSummary: "1x Kilian Angels' Share (10ml) • 1x Diptyque Tam Dao (5ml)",
      totalAmount: 1720000,
      status: 'pending',
      statusLabel: 'Chờ rửa flacon',
      decantItems: [
        {
          id: 'item-401',
          productName: "Kilian Angels' Share EDP",
          brand: 'Kilian Paris',
          concentration: 'Eau de Parfum',
          volumeMl: 10,
          quantity: 1,
          batchCode: '#K4102',
          image:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuANjy0PMQrgNBra8mYpGfWCwNYKWcimhn324SfzakwAyHH8IO2raOWRugf2x13MdB8S0W0HpN1--a8W7vIArYgBaPoLSSK0R3vgt6Iz-Cs1AVIksvXN5zTYP8xHoesRB2ieFWP6xa5hcfScX_3-ARFAcxP254xWBjSlAkMousRj_V2c0gw0_9cUgRwFop4tKROAx9zk3DlX2Q1UNUUlp36vL9lD0egsQ39cjS9SFeoCYUq4QYmWMSzf0A',
          vialSpec: 'Vỏ chai góc cạnh hổ phách',
          instructions: ['Dùng kim chiết thủy tinh vô trùng tráng cồn chuyên dụng.'],
          currentJuiceMl: 340,
          maxFlaconMl: 500,
          remainingAfterDeductMl: 330,
        },
      ],
    },
    {
      id: 'ord-8915',
      code: '#LX-8915',
      timeString: '07:50 Hôm nay',
      customerName: 'Vũ Đức Trọng',
      customerPhone: '0903.***.111',
      customerRank: 'VIP Diamond',
      customerAddress: 'Quận 1, TP. Hồ Chí Minh',
      paymentMethodLabel: 'Chuyển khoản VIP',
      paymentType: 'vip_transfer',
      orderType: 'discovery_set',
      itemsSummary: '1x Frederic Malle Musc Ravageur (10ml) • Discovery Set',
      totalAmount: 3650000,
      status: 'completed',
      statusLabel: 'Đã hoàn tất chiết',
      decantItems: [
        {
          id: 'item-501',
          productName: 'Frederic Malle Musc Ravageur',
          brand: 'Editions de Parfums Frédéric Malle',
          concentration: 'Eau de Parfum',
          volumeMl: 10,
          quantity: 1,
          batchCode: '#FM99',
          image:
            'https://lh3.googleusercontent.com/aida-public/AB6AXuBm3yY3I_8nddWgQvKCD0t91lH0ID6OIcqrw12qZu2wWc9d2jumgWUmyy2PitaJvUZqJaPx7JT257BPNjI9RBKjda_CR-S1qyJWXw4ikP9PbDXesX2VefW_YxkUvAO3_np9EOojZtv_LFkMhNfMLxJClSBNqbG-4u1nBc4xvVpnWMt0Emeeti-R3mAgRqbICs9WEAPI_VcX-I1akCONURkPtp6mNpW8KfIPSNBD4luCbrFYb7e_o-Gh_w',
          vialSpec: 'Hộp Discovery Set 4 món',
          instructions: ['Đã kiểm tra tem sáp và bao bì sơn mài.'],
          currentJuiceMl: 280,
          maxFlaconMl: 300,
          remainingAfterDeductMl: 270,
        },
      ],
    },
  ]);

  // Bộ lọc
  readonly selectedOrderId = signal<string>('ord-8921');
  readonly lifecycleTab = signal<'all' | 'pending' | 'decanting' | 'shipping' | 'completed' | 'cancelled'>('decanting');
  readonly searchQuery = signal<string>('#LX-8921');
  readonly paymentFilter = signal<string>('all');
  readonly orderTypeFilter = signal<string>('decant_only');

  // Trạng thái thao tác
  readonly isCompleting = signal<boolean>(false);
  readonly isCompletedDone = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);

  // Đơn hàng đang chọn hiển thị ở bảng điều phối
  readonly selectedOrder = computed(() => {
    return this.ordersList().find((o) => o.id === this.selectedOrderId()) || this.ordersList()[0];
  });

  // Danh sách đơn hàng đã lọc
  readonly filteredOrders = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const tab = this.lifecycleTab();
    const payment = this.paymentFilter();
    const type = this.orderTypeFilter();

    return this.ordersList().filter((order) => {
      const matchQ =
        !q ||
        order.code.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerPhone.toLowerCase().includes(q);

      const matchTab =
        tab === 'all' ||
        (tab === 'decanting' && order.status === 'decanting') ||
        (tab === 'pending' && order.status === 'pending') ||
        (tab === 'shipping' && order.status === 'shipping') ||
        (tab === 'completed' && order.status === 'completed') ||
        (tab === 'cancelled' && order.status === 'cancelled');

      const matchPayment = payment === 'all' || order.paymentType === payment;
      const matchType = type === 'all' || order.orderType === type;

      return matchQ && matchTab && matchPayment && matchType;
    });
  });

  // --- PHÂN TRANG (PAGINATION) ---
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  /** Danh sách đơn hàng theo trang hiện tại */
  readonly pagedOrders = computed<AdminOrderQueueItem[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredOrders().slice(start, start + this.pageSize());
  });

  selectOrder(orderId: string): void {
    this.selectedOrderId.set(orderId);
    this.isCompletedDone.set(false);
  }

  setLifecycleTab(tab: 'all' | 'pending' | 'decanting' | 'shipping' | 'completed' | 'cancelled'): void {
    this.lifecycleTab.set(tab);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.paymentFilter.set('all');
    this.orderTypeFilter.set('all');
    this.lifecycleTab.set('all');
    this.showToast('Đã thiết lập lại bộ lọc đơn hàng!');
  }

  completeOrderDecanting(): void {
    if (this.isCompleting() || this.isCompletedDone()) return;

    this.isCompleting.set(true);
    setTimeout(() => {
      this.isCompleting.set(false);
      this.isCompletedDone.set(true);

      const current = this.selectedOrder();
      if (current) {
        // Cập nhật trạng thái đơn sang shipping
        this.ordersList.update((list) =>
          list.map((o) => (o.id === current.id ? { ...o, status: 'shipping', statusLabel: 'Đang giao hàng' } : o))
        );

        // Khấu trừ thực tế vào InventoryService
        current.decantItems.forEach((item) => {
          this.inventoryService.deductMlForDecant(current.code, item.id, item.volumeMl, item.quantity, 'Ngọc Trâm');
        });
      }

      this.showToast(
        `Đã hoàn tất san chiết đơn ${current?.code}! Tự động trừ kho & gửi tin Zalo ZNS cho khách.`
      );
    }, 900);
  }

  printReceipt(): void {
    this.showToast(`Đang in Hóa đơn bán lẻ & Phiếu chiết K80 cho đơn ${this.selectedOrder()?.code}...`);
  }

  printShippingLabel(): void {
    this.showToast(`Đang in tem vận đơn ViettelPost / GHTK có mã QR niêm phong sáp...`);
  }

  printBatchSlips(): void {
    this.showToast('Đang kết xuất phiếu chiết loạt cho ca làm việc hiện tại (0.3s)...');
  }

  exportWaybillsCsv(): void {
    this.showToast('Đang xuất danh sách vận đơn CSV gửi đơn vị chuyển phát (0.4s)...');
  }

  openCreateOrderModal(): void {
    this.showToast('Mở cửa sổ tạo đơn mới tại Salon Q.1 hoặc Hotline concierge...');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
