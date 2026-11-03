/**
 * @file settings.component.ts
 * @description Cài Đặt Hệ Thống & Cấu Hình Cước Vận Chuyển Lọ Chiết (Admin Settings & Shipping Matrix).
 * Quản lý danh tính số thương hiệu, chính sách logistics vi khí hậu, biểu phí ship và bảo mật S3 snapshot.
 */

import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

export type SettingsTab = 'store' | 'shipping' | 'payments' | 'sms' | 'security';

@Component({
  selector: 'app-admin-settings',
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsComponent {
  private readonly authService = inject(AuthService);

  // Quản lý Tab điều hướng
  readonly activeTab = signal<SettingsTab>('store');

  // Thông báo Toast
  readonly toastMessage = signal<string | null>(null);

  // Metadata hệ thống
  readonly configVersion = signal<string>('v4.8.2-PROD');
  readonly lastUpdated = signal<string>(
    `Vừa đồng bộ bởi ${this.authService.currentUser()?.name ?? 'Quản trị viên'}`
  );

  // 1. Cửa Hàng & Thương Hiệu
  readonly brandName = signal<string>("L'Élixir Haute Parfumerie");
  readonly taxCode = signal<string>('0317892341');
  readonly businessLicense = signal<string>(
    'GPKD số 0317892341 do Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh cấp ngày 14/04/2021'
  );
  readonly hotline = signal<string>('1900 8899');
  readonly email = signal<string>('concierge@elixirparfum.vn');
  readonly visitingHours = signal<string>('09:00 - 21:30 (Hàng ngày)');

  // Địa chỉ Boutique Salon
  readonly hcmAddress = signal<string>('72 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh');
  readonly hnAddress = signal<string>('15 Tràng Tiền, Quận Hoàn Kiếm, TP. Hà Nội');

  // Mạng xã hội Social Concierge
  readonly facebook = signal<string>('/elixir.parfum.vn');
  readonly instagram = signal<string>('@lelixir.official');
  readonly tiktok = signal<string>('@elixir.artisan');
  readonly youtube = signal<string>('@LElixirParfumerie');

  // 2. Cước Vận Chuyển & Logistics Lọ Chiết
  readonly freeshipThreshold = signal<string>('1.000.000');
  readonly standardShippingRate = signal<string>('30.000');
  readonly expressColdShippingRate = signal<string>('45.000');
  readonly shockproofPackaging = signal<boolean>(true);
  readonly gelIcePackExtrait = signal<boolean>(true);
  readonly viettelPostSync = signal<boolean>(true);
  readonly ghtkSync = signal<boolean>(true);

  // 3. Cổng Thanh Toán & Ngân Hàng
  readonly vietQrActive = signal<boolean>(true);
  readonly bankAccountNumber = signal<string>('0071001289999');
  readonly bankName = signal<string>('Vietcombank - Chi nhánh Bến Thành');
  readonly momoBusinessActive = signal<boolean>(true);
  readonly vnpayActive = signal<boolean>(true);
  readonly codActive = signal<boolean>(true);

  // 4. Thông Báo SMS / Zalo ZNS
  readonly znsOrderConfirmation = signal<boolean>(true);
  readonly znsDecantCompleted = signal<boolean>(true);
  readonly smsCourierOutForDelivery = signal<boolean>(true);

  // 5. Bảo Mật & Sao Lưu S3
  readonly autoSnapshotTime = signal<string>('Hàng ngày lúc 00:00 (GMT+7)');
  readonly backupBucket = signal<string>('ap-southeast-1.elixir-backup');
  readonly sslCertInfo = signal<string>('DigiCert Global Root G2 (Hết hạn 2026)');

  setTab(tab: SettingsTab): void {
    this.activeTab.set(tab);
  }

  saveAllChanges(): void {
    const admin = this.authService.currentUser()?.name ?? 'Bạn';
    this.lastUpdated.set(`Vừa xong bởi ${admin}`);
    this.showToast('Đã lưu toàn bộ cấu hình hệ thống & chính sách vận chuyển thành công!');
  }

  resetDefaults(): void {
    this.freeshipThreshold.set('1.000.000');
    this.standardShippingRate.set('30.000');
    this.expressColdShippingRate.set('45.000');
    this.shockproofPackaging.set(true);
    this.gelIcePackExtrait.set(true);
    this.showToast('Đã khôi phục cài đặt cước vận chuyển và thông số mặc định.');
  }

  triggerBackupDownload(): void {
    this.showToast('Đang kết xuất và tải bản Snapshot Database mã hóa AES-256 từ AWS S3...');
  }

  onLogoUploadClick(): void {
    this.showToast('Mở trình chọn biểu trưng thương hiệu (SVG, PNG trong suốt, tối đa 5MB).');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
