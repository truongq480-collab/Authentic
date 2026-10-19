/**
 * @file profile-sidebar.component.ts
 * @description Component thanh điều hướng bên trái cho khu vực Thượng Khách (Salon Privé Profile).
 * Hiển thị thẻ VIP, % thăng hạng Platinum, menu 7 mục chức năng và thẻ kết nối Cố vấn Sommelier.
 */

import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../../../core/services/auth.service';
import { ProfileTab } from '../../models/profile.model';

@Component({
  selector: 'app-profile-sidebar',
  imports: [CommonModule],
  templateUrl: './profile-sidebar.component.html',
  styleUrl: './profile-sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileSidebarComponent {
  /** Thông tin người dùng hiện tại */
  readonly currentUser = input<UserProfile | null>(null);

  /** Tab đang kích hoạt */
  readonly activeTab = input<ProfileTab>('overview');

  /** Tiến độ % thăng hạng VIP Platinum */
  readonly tierProgressPercent = input<number>(0);

  /** Số điểm cần tích lũy thêm để thăng hạng */
  readonly pointsNeededForNextTier = input<number>(150);

  /** Số lượng mục yêu thích */
  readonly wishlistCount = input<number>(0);

  /** Sự kiện khi người dùng chuyển tab */
  readonly tabChange = output<ProfileTab>();

  /** Sự kiện đăng xuất */
  readonly logout = output<void>();

  selectTab(tab: ProfileTab): void {
    this.tabChange.emit(tab);
  }

  onLogout(): void {
    this.logout.emit();
  }
}
