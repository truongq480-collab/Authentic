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
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product, ProductFragranceLink } from '../../../core/models/product.model';
import { Category } from '../../../core/models/category.model';
import { BrandInfo } from '../../../core/models/brand.model';
import { FragranceNote } from '../../../core/models/fragrance.model';
import { ApiService } from '../../../core/services/api.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import {
  calculateDecantVariantPrice,
  DEFAULT_DECANT_LOSS_RATE,
  getDecantPricingTier,
  resolveAnchorBottle,
  STANDARD_PERFUME_VOLUMES_ML,
  suggestNextPerfumeVolume,
} from '../../../core/utils/decant-pricing.util';

/** Biến thể dung tích theo chuẩn Bảng 2.5 `volume` */
export interface AdminProductVariant {
  id?: string;
  sku: string;
  name: string;
  volumeMl: number;
  price: number;
  stock: number;
  isActive: boolean;
}

/** Hồ sơ sản phẩm nước hoa chuẩn Bảng 2.3 `product` & quan hệ `volume`, `product_image`, `product_fragrance` */
export interface AdminProductItem {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brandId: string;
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
  stockStatus: 'active' | 'low' | 'out' | 'hidden';
  totalStock: number;
  lowStockVariantsCount: number;
  variants: AdminProductVariant[];
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
}

const LOW_STOCK_THRESHOLD = 10;

export type AdminProductTab = 'perfumes' | 'coffret' | 'accessories';

