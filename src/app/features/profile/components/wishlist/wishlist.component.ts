/**
 * @file wishlist.component.ts
 * @description Component hiển thị và quản lý Danh Sách Yêu Thích (Wishlist) của Thượng Khách.
 */

import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WishlistItem } from '../../profile.types';
import { CurrencyVndPipe } from '../../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-profile-wishlist',
  imports: [CommonModule, CurrencyVndPipe],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistComponent {
  readonly items = input<WishlistItem[]>([]);

  readonly removeItem = output<string>();
  readonly addToCart = output<WishlistItem>();

  onRemove(id: string): void {
    this.removeItem.emit(id);
  }

  onAddToCart(item: WishlistItem): void {
    this.addToCart.emit(item);
  }
}
