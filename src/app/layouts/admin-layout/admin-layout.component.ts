/**
 * @file admin-layout.component.ts
 * @description Layout Shell chuẩn cho Không Gian Quản Trị & Phòng Lab Atelier (Admin Portal Shell).
 * Cung cấp Sidebar định tuyến 8 phân hệ, Topbar tìm kiếm nhanh, hiển thị Sommelier phụ trách và router-outlet.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { NgOptimizedImage } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NgOptimizedImage],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);

  readonly pendingDecantCount = computed<number>(() => {
    const orders = this.apiService.orders() || [];
    return orders.filter(
      (o) =>
        o.status === 'PENDING_DECANT' ||
        o.status === 'DECANTING' ||
        (o.status as string) === 'PENDING'
    ).length;
  });

  readonly flaconAlertCount = computed<number>(() => {
    const products = this.apiService.products() || [];
    let count = 0;
    for (const p of products) {
      if (p.isActive === false) continue;
      if ((p.variants || []).some((v) => (typeof v.stock === 'number' ? v.stock : 20) <= 15)) {
        count++;
      }
    }
    return count;
  });

  readonly isDarkMode = signal<boolean>(false);

  readonly adminUser = computed<string>(
    () => this.authService.currentUser()?.name ?? 'Quản trị viên'
  );
  readonly adminEmail = computed<string>(
    () => this.authService.currentUser()?.email ?? 'admin@authentic.vn'
  );
  readonly adminRole = computed<string>(
    () => this.authService.currentUser()?.tierLabel ?? 'Quản lý Hệ thống'
  );

  onLogout(): void {
    this.authService.logout();
    this.authService.showToast('Đã đăng xuất phiên làm việc Quản trị viên.', 'info');
    this.router.navigateByUrl('/admin/login');
  }

  toggleDarkMode(): void {
    this.isDarkMode.update((v) => !v);
  }
}
