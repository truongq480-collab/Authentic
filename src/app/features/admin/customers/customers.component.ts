/**
 * @file customers.component.ts
 * @description Quản lý Quan hệ Thượng Khách (CRM VIP Clients Management).
 * Phân tích tập tính mùi hương cá nhân, cấp bậc thẻ VIP, điểm tích luỹ và lịch sử tương tác Salon.
 */

import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

export interface VipClient {
  id: string;
  name: string;
  email: string;
  phone: string;
  tier: 'VIP Gold' | 'VIP Platinum' | 'VIP Diamond' | 'Member';
  city: string;
  joinedDate: string;
  points: number;
  totalSpend: number;
  ordersCount: number;
  preferredFamilies: string[];
  assignedSommelier: string;
  avatar: string;
}

@Component({
  selector: 'app-admin-customers',
  imports: [CommonModule, FormsModule, CurrencyVndPipe],
  templateUrl: './customers.component.html',
  styleUrl: './customers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomersComponent {
  readonly searchQuery = signal<string>('');
  readonly selectedTier = signal<string>('all');
  readonly toastMessage = signal<string | null>(null);

  readonly clients = signal<VipClient[]>([
    {
      id: 'c-1',
      name: 'Nguyễn Ngọc Trâm',
      email: 'ngoctram.nguyen@gmail.com',
      phone: '0908.123.999',
      tier: 'VIP Gold',
      city: 'TP. Hồ Chí Minh',
      joinedDate: '10/2023',
      points: 4850,
      totalSpend: 34850000,
      ordersCount: 8,
      preferredFamilies: ['Gỗ Quý & Khói', 'Hổ Phách & Vani'],
      assignedSommelier: 'Jean-Paul Vũ',
      avatar: 'https://lh3.googleusercontent.com/aida/AEtjO1VEqkRgwZr9lLlOlelEn39GeKI0sDPDkadHD-brRZD4K8l0Q1zbUUxiEukWAwJakMUKjdBTzaayaeu0YNFW_DhbjtBC7y9N4-VGxqUpF0TbB6XB1MVDSkGhsnmIQCfyEpQ-BiAMvC2k3f1B9Bw-0UQkohalfa8fO8ORrtfTJ6xksX2Xg9hxjhc4mHwHJBtw4Y6b2PjDd1rl2tidaktVviKLB_9zE95A6sQu_t4GmZwWeBvGULp-6nEMgY_k',
    },
    {
      id: 'c-2',
      name: 'Trần Minh Hoàng',
      email: 'hoang.tran@lifestyle.vn',
      phone: '0918.555.789',
      tier: 'VIP Platinum',
      city: 'Hà Nội',
      joinedDate: '03/2023',
      points: 8200,
      totalSpend: 58200000,
      ordersCount: 15,
      preferredFamilies: ['Rượu Liqueur & Cognac', 'Gỗ Quý & Khói'],
      assignedSommelier: 'Clara Nguyễn',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDYEa1Iw0RElNp2ZlzrnhWy5yClQI1e-4UWhCX14iaT-RrtvZRfKXB3o5Jk22UrsYMxdJAso-Q-94Y8GOUg2juacTScyWnT7wLQdDHwe0ItskE7OhC7kQUABQrX5EUgtl1svHHC0SFq-KzZ4In7TY5TCM6OiFqoWA0qj5pdMZ6lEslElpHz4IHDR9o3tTaVZ5Rb4603i_WzJ0knAZmvv-NPT2YXnIYb2fO0oCNZcxDiWfMZfwQ-S9dq1Q',
    },
    {
      id: 'c-3',
      name: 'Lê Thùy Dương',
      email: 'duong.le@luxury.com',
      phone: '0977.888.112',
      tier: 'VIP Gold',
      city: 'TP. Hồ Chí Minh',
      joinedDate: '12/2023',
      points: 3900,
      totalSpend: 26400000,
      ordersCount: 6,
      preferredFamilies: ['Hoa Trắng & Xạ Hương', 'Cam Chanh & Biển'],
      assignedSommelier: 'Jean-Paul Vũ',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCrzFBxSsHtpUhFdZvxP6V_nw5mbRmv3FWxpQzCG4Y4BsMo_U3VnRaplK8l5WmyAVvQdfVmGU5mFpgtr_bXhmNeyNXTtGJMoAxPq_B6ANLVmMA7nfAzQsXkCoyakM6qKhsW5k4fZHo6rPiMD9jwF0MiwuqLGE1xwv-Urfu1agKe9Rh6jM4Q9sv1kiyRzKlSasgONfQixRs2miG9ezPYP17L5PvMyHhWxhypedmnBpzBcE_S3RvF7JC3Rw',
    },
  ]);

  readonly filteredClients = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const tier = this.selectedTier();

    return this.clients().filter(c => {
      const matchQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        c.email.toLowerCase().includes(q);

      const matchTier = tier === 'all' || c.tier === tier;

      return matchQuery && matchTier;
    });
  });

  contactClient(client: VipClient): void {
    this.toastMessage.set(`Đang kết nối phiên Concierge ưu tiên với Thượng Khách ${client.name}...`);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
