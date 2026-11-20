/**
 * @file products.component.ts
 * @description Quản lý Danh mục Sản Phẩm & Biến Thể Dung Tích (Admin Products & Volume Variants).
 * Tuân thủ 100% Sơ đồ ERD 17 bảng:
 * - Bảng 2.1 `brands`: Thương hiệu
 * - Bảng 2.3 `product`: Thông tin chung sản phẩm (name, gender, concentration, description, is_hot, is_active)
 * - Bảng 2.4 `product_image`: Hình ảnh sản phẩm
 * - Bảng 2.5 `volume`: Biến thể dung tích (volume_ml, price, sale_price, stock, sku, is_active)
 * - Bảng 2.7 `product_fragrance`: Phân tầng hương (TOP, HEART, BASE)
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product } from '../../../core/models/product.model';
import { ApiService } from '../../../core/services/api.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

/**
 * Biến thể dung tích theo chuẩn Bảng 2.5 `volume`
 */
export interface AdminProductVariant {
  id?: string;
  sku: string;
  name: string;
  volumeMl: number;
  price: number;
  /** Giá khuyến mãi do Admin cấu hình (ERD Bảng 2.5: volume.sale_price). null = không khuyến mãi */
  salePrice?: number | null;
  stock: number;
  isActive: boolean;
}

/**
 * Hồ sơ sản phẩm nước hoa chuẩn Bảng 2.3 `product` & quan hệ `volume`, `product_image`, `product_fragrance`
 */
export interface AdminProductItem {
  id: string;
  sku: string;
  name: string;
  brand: string;
  concentration: string;
  concentrationKey: 'extrait' | 'edp' | 'edt' | 'cologne';
  gender: 'MALE' | 'FEMALE' | 'UNISEX';
  genderLabel: string;
  description: string;
  image: string;
  images: string[];
  isHot: boolean;
  isActive: boolean;
  stockStatus: 'active' | 'low' | 'hidden';
  totalStock: number;
  lowStockVariantsCount: number;
  onSaleVariantsCount: number;
  variants: AdminProductVariant[];
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
}

const LOW_STOCK_THRESHOLD = 15;

