/**
 * @file settings.component.ts
 * @description Cài Đặt Hệ Thống & Tham Số Phòng Lab (Admin System Settings).
 */

import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-settings',
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsComponent {
  readonly toastMessage = signal<string | null>(null);

  // Settings state
  readonly salonName = signal<string>("L'Élixir Haute Parfumerie");
  readonly hotline = signal<string>('1800 6828');
  readonly contactEmail = signal<string>('concierge@lelixirparfum.vn');

  readonly targetLabTemp = signal<number>(21.5);
  readonly maxTempTolerance = signal<number>(23.0);
  readonly minTempTolerance = signal<number>(19.5);
  readonly positivePressureMbar = signal<number>(25);

  readonly autoSealWaxStamp = signal<boolean>(true);
  readonly refrigeratedCourierOnly = signal<boolean>(true);

  saveSettings(): void {
    this.toastMessage.set('Đã lưu cấu hình hệ thống & thông số phòng Lab thành công!');
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
