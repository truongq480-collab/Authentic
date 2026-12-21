/**
 * @file profile-sidebar.component.ts
 * @description Component thanh điều hướng bên trái cho khu vực Thượng Khách (Salon Privé Profile).
 * Hiển thị thẻ VIP, % thăng hạng Platinum, menu 6 mục chức năng và thẻ kết nối Cố vấn Sommelier.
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

  /** Trạng thái đang tải ảnh đại diện lên máy chủ */
  readonly isUploadingAvatar = input<boolean>(false);

  /** Sự kiện khi người dùng chuyển tab */
  readonly tabChange = output<ProfileTab>();

  /** Sự kiện đăng xuất */
  readonly logout = output<void>();

  /** Sự kiện khi khách hàng chọn ảnh đại diện mới (Base64 data URL) */
  readonly avatarChange = output<string>();

  /** Sự kiện thông báo lỗi kiểm tra tệp ảnh đại diện */
  readonly avatarError = output<string>();

  selectTab(tab: ProfileTab): void {
    this.tabChange.emit(tab);
  }

  onLogout(): void {
    this.logout.emit();
  }

  onAvatarFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const maxSizeBytes = 2 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
      this.avatarError.emit('Chỉ hỗ trợ ảnh đại diện định dạng JPG, PNG hoặc WebP.');
      inputEl.value = '';
      return;
    }

    if (file.size > maxSizeBytes) {
      this.avatarError.emit('Ảnh đại diện vượt quá dung lượng tối đa 2MB.');
      inputEl.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.avatarChange.emit(reader.result);
      }
    };
    reader.onerror = () => {
      this.avatarError.emit('Không thể đọc tệp ảnh. Vui lòng thử ảnh khác.');
    };
    reader.readAsDataURL(file);
    inputEl.value = '';
  }
}
