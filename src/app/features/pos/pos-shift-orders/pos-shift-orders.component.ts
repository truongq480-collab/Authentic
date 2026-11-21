/**
 * @file pos-shift-orders.component.ts
 * @description Danh sách đơn hàng POS xuất tại quầy trong ca / gần đây.
 * Cho phép nhân viên tra cứu nhanh hóa đơn, xem chi tiết món và in lại hóa đơn nhiệt K80.
 */

import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { Order } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-pos-shift-orders',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pos-shift">
      <header class="pos-shift__header">
        <div>
          <p class="pos-shift__eyebrow">NHẬT KÝ QUẦY THU NGÂN · POS</p>
          <h1 class="pos-shift__title">Đơn Hàng Trong Ca &amp; Lịch Sử Quầy</h1>
        </div>

        <div class="pos-shift__controls">
          <div class="pos-shift__search">
            <span class="material-symbols-outlined text-[18px]">search</span>
            <input
              type="text"
              placeholder="Tìm mã hóa đơn, tên khách, SĐT..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
            />
          </div>

          <div class="pos-shift__tabs" role="tablist">
            <button
              type="button"
              class="pos-shift__tab"
              [class.pos-shift__tab--active]="scopeFilter() === 'today'"
              (click)="scopeFilter.set('today')"
            >
              Hôm nay ({{ todayCount() }})
            </button>
            <button
              type="button"
              class="pos-shift__tab"
              [class.pos-shift__tab--active]="scopeFilter() === 'all'"
              (click)="scopeFilter.set('all')"
            >
              Tất cả POS ({{ allPosOrders().length }})
            </button>
          </div>

          <button type="button" class="pos-shift__refresh" (click)="refresh()">
            <span class="material-symbols-outlined text-[16px]">refresh</span>
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      <section class="pos-shift__kpis">
        <div class="pos-shift__kpi">
          <span>Số đơn hiển thị</span>
          <strong class="font-mono">{{ filteredOrders().length }} đơn</strong>
        </div>
        <div class="pos-shift__kpi">
          <span>Tiền mặt (CASH)</span>
          <strong class="font-mono">{{ methodTotals().cash | currencyVnd }}</strong>
        </div>
        <div class="pos-shift__kpi">
          <span>VietQR / Chuyển khoản</span>
          <strong class="font-mono">{{ methodTotals().qr | currencyVnd }}</strong>
        </div>
        <div class="pos-shift__kpi pos-shift__kpi--dark">
          <span>Tổng doanh thu POS</span>
          <strong class="font-mono">{{ methodTotals().total | currencyVnd }}</strong>
        </div>
      </section>

      <div class="pos-shift__table-wrap">
        @if (filteredOrders().length === 0) {
          <div class="pos-shift__empty">
            <span class="material-symbols-outlined text-[36px]">receipt_long</span>
            <p>Chưa có hóa đơn POS nào trong phạm vi đã chọn.</p>
            <a routerLink="/pos" class="pos-shift__back-btn">Quay lại Màn Hình Bán Hàng</a>
          </div>
        } @else {
          <table class="pos-shift__table">
            <thead>
              <tr>
                <th>Mã Hóa Đơn</th>
                <th>Thời Gian</th>
                <th>Khách Hàng</th>
                <th>Thu Ngân</th>
                <th>Sản Phẩm</th>
                <th>Thanh Toán</th>
                <th class="text-right">Tổng Tiền</th>
                <th class="text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              @for (order of filteredOrders(); track order.id) {
                <tr>
                  <td class="font-mono font-semibold">{{ order.id }}</td>
                  <td class="font-mono text-xs">{{ formatTime(order.createdAt) }}</td>
                  <td>
                    <div class="pos-shift__cust-name">{{ order.customer.name }}</div>
                    <div class="pos-shift__cust-phone font-mono">{{ order.customer.phone }}</div>
                  </td>
                  <td>{{ order.cashierName || 'Thu ngân quầy' }}</td>
                  <td>
                    <div class="pos-shift__items-summary">
                      {{ order.items[0]?.productName }}
                      @if (order.items.length > 1) {
                        <span class="pos-shift__more">+{{ order.items.length - 1 }} món</span>
                      }
                    </div>
                  </td>
                  <td>
                    <span class="pos-shift__pay-badge">{{ formatMethod(order.paymentMethod) }}</span>
                  </td>
                  <td class="text-right font-mono font-bold">{{ order.finalTotal | currencyVnd }}</td>
                  <td class="text-right">
                    <a
                      [routerLink]="['/pos/receipt', order.id]"
                      class="pos-shift__print-btn"
                      title="Xem & in lại hóa đơn K80"
                    >
                      <span class="material-symbols-outlined text-[15px]">print</span>
                      <span>In Bill</span>
                    </a>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .pos-shift {
        height: 100%;
        overflow-y: auto;
        padding: 24px 28px;
        background-color: #fcf9f4;
        color: #1c1c1a;
        display: flex;
        flex-direction: column;
        gap: 18px;
        box-sizing: border-box;
      }
      .pos-shift__header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 16px;
        border-bottom: 1px solid #e6dfd3;
        padding-bottom: 14px;
      }
      .pos-shift__eyebrow {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        color: #8c5e28;
        margin: 0 0 4px;
      }
      .pos-shift__title {
        font-size: 24px;
        font-weight: 600;
        margin: 0;
      }
      .pos-shift__controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .pos-shift__search {
        display: flex;
        align-items: center;
        gap: 8px;
        background: #ffffff;
        border: 1px solid #ddd5c7;
        padding: 6px 12px;
        min-width: 240px;
      }
      .pos-shift__search input {
        border: none;
        outline: none;
        background: transparent;
        font-size: 13px;
        width: 100%;
        color: #1c1c1a;
      }
      .pos-shift__tabs {
        display: inline-flex;
        border: 1px solid #ddd5c7;
        background: #ffffff;
      }
      .pos-shift__tab {
        padding: 7px 14px;
        font-size: 12px;
        font-weight: 600;
        border: none;
        background: transparent;
        color: #5c5349;
        cursor: pointer;
      }
      .pos-shift__tab--active {
        background: #1c1917;
        color: #fcf9f4;
      }
      .pos-shift__refresh {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 7px 12px;
        background: #ffffff;
        border: 1px solid #ddd5c7;
        font-size: 12px;
        font-weight: 600;
        color: #3a342e;
        cursor: pointer;
      }
      .pos-shift__kpis {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
      }
      .pos-shift__kpi {
        background: #ffffff;
        border: 1px solid #e6dfd3;
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .pos-shift__kpi span {
        font-size: 11px;
        color: #6b6156;
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .pos-shift__kpi strong {
        font-size: 18px;
        font-weight: 700;
      }
      .pos-shift__kpi--dark {
        background: #1c1917;
        border-color: #1c1917;
        color: #fcf9f4;
      }
      .pos-shift__kpi--dark span {
        color: #c8bba8;
      }
      .pos-shift__kpi--dark strong {
        color: #e6c68a;
      }
      .pos-shift__table-wrap {
        background: #ffffff;
        border: 1px solid #e6dfd3;
        overflow-x: auto;
      }
      .pos-shift__table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .pos-shift__table th {
        text-align: left;
        padding: 12px 14px;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #6b6156;
        background: #f6f1e8;
        border-bottom: 1px solid #e6dfd3;
      }
      .pos-shift__table td {
        padding: 12px 14px;
        border-bottom: 1px solid #f0e9dd;
        vertical-align: middle;
      }
      .pos-shift__cust-name {
        font-weight: 600;
      }
      .pos-shift__cust-phone {
        font-size: 11px;
        color: #6b6156;
      }
      .pos-shift__more {
        display: inline-block;
        margin-left: 6px;
        padding: 1px 6px;
        background: #f4efe6;
        font-size: 11px;
        font-weight: 600;
        color: #8c5e28;
      }
      .pos-shift__pay-badge {
        display: inline-block;
        padding: 3px 8px;
        background: #f4efe6;
        border: 1px solid #e2d8c8;
        font-size: 11px;
        font-weight: 600;
        color: #3a342e;
      }
      .pos-shift__print-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 5px 10px;
        background: #1c1917;
        color: #ffffff;
        text-decoration: none;
        font-size: 12px;
        font-weight: 600;
      }
      .pos-shift__empty {
        padding: 48px 20px;
        text-align: center;
        color: #6b6156;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      .pos-shift__back-btn {
        padding: 8px 16px;
        background: #8c5e28;
        color: #ffffff;
        text-decoration: none;
        font-size: 12px;
        font-weight: 600;
      }
    `,
  ],
})
export class PosShiftOrdersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchQuery = signal<string>('');
  readonly scopeFilter = signal<'today' | 'all'>('today');

  readonly allPosOrders = computed<Order[]>(() => {
    return this.apiService
      .orders()
      .filter((o) => o.orderChannel === 'POS')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  });

  readonly todayCount = computed<number>(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return this.allPosOrders().filter((o) => String(o.createdAt).slice(0, 10) === todayKey).length;
  });

  readonly filteredOrders = computed<Order[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const todayKey = new Date().toISOString().slice(0, 10);

    return this.allPosOrders().filter((o) => {
      if (this.scopeFilter() === 'today' && String(o.createdAt).slice(0, 10) !== todayKey) {
        return false;
      }
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.name.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        (o.cashierName || '').toLowerCase().includes(q)
      );
    });
  });

  readonly methodTotals = computed(() => {
    let cash = 0;
    let qr = 0;
    let total = 0;
    for (const o of this.filteredOrders()) {
      if (o.status === 'CANCELLED') continue;
      total += o.finalTotal;
      const m = (o.paymentMethod || '').toUpperCase();
      if (m === 'CASH') cash += o.finalTotal;
      else if (m === 'VIETQR' || m === 'QR' || m === 'MOMO') qr += o.finalTotal;
    }
    return { cash, qr, total };
  });

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  formatTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  }

  formatMethod(method: string): string {
    const m = (method || '').toUpperCase();
    if (m === 'CASH') return 'Tiền mặt';
    if (m === 'VIETQR' || m === 'QR') return 'VietQR';
    if (m === 'CARD' || m === 'POS') return 'Quẹt thẻ';
    return method;
  }
}
