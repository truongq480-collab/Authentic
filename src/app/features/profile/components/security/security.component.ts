/**
 * @file security.component.ts
 * @description Component quản lý Cài Đặt Bảo Mật, Mật Khẩu, Xác Thực 2 Lớp (2FA) và Thiết Bị Đăng Nhập.
 */

import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActiveDevice } from '../../models/profile.model';

@Component({
  selector: 'app-profile-security',
  imports: [CommonModule],
  templateUrl: './security.component.html',
  styleUrl: './security.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecurityComponent {
  readonly twoFactorEnabled = input<boolean>(true);
  readonly devices = input<ActiveDevice[]>([]);

  readonly requestPasswordChange = output<void>();
  readonly toggleTwoFactor = output<void>();
  readonly logoutOtherDevices = output<void>();

  onRequestPasswordChange(): void {
    this.requestPasswordChange.emit();
  }

  onToggleTwoFactor(): void {
    this.toggleTwoFactor.emit();
  }

  onLogoutOtherDevices(): void {
    this.logoutOtherDevices.emit();
  }
}
