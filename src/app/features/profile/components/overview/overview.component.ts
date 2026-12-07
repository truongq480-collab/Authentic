/**
 * @file overview.component.ts
 * @description Component Tổng Quan Tài Khoản Thượng Khách (Salon Privé Overview).
 * Hiển thị các chỉ số nhanh, đơn hàng đang hoạt động và hồ sơ cá nhân.
 */

import { Component, ChangeDetectionStrategy, input, output, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { UserProfile } from '../../../../core/services/auth.service';
import { Order, normalizeOrderStatus, isOrderFullyCompleted } from '../../../../core/models/order.model';
import { WishlistItem, ActiveDevice, ProfileTab } from '../../models/profile.model';
import { CurrencyVndPipe } from '../../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../../shared/pipes/perfume-volume.pipe';
import { ApiService } from '../../../../core/services/api.service';

@Component({
  selector: 'app-profile-overview',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, CurrencyVndPipe, PerfumeVolumePipe],
  templateUrl: './overview.component.html',
  styleUrl: './overview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverviewComponent {
  private readonly apiService = inject(ApiService);

  readonly currentUser = input<UserProfile | null>(null);
  readonly activeOrder = input<Order | null>(null);
  readonly userOrders = input<Order[]>([]);
  readonly wishlistItems = input<WishlistItem[]>([]);
  readonly devices = input<ActiveDevice[]>([]);
  readonly twoFactorEnabled = input<boolean>(true);
  readonly profileForm = input.required<FormGroup>();

  readonly setTab = output<ProfileTab>();
  readonly saveProfile = output<void>();
  readonly requestPasswordChange = output<void>();
  readonly toggleTwoFactor = output<void>();
  readonly logoutOtherDevices = output<void>();
  readonly removeFromWishlist = output<string>();
  readonly addToCartFromWishlist = output<WishlistItem>();
  readonly copyCode = output<{ code: string; label: string }>();

  getItemImage(productId: string): string {
    const prod = this.apiService.products().find((p) => p.id === productId);
    return (
      prod?.thumbnail ||
      prod?.images?.[0] ||
      '/images/localized/asset-b562bb8162.jpg'
    );
  }

  onSelectTab(tab: ProfileTab): void {
    this.setTab.emit(tab);
  }

  onSaveProfile(): void {
    this.saveProfile.emit();
  }

  onRequestPasswordChange(): void {
    this.requestPasswordChange.emit();
  }

  onToggleTwoFactor(): void {
    this.toggleTwoFactor.emit();
  }

  onLogoutOtherDevices(): void {
    this.logoutOtherDevices.emit();
  }

  onRemoveFromWishlist(id: string): void {
    this.removeFromWishlist.emit(id);
  }

  onAddToCart(item: WishlistItem): void {
    this.addToCartFromWishlist.emit(item);
  }

  onCopyCode(code: string, label: string): void {
    this.copyCode.emit({ code, label });
  }

  readonly normalizedActiveStatus = computed(() => {
    const order = this.activeOrder();
    return order ? normalizeOrderStatus(order.status) : null;
  });

  /** Chỉ tính là Hoàn tất khi đồng thời đã giao thành công (COMPLETED) VÀ đã nhận đủ tiền (PAID) */
  readonly isActiveOrderCompleted = computed<boolean>(() => isOrderFullyCompleted(this.activeOrder()));

  /**
   * Kiểm tra bước trong Stepper 5 bước đã hoàn tất hay chưa dựa theo trạng thái đơn hàng & thanh toán thực tế
   */
  isStepCompleted(stepNum: number): boolean {
    const status = this.normalizedActiveStatus();
    if (!status || status === 'CANCELLED') return false;
    if (this.isActiveOrderCompleted()) return true;
    if (status === 'COMPLETED') return stepNum <= 3; // Đã giao nhưng chưa nhận tiền -> Bước 4 đang chờ chốt tiền
    if (status === 'SHIPPING') return stepNum <= 2;
    if (status === 'CONFIRMED') return stepNum <= 1;
    return false;
  }

  /**
   * Kiểm tra bước trong Stepper 5 bước đang chạy (active) hay chưa
   */
  isStepActive(stepNum: number): boolean {
    const status = this.normalizedActiveStatus();
    if (!status || status === 'CANCELLED' || this.isActiveOrderCompleted()) return false;
    if (status === 'COMPLETED') return stepNum === 4;
    if (status === 'SHIPPING') return stepNum === 3;
    if (status === 'CONFIRMED') return stepNum === 2;
    return stepNum === 1;
  }
}