@Component({
  selector: 'app-admin-products',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PaginationComponent],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  /** Danh sách sản phẩm nước hoa nạp từ MongoDB REST API (/api/v1/perfumes) */
  readonly products = signal<AdminProductItem[]>([]);

  /** Bộ lọc tìm kiếm chuẩn ERD */
  readonly searchQuery = signal<string>('');
  readonly brandFilter = signal<string>('');
  readonly concentrationFilter = signal<string>('');
  readonly stockStatusFilter = signal<'all' | 'active' | 'low' | 'hidden'>('all');

  /** Trạng thái sắp xếp trực tiếp trên tiêu đề cột bảng */
  readonly sortColumn = signal<'name' | 'concentration' | 'stock' | 'price' | 'status' | null>(null);
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  /** Thông báo phản hồi Toast */
  readonly toastMessage = signal<string | null>(null);

  /** Phân trang */
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  ngOnInit(): void {
    const current = this.apiService.products();
    if (current && current.length > 0) {
      this.products.set(current.map((p) => this.mapProductToAdminItem(p)));
    }

    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods && prods.length > 0) {
          this.products.set(prods.map((p) => this.mapProductToAdminItem(p)));
        }
      });
  }

  private mapProductToAdminItem(p: Product): AdminProductItem {
    const concLower = (p.concentration || '').toLowerCase();
    const concKey: 'extrait' | 'edp' | 'edt' | 'cologne' = concLower.includes('extrait')
      ? 'extrait'
      : concLower.includes('cologne')
        ? 'cologne'
        : concLower.includes('toilette') || concLower === 'edt'
          ? 'edt'
          : 'edp';

    const rawGender = (p.gender || 'Unisex').toLowerCase();
    const gender: 'MALE' | 'FEMALE' | 'UNISEX' =
      rawGender === 'men' || rawGender === 'male' || rawGender === 'nam'
        ? 'MALE'
        : rawGender === 'women' || rawGender === 'female' || rawGender === 'nữ'
          ? 'FEMALE'
          : 'UNISEX';
    const genderLabel = gender === 'MALE' ? 'Nam' : gender === 'FEMALE' ? 'Nữ' : 'Unisex';

    const variants: AdminProductVariant[] = (p.variants || []).map((v) => {
      const stock = typeof v.stock === 'number' ? v.stock : 20;
      return {
        id: v.id,
        sku: v.sku || v.barcode || `${p.id.slice(-6).toUpperCase()}-${v.volumeMl}ML`,
        name: v.label || `${v.volumeMl}ml`,
        volumeMl: v.volumeMl,
        price: v.price,
        salePrice: v.salePrice ?? null,
        stock,
        isActive: v.isAvailable !== false && stock > 0,
      };
    });

    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
    const lowStockVariantsCount = variants.filter((v) => v.stock <= LOW_STOCK_THRESHOLD).length;
    const onSaleVariantsCount = variants.filter(
      (v) => typeof v.salePrice === 'number' && v.salePrice > 0 && v.salePrice < v.price
    ).length;

    const isActive = p.isActive !== false;
    const stockStatus: 'active' | 'low' | 'hidden' = !isActive
      ? 'hidden'
      : lowStockVariantsCount > 0 || totalStock === 0
        ? 'low'
        : 'active';

    const images =
      p.images && p.images.length > 0
        ? p.images
        : p.thumbnail
          ? [p.thumbnail]
          : ['assets/images/default-perfume.jpg'];

    return {
      id: p.id,
      sku: variants[0]?.sku || `AUT-${p.id.slice(-6).toUpperCase()}`,
      name: p.name,
      brand: p.brand,
      concentration: p.concentration || 'EDP',
      concentrationKey: concKey,
      gender,
      genderLabel,
      description: p.description || '',
      image: images[0],
      images,
      isHot: Boolean(p.isFeatured),
      isActive,
      stockStatus,
      totalStock,
      lowStockVariantsCount,
      onSaleVariantsCount,
      variants,
      topNotes: p.scentNotes?.top || [],
      heartNotes: p.scentNotes?.middle || [],
      baseNotes: p.scentNotes?.base || [],
    };
  }

  /** Danh sách thương hiệu thực tế từ MongoDB để lọc (ERD Bảng 2.1 brands) */
  readonly availableBrands = computed<string[]>(() => {
    const set = new Set<string>();
    for (const p of this.products()) {
      if (p.brand) set.add(p.brand);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  // --- 4 CHỈ SỐ KPI THỰC TẾ TỪ ERD (Bảng 2.3 product & 2.5 volume) ---
  readonly totalProductsCount = computed(() => this.products().length);
  readonly activeProductsCount = computed(() => this.products().filter((p) => p.isActive).length);
  readonly uniqueBrandsCount = computed(() => this.availableBrands().length);

  readonly totalVariantsCount = computed(() =>
    this.products().reduce((sum, p) => sum + p.variants.length, 0)
  );

  readonly totalVariantStock = computed(() =>
    this.products().reduce((sum, p) => sum + p.totalStock, 0)
  );

  readonly lowStockVariantsCount = computed(() =>
    this.products().reduce((sum, p) => sum + p.lowStockVariantsCount, 0)
  );

  readonly lowStockProductsCount = computed(() =>
    this.products().filter((p) => p.stockStatus === 'low').length
  );

  readonly onSaleVariantsCount = computed(() =>
    this.products().reduce((sum, p) => sum + p.onSaleVariantsCount, 0)
  );

  /** Danh sách sản phẩm sau khi lọc & sắp xếp */
  readonly filteredProducts = computed<AdminProductItem[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const brand = this.brandFilter();
    const conc = this.concentrationFilter();
    const status = this.stockStatusFilter();
    const col = this.sortColumn();
    const dir = this.sortDirection();

    const filtered = this.products().filter((p) => {
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q));

      const matchBrand = !brand || p.brand === brand;
      const matchConc = !conc || p.concentrationKey === conc;
      const matchStatus =
        status === 'all' ||
        (status === 'active' && p.isActive) ||
        (status === 'low' && p.stockStatus === 'low') ||
        (status === 'hidden' && !p.isActive);

      return matchQuery && matchBrand && matchConc && matchStatus;
    });

    if (!col) return filtered;

    const factor = dir === 'asc' ? 1 : -1;
    const statusRank: Record<AdminProductItem['stockStatus'], number> = {
      active: 1,
      low: 2,
      hidden: 3,
    };
    const getMinPrice = (item: AdminProductItem): number => {
      if (!item.variants.length) return 0;
      return Math.min(
        ...item.variants.map((v) =>
          typeof v.salePrice === 'number' && v.salePrice > 0 && v.salePrice < v.price ? v.salePrice : v.price
        )
      );
    };

    return [...filtered].sort((a, b) => {
      let diff = 0;
      switch (col) {
        case 'name':
          diff = a.name.localeCompare(b.name, 'vi');
          break;
        case 'concentration':
          diff =
            a.concentration.localeCompare(b.concentration, 'vi') ||
            a.genderLabel.localeCompare(b.genderLabel, 'vi');
          break;
        case 'stock':
          diff = a.totalStock - b.totalStock || a.lowStockVariantsCount - b.lowStockVariantsCount;
          break;
        case 'price':
          diff = getMinPrice(a) - getMinPrice(b);
          break;
        case 'status':
          diff = statusRank[a.stockStatus] - statusRank[b.stockStatus];
          break;
      }
      return diff * factor;
    });
  });

  /** Chuyển đổi sắp xếp cột: tăng dần (asc) -> giảm dần (desc) -> mặc định (null) */
  toggleSort(column: 'name' | 'concentration' | 'stock' | 'price' | 'status'): void {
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

  getAriaSort(column: 'name' | 'concentration' | 'stock' | 'price' | 'status'): 'ascending' | 'descending' | 'none' {
    if (this.sortColumn() !== column) return 'none';
    return this.sortDirection() === 'asc' ? 'ascending' : 'descending';
  }

  /** Danh sách cắt theo trang hiện tại */
  readonly pagedProducts = computed<AdminProductItem[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredProducts().slice(start, start + this.pageSize());
  });

  /** Chỉ số bản ghi hiển thị chính xác ở chân bảng */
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

  // --- SLIDE-OVER DRAWER (CẤU HÌNH SẢN PHẨM & BIẾN THỂ VOLUME) ---
  readonly isDrawerOpen = signal<boolean>(false);
  readonly drawerMode = signal<'new' | 'edit'>('new');
  readonly editingProductId = signal<string | null>(null);

  readonly drawerName = signal<string>('');
  readonly drawerBrand = signal<string>('');
  readonly drawerConcentration = signal<string>('Eau de Parfum (EDP)');
  readonly drawerGender = signal<'MALE' | 'FEMALE' | 'UNISEX'>('UNISEX');
  readonly drawerIsHot = signal<boolean>(false);
  readonly drawerDescription = signal<string>('');
  readonly drawerVariants = signal<AdminProductVariant[]>([]);
  readonly drawerTopNotes = signal<string[]>([]);
  readonly drawerHeartNotes = signal<string[]>([]);
  readonly drawerBaseNotes = signal<string[]>([]);
  readonly drawerImages = signal<string[]>([]);

  openProductDrawer(mode: 'new' | 'edit', item?: AdminProductItem): void {
    this.drawerMode.set(mode);
    if (mode === 'new' || !item) {
      this.editingProductId.set(null);
      this.drawerName.set('');
      this.drawerBrand.set('');
      this.drawerConcentration.set('Eau de Parfum (EDP)');
      this.drawerGender.set('UNISEX');
      this.drawerIsHot.set(false);
      this.drawerDescription.set('');
      this.drawerVariants.set([
        { sku: 'NEW-10ML', name: '10ml', volumeMl: 10, price: 790000, salePrice: null, stock: 25, isActive: true },
        { sku: 'NEW-50ML', name: '50ml', volumeMl: 50, price: 3200000, salePrice: null, stock: 15, isActive: true },
        { sku: 'NEW-100ML', name: '100ml', volumeMl: 100, price: 5400000, salePrice: null, stock: 10, isActive: true },
      ]);
      this.drawerTopNotes.set(['Cam Bergamot']);
      this.drawerHeartNotes.set(['Hoa diên vĩ']);
      this.drawerBaseNotes.set(['Gỗ tuyết tùng']);
      this.drawerImages.set([]);
    } else {
      this.editingProductId.set(item.id);
      this.drawerName.set(item.name);
      this.drawerBrand.set(item.brand);
      this.drawerConcentration.set(
        item.concentrationKey === 'extrait'
          ? 'Extrait de Parfum'
          : item.concentrationKey === 'edt'
            ? 'Eau de Toilette (EDT)'
            : item.concentrationKey === 'cologne'
              ? 'Eau de Cologne'
              : 'Eau de Parfum (EDP)'
      );
      this.drawerGender.set(item.gender);
      this.drawerIsHot.set(item.isHot);
      this.drawerDescription.set(item.description);
      this.drawerVariants.set(JSON.parse(JSON.stringify(item.variants)));
      this.drawerTopNotes.set([...item.topNotes]);
      this.drawerHeartNotes.set([...item.heartNotes]);
      this.drawerBaseNotes.set([...item.baseNotes]);
      this.drawerImages.set([...item.images]);
    }
    this.isDrawerOpen.set(true);
  }

  closeProductDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  addNewVariantRow(): void {
    const baseSku = (this.drawerName() || 'PROD')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    this.drawerVariants.update((vars) => [
      ...vars,
      {
        sku: `${baseSku || 'AUT'}-30ML`,
        name: '30ml',
        volumeMl: 30,
        price: 1850000,
        salePrice: null,
        stock: 20,
        isActive: true,
      },
    ]);
  }

  removeVariantRow(index: number): void {
    this.drawerVariants.update((vars) => vars.filter((_, i) => i !== index));
  }

  addNote(tier: 'top' | 'heart' | 'base', event: KeyboardEvent, inputEl: HTMLInputElement): void {
    if (event.key === 'Enter' && inputEl.value.trim()) {
      event.preventDefault();
      const val = inputEl.value.trim();
      if (tier === 'top') {
        this.drawerTopNotes.update((n) => [...n, val]);
      } else if (tier === 'heart') {
        this.drawerHeartNotes.update((n) => [...n, val]);
      } else {
        this.drawerBaseNotes.update((n) => [...n, val]);
      }
      inputEl.value = '';
    }
  }

  removeNote(tier: 'top' | 'heart' | 'base', index: number): void {
    if (tier === 'top') {
      this.drawerTopNotes.update((n) => n.filter((_, i) => i !== index));
    } else if (tier === 'heart') {
      this.drawerHeartNotes.update((n) => n.filter((_, i) => i !== index));
    } else {
      this.drawerBaseNotes.update((n) => n.filter((_, i) => i !== index));
    }
  }

  /**
   * Lưu cấu hình sản phẩm và đồng bộ giá khuyến mãi `volume.sale_price` xuống MongoDB
   */
  saveProductConfiguration(): void {
    if (!this.drawerName().trim() || !this.drawerBrand().trim()) {
      this.showToast('Vui lòng nhập đầy đủ Tên sản phẩm và Thương hiệu!');
      return;
    }

    const cleanedVariants: AdminProductVariant[] = [];
    for (const v of this.drawerVariants()) {
      const volumeMl = Number(v.volumeMl) || 10;
      const price = Number(v.price) || 0;
      const stock = Math.max(0, Math.floor(Number(v.stock) || 0));
      const rawSale = v.salePrice;
      const numericSale =
        rawSale === null || rawSale === undefined || String(rawSale).trim() === ''
          ? null
          : Number(rawSale);

      if (numericSale !== null) {
        if (!Number.isFinite(numericSale) || numericSale <= 0) {
          this.showToast(`Giá khuyến mãi của biến thể ${volumeMl}ml phải lớn hơn 0!`);
          return;
        }
        if (numericSale >= price) {
          this.showToast(
            `Giá khuyến mãi của biến thể ${volumeMl}ml phải nhỏ hơn giá niêm yết (${price.toLocaleString('vi-VN')}₫)!`
          );
          return;
        }
      }

      cleanedVariants.push({
        ...v,
        volumeMl,
        name: `${volumeMl}ml`,
        price,
        stock,
        salePrice: numericSale,
      });
    }

    const totalStock = cleanedVariants.reduce((sum, v) => sum + v.stock, 0);
    const lowStockVariantsCount = cleanedVariants.filter((v) => v.stock <= LOW_STOCK_THRESHOLD).length;
    const onSaleVariantsCount = cleanedVariants.filter(
      (v) => typeof v.salePrice === 'number' && v.salePrice > 0 && v.salePrice < v.price
    ).length;
    const genderLabel =
      this.drawerGender() === 'MALE' ? 'Nam' : this.drawerGender() === 'FEMALE' ? 'Nữ' : 'Unisex';

    const id = this.editingProductId();
    if (id) {
      this.products.update((list) =>
        list.map((p) => {
          if (p.id !== id) return p;
          return {
            ...p,
            name: this.drawerName().trim(),
            brand: this.drawerBrand().trim(),
            concentration: this.drawerConcentration(),
            gender: this.drawerGender(),
            genderLabel,
            isHot: this.drawerIsHot(),
            description: this.drawerDescription().trim(),
            totalStock,
            lowStockVariantsCount,
            onSaleVariantsCount,
            stockStatus: !p.isActive
              ? 'hidden'
              : lowStockVariantsCount > 0 || totalStock === 0
                ? 'low'
                : 'active',
            variants: cleanedVariants,
            topNotes: this.drawerTopNotes(),
            heartNotes: this.drawerHeartNotes(),
            baseNotes: this.drawerBaseNotes(),
          };
        })
      );

      // Đồng bộ tức thì vào ApiService.products & lưu sale_price xuống MongoDB
      const existingApiProd = this.apiService.getProductById(id);
      if (existingApiProd) {
        const updatedApiVariants = existingApiProd.variants.map((apiVar) => {
          const matched = cleanedVariants.find(
            (dv) => dv.id === apiVar.id || dv.volumeMl === apiVar.volumeMl
          );
          if (!matched) return apiVar;
          return {
            ...apiVar,
            sku: matched.sku,
            price: matched.price,
            stock: matched.stock,
            salePrice: matched.salePrice ?? null,
            isAvailable: matched.isActive,
          };
        });
        this.apiService.updateProduct({
          ...existingApiProd,
          name: this.drawerName().trim(),
          brand: this.drawerBrand().trim(),
          description: this.drawerDescription().trim(),
          isFeatured: this.drawerIsHot(),
          variants: updatedApiVariants,
        });
      }

      for (const v of cleanedVariants) {
        if (v.id) {
          this.apiService
            .updateVariantSalePrice(id, v.id, v.salePrice ?? null)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe();
        }
      }
    } else {
      const newProd: AdminProductItem = {
        id: `PROD-${Date.now()}`,
        sku: cleanedVariants[0]?.sku || `AUT-${Date.now().toString().slice(-4)}`,
        name: this.drawerName().trim(),
        brand: this.drawerBrand().trim(),
        concentration: this.drawerConcentration(),
        concentrationKey: this.drawerConcentration().toLowerCase().includes('extrait') ? 'extrait' : 'edp',
        gender: this.drawerGender(),
        genderLabel,
        description: this.drawerDescription().trim(),
        image: this.drawerImages()[0] || 'assets/images/default-perfume.jpg',
        images: this.drawerImages(),
        isHot: this.drawerIsHot(),
        isActive: true,
        stockStatus: lowStockVariantsCount > 0 ? 'low' : 'active',
        totalStock,
        lowStockVariantsCount,
        onSaleVariantsCount,
        variants: cleanedVariants,
        topNotes: this.drawerTopNotes(),
        heartNotes: this.drawerHeartNotes(),
        baseNotes: this.drawerBaseNotes(),
      };
      this.products.update((list) => [newProd, ...list]);
    }

    this.closeProductDrawer();
    this.showToast('Đã lưu thông tin sản phẩm, tồn kho và giá biến thể thành công!');
  }

  toggleProductVisibility(item: AdminProductItem): void {
    const nextActive = !item.isActive;
    this.products.update((list) =>
      list.map((p) => {
        if (p.id !== item.id) return p;
        return {
          ...p,
          isActive: nextActive,
          stockStatus: !nextActive
            ? 'hidden'
            : p.lowStockVariantsCount > 0 || p.totalStock === 0
              ? 'low'
              : 'active',
        };
      })
    );

    const existingApiProd = this.apiService.getProductById(item.id);
    if (existingApiProd) {
      this.apiService.updateProduct({ ...existingApiProd, isActive: nextActive });
    }

    this.showToast(
      nextActive
        ? `Đã bật hiển thị "${item.name}" trên cửa hàng.`
        : `Đã tạm ẩn "${item.name}" khỏi danh mục cửa hàng.`
    );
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
