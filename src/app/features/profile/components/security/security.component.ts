/**
 * @file security.component.ts
 * @description Component quản lý Cài Đặt Bảo Mật, Mật Khẩu và Thiết Bị Đăng Nhập.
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
  readonly devices = input<ActiveDevice[]>([]);

  readonly requestPasswordChange = output<void>();
  readonly logoutOtherDevices = output<void>();

  onRequestPasswordChange(): void {
    this.requestPasswordChange.emit();
  }

  onLogoutOtherDevices(): void {
    this.logoutOtherDevices.emit();
  }
}
