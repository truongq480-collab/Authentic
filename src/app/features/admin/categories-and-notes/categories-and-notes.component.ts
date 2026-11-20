/**
 * @file categories-and-notes.component.ts
 * @description Quản Lý Thương Hiệu, Danh Mục & Nốt Hương (Admin Brands, Categories & Fragrance Notes).
 * Tuân thủ 100% Sơ đồ ERD 17 bảng:
 * - Bảng 2.1 `brands`: Thương hiệu (id, name, country, logo, is_active)
 * - Bảng 2.2 `categories`: Danh mục sản phẩm (id, name, slug, is_active)
 * - Bảng 2.6 `fragrance` & 2.7 `product_fragrance`: Thư viện nốt hương 3 tầng (TOP, HEART, BASE)
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { BrandInfo } from '../../../core/models/brand.model';
import { Category } from '../../../core/models/category.model';
import { Product } from '../../../core/models/product.model';

/** Hồ sơ thương hiệu theo chuẩn Bảng 2.1 `brands` */
export interface AdminBrandItem {
  id: string;
  initials: string;
  name: string;
  country: string;
  description: string;
  logo: string;
  isActive: boolean;
  productCount: number;
  totalVariantStock: number;
  topProductsText: string;
}

/** Nốt hương 3 tầng trích xuất từ `product_fragrance` (TOP / HEART / BASE) */
export interface AdminScentNote {
  id: string;
  symbol: string;
  name: string;
  tier: 'top' | 'heart' | 'base';
  productCount: number;
  productNames: string[];
}

