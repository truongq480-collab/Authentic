// [FLOW-07] Quản lý Sản phẩm & Giá chiết — Trang Quản trị Sản phẩm (/admin/products): thêm/sửa/ẩn hiện
/**
 * @file products.component.ts
 * @description Quản lý Danh mục Sản Phẩm & Biến Thể Dung Tích (Admin Products & Volume Variants).
 * Tuân thủ 100% Sơ đồ ERD 19 bảng & lưu trực tiếp vào MongoDB qua REST API /api/v1/perfumes.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product } from '../../../core/models/product.model';
import { ApiService } from '../../../core/services/api.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import {
  AdminProductItem,
  AdminProductTab,
  AdminProductVariant,
  mapProductToAdminItem,
} from './models/admin-product.model';
import { ProductEditorDrawerComponent } from './components/product-editor-drawer/product-editor-drawer.component';

export type { AdminProductItem, AdminProductTab, AdminProductVariant };

@Component({
  selector: 'app-admin-products',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PaginationComponent, ProductEditorDrawerComponent],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Danh sách sản phẩm nạp từ MongoDB REST API (/api/v1/perfumes?includeInactive=true) */
  readonly products = signal<AdminProductItem[]>([]);

  /** Tab quản trị hiện tại: Nước hoa | Bộ Quà Tặng Discovery | Phụ Kiện San Chiết */
  readonly activeTab = signal<AdminProductTab>('perfumes');

  /** Bộ lọc tìm kiếm chuẩn ERD */
  readonly searchQuery = signal<string>('');
  readonly brandFilter = signal<string>('');
  readonly concentrationFilter = signal<string>('');
  readonly stockStatusFilter = signal<'all' | 'active' | 'low' | 'out' | 'hidden'>('all');

  /** Trạng thái sắp xếp trực tiếp trên 3 cột tiêu đề cốt lõi (Tên, Tồn kho, Giá bán) */
  readonly sortColumn = signal<'name' | 'stock' | 'price' | null>(null);
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  /** Thông báo phản hồi Toast */
  readonly toastMessage = signal<string | null>(null);

  /** Phân trang */
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  /** Trạng thái Modal Chỉnh Sửa Sản Phẩm dùng chung */
  readonly isDrawerOpen = signal<boolean>(false);
  readonly drawerMode = signal<'new' | 'edit'>('new');
  readonly editingProductItem = signal<AdminProductItem | null>(null);

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const q = (params.get('q') || '').trim();
        if (q) {
          this.searchQuery.set(q);
          this.currentPage.set(1);
        }
      });

    const current = this.apiService.products();
    if (current && current.length > 0) {
      this.products.set(current.map((p) => mapProductToAdminItem(p)));
    }

    this.apiService
      .fetchProducts({ includeInactive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods) {
          this.products.set(prods.map((p) => mapProductToAdminItem(p)));
        }
      });
  }

  /** Phân tách 3 nhóm hàng theo ERD `categoryId` */
  readonly perfumeItems = computed<AdminProductItem[]>(() =>
    this.products().filter((p) => p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY')
  );

  readonly coffretItems = computed<AdminProductItem[]>(() =>
    this.products().filter((p) => p.categoryId === 'CAT-COFFRET')
  );

  readonly accessoryItems = computed<AdminProductItem[]>(() =>
    this.products().filter((p) => p.categoryId === 'CAT-ACCESSORY')
  );

  readonly activeTabItems = computed<AdminProductItem[]>(() => {
    const tab = this.activeTab();
    if (tab === 'coffret') return this.coffretItems();
    if (tab === 'accessories') return this.accessoryItems();
    return this.perfumeItems();
  });

  readonly activeTabLowStockCount = computed(() =>
    this.activeTabItems().filter((p) => p.stockStatus === 'low').length
  );

  readonly activeTabOutOfStockCount = computed(() =>
    this.activeTabItems().filter((p) => p.stockStatus === 'out').length
  );

  readonly activeTabVariantsCount = computed(() =>
    this.activeTabItems().reduce((sum, p) => sum + p.variants.length, 0)
  );

  readonly filteredVariantsCount = computed(() =>
    this.filteredProducts().reduce((sum, p) => sum + p.variants.length, 0)
  );

  /** Danh sách thương hiệu thực tế từ nhóm nước hoa để lọc (ERD Bảng 2.1 brands) */
  readonly availableBrands = computed<string[]>(() => {
    const set = new Set<string>();
    for (const p of this.perfumeItems()) {
      if (p.brand) set.add(p.brand);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  private clearSearchQueryParam(): void {
    if (this.route.snapshot.queryParamMap.has('q')) {
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { q: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  setActiveTab(tab: AdminProductTab): void {
    if (this.activeTab() === tab) return;
    this.activeTab.set(tab);
    this.searchQuery.set('');
    this.brandFilter.set('');
    this.concentrationFilter.set('');
    this.stockStatusFilter.set('all');
    this.sortColumn.set(null);
    this.currentPage.set(1);
    this.clearSearchQueryParam();
  }

  // --- 4 CHỈ SỐ KPI THỰC TẾ THEO TAB ĐANG CHỌN (ERD Bảng 2.3 product & 2.5 volume) ---
  readonly totalProductsCount = computed(() => this.activeTabItems().length);
  readonly activeProductsCount = computed(() => this.activeTabItems().filter((p) => p.isActive).length);
  readonly uniqueBrandsCount = computed(() => {
    const set = new Set<string>();
    for (const p of this.activeTabItems()) {
      if (p.brand) set.add(p.brand);
    }
    return set.size;
  });

  readonly totalVariantsCount = computed(() =>
    this.activeTabItems().reduce((sum, p) => sum + p.variants.length, 0)
  );

  readonly totalVariantStock = computed(() =>
    this.activeTabItems().reduce((sum, p) => sum + p.totalStock, 0)
  );

  readonly lowStockVariantsCount = computed(() =>
    this.activeTabItems()
      .filter((p) => p.isActive)
      .reduce((sum, p) => sum + p.lowStockVariantsCount, 0)
  );

  readonly lowStockProductsCount = computed(() =>
    this.activeTabItems().filter((p) => p.stockStatus === 'low' || p.stockStatus === 'out').length
  );

  readonly hotProductsCount = computed(() =>
    this.activeTabItems().filter((p) => p.isHot && p.isActive).length
  );

  /** Danh sách sản phẩm sau khi lọc & sắp xếp theo Tab hiện tại */
  readonly filteredProducts = computed<AdminProductItem[]>(() => {
    const tab = this.activeTab();
    const q = this.searchQuery().toLowerCase().trim();
    const brand = tab === 'perfumes' ? this.brandFilter() : '';
    const conc = tab === 'perfumes' ? this.concentrationFilter() : '';
    const status = this.stockStatusFilter();
    const col = this.sortColumn();
    const dir = this.sortDirection();

    const filtered = this.activeTabItems().filter((p) => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q) || v.name.toLowerCase().includes(q));

      const matchBrand = !brand || p.brand === brand;
      const matchConc = !conc || p.concentrationKey === conc;
      const matchStatus =
        status === 'all' ||
        (status === 'active' && p.isActive && p.stockStatus !== 'out') ||
        (status === 'low' && p.stockStatus === 'low') ||
        (status === 'out' && p.stockStatus === 'out') ||
        (status === 'hidden' && !p.isActive);

      return matchQuery && matchBrand && matchConc && matchStatus;
    });

    if (!col) return filtered;

    const factor = dir === 'asc' ? 1 : -1;
    const getMinPrice = (item: AdminProductItem): number => {
      if (!item.variants.length) return 0;
      return Math.min(...item.variants.map((v) => v.price));
    };

    return [...filtered].sort((a, b) => {
      let diff = 0;
      switch (col) {
        case 'name':
          diff = a.name.localeCompare(b.name, 'vi');
          break;
        case 'stock':
          diff = a.totalStock - b.totalStock || a.lowStockVariantsCount - b.lowStockVariantsCount;
          break;
        case 'price':
          diff = getMinPrice(a) - getMinPrice(b);
          break;
      }
      return diff * factor;
    });
  });

  /** Chuyển đổi sắp xếp cột: tăng dần (asc) -> giảm dần (desc) -> mặc định (null) */
  toggleSort(column: 'name' | 'stock' | 'price'): void {
    if (this.sortColumn() !== column) {
      this.sortColumn.set(column);
      this.sortDirection.set('asc');
    } else if (this.sortDirection() === 'asc') {
      this.sortDirection.set('desc');
    } else {
      this.sortColumn.set(null);
      this.sortDirection.set('asc');
    }
    this.currentPage.set(1);
  }

  getAriaSort(column: 'name' | 'stock' | 'price'): 'ascending' | 'descending' | 'none' {
    if (this.sortColumn() !== column) return 'none';
    return this.sortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  /** Danh sách cắt theo trang hiện tại */
  readonly pagedProducts = computed<AdminProductItem[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredProducts().slice(start, start + this.pageSize());
  });

  readonly pageStartIndex = computed(() => {
    if (this.filteredProducts().length === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  readonly pageEndIndex = computed(() => {
    return Math.min(this.currentPage() * this.pageSize(), this.filteredProducts().length);
  });

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.brandFilter.set('');
    this.concentrationFilter.set('');
    this.stockStatusFilter.set('all');
    this.currentPage.set(1);
  }

  openProductDrawer(mode: 'new' | 'edit', item?: AdminProductItem): void {
    this.drawerMode.set(mode);
    this.editingProductItem.set(mode === 'edit' && item ? item : null);
    this.isDrawerOpen.set(true);
  }

  closeProductDrawer(): void {
    this.isDrawerOpen.set(false);
    this.editingProductItem.set(null);
  }

  onProductSavedFromDrawer(event: { mode: 'new' | 'edit'; product: Product }): void {
    const mapped = mapProductToAdminItem(event.product);
    if (event.mode === 'edit') {
      this.products.update((list) => list.map((p) => (p.id === mapped.id ? mapped : p)));
    } else {
      this.products.update((list) => [mapped, ...list]);
      this.currentPage.set(1);
    }
  }

  /** Bật / Tắt hiển thị sản phẩm và lưu trực tiếp `isActive` xuống MongoDB */
  toggleProductVisibility(item: AdminProductItem): void {
    const nextActive = !item.isActive;
    this.apiService
      .updatePerfumeApi(item.id, { isActive: nextActive })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          const mapped = mapProductToAdminItem(updated);
          this.products.update((list) => list.map((p) => (p.id === item.id ? mapped : p)));
          this.showToast(
            nextActive
              ? `Đã bật hiển thị "${item.name}" và lưu vào hệ thống.`
              : `Đã tạm ẩn "${item.name}" và lưu vào hệ thống.`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái trên máy chủ.');
        }
      });
  }

  /** Xuất danh sách sản phẩm & biến thể dung tích ra tệp CSV chuẩn UTF-8 */
  exportProductsCsv(): void {
    const rows = [
      ['SKU', 'Tên sản phẩm', 'Thương hiệu', 'Nồng độ', 'Giới tính', 'Số biến thể', 'Tổng tồn kho', 'Trạng thái'],
      ...this.filteredProducts().map((p) => [
        p.sku,
        p.name,
        p.brand,
        p.concentration,
        p.genderLabel,
        String(p.variants.length),
        String(p.totalStock),
        p.isActive ? 'Đang bán' : 'Tạm ẩn',
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `authentic-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Đã xuất tệp CSV gồm ${this.filteredProducts().length} sản phẩm!`);
  }

  showToast(message: string): void {
    this.toastMessage.set(message);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
