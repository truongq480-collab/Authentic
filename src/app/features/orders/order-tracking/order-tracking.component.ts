/**
 * @file order-tracking.component.ts
 * @description Trình điều khiển Trang Tra Cứu Đơn Hàng & Vận Đơn Bưu Chính Độc Lập
 * Cho phép khách hàng hoặc bưu tá tra cứu theo Mã Đơn (ORD-...) hoặc Mã Vận Đơn (GRAB-..., GHN-...)
 */

import { Component, ChangeDetectionStrategy, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { Order } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';

@Component({
  selector: 'app-order-tracking',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './order-tracking.component.html',
  styleUrl: './order-tracking.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderTrackingComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly searchQuery = signal<string>('');
  readonly currentOrder = signal<Order | null>(null);
  readonly isSearched = signal<boolean>(false);
  readonly isSearching = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);
  readonly printDate = signal<string>(
    new Date().toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  ngOnInit(): void {
    const idParam =
      this.route.snapshot.paramMap.get('id') ||
      this.route.snapshot.queryParamMap.get('id') ||
      this.route.snapshot.queryParamMap.get('q');
    if (idParam) {
      this.searchQuery.set(idParam.trim());
      this.searchOrder();
    } else {
      // Nếu không có ID trên URL, thử lấy đơn hàng gần nhất trong hệ thống để demo trải nghiệm
      const orders = this.apiService.orders();
      if (orders.length > 0) {
        this.searchQuery.set(orders[0].id);
        this.currentOrder.set(orders[0]);
        this.isSearched.set(true);
      }
    }
  }

  /**
   * Thực hiện tra cứu đơn hàng realtime từ MongoDB theo orderCode, id hoặc trackingNumber (Bảng 3.3 ERD)
   */
  searchOrder(): void {
    const q = this.searchQuery().trim();
    if (!q) {
      this.showToast('Vui lòng nhập Mã Đơn Hàng hoặc Mã Vận Đơn!');
      return;
    }

    this.isSearching.set(true);
    this.apiService.trackOrder(q).subscribe({
      next: (order) => {
        this.isSearching.set(false);
        this.currentOrder.set(order ?? null);
        this.isSearched.set(true);

        if (order) {
          this.showToast(`Đã tìm thấy thông tin đơn hàng #${order.orderCode || order.id}`);
        } else {
          this.showToast('Không tìm thấy đơn hàng tương ứng. Vui lòng kiểm tra lại mã.');
        }
      },
      error: () => {
        this.isSearching.set(false);
        this.currentOrder.set(null);
        this.isSearched.set(true);
        this.showToast('Không tìm thấy đơn hàng tương ứng. Vui lòng kiểm tra lại mã.');
      },
    });
  }

  /**
   * Sao chép mã vận đơn bưu chính
   */
  copyWaybillCode(code: string): void {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(code)
        .then(() => {
          this.showToast(`Đã sao chép mã vận đơn: ${code}`);
        })
        .catch(() => {
          this.fallbackCopy(code);
        });
    } else {
      this.fallbackCopy(code);
    }
  }

  private fallbackCopy(code: string): void {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.showToast(`Đã sao chép mã vận đơn: ${code}`);
    } catch {
      this.showToast(`Mã vận đơn: ${code}`);
    }
  }


  /**
   * Hiển thị toast phản hồi
   */
  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