@Component({
  selector: 'app-admin-categories-and-notes',
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './categories-and-notes.component.html',
  styleUrl: './categories-and-notes.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesAndNotesComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  /** Tab điều hướng 3 thực thể chuẩn ERD: brands | categories | notes */
  readonly activeTab = signal<'brands' | 'categories' | 'notes'>('brands');

  /** Modal thêm/sửa thương hiệu hoặc danh mục */
  readonly activeModal = signal<'brand' | 'category' | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);

  /** Dữ liệu gốc nạp từ MongoDB */
  private readonly rawBrands = signal<BrandInfo[]>([]);
  private readonly rawProducts = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);

  // --- TAB 1: THƯƠNG HIỆU (BRANDS) ---
  readonly brandSearchQuery = signal<string>('');
  readonly brandCountryFilter = signal<string>('all');
  readonly brandSortOption = signal<'name-asc' | 'name-desc' | 'products-desc' | 'stock-desc'>('name-asc');
  readonly brandPage = signal<number>(1);
  readonly brandPageSize = signal<number>(6);

  readonly brands = computed<AdminBrandItem[]>(() => {
    const prods = this.rawProducts();
    return this.rawBrands().map((b) => {
      const brandProds = prods.filter(
        (p) =>
          p.brand.toLowerCase() === b.name.toLowerCase() ||
          (b.slug && p.brand.toLowerCase() === b.slug.toLowerCase())
      );
      const totalVariantStock = brandProds.reduce(
        (sum, p) =>
          sum + (p.variants || []).reduce((vSum, v) => vSum + (typeof v.stock === 'number' ? v.stock : 0), 0),
        0
      );
      const topProductsText =
        brandProds.length > 0
          ? brandProds
              .map((p) => p.name)
              .slice(0, 2)
              .join(', ')
          : 'Chưa có sản phẩm';

      const rawObj = b as unknown as Record<string, unknown>;
      const isActive = rawObj['isActive'] !== false;

      return {
        id: b.id,
        initials: this.buildCleanInitials(b.name),
        name: b.name,
        country: b.country || 'Quốc tế',
        description: b.description || '',
        logo: b.logo || '',
        isActive,
        productCount: brandProds.length,
        totalVariantStock,
        topProductsText,
      };
    });
  });

  /** Danh sách quốc gia động từ dữ liệu thật trong DB */
  readonly availableCountries = computed<string[]>(() => {
    const set = new Set<string>();
    for (const b of this.brands()) {
      if (b.country) set.add(b.country);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  });

  readonly filteredBrands = computed<AdminBrandItem[]>(() => {
    const q = this.brandSearchQuery().toLowerCase().trim();
    const country = this.brandCountryFilter();
    const sort = this.brandSortOption();

    const filtered = this.brands().filter((b) => {
      const matchQ =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.country.toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q);
      const matchCountry = country === 'all' || b.country === country;
      return matchQ && matchCountry;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'name-desc':
          return b.name.localeCompare(a.name, 'vi');
        case 'products-desc':
          return b.productCount - a.productCount || a.name.localeCompare(b.name, 'vi');
        case 'stock-desc':
          return b.totalVariantStock - a.totalVariantStock || a.name.localeCompare(b.name, 'vi');
        default:
          return a.name.localeCompare(b.name, 'vi');
      }
    });
  });

  readonly pagedBrands = computed<AdminBrandItem[]>(() => {
    const start = (this.brandPage() - 1) * this.brandPageSize();
    return this.filteredBrands().slice(start, start + this.brandPageSize());
  });

  // --- TAB 2: DANH MỤC (CATEGORIES - BẢNG 2.2 ERD) ---
  readonly categorySearchQuery = signal<string>('');
  readonly categoryStatusFilter = signal<'all' | 'active' | 'hidden'>('all');

  readonly filteredCategories = computed<Category[]>(() => {
    const q = this.categorySearchQuery().toLowerCase().trim();
    const st = this.categoryStatusFilter();
    return this.categories().filter((c) => {
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q);
      const matchStatus =
        st === 'all' || (st === 'active' && c.isActive !== false) || (st === 'hidden' && c.isActive === false);
      return matchQ && matchStatus;
    });
  });

  // --- TAB 3: THƯ VIỆN NỐT HƯƠNG (FRAGRANCE - BẢNG 2.6 & 2.7 ERD) ---
  readonly noteSearchQuery = signal<string>('');
  readonly noteStageFilter = signal<'all' | 'top' | 'heart' | 'base'>('all');
  readonly selectedNotePreview = signal<AdminScentNote | null>(null);

  readonly notes = computed<AdminScentNote[]>(() => {
    const prods = this.rawProducts();
    const noteMap = new Map<string, AdminScentNote>();

    const registerNote = (tier: 'top' | 'heart' | 'base', rawName: string, productName: string) => {
      const cleanName = rawName.trim();
      if (!cleanName) return;
      const key = `${tier}-${cleanName.toLowerCase()}`;
      const existing = noteMap.get(key);
      if (existing) {
        if (!existing.productNames.includes(productName)) {
          existing.productNames.push(productName);
          existing.productCount = existing.productNames.length;
        }
      } else {
        noteMap.set(key, {
          id: `${tier}-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          symbol: this.buildCleanInitials(cleanName),
          name: cleanName,
          tier,
          productCount: 1,
          productNames: [productName],
        });
      }
    };

    for (const p of prods) {
      p.scentNotes?.top?.forEach((n) => registerNote('top', n, p.name));
      p.scentNotes?.middle?.forEach((n) => registerNote('heart', n, p.name));
      p.scentNotes?.base?.forEach((n) => registerNote('base', n, p.name));
    }

    return Array.from(noteMap.values()).sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name, 'vi'));
  });

  readonly filteredTopNotes = computed(() => {
    const q = this.noteSearchQuery().toLowerCase().trim();
    return this.notes().filter((n) => n.tier === 'top' && (!q || n.name.toLowerCase().includes(q)));
  });

  readonly filteredHeartNotes = computed(() => {
    const q = this.noteSearchQuery().toLowerCase().trim();
    return this.notes().filter((n) => n.tier === 'heart' && (!q || n.name.toLowerCase().includes(q)));
  });

  readonly filteredBaseNotes = computed(() => {
    const q = this.noteSearchQuery().toLowerCase().trim();
    return this.notes().filter((n) => n.tier === 'base' && (!q || n.name.toLowerCase().includes(q)));
  });

  // --- 4 KPI THẬT 100% TỪ MONGODB ---
  readonly activeBrandsCount = computed(() => this.brands().filter((b) => b.isActive).length);
  readonly activeCategoriesCount = computed(() => this.categories().filter((c) => c.isActive !== false).length);
  readonly totalProductsCount = computed(() => this.rawProducts().length);
  readonly totalVariantsCount = computed(() =>
    this.rawProducts().reduce((sum, p) => sum + (p.variants?.length || 0), 0)
  );

  // --- FORM MODAL: BRAND (CREATE / EDIT) ---
  readonly editingBrandId = signal<string | null>(null);
  readonly formBrandName = signal<string>('');
  readonly formBrandCountry = signal<string>('Pháp');
  readonly formBrandLogo = signal<string>('');
  readonly formBrandDescription = signal<string>('');

  // --- FORM MODAL: CATEGORY (CREATE / EDIT) ---
  readonly editingCategoryId = signal<string | null>(null);
  readonly formCategoryName = signal<string>('');
  readonly formCategorySlug = signal<string>('');
  readonly formCategoryDescription = signal<string>('');

  ngOnInit(): void {
    this.apiService
      .fetchBrands(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => this.rawBrands.set(list || []));

    this.apiService
      .fetchProducts({ includeInactive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => this.rawProducts.set(prods || []));

    this.apiService
      .getCategories(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cats) => this.categories.set(cats || []));
  }

  /**
   * Tạo ký tự viết tắt sạch (loại bỏ dấu ngoặc đơn, ký tự đặc biệt để không bao giờ sinh "Q(")
   */
  private buildCleanInitials(text: string): string {
    const words = text
      .replace(/[()[\]{}.,/\\-]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0);
    if (words.length === 0) return 'AU';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  switchTab(tab: 'brands' | 'categories' | 'notes'): void {
    this.activeTab.set(tab);
    this.selectedNotePreview.set(null);
  }

  onBrandFilterChange(): void {
    this.brandPage.set(1);
  }

  // --- MODAL HANDLERS: BRAND ---
  openBrandModal(item?: AdminBrandItem): void {
    if (item) {
      this.editingBrandId.set(item.id);
      this.formBrandName.set(item.name);
      this.formBrandCountry.set(item.country);
      this.formBrandLogo.set(item.logo);
      this.formBrandDescription.set(item.description);
    } else {
      this.editingBrandId.set(null);
      this.formBrandName.set('');
      this.formBrandCountry.set('Pháp');
      this.formBrandLogo.set('');
      this.formBrandDescription.set('');
    }
    this.activeModal.set('brand');
  }

  saveBrand(): void {
    if (this.isSaving()) return;
    const name = this.formBrandName().trim();
    if (!name) {
      this.showToast('Vui lòng nhập tên thương hiệu!');
      return;
    }

    const payload = {
      name,
      country: this.formBrandCountry().trim() || 'Quốc tế',
      logo: this.formBrandLogo().trim() || 'assets/images/default-brand.png',
      description: this.formBrandDescription().trim() || `Nhà hương Niche ${name}`,
    };

    const editId = this.editingBrandId();
    this.isSaving.set(true);

    if (editId) {
      this.apiService
        .updateBrandApi(editId, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            this.rawBrands.update((list) => list.map((b) => (b.id === editId ? updated : b)));
            this.closeModal();
            this.showToast(`Đã cập nhật thương hiệu "${updated.name}" vào MongoDB!`);
          } else {
            this.showToast('Không thể cập nhật thương hiệu. Vui lòng kiểm tra kết nối Backend.');
          }
        });
    } else {
      this.apiService
        .createBrandApi(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            this.rawBrands.update((list) => [created, ...list]);
            this.brandPage.set(1);
            this.closeModal();
            this.showToast(`Đã thêm thương hiệu "${created.name}" vào cơ sở dữ liệu!`);
          } else {
            this.showToast('Không thể tạo thương hiệu (có thể tên đã tồn tại hoặc lỗi máy chủ).');
          }
        });
    }
  }

  toggleBrandVisibility(item: AdminBrandItem): void {
    const nextActive = !item.isActive;
    this.apiService
      .updateBrandApi(item.id, { isActive: nextActive })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          this.rawBrands.update((list) => list.map((b) => (b.id === item.id ? updated : b)));
          this.showToast(
            nextActive ? `Đã bật hiển thị "${item.name}".` : `Đã tạm ẩn thương hiệu "${item.name}".`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái thương hiệu.');
        }
      });
  }

  // --- MODAL HANDLERS: CATEGORY ---
  openCategoryModal(cat?: Category): void {
    if (cat) {
      this.editingCategoryId.set(cat.id);
      this.formCategoryName.set(cat.name);
      this.formCategorySlug.set(cat.slug);
      this.formCategoryDescription.set(cat.description || '');
    } else {
      this.editingCategoryId.set(null);
      this.formCategoryName.set('');
      this.formCategorySlug.set('');
      this.formCategoryDescription.set('');
    }
    this.activeModal.set('category');
  }

  saveCategory(): void {
    if (this.isSaving()) return;
    const name = this.formCategoryName().trim();
    if (!name) {
      this.showToast('Vui lòng nhập tên danh mục!');
      return;
    }

    const payload = {
      name,
      slug: this.formCategorySlug().trim() || undefined,
      description: this.formCategoryDescription().trim(),
    };

    const editId = this.editingCategoryId();
    this.isSaving.set(true);

    if (editId) {
      this.apiService
        .updateCategoryApi(editId, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            this.categories.update((list) => list.map((c) => (c.id === editId ? updated : c)));
            this.closeModal();
            this.showToast(`Đã cập nhật danh mục "${updated.name}" vào MongoDB!`);
          } else {
            this.showToast('Không thể cập nhật danh mục. Vui lòng kiểm tra kết nối Backend.');
          }
        });
    } else {
      this.apiService
        .createCategoryApi(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            this.categories.update((list) => [created, ...list]);
            this.closeModal();
            this.showToast(`Đã thêm danh mục "${created.name}" vào cơ sở dữ liệu!`);
          } else {
            this.showToast('Không thể tạo danh mục (có thể slug đã tồn tại hoặc lỗi máy chủ).');
          }
        });
    }
  }

  toggleCategoryVisibility(cat: Category): void {
    const nextActive = cat.isActive === false;
    this.apiService
      .updateCategoryApi(cat.id, { isActive: nextActive })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          this.categories.update((list) => list.map((c) => (c.id === cat.id ? updated : c)));
          this.showToast(
            nextActive ? `Đã bật hiển thị danh mục "${cat.name}".` : `Đã tạm ẩn danh mục "${cat.name}".`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái danh mục.');
        }
      });
  }

  closeModal(): void {
    this.activeModal.set(null);
  }

  selectNotePreview(note: AdminScentNote): void {
    this.selectedNotePreview.set(this.selectedNotePreview()?.id === note.id ? null : note);
  }

  exportBrandsCsv(): void {
    const rows = [
      ['Mã', 'Thương hiệu', 'Quốc gia', 'Số sản phẩm', 'Tổng tồn kho (volume)', 'Trạng thái'],
      ...this.filteredBrands().map((b) => [
        b.id,
        b.name,
        b.country,
        String(b.productCount),
        String(b.totalVariantStock),
        b.isActive ? 'Đang hiển thị' : 'Tạm ẩn',
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `authentic-brands-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Đã xuất tệp CSV gồm ${this.filteredBrands().length} thương hiệu!`);
  }

  showToast(message: string): void {
    this.toastMessage.set(message);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
