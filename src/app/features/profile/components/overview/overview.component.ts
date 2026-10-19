/**
 * @file overview.component.ts
 * @description Component Tổng Quan Tài Khoản Thượng Khách (Salon Privé Overview).
 * Hiển thị các chỉ số nhanh, đơn hàng đang hoạt động, hồ sơ cá nhân, bản đồ khứu giác Olfactory DNA.
 */

import { Component, ChangeDetectionStrategy, input, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { UserProfile } from '../../../../core/services/auth.service';
import { Order } from '../../../../core/models/order.model';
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
  readonly requestTasting = output<void>();
  readonly copyCode = output<{ code: string; label: string }>();

  /** Phân tích Olfactory DNA */
  readonly olfactoryDna = {
    dominant: 'Woody',
    breakdown: [
      { name: 'Gỗ Quý (Woody & Cedar)', percent: 45, colorClass: 'profile-dna__color--woody' },
      { name: 'Hổ Phách & Vani (Amber)', percent: 30, colorClass: 'profile-dna__color--amber' },
      { name: 'Hoa Trắng (White Floral)', percent: 25, colorClass: 'profile-dna__color--floral' },
    ],
    recommendedPerfume: {
      brand: 'Roja Parfums London',
      name: 'Elysium Parfum Cologne',
      description:
        'Hòa quyện hoàn hảo giữa nốt bưởi chùm sảng khoái và tầng gỗ tuyết tùng trầm ấm - chuẩn 98% gu thưởng hương của bạn.',
      privilege: 'Tặng kèm mẫu thử 2ml',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDGsNm5qUusmPctBWNpoYmkQDWQNWhwdWJERAz4QPfpbYD_9Lo4u4PC1NcorwZy6K7xXE6rKyWfULmRTDqDoJBxtNTF26YltbX4i845H9t-FIWbDH2X_kNINFoRVDnlk_WywNK-ScEPwe76FhwRsxfvUopQP_O05afxG5r0kbRPl5bEGGNJ4G0BoEHqP302b2GmOXH_43dcPxHDhPHbShMQDDefopaCx7cMAXCXG4fkGsI71NYAQMsGeg',
    },
  };

  getItemImage(productId: string): string {
    const prod = this.apiService.products().find((p) => p.id === productId);
    return (
      prod?.thumbnail ||
      prod?.images?.[0] ||
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB47a_WpPMSbAnE_6T4jARn9z_b7-IJ-L4SjhYWViJQJLbTdBad0T7Ed5UBQzM90EwSM5K9PxNL_hAXWfmLOX8j3dudDzV7Z0paQX_zslsOx1Emr7oqKLN2CnBfPlmpbulzvA6kAfyjmxItbxCVlYuCjjx7ehq93y9mwBNTAV9yFRSZFOeHkuoaBQfLqbLsK6P5B-bM3w0szWwN0riqQ0T6DNf4Ax7lDlVlK9AllxV8b7cSgXoi0Fhl-g'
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

  onRequestTasting(): void {
    this.requestTasting.emit();
  }

  onCopyCode(code: string, label: string): void {
    this.copyCode.emit({ code, label });
  }

  /**
   * Kiểm tra bước trong Stepper 5 bước đã hoàn tất hay chưa dựa theo trạng thái đơn hàng thực tế
   */
  isStepCompleted(stepNum: number): boolean {
    const status = this.activeOrder()?.status || 'SHIPPING';
    if (status === 'COMPLETED') return true;
    if (status === 'SHIPPING' || status === 'DECANTED_COMPLETED') return stepNum <= 2;
    if (status === 'DECANTING' || status === 'PENDING_DECANT') return stepNum <= 1;
    return stepNum <= 1;
  }

  /**
   * Kiểm tra bước trong Stepper 5 bước đang chạy (active) hay chưa
   */
  isStepActive(stepNum: number): boolean {
    const status = this.activeOrder()?.status || 'SHIPPING';
    if (status === 'COMPLETED') return false;
    if (status === 'SHIPPING' || status === 'DECANTED_COMPLETED') return stepNum === 3;
    if (status === 'DECANTING') return stepNum === 2;
    if (status === 'PENDING_DECANT') return stepNum === 2;
    return stepNum === 2;
  }
}
