/**
 * @file products.component.ts
 * @description Quản lý Danh mục Sản Phẩm & Biến Thể Dung Tích (Admin Products & Volume Variants).
 * Tuân thủ 100% Sơ đồ ERD 17 bảng & lưu trực tiếp vào MongoDB qua REST API /api/v1/perfumes:
 * - Bảng 2.1 `brands`: Thương hiệu
 * - Bảng 2.2 `categories`: Danh mục sản phẩm (`category_id`)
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
import { Category } from '../../../core/models/category.model';
import { ApiService } from '../../../core/services/api.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

/** Biến thể dung tích theo chuẩn Bảng 2.5 `volume` */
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

/** Hồ sơ sản phẩm nước hoa chuẩn Bảng 2.3 `product` & quan hệ `volume`, `product_image`, `product_fragrance` */
export interface AdminProductItem {
  id: string;
  sku: string;
  name: string;
  brand: string;
  categoryId: string;
  concentration: 'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait';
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

  /** Danh sách sản phẩm nước hoa nạp từ MongoDB REST API (/api/v1/perfumes?includeInactive=true) */
  readonly products = signal<AdminProductItem[]>([]);

  /** Danh sách danh mục nạp từ MongoDB (ERD Bảng 2.2 categories) */
  readonly categories = signal<Category[]>([]);

  /** Bộ lọc tìm kiếm chuẩn ERD */
  readonly searchQuery = signal<string>('');
  readonly brandFilter = signal<string>('');
  readonly concentrationFilter = signal<string>('');
  readonly stockStatusFilter = signal<'all' | 'active' | 'low' | 'hidden'>('all');

