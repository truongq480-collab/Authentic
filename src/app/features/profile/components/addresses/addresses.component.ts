/**
 * @file addresses.component.ts
 * @description Component quản lý Sổ Địa Chỉ Nhận Hàng của Thượng Khách.
 */

import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserProfile } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-profile-addresses',
  imports: [CommonModule],
  templateUrl: './addresses.component.html',
  styleUrl: './addresses.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressesComponent {
  readonly currentUser = input<UserProfile | null>(null);
  readonly editAddress = output<void>();

  onEdit(): void {
    this.editAddress.emit();
  }
}
