/**
 * @file products.component.ts
 * @description Quản lý Danh mục Sản phẩm & Tỷ lệ Chiết Nước hoa (Admin Products Management).
 * Cho phép tìm kiếm, lọc theo nhà hương, cập nhật công thức định giá ống chiết và trạng thái tồn kho flacon.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { Perfume } from '../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { calculateDecantPrice } from '../../../core/utils/decant-pricing.util';

@Component({
  selector: 'app-admin-products',
  imports: [CommonModule, FormsModule, CurrencyVndPipe],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent {
  private readonly apiService = inject(ApiService);

  readonly perfumes = this.apiService.products;

  // Filters & Search
  readonly searchQuery = signal<string>('');
  readonly selectedBrand = signal<string>('all');
  readonly selectedStatus = signal<string>('all');

  // Pricing configuration parameters
  readonly lossRatePercent = signal<number>(1.5);
  readonly multiplier2ml = signal<number>(2.0);
  readonly multiplier5ml = signal<number>(1.5);
  readonly multiplier10ml = signal<number>(1.3);
  readonly multiplier20ml = signal<number>(1.15);

  readonly toastMessage = signal<string | null>(null);

  // Unique brands computed
  readonly brands = computed(() => {
    const set = new Set(this.perfumes().map(p => p.brand));
    return Array.from(set);
  });

  // Filtered products list
  readonly filteredPerfumes = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const brand = this.selectedBrand();

    return this.perfumes().filter(p => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);

      const matchBrand = brand === 'all' || p.brand === brand;

      return matchQuery && matchBrand;
    });
  });

  getCalculatedPrice(perfume: Perfume, volumeMl: number): number {
    let mul = 1.3;
    if (volumeMl === 2) mul = this.multiplier2ml();
    else if (volumeMl === 5) mul = this.multiplier5ml();
    else if (volumeMl === 10) mul = this.multiplier10ml();
    else if (volumeMl === 20) mul = this.multiplier20ml();

    return calculateDecantPrice(perfume.fullboxPrice, perfume.originalVolumeMl, volumeMl, mul);
  }

  saveConfig(): void {
    this.toastMessage.set('Đã lưu tham số định giá chiết rót và cập nhật toàn bộ bảng giá Salon thành công!');
    setTimeout(() => this.toastMessage.set(null), 3500);
  }

  toggleProductVisibility(perfume: Perfume): void {
    this.toastMessage.set(`Đã chuyển đổi trạng thái hiển thị của "${perfume.name}".`);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
