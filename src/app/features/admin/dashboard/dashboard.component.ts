import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { ProductFlaconInventory } from '../../../core/models/inventory.model';

interface DailyRevenueMetric {
  day: string;
  online: number;
  pos: number;
  total: number;
  onlineHeightPercent: number;
  posHeightPercent: number;
}

interface VolumeContribution {
  label: string;
  percent: number;
  color: string;
  amount: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DecimalPipe, CurrencyVndPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  readonly recentOrders = this.apiService.orders;
  readonly nearEmptyFlacons = this.inventoryService.nearEmptyAlerts;
  readonly unsealSuccessToast = signal<string | null>(null);

  readonly todayRevenue = computed<number>(() => {
    return this.recentOrders()
      .filter((o) => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + o.finalTotal, 0);
  });

  readonly pendingDecants = computed<number>(() => {
    return this.recentOrders().filter(
      (o) => o.status === 'PENDING_DECANT' || o.status === 'DECANTING'
    ).length;
  });

  readonly lowFlaconsCount = computed<number>(() => {
    return this.nearEmptyFlacons().length;
  });

  readonly completedToday = computed<number>(() => {
    return this.recentOrders()
      .filter((o) => o.status === 'COMPLETED' || o.status === 'DECANTED_COMPLETED')
      .reduce((sum, o) => sum + o.items.reduce((acc, item) => acc + item.quantity, 0), 0);
  });

  // 7-day revenue trend comparison (Online vs POS)
  readonly weeklyRevenue: DailyRevenueMetric[] = [
    { day: 'T6 (09/10)', online: 14200000, pos: 18500000, total: 32700000, onlineHeightPercent: 48, posHeightPercent: 62 },
    { day: 'T7 (10/10)', online: 22800000, pos: 31400000, total: 54200000, onlineHeightPercent: 76, posHeightPercent: 95 },
    { day: 'CN (11/10)', online: 28500000, pos: 39600000, total: 68100000, onlineHeightPercent: 88, posHeightPercent: 100 },
    { day: 'T2 (12/10)', online: 16100000, pos: 14200000, total: 30300000, onlineHeightPercent: 54, posHeightPercent: 47 },
    { day: 'T3 (13/10)', online: 18400000, pos: 17800000, total: 36200000, onlineHeightPercent: 62, posHeightPercent: 60 },
    { day: 'T4 (14/10)', online: 21000000, pos: 22500000, total: 43500000, onlineHeightPercent: 70, posHeightPercent: 75 },
    { day: 'Hôm nay',   online: 19500000, pos: 24800000, total: 44300000, onlineHeightPercent: 65, posHeightPercent: 82 },
  ];

  // Revenue contribution by decant volume
  readonly volumeShares: VolumeContribution[] = [
    { label: 'Chiết 10ml Signature (Best-Seller)', percent: 58, color: '#8c5e28', amount: '25.694.000đ' },
    { label: 'Chai Gốc Fullbox Nguyên Seal', percent: 26, color: '#141210', amount: '11.518.000đ' },
    { label: 'Chiết 20ml Long-term Flacon', percent: 11, color: '#c59948', amount: '4.873.000đ' },
    { label: 'Chiết 2ml / 5ml Discovery', percent: 5, color: '#837568', amount: '2.215.000đ' },
  ];

  onUnsealNext(item: ProductFlaconInventory): void {
    const success = this.inventoryService.unsealNextBottle(item.productId);
    if (success) {
      this.unsealSuccessToast.set(`Đã khui mở thành công chai mới cho dòng ${item.productName}!`);
      setTimeout(() => this.unsealSuccessToast.set(null), 3500);
    }
  }
}
