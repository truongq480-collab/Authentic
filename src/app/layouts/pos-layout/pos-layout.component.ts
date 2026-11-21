/**
 * @file pos-layout.component.ts
 * @description Khung điều hướng duy nhất cho phân hệ Quầy Thu Ngân POS (/pos).
 * Hiển thị tên thu ngân thật từ AuthService, ca làm việc theo giờ thực tế,
 * số đơn tạm giữ từ PosCartService và modal Chốt Ca (End of Shift) tính từ đơn POS trong ngày.
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  OnDestroy,
  DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { PosCartService } from '../../core/services/pos-cart.service';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';
import { CurrencyVndPipe } from '../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-pos-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CurrencyVndPipe],
  templateUrl: './pos-layout.component.html',
  styleUrl: './pos-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosLayoutComponent implements OnInit, OnDestroy {
  private readonly posCartService = inject(PosCartService);
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly isOnline = this.posCartService.isOnline;
  readonly currentTime = signal<string>('');
  readonly boutiqueLocation = signal<string>('Boutique Landmark 81');
  readonly isShiftModalOpen = signal<boolean>(false);

  readonly currentUser = this.authService.currentUser;

  readonly cashierName = computed<string>(() => {
    return this.currentUser()?.name || 'Thu ngân quầy';
  });

  readonly isAdmin = computed<boolean>(() => {
    return this.currentUser()?.role?.toLowerCase() === 'admin';
  });

  readonly heldOrderCount = computed<number>(() => {
    return this.posCartService.heldOrders().length;
  });

  readonly shiftCode = computed<string>(() => {
    const hour = this.currentHour();
    if (hour < 12) return 'CA-SÁNG';
    if (hour < 18) return 'CA-CHIỀU';
    return 'CA-TỐI';
  });

  private readonly currentHour = signal<number>(new Date().getHours());
  private timerId: ReturnType<typeof setInterval> | null = null;

  /** Các đơn hàng POS được tạo trong ngày hôm nay */
  readonly todayPosOrders = computed(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return this.apiService.orders().filter((o) => {
      if (o.orderChannel !== 'POS') return false;
      const created = typeof o.createdAt === 'string' ? o.createdAt : new Date(o.createdAt).toISOString();
      return created.slice(0, 10) === todayKey;
    });
  });

  /** Tổng kết số liệu Chốt Ca hôm nay */
  readonly shiftSummary = computed(() => {
    const orders = this.todayPosOrders();
    const active = orders.filter((o) => o.status !== 'CANCELLED');
    const cancelledCount = orders.length - active.length;

    let cashTotal = 0;
    let vietQrTotal = 0;
    let cardTotal = 0;
    let otherTotal = 0;

    for (const o of active) {
      const method = (o.paymentMethod || '').toUpperCase();
      if (method === 'CASH') {
        cashTotal += o.finalTotal;
      } else if (method === 'VIETQR' || method === 'QR' || method === 'MOMO' || method === 'VNPAY') {
        vietQrTotal += o.finalTotal;
      } else if (method === 'CARD' || method === 'POS') {
        cardTotal += o.finalTotal;
      } else {
        otherTotal += o.finalTotal;
      }
    }

    return {
      orderCount: active.length,
      cancelledCount,
      cashTotal,
      vietQrTotal,
      cardTotal,
      otherTotal,
      grandTotal: cashTotal + vietQrTotal + cardTotal + otherTotal,
    };
  });

  ngOnInit(): void {
    this.updateClock();
    this.timerId = setInterval(() => this.updateClock(), 1000);
    this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
  }

  openShiftModal(): void {
    this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.isShiftModalOpen.set(true);
  }

  closeShiftModal(): void {
    this.isShiftModalOpen.set(false);
  }

  confirmCloseShiftAndLogout(): void {
    this.isShiftModalOpen.set(false);
    this.authService.logout();
    this.authService.showToast('Đã chốt ca làm việc và đăng xuất an toàn.', 'success');
    this.router.navigate(['/admin/login']);
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login']);
  }

  private updateClock(): void {
    const now = new Date();
    this.currentHour.set(now.getHours());
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    this.currentTime.set(`${hours}:${minutes}:${seconds} · ${day}/${month}/${now.getFullYear()}`);
  }
}
