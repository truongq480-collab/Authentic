/**
 * @file wishlist.component.ts
 * @description Component hiển thị và điều hướng Danh Sách Mùi Hương Yêu Thích (Olfactory Archive Wishlist)
 * dành riêng cho Thượng Khách VIP tại L'Élixir Haute Parfumerie.
 *
 * Tính năng chính:
 * - Bộ sưu tập các tuyệt tác Extrait de Parfum & Niche đang lưu giữ.
 * - Lọc đa chiều theo Dung tích (Tất cả, Chiết 2ml Discovery, Chiết 10ml Decant, Fullbox Flacon).
 * - Lọc theo Trạng thái kho (Tất cả, Sẵn sàng chiết ngay, Đang ủ hương tại Lab).
 * - Lọc theo Nốt hương chủ đạo Sensory Filter (Gỗ quý & Khói, Hổ phách & Vani, Rượu Liqueur/Cognac, Hoa trắng & Xạ hương).
 * - Thêm từng chai chiết 10ml vào giỏ hoặc thêm tất cả với 1 chạm.
 * - Gợi ý AI Olfactory Sommelier cá nhân hóa (BDK Gris Charnel 2ml).
 * - Bộ 3 cam kết chuẩn ISO: Chiết khép kín, 100% Authentic, Hộp lót nhung chống sốc nhiệt.
 */

import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  WishlistItem,
  VolumeFilterKey,
  StockStatusKey,
  ScentGroupKey,
} from '../../models/profile.model';
import { CurrencyVndPipe } from '../../../../shared/pipes/currency-vnd.pipe';

@Component({
  selector: 'app-profile-wishlist',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistComponent {
  /** Danh sách sản phẩm trong Wishlist được truyền từ Profile */
  readonly items = input<WishlistItem[]>([]);

  /** Bộ lọc dung tích sản phẩm */
  readonly selectedVolume = signal<VolumeFilterKey>('all');

  /** Bộ lọc trạng thái chiết rót tại Lab */
  readonly selectedStatus = signal<StockStatusKey>('all');

  /** Bộ lọc nốt hương cảm quan chủ đạo */
  readonly selectedScentGroup = signal<ScentGroupKey>('all');

  /** Sự kiện gỡ sản phẩm khỏi Wishlist */
  readonly removeItem = output<string>();

  /** Sự kiện thêm một sản phẩm vào giỏ hàng */
  readonly addToCart = output<WishlistItem>();

  /** Sự kiện thêm toàn bộ danh sách vào giỏ hàng */
  readonly addAllToCart = output<WishlistItem[]>();

  /** Sự kiện thêm mẫu thử gợi ý từ AI Sommelier */
  readonly addRecommendation = output<void>();

  /** Sự kiện chia sẻ danh sách yêu thích */
  readonly shareList = output<void>();

  /**
   * Danh sách sản phẩm sau khi áp dụng các bộ lọc động
   */
  readonly filteredItems = computed<WishlistItem[]>(() => {
    const list = this.items();
    const volume = this.selectedVolume();
    const status = this.selectedStatus();
    const scent = this.selectedScentGroup();

    return list.filter((item) => {
      // 1. Lọc theo dung tích (Strict type checking, loại bỏ hoàn toàn 'any')
      if (volume !== 'all') {
        const hasVolume = item.volumeTypes?.includes(volume as Exclude<VolumeFilterKey, 'all'>);
        if (!hasVolume) return false;
      }

      // 2. Lọc theo trạng thái kho Lab
      if (status !== 'all' && item.stockStatus !== status) {
        return false;
      }

      // 3. Lọc theo nhóm nốt hương chủ đạo
      if (scent !== 'all' && item.scentGroup !== scent) {
        return false;
      }

      return true;
    });
  });

  /**
   * Cập nhật bộ lọc dung tích
   */
  setVolumeFilter(vol: VolumeFilterKey): void {
    this.selectedVolume.set(vol);
  }

  /**
   * Cập nhật bộ lọc trạng thái kho
   */
  setStatusFilter(status: StockStatusKey): void {
    this.selectedStatus.set(status);
  }

  /**
   * Cập nhật bộ lọc nhóm hương
   */
  setScentGroupFilter(group: ScentGroupKey): void {
    // Nếu đang chọn cùng một nhóm thì toggle về 'all'
    if (this.selectedScentGroup() === group) {
      this.selectedScentGroup.set('all');
    } else {
      this.selectedScentGroup.set(group);
    }
  }

  /**
   * Đặt lại tất cả các bộ lọc về mặc định
   */
  resetFilters(): void {
    this.selectedVolume.set('all');
    this.selectedStatus.set('all');
    this.selectedScentGroup.set('all');
  }

  /**
   * Xóa một kiệt tác khỏi danh sách
   */
  onRemove(id: string): void {
    this.removeItem.emit(id);
  }

  /**
   * Thêm ống chiết 10ml vào giỏ hàng
   */
  onAddToCart(item: WishlistItem): void {
    this.addToCart.emit(item);
  }

  /**
   * Thêm toàn bộ các sản phẩm đang hiển thị vào giỏ hàng
   */
  onAddAllToCart(): void {
    const current = this.filteredItems();
    if (current.length > 0) {
      this.addAllToCart.emit(current);
    }
  }

  /**
   * Thêm mẫu thử 2ml của BDK Gris Charnel
   */
  onAddRecommendation(): void {
    this.addRecommendation.emit();
  }

  /**
   * Chia sẻ danh sách yêu thích
   */
  onShare(): void {
    this.shareList.emit();
  }
}