@Component({
  selector: 'app-admin-products',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PaginationComponent],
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

  /** Danh sách danh mục, thương hiệu & nhóm hương nạp từ MongoDB (ERD Bảng 2.1, 2.2, 2.6) */
  readonly categories = signal<Category[]>([]);
  readonly brandsList = signal<BrandInfo[]>([]);
  readonly fragrancesList = signal<FragranceNote[]>([]);

  /** Bộ lọc tìm kiếm chuẩn ERD */
  readonly searchQuery = signal<string>('');
  readonly brandFilter = signal<string>('');
  readonly concentrationFilter = signal<string>('');
  readonly stockStatusFilter = signal<'all' | 'active' | 'low' | 'out' | 'hidden'>('all');

  /** Trạng thái sắp xếp trực tiếp trên 3 cột tiêu đề cốt lõi (Tên, Tồn kho, Giá bán) */
  readonly sortColumn = signal<'name' | 'stock' | 'price' | null>(null);
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  /** Thông báo phản hồi Toast & trạng thái đang lưu */
  readonly toastMessage = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);

  /** Phân trang */
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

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

    this.apiService
      .fetchBrands(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((brands) => {
        if (brands && brands.length > 0) {
          this.brandsList.set(brands);
        }
      });

    this.apiService
      .getFragrances(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((frags) => {
        if (frags && frags.length > 0) {
          this.fragrancesList.set(frags);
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
        stock,
        isActive: v.isActive !== false && v.isAvailable !== false,
      };
    });

    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
    const lowStockVariantsCount = variants.filter((v) => v.stock <= LOW_STOCK_THRESHOLD).length;

    const isActive = p.isActive !== false;
    const stockStatus: 'active' | 'low' | 'out' | 'hidden' = !isActive
      ? 'hidden'
      : totalStock <= 0
        ? 'out'
        : lowStockVariantsCount > 0
          ? 'low'
          : 'active';

    const images =
      p.productImages && p.productImages.length > 0
        ? [...p.productImages]
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((img) => img.link)
        : p.images && p.images.length > 0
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
      slug: p.slug || '',
      brandId: p.brandId || '',
      brand: p.brand,
      categoryId,
      concentration,
      concentrationKey: concKey,
      gender,
      genderLabel,
      description: p.description || '',
      image: images[0],
      images,
      isHot: Boolean(p.isHot ?? p.isFeatured),
      isActive,
      stockStatus,
      totalStock,
      lowStockVariantsCount,
      variants,
      topNotes: p.scentNotes?.top || [],
      heartNotes: p.scentNotes?.middle || [],
      baseNotes: p.scentNotes?.base || [],
    };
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

  // --- SLIDE-OVER DRAWER (CẤU HÌNH SẢN PHẨM / BỘ QUÀ TẶNG / PHỤ KIỆN) ---
  readonly isDrawerOpen = signal<boolean>(false);
  readonly drawerMode = signal<'new' | 'edit'>('new');
  readonly drawerType = signal<AdminProductTab>('perfumes');
  readonly editingProductId = signal<string | null>(null);

  readonly drawerName = signal<string>('');
  readonly drawerSlug = signal<string>('');
  readonly drawerBrandId = signal<string>('');
  readonly drawerBrand = signal<string>('');
  readonly drawerCategoryId = signal<string>('');
  readonly drawerConcentration = signal<'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait'>('EDP');
  readonly drawerGender = signal<'MALE' | 'FEMALE' | 'UNISEX'>('UNISEX');
  readonly drawerIsHot = signal<boolean>(false);
  readonly drawerIsActive = signal<boolean>(true);
  readonly drawerDescription = signal<string>('');
  readonly drawerVariants = signal<AdminProductVariant[]>([]);
  readonly drawerAnchorVolumeMl = signal<number>(100);
  readonly drawerAnchorPrice = signal<number>(5400000);
  readonly autoRecalculateDecants = signal<boolean>(true);
  readonly standardPerfumeVolumes = STANDARD_PERFUME_VOLUMES_ML;

  readonly anchorPricePerMl = computed<number>(() => {
    const vol = Math.max(1, Number(this.drawerAnchorVolumeMl()) || 100);
    const price = Math.max(0, Number(this.drawerAnchorPrice()) || 0);
    return Math.round(price / vol);
  });

  readonly anchorPricePerMlWithLoss = computed<number>(() => {
    const vol = Math.max(1, Number(this.drawerAnchorVolumeMl()) || 100);
    const price = Math.max(0, Number(this.drawerAnchorPrice()) || 0);
    return Math.round((price / vol) * (1 + DEFAULT_DECANT_LOSS_RATE));
  });
  readonly drawerTopNotes = signal<string[]>([]);
  readonly drawerHeartNotes = signal<string[]>([]);
  readonly drawerBaseNotes = signal<string[]>([]);
  readonly drawerFragranceLinks = signal<ProductFragranceLink[]>([]);
  readonly drawerSelectedPerfumeNames = signal<string[]>([]);
  readonly drawerImages = signal<string[]>([]);
  readonly newImageUrl = signal<string>('');

  onDrawerBrandIdChange(brandId: string): void {
    this.drawerBrandId.set(brandId);
    const matched = this.brandsList().find((b) => b.id === brandId);
    if (matched) {
      this.drawerBrand.set(matched.name);
    }
  }

  generateDrawerSlug(): void {
    const raw = this.drawerName()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (raw) {
      this.drawerSlug.set(raw);
    }
  }

  addFragranceLink(layer: 'TOP' | 'HEART' | 'BASE', fragranceId: string): void {
    const id = fragranceId.trim();
    if (!id) return;
    const exists = this.drawerFragranceLinks().some(
      (l) => l.fragranceId === id && l.scentLayer === layer
    );
    if (exists) return;
    this.drawerFragranceLinks.update((list) => [...list, { fragranceId: id, scentLayer: layer }]);
    const frag = this.fragrancesList().find((f) => f.id === id);
    if (frag) {
      if (layer === 'TOP' && !this.drawerTopNotes().includes(frag.name)) {
        this.drawerTopNotes.update((n) => [...n, frag.name]);
      } else if (layer === 'HEART' && !this.drawerHeartNotes().includes(frag.name)) {
        this.drawerHeartNotes.update((n) => [...n, frag.name]);
      } else if (layer === 'BASE' && !this.drawerBaseNotes().includes(frag.name)) {
        this.drawerBaseNotes.update((n) => [...n, frag.name]);
      }
    }
  }

  removeFragranceLink(layer: 'TOP' | 'HEART' | 'BASE', fragranceId: string): void {
    this.drawerFragranceLinks.update((list) =>
      list.filter((l) => !(l.fragranceId === fragranceId && l.scentLayer === layer))
    );
  }

  getFragranceLinksByLayer(layer: 'TOP' | 'HEART' | 'BASE'): ProductFragranceLink[] {
    return this.drawerFragranceLinks().filter((l) => l.scentLayer === layer);
  }

  getFragranceNameById(fragranceId: string): string {
    return this.fragrancesList().find((f) => f.id === fragranceId)?.name || fragranceId;
  }

  moveDrawerImage(index: number, delta: -1 | 1): void {
    this.drawerImages.update((imgs) => {
      const target = index + delta;
      if (target < 0 || target >= imgs.length) return imgs;
      const copy = [...imgs];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  toggleCoffretPerfume(perfumeName: string): void {
    this.drawerSelectedPerfumeNames.update((list) =>
      list.includes(perfumeName) ? list.filter((n) => n !== perfumeName) : [...list, perfumeName]
    );
  }

  openProductDrawer(mode: 'new' | 'edit', item?: AdminProductItem): void {
    this.drawerMode.set(mode);
    this.newImageUrl.set('');

    const targetType: AdminProductTab =
      mode === 'edit' && item
        ? item.categoryId === 'CAT-COFFRET'
          ? 'coffret'
          : item.categoryId === 'CAT-ACCESSORY'
            ? 'accessories'
            : 'perfumes'
        : this.activeTab();
    this.drawerType.set(targetType);

    if (mode === 'new' || !item) {
      this.editingProductId.set(null);
      this.drawerName.set('');
      this.drawerSlug.set('');
      this.drawerBrandId.set('');
      this.drawerIsHot.set(false);
      this.drawerIsActive.set(true);
      this.drawerDescription.set('');
      this.drawerImages.set([]);
      this.drawerFragranceLinks.set([]);
      this.drawerSelectedPerfumeNames.set([]);

      if (targetType === 'coffret') {
        this.drawerBrand.set('Authentic Atelier');
        this.drawerCategoryId.set('CAT-COFFRET');
        this.drawerConcentration.set('EDP');
        this.drawerGender.set('UNISEX');
        this.drawerVariants.set([
          { sku: 'COFFRET-3X2ML', name: 'Hộp 3×2ml', volumeMl: 6, price: 420000, stock: 25, isActive: true },
          { sku: 'COFFRET-3X5ML', name: 'Hộp 3×5ml', volumeMl: 15, price: 890000, stock: 15, isActive: true },
        ]);
        this.drawerTopNotes.set([]);
        this.drawerHeartNotes.set([]);
        this.drawerBaseNotes.set([]);
      } else if (targetType === 'accessories') {
        this.drawerBrand.set('Authentic Atelier');
        this.drawerCategoryId.set('CAT-ACCESSORY');
        this.drawerConcentration.set('EDP');
        this.drawerGender.set('UNISEX');
        this.drawerVariants.set([
          { sku: 'ACC-5ML', name: 'Vỏ chiết 5ml Mạ Vàng', volumeMl: 5, price: 95000, stock: 50, isActive: true },
          { sku: 'ACC-10ML', name: 'Vỏ chiết 10ml Mạ Vàng', volumeMl: 10, price: 120000, stock: 50, isActive: true },
        ]);
        this.drawerTopNotes.set([]);
        this.drawerHeartNotes.set([]);
        this.drawerBaseNotes.set([]);
      } else {
        this.drawerBrand.set('');
        this.drawerCategoryId.set('CAT-UNISEX');
        this.drawerConcentration.set('EDP');
        this.drawerGender.set('UNISEX');
        const defaultAnchor = { volumeMl: 100, priceVnd: 5400000 };
        this.drawerAnchorVolumeMl.set(defaultAnchor.volumeMl);
        this.drawerAnchorPrice.set(defaultAnchor.priceVnd);
        this.drawerVariants.set(
          STANDARD_PERFUME_VOLUMES_ML.map((vol) => ({
            sku: `NEW-${vol}ML`,
            name: `${vol}ml`,
            volumeMl: vol,
            price: calculateDecantVariantPrice(vol, defaultAnchor),
            stock: vol >= 50 ? 10 : 25,
            isActive: true,
          }))
        );
        this.drawerTopNotes.set(['Cam Bergamot']);
        this.drawerHeartNotes.set(['Hoa diên vĩ']);
        this.drawerBaseNotes.set(['Gỗ tuyết tùng']);
      }
    } else {
      this.editingProductId.set(item.id);
      this.drawerName.set(item.name);
      this.drawerSlug.set(item.slug || '');
      const matchedBrand =
        this.brandsList().find((b) => b.id === item.brandId) ||
        this.brandsList().find((b) => b.name.toLowerCase() === item.brand.toLowerCase());
      this.drawerBrandId.set(item.brandId || matchedBrand?.id || '');
      this.drawerBrand.set(item.brand);
      this.drawerCategoryId.set(item.categoryId || '');
      this.drawerConcentration.set(item.concentration);
      this.drawerGender.set(item.gender);
      this.drawerIsHot.set(item.isHot);
      this.drawerIsActive.set(item.isActive);
      this.drawerDescription.set(item.description);
      const sortedEditVars: AdminProductVariant[] = JSON.parse(JSON.stringify(item.variants));
      if (this.drawerType() === 'perfumes') {
        sortedEditVars.sort((a, b) => Number(a.volumeMl) - Number(b.volumeMl));
        const anchor = resolveAnchorBottle(sortedEditVars) ?? { volumeMl: 100, priceVnd: 5400000 };
        this.drawerAnchorVolumeMl.set(anchor.volumeMl);
        this.drawerAnchorPrice.set(anchor.priceVnd);
      }
      this.drawerVariants.set(sortedEditVars);
      this.drawerTopNotes.set([...item.topNotes]);
      this.drawerHeartNotes.set([...item.heartNotes]);
      this.drawerBaseNotes.set([...item.baseNotes]);
      this.drawerImages.set([...item.images]);
      this.drawerFragranceLinks.set([]);

      if (targetType === 'perfumes') {
        this.apiService
          .getProductFragrances(item.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((links) => {
            this.drawerFragranceLinks.set(links || []);
          });
      }

      if (targetType === 'coffret') {
        const matchedNames = this.perfumeItems()
          .map((p) => p.name)
          .filter((name) => item.description.toLowerCase().includes(name.toLowerCase()));
        this.drawerSelectedPerfumeNames.set(matchedNames);
      } else {
        this.drawerSelectedPerfumeNames.set([]);
      }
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
    const type = this.drawerType();

    if (type === 'coffret') {
      this.drawerVariants.update((vars) => [
        ...vars,
        {
          sku: `${baseSku || 'COF'}-${vars.length + 1}`,
          name: 'Hộp 5×2ml',
          volumeMl: 10,
          price: 650000,
          stock: 20,
          isActive: true,
        },
      ]);
      return;
    }

    if (type === 'accessories') {
      this.drawerVariants.update((vars) => [
        ...vars,
        {
          sku: `${baseSku || 'ACC'}-${vars.length + 1}`,
          name: 'Phân loại mới (10ml)',
          volumeMl: 10,
          price: 150000,
          stock: 30,
          isActive: true,
        },
      ]);
      return;
    }

    const existing = this.drawerVariants();
    const nextVol = suggestNextPerfumeVolume(existing.map((v) => v.volumeMl));
    const anchor = {
      volumeMl: Math.max(1, Number(this.drawerAnchorVolumeMl()) || 100),
      priceVnd: Math.max(0, Number(this.drawerAnchorPrice()) || 5000000),
    };
    const autoPrice = calculateDecantVariantPrice(nextVol, anchor);

    this.drawerVariants.update((vars) => [
      ...vars,
      {
        sku: `${baseSku || 'AUT'}-${nextVol}ML`,
        name: `${nextVol}ml`,
        volumeMl: nextVol,
        price: autoPrice,
        stock: nextVol >= 50 ? 10 : 25,
        isActive: true,
      },
    ]);
  }

  hasStandardVolume(vol: number): boolean {
    return this.drawerVariants().some((v) => Math.round(Number(v.volumeMl)) === vol);
  }

  addQuickStandardVolume(vol: number): void {
    if (this.hasStandardVolume(vol)) return;
    const baseSku = (this.drawerName() || 'AUT')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    const anchor = {
      volumeMl: Math.max(1, Number(this.drawerAnchorVolumeMl()) || 100),
      priceVnd: Math.max(0, Number(this.drawerAnchorPrice()) || 5000000),
    };
    const autoPrice = calculateDecantVariantPrice(vol, anchor);

    this.drawerVariants.update((vars) =>
      [
        ...vars,
        {
          sku: `${baseSku || 'AUT'}-${vol}ML`,
          name: `${vol}ml`,
          volumeMl: vol,
          price: autoPrice,
          stock: vol >= 50 ? 10 : 25,
          isActive: true,
        },
      ].sort((a, b) => Number(a.volumeMl) - Number(b.volumeMl))
    );
  }

  onAnchorChange(nextVolumeMl: number, nextPrice: number): void {
    const safeVol = Math.max(50, Number(nextVolumeMl) || 100);
    const safePrice = Math.max(0, Number(nextPrice) || 0);
    this.drawerAnchorVolumeMl.set(safeVol);
    this.drawerAnchorPrice.set(safePrice);

    if (this.autoRecalculateDecants() && safePrice > 0) {
      this.applyAnchorPricingToVariants(false);
    }
  }

  getVariantTierBadge(volumeMl: number): string {
    const vol = Number(volumeMl) || 0;
    if (vol >= 50) return 'Fullbox gốc';
    const tier = getDecantPricingTier(vol);
    if (vol <= 2) return `Sample ×${tier.multiplier}`;
    if (vol <= 5) return `Chiết ×${tier.multiplier}`;
    if (vol <= 10) return `Chủ lực ×${tier.multiplier}`;
    return `Chiết ×${tier.multiplier}`;
  }

  getPricePerMl(v: AdminProductVariant): number {
    const vol = Math.max(1, Number(v.volumeMl) || 1);
    const price = Math.max(0, Number(v.price) || 0);
    return Math.round(price / vol);
  }

  private applyAnchorPricingToVariants(showFeedback: boolean): void {
    if (this.drawerType() !== 'perfumes') return;
    const anchor = {
      volumeMl: Math.max(1, Number(this.drawerAnchorVolumeMl()) || 100),
      priceVnd: Math.max(0, Number(this.drawerAnchorPrice()) || 0),
    };
    if (anchor.priceVnd <= 0) {
      if (showFeedback) {
        this.showToast('Vui lòng nhập Giá niêm yết chai gốc (> 0₫) để tính giá chiết.');
      }
      return;
    }

    const updated = this.drawerVariants().map((v) => {
      const vol = Number(v.volumeMl);
      if (vol === anchor.volumeMl) {
        return { ...v, price: anchor.priceVnd };
      }
      if (vol >= 50) {
        return v;
      }
      return {
        ...v,
        price: calculateDecantVariantPrice(vol, anchor),
      };
    });

    this.drawerVariants.set(updated);
    if (showFeedback) {
      const perMl = Math.round(anchor.priceVnd / anchor.volumeMl).toLocaleString('vi-VN');
      this.showToast(
        `Đã tính lại giá các size chiết theo chai gốc ${anchor.volumeMl}ml (${perMl}₫/ml, hao hụt 4% + phí vỏ/tem).`
      );
    }
  }

  /**
   * Tự động tính lại giá khi Admin thay đổi dung tích (ml) của một dòng biến thể nước hoa.
   */
  onVariantVolumeChange(index: number, rawVolume: number): void {
    const volumeMl = Math.max(1, Number(rawVolume) || 1);
    const current = this.drawerVariants();
    const target = current[index];
    if (!target) return;

    target.volumeMl = volumeMl;
    target.name = `${volumeMl}ml`;

    if (this.drawerType() === 'perfumes') {
      const anchor = {
        volumeMl: Math.max(1, Number(this.drawerAnchorVolumeMl()) || 100),
        priceVnd: Math.max(0, Number(this.drawerAnchorPrice()) || 0),
      };
      if (anchor.priceVnd > 0 && volumeMl < 50) {
        target.price = calculateDecantVariantPrice(volumeMl, anchor);
      }
      const baseSku = (this.drawerName() || 'AUT')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8);
      if (!target.sku || /^(AUT|NEW|[A-Z0-9]{1,8})-\d+ML$/i.test(target.sku)) {
        target.sku = `${baseSku || 'AUT'}-${volumeMl}ML`;
      }
    }

    this.drawerVariants.set([...current]);
  }

  /**
   * Áp dụng công thức tính giá chiết (hao hụt 4% + hệ số theo dung tích + phí vỏ/tem)
   * cho toàn bộ các biến thể chiết (< 50ml) dựa trên Mỏ Neo Giá Fullbox.
   */
  recalculateDecantPricesFromAnchor(): void {
    this.applyAnchorPricingToVariants(true);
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
    if (!/^(https?:\/\/|\/|assets\/|data:image\/)/i.test(url)) {
      this.showToast('Vui lòng nhập đường dẫn ảnh hợp lệ (https://..., /images/... hoặc assets/...).');
      return;
    }
    this.drawerImages.update((imgs) => [...imgs, url]);
    this.newImageUrl.set('');
  }

  /** Tải trực tiếp ảnh sản phẩm từ máy tính (JPG/PNG/WebP, tối đa 2MB mỗi ảnh) */
  onDrawerImageFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (files.length === 0) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    const maxSizeBytes = 2 * 1024 * 1024;
    let addedCount = 0;

    for (const file of files) {
      if (!allowedTypes.includes(file.type)) {
        this.showToast(`File "${file.name}" không hỗ trợ. Chỉ nhận ảnh JPG, PNG hoặc WebP.`);
        continue;
      }
      if (file.size > maxSizeBytes) {
        this.showToast(`Ảnh "${file.name}" vượt quá giới hạn 2MB.`);
        continue;
      }

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          this.drawerImages.update((imgs) => [...imgs, reader.result as string]);
          addedCount++;
          if (addedCount === 1) {
            this.showToast('Đã thêm ảnh từ máy tính vào thư viện sản phẩm.');
          }
        }
      };
      reader.readAsDataURL(file);
    }

    input.value = '';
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

    const type = this.drawerType();
    const cleanedVariants: AdminProductVariant[] = [];
    const seenVolumes = new Set<number>();
    const seenSkus = new Set<string>();

    for (const v of this.drawerVariants()) {
      const rawVol = Number(v.volumeMl) || 10;
      const volumeMl = Math.max(1, rawVol);
      const labelText = (v.name || '').trim() || `${volumeMl}ml`;
      const skuClean = (v.sku || '').trim().toUpperCase();
      const price = Number(v.price) || 0;
      const stock = Math.max(0, Math.floor(Number(v.stock) || 0));

      if (type === 'perfumes' && seenVolumes.has(volumeMl)) {
        this.showToast(`Trùng lặp dung tích ${volumeMl}ml! Mỗi sản phẩm chỉ có 1 biến thể cho mỗi dung tích (ERD 2.5).`);
        return;
      }
      seenVolumes.add(volumeMl);

      if (skuClean && seenSkus.has(skuClean)) {
        this.showToast(`Trùng lặp mã SKU "${skuClean}" trong danh sách biến thể.`);
        return;
      }
      if (skuClean) seenSkus.add(skuClean);

      cleanedVariants.push({
        ...v,
        sku: skuClean || `${(this.drawerSlug() || 'AUT').slice(0, 8).toUpperCase()}-${volumeMl}ML`,
        volumeMl,
        name: type === 'perfumes' ? `${volumeMl}ml` : labelText,
        price,
        stock,
      });
    }

    if (type === 'perfumes') {
      cleanedVariants.sort((a, b) => a.volumeMl - b.volumeMl);
      this.drawerVariants.set(cleanedVariants);
    }

    const apiGender =
      this.drawerGender() === 'MALE' ? 'Men' : this.drawerGender() === 'FEMALE' ? 'Women' : 'Unisex';

    let finalDescription = this.drawerDescription().trim();
    if (type === 'coffret') {
      const picked = this.drawerSelectedPerfumeNames();
      const pickedText = picked.length > 0 ? `Tuyển tập gồm: ${picked.join(', ')}.` : '';
      if (pickedText && !finalDescription.includes('Tuyển tập gồm:')) {
        finalDescription = finalDescription ? `${pickedText} ${finalDescription}` : pickedText;
      }
      if (!finalDescription) {
        finalDescription = 'Hộp quà tặng tuyển tập trải nghiệm mùi hương kèm hộp nhung & thiệp sáp Authentic.';
      }
    } else if (type === 'accessories') {
      if (!finalDescription) {
        finalDescription = 'Phụ kiện san chiết & bảo vệ ống chiết chế tác thủ công cao cấp từ Authentic Atelier.';
      }
    } else if (!finalDescription) {
      finalDescription = 'Hương thơm chế tác cao cấp.';
    }

    const fallbackGenderCatId =
      apiGender === 'Men' ? 'CAT-MEN' : apiGender === 'Women' ? 'CAT-WOMEN' : 'CAT-UNISEX';
    const finalCategoryId =
      type === 'coffret'
        ? 'CAT-COFFRET'
        : type === 'accessories'
          ? 'CAT-ACCESSORY'
          : this.drawerCategoryId() || fallbackGenderCatId;

    const productImages = this.drawerImages().map((link, idx) => ({
      link,
      isPrimary: idx === 0,
      sortOrder: idx,
    }));

    const payload: Record<string, unknown> = {
      name: this.drawerName().trim(),
      slug: this.drawerSlug().trim() || undefined,
      brandId: this.drawerBrandId() || undefined,
      brand: this.drawerBrand().trim(),
      categoryId: finalCategoryId,
      concentration: type === 'perfumes' ? this.drawerConcentration() : 'EDP',
      gender: type === 'perfumes' ? apiGender : 'Unisex',
      description: finalDescription,
      isHot: this.drawerIsHot(),
      isFeatured: this.drawerIsHot(),
      isActive: this.drawerIsActive(),
      images: this.drawerImages(),
      productImages,
      thumbnail: this.drawerImages()[0] || 'assets/images/default-perfume.jpg',
      scentNotes:
        type === 'perfumes'
          ? {
              topNotes: this.drawerTopNotes(),
              heartNotes: this.drawerHeartNotes(),
              baseNotes: this.drawerBaseNotes(),
            }
          : { topNotes: [], heartNotes: [], baseNotes: [] },
      variants: cleanedVariants.map((v) => ({
        id: v.id,
        sku: v.sku.trim(),
        barcode: v.sku.trim(),
        label: type === 'perfumes' ? `${v.volumeMl}ml ${v.volumeMl < 50 ? 'Chiết' : 'Fullbox'}` : v.name,
        volumeMl: v.volumeMl,
        isDecant: type === 'perfumes' ? v.volumeMl < 50 : true,
        price: v.price,
        stock: v.stock,
        isAvailable: v.stock > 0 && v.isActive,
        isActive: v.isActive,
      })),
    };

    const id = this.editingProductId();
    const fragLinksToSave = this.drawerFragranceLinks().map((l) => ({
      fragranceId: l.fragranceId,
      scentLayer: l.scentLayer,
    }));
    this.isSaving.set(true);

    if (id) {
      this.apiService
        .updatePerfumeApi(id, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            if (type === 'perfumes') {
              this.apiService
                .replaceProductFragrances(id, fragLinksToSave)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe();
            }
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
            if (type === 'perfumes' && fragLinksToSave.length > 0) {
              this.apiService
                .replaceProductFragrances(created.id, fragLinksToSave)
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe();
            }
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