  /** Trạng thái sắp xếp trực tiếp trên 3 cột tiêu đề cốt lõi (Tên, Tồn kho, Giá bán) */
  readonly sortColumn = signal<'name' | 'stock' | 'price' | null>(null);
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  /** Thông báo phản hồi Toast & trạng thái đang lưu */
  readonly toastMessage = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);

  /** Xác nhận xóa sản phẩm */
  readonly deletingProduct = signal<AdminProductItem | null>(null);

  /** Phân trang */
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  ngOnInit(): void {
    const current = this.apiService.products();
    if (current && current.length > 0) {
      this.products.set(current.map((p) => this.mapProductToAdminItem(p)));
    }

    this.apiService
      .fetchProducts({ includeInactive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods) {
          this.products.set(prods.map((p) => this.mapProductToAdminItem(p)));
        }
      });

    this.apiService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cats) => {
        if (cats && cats.length > 0) {
          this.categories.set(cats);
        }
      });
  }

  private mapProductToAdminItem(p: Product): AdminProductItem {
    const rawConc = (p.concentration || 'EDP').trim();
    const concLower = rawConc.toLowerCase();
    const concentration: AdminProductItem['concentration'] = concLower.includes('extrait')
      ? 'Extrait'
      : concLower === 'parfum'
        ? 'Parfum'
        : concLower.includes('cologne') || concLower === 'edc'
          ? 'EDC'
          : concLower.includes('toilette') || concLower === 'edt'
            ? 'EDT'
            : 'EDP';

    const concKey: 'extrait' | 'edp' | 'edt' | 'cologne' =
      concentration === 'Extrait'
        ? 'extrait'
        : concentration === 'EDC'
          ? 'cologne'
          : concentration === 'EDT'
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

    const rawRecord = p as unknown as Record<string, unknown>;
    const categoryId = typeof rawRecord['categoryId'] === 'string' ? rawRecord['categoryId'] : '';

    return {
      id: p.id,
      sku: variants[0]?.sku || `AUT-${p.id.slice(-6).toUpperCase()}`,
      name: p.name,
      brand: p.brand,
      categoryId,
      concentration,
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

  // --- SLIDE-OVER DRAWER (CẤU HÌNH SẢN PHẨM & BIẾN THỂ VOLUME) ---
  readonly isDrawerOpen = signal<boolean>(false);
  readonly drawerMode = signal<'new' | 'edit'>('new');
  readonly editingProductId = signal<string | null>(null);

  readonly drawerName = signal<string>('');
  readonly drawerBrand = signal<string>('');
  readonly drawerCategoryId = signal<string>('');
  readonly drawerConcentration = signal<'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait'>('EDP');
  readonly drawerGender = signal<'MALE' | 'FEMALE' | 'UNISEX'>('UNISEX');
  readonly drawerIsHot = signal<boolean>(false);
  readonly drawerDescription = signal<string>('');
  readonly drawerVariants = signal<AdminProductVariant[]>([]);
  readonly drawerTopNotes = signal<string[]>([]);
  readonly drawerHeartNotes = signal<string[]>([]);
  readonly drawerBaseNotes = signal<string[]>([]);
  readonly drawerImages = signal<string[]>([]);
  readonly newImageUrl = signal<string>('');

  openProductDrawer(mode: 'new' | 'edit', item?: AdminProductItem): void {
    this.drawerMode.set(mode);
    this.newImageUrl.set('');
    if (mode === 'new' || !item) {
      this.editingProductId.set(null);
      this.drawerName.set('');
      this.drawerBrand.set('');
      this.drawerCategoryId.set(this.categories()[0]?.id || '');
      this.drawerConcentration.set('EDP');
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
      this.drawerCategoryId.set(item.categoryId || '');
      this.drawerConcentration.set(item.concentration);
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
        sku: `${baseSku || 'AUT'}-${vars.length + 1}-30ML`,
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
    if (this.drawerVariants().length <= 1) {
      this.showToast('Mỗi sản phẩm cần có ít nhất 1 biến thể dung tích.');
      return;
    }
    this.drawerVariants.update((vars) => vars.filter((_, i) => i !== index));
  }

  addDrawerImage(): void {
    const url = this.newImageUrl().trim();
    if (!url) return;
    if (!/^https?:\/\/|^assets\//i.test(url)) {
      this.showToast('Vui lòng nhập đường dẫn ảnh hợp lệ (bắt đầu bằng https:// hoặc assets/).');
      return;
    }
    this.drawerImages.update((imgs) => [...imgs, url]);
    this.newImageUrl.set('');
  }

  setPrimaryDrawerImage(index: number): void {
    this.drawerImages.update((imgs) => {
      if (index <= 0 || index >= imgs.length) return imgs;
      const copy = [...imgs];
      const [chosen] = copy.splice(index, 1);
      return [chosen, ...copy];
    });
  }

  removeDrawerImage(index: number): void {
    this.drawerImages.update((imgs) => imgs.filter((_, i) => i !== index));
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
   * Lưu cấu hình sản phẩm, tồn kho & giá biến thể trực tiếp xuống MongoDB (POST / PUT /api/v1/perfumes)
   */
  saveProductConfiguration(): void {
    if (this.isSaving()) return;
    if (!this.drawerName().trim() || !this.drawerBrand().trim()) {
      this.showToast('Vui lòng nhập đầy đủ Tên sản phẩm và Thương hiệu!');
      return;
    }
    if (this.drawerVariants().length === 0) {
      this.showToast('Sản phẩm cần có ít nhất 1 biến thể dung tích!');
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

    const apiGender =
      this.drawerGender() === 'MALE' ? 'Men' : this.drawerGender() === 'FEMALE' ? 'Women' : 'Unisex';

    const payload: Record<string, unknown> = {
      name: this.drawerName().trim(),
      brand: this.drawerBrand().trim(),
      categoryId: this.drawerCategoryId() || undefined,
      concentration: this.drawerConcentration(),
      gender: apiGender,
      description: this.drawerDescription().trim() || 'Hương thơm chế tác cao cấp.',
      isFeatured: this.drawerIsHot(),
      images: this.drawerImages(),
      thumbnail: this.drawerImages()[0] || 'assets/images/default-perfume.jpg',
      scentNotes: {
        topNotes: this.drawerTopNotes(),
        heartNotes: this.drawerHeartNotes(),
        baseNotes: this.drawerBaseNotes(),
      },
      variants: cleanedVariants.map((v) => ({
        id: v.id,
        sku: v.sku.trim(),
        barcode: v.sku.trim(),
        label: `${v.volumeMl}ml ${v.volumeMl < 50 ? 'Chiết' : 'Fullbox'}`,
        volumeMl: v.volumeMl,
        isDecant: v.volumeMl < 50,
        price: v.price,
        salePrice: v.salePrice ?? null,
        stock: v.stock,
        isAvailable: v.isActive,
        isActive: v.isActive,
      })),
    };

    const id = this.editingProductId();
    this.isSaving.set(true);

    if (id) {
      this.apiService
        .updatePerfumeApi(id, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            const mapped = this.mapProductToAdminItem(updated);
            this.products.update((list) => list.map((p) => (p.id === id ? mapped : p)));
            this.closeProductDrawer();
            this.showToast(`Đã lưu cập nhật "${mapped.name}" vào MongoDB thành công!`);
          } else {
            this.showToast('Không thể lưu lên máy chủ. Vui lòng kiểm tra kết nối Backend và thử lại.');
          }
        });
    } else {
      this.apiService
        .createPerfumeApi(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            const mapped = this.mapProductToAdminItem(created);
            this.products.update((list) => [mapped, ...list]);
            this.currentPage.set(1);
            this.closeProductDrawer();
            this.showToast(`Đã thêm mới "${mapped.name}" vào cơ sở dữ liệu thành công!`);
          } else {
            this.showToast('Không thể tạo sản phẩm mới trên máy chủ. Vui lòng kiểm tra kết nối Backend.');
          }
        });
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
          const mapped = this.mapProductToAdminItem(updated);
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

  /** Mở hộp thoại xác nhận xóa sản phẩm */
  openDeleteModal(item: AdminProductItem): void {
    this.deletingProduct.set(item);
  }

  closeDeleteModal(): void {
    this.deletingProduct.set(null);
  }

  /** Thực thi xóa sản phẩm khỏi MongoDB (DELETE /api/v1/perfumes/:id) */
  confirmDeleteProduct(): void {
    const target = this.deletingProduct();
    if (!target || this.isSaving()) return;

    this.isSaving.set(true);
    this.apiService
      .deletePerfumeApi(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        this.isSaving.set(false);
        this.deletingProduct.set(null);
        if (ok) {
          this.products.update((list) => list.filter((p) => p.id !== target.id));
          const maxPage = Math.max(1, Math.ceil(this.filteredProducts().length / this.pageSize()));
          if (this.currentPage() > maxPage) {
            this.currentPage.set(maxPage);
          }
          this.showToast(`Đã xóa sản phẩm "${target.name}" khỏi cơ sở dữ liệu.`);
        } else {
          this.showToast('Không thể xóa sản phẩm trên máy chủ. Vui lòng thử lại.');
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
