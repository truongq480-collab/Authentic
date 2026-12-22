// [FLOW-07] Quản lý Sản phẩm & Giá chiết — Quản lý Thương hiệu, Danh mục (kèm ảnh) & Nhóm hương (/admin/categories-and-notes)
/**
 * @file categories-and-notes.component.ts
 * @description Quản Lý Thương Hiệu, Danh Mục & Nốt Hương (Admin Brands, Categories & Fragrance Notes).
 * Tuân thủ 100% Sơ đồ ERD 17 bảng:
 * - Bảng 2.1 `brands`: Thương hiệu (id, name, country, logo, is_active)
 * - Bảng 2.2 `categories`: Danh mục sản phẩm (id, name, slug, is_active)
 * - Bảng 2.6 `fragrance` & 2.7 `product_fragrance`: Danh mục nốt hương độc lập (id, name, is_active) & phân tầng TOP/HEART/BASE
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
import { FragranceGroup } from '../../../core/models/fragrance-group.model';
import { FragranceNote, FragranceLayer } from '../../../core/models/fragrance.model';
import { Product } from '../../../core/models/product.model';

/** Hồ sơ thương hiệu theo chuẩn Bảng 2.1 `brands` */
export interface AdminBrandItem {
  id: string;
  initials: string;
  name: string;
  country: string;
  description: string;
  logo: string;
  hasLogoImage: boolean;
  isActive: boolean;
  productCount: number;
  totalVariantStock: number;
  topProductsText: string;
}

/** Nốt hương chuẩn Bảng 2.6 `fragrance` kết hợp thống kê liên kết từ `product_fragrance` */
export interface AdminScentNote {
  id: string;
  symbol: string;
  name: string;
  tier: 'top' | 'heart' | 'base';
  defaultLayer: FragranceLayer;
  fragranceGroupId: string;
  fragranceGroupName: string;
  isActive: boolean;
  isPersisted: boolean;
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

  /** Tab điều hướng 3 thực thể chuẩn ERD: brands | categories | groups */
  readonly activeTab = signal<'brands' | 'categories' | 'groups'>('brands');

  /** Modal thêm/sửa thương hiệu, danh mục, nhóm hương hoặc nốt hương */
  readonly activeModal = signal<'brand' | 'category' | 'group' | 'note' | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);

  /** Dữ liệu gốc nạp từ MongoDB */
  private readonly rawBrands = signal<BrandInfo[]>([]);
  private readonly rawProducts = signal<Product[]>([]);
  private readonly rawFragrances = signal<FragranceNote[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly fragranceGroups = signal<FragranceGroup[]>([]);

  // --- TAB 3: NHÓM HƯƠNG (FRAGRANCE_GROUP - BẢNG 2.7 ERD) ---
  readonly groupSearchQuery = signal<string>('');
  readonly groupStatusFilter = signal<'all' | 'active' | 'hidden'>('all');

  readonly activeGroupsCount = computed<number>(
    () => this.fragranceGroups().filter((g) => g.isActive !== false).length
  );

  readonly filteredGroups = computed<FragranceGroup[]>(() => {
    const q = this.groupSearchQuery().toLowerCase().trim();
    const st = this.groupStatusFilter();
    return this.fragranceGroups().filter((g) => {
      const matchQ =
        !q ||
        g.name.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q);
      const matchStatus =
        st === 'all' || (st === 'active' && g.isActive !== false) || (st === 'hidden' && g.isActive === false);
      return matchQ && matchStatus;
    });
  });

  readonly groupNoteCounts = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const f of this.rawFragrances()) {
      if (f.fragranceGroupId) {
        counts[f.fragranceGroupId] = (counts[f.fragranceGroupId] || 0) + 1;
      }
    }
    return counts;
  });

  /** Theo dõi các logo bị lỗi tải ảnh để fallback sang chữ viết tắt */
  readonly brokenLogoIds = signal<Set<string>>(new Set());

  // --- TAB 1: THƯƠNG HIỆU (BRANDS) ---
  readonly brandSearchQuery = signal<string>('');
  readonly brandCountryFilter = signal<string>('all');
  readonly brandSortOption = signal<'name-asc' | 'name-desc' | 'products-desc' | 'stock-desc'>('name-asc');
  readonly brandPage = signal<number>(1);
  readonly brandPageSize = signal<number>(6);

  readonly brands = computed<AdminBrandItem[]>(() => {
    const prods = this.rawProducts();
    const broken = this.brokenLogoIds();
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
      const logo = (b.logo || '').trim();
      const hasLogoImage =
        Boolean(logo) &&
        !logo.includes('default-brand') &&
        /^https?:\/\/|^assets\//i.test(logo) &&
        !broken.has(b.id);

      return {
        id: b.id,
        initials: this.buildCleanInitials(b.name),
        name: b.name,
        country: b.country || 'Quốc tế',
        description: b.description || '',
        logo,
        hasLogoImage,
        isActive,
        productCount: brandProds.length,
        totalVariantStock,
        topProductsText,
      };
    });
  });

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

  /**
   * Đếm số sản phẩm thực tế thuộc từng danh mục (ERD Bảng 2.2 categories: Nam / Nữ / Unisex).
   */
  readonly categoryProductCounts = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = {};

    for (const p of this.rawProducts()) {
      const raw = p as unknown as Record<string, unknown>;
      const explicitCatId = typeof raw['categoryId'] === 'string' ? raw['categoryId'].trim() : '';
      let catId = explicitCatId;
      if (!catId) {
        const g = (p.gender || '').toLowerCase();
        catId =
          g === 'men' || g === 'nam' || g === 'male'
            ? 'CAT-MEN'
            : g === 'women' || g === 'nữ' || g === 'nu' || g === 'female'
              ? 'CAT-WOMEN'
              : 'CAT-UNISEX';
      }
      counts[catId] = (counts[catId] || 0) + 1;
    }

    return counts;
  });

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

  /**
   * Tổng hợp thư viện nốt hương:
   * - Ưu tiên bản ghi thực tế từ bảng `fragrances` (/api/v1/fragrances)
   * - Gắn kèm thống kê sản phẩm sử dụng từ `perfumes.scentNotes` (product_fragrance)
   */
  readonly notes = computed<AdminScentNote[]>(() => {
    const prods = this.rawProducts();
    const dbFragrances = this.rawFragrances();

    const usageMap = new Map<string, string[]>();
    const addUsage = (rawName: string, productName: string) => {
      const key = rawName.trim().toLowerCase();
      if (!key) return;
      const list = usageMap.get(key) || [];
      if (!list.includes(productName)) list.push(productName);
      usageMap.set(key, list);
    };

    for (const p of prods) {
      p.scentNotes?.top?.forEach((n) => addUsage(n, p.name));
      p.scentNotes?.middle?.forEach((n) => addUsage(n, p.name));
      p.scentNotes?.base?.forEach((n) => addUsage(n, p.name));
    }

    if (dbFragrances.length > 0) {
      const groupMap = new Map(this.fragranceGroups().map((g) => [g.id, g.name]));
      return dbFragrances
        .map((f) => {
          const linked = usageMap.get(f.name.trim().toLowerCase()) || [];
          const tier: 'top' | 'heart' | 'base' =
            f.defaultLayer === 'TOP' ? 'top' : f.defaultLayer === 'BASE' ? 'base' : 'heart';
          const gid = f.fragranceGroupId || 'GRP-WOODY';
          return {
            id: f.id,
            symbol: this.buildCleanInitials(f.name),
            name: f.name,
            tier,
            defaultLayer: f.defaultLayer,
            fragranceGroupId: gid,
            fragranceGroupName: groupMap.get(gid) || '',
            isActive: f.isActive !== false,
            isPersisted: true,
            productCount: linked.length,
            productNames: linked,
          };
        })
        .sort((a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name, 'vi'));
    }

    // Fallback khi backend chưa khởi động lại route /api/v1/fragrances
    const fallbackMap = new Map<string, AdminScentNote>();
    const registerFallback = (tier: 'top' | 'heart' | 'base', rawName: string, productName: string) => {
      const cleanName = rawName.trim();
      if (!cleanName) return;
      const key = `${tier}-${cleanName.toLowerCase()}`;
      const existing = fallbackMap.get(key);
      if (existing) {
        if (!existing.productNames.includes(productName)) {
          existing.productNames.push(productName);
          existing.productCount = existing.productNames.length;
        }
      } else {
        fallbackMap.set(key, {
          id: `${tier}-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
          symbol: this.buildCleanInitials(cleanName),
          name: cleanName,
          tier,
          defaultLayer: tier === 'top' ? 'TOP' : tier === 'base' ? 'BASE' : 'HEART',
          fragranceGroupId: 'GRP-WOODY',
          fragranceGroupName: '',
          isActive: true,
          isPersisted: false,
          productCount: 1,
          productNames: [productName],
        });
      }
    };

    for (const p of prods) {
      p.scentNotes?.top?.forEach((n) => registerFallback('top', n, p.name));
      p.scentNotes?.middle?.forEach((n) => registerFallback('heart', n, p.name));
      p.scentNotes?.base?.forEach((n) => registerFallback('base', n, p.name));
    }

    return Array.from(fallbackMap.values()).sort(
      (a, b) => b.productCount - a.productCount || a.name.localeCompare(b.name, 'vi')
    );
  });

  /** Tổng số nốt theo tầng cố định cho KPI Card (KHÔNG thay đổi khi tìm kiếm) */
  readonly totalTopNotesCount = computed(() => this.notes().filter((n) => n.tier === 'top').length);
  readonly totalHeartNotesCount = computed(() => this.notes().filter((n) => n.tier === 'heart').length);
  readonly totalBaseNotesCount = computed(() => this.notes().filter((n) => n.tier === 'base').length);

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

  // --- FORM MODAL: BRAND ---
  readonly editingBrandId = signal<string | null>(null);
  readonly formBrandName = signal<string>('');
  readonly formBrandCountry = signal<string>('Pháp');
  readonly formBrandLogo = signal<string>('');
  readonly formBrandDescription = signal<string>('');

  // --- FORM MODAL: CATEGORY ---
  readonly editingCategoryId = signal<string | null>(null);
  readonly formCategoryName = signal<string>('');
  readonly formCategorySlug = signal<string>('');
  readonly formCategoryDescription = signal<string>('');
  readonly formCategoryImage = signal<string>('');
  readonly categoryUploadError = signal<string | null>(null);
  readonly brandUploadError = signal<string | null>(null);

  // --- FORM MODAL: FRAGRANCE GROUP (ERD Bảng 2.7 fragrance_group) ---
  readonly editingGroupId = signal<string | null>(null);
  readonly formGroupName = signal<string>('');
  readonly formGroupSlug = signal<string>('');

  // --- FORM MODAL: FRAGRANCE NOTE (ERD Bảng 2.6) ---
  readonly editingNoteId = signal<string | null>(null);
  readonly formNoteName = signal<string>('');
  readonly formNoteLayer = signal<FragranceLayer>('TOP');
  readonly formNoteGroupId = signal<string>('GRP-WOODY');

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

    this.apiService
      .getFragranceGroups(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((groups) => this.fragranceGroups.set(groups || []));

    this.apiService
      .getFragrances(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((frags) => this.rawFragrances.set(frags || []));
  }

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

  onLogoError(brandId: string): void {
    this.brokenLogoIds.update((prev) => {
      const next = new Set(prev);
      next.add(brandId);
      return next;
    });
  }

  getCategoryProductCount(catId: string): number {
    return this.categoryProductCounts()[catId] || 0;
  }

  getGroupNoteCount(groupId: string): number {
    return this.groupNoteCounts()[groupId] || 0;
  }

  switchTab(tab: 'brands' | 'categories' | 'groups'): void {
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
    this.categoryUploadError.set(null);
    if (cat) {
      this.editingCategoryId.set(cat.id);
      this.formCategoryName.set(cat.name);
      this.formCategorySlug.set(cat.slug);
      this.formCategoryDescription.set(cat.description || '');
      this.formCategoryImage.set(cat.image || '');
    } else {
      this.editingCategoryId.set(null);
      this.formCategoryName.set('');
      this.formCategorySlug.set('');
      this.formCategoryDescription.set('');
      this.formCategoryImage.set('');
    }
    this.activeModal.set('category');
  }

  onBrandLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      this.brandUploadError.set('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.brandUploadError.set('Dung lượng logo không được vượt quá 2MB.');
      input.value = '';
      return;
    }

    this.brandUploadError.set(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.formBrandLogo.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  onCategoryImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      this.categoryUploadError.set('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.categoryUploadError.set('Dung lượng ảnh không được vượt quá 2MB.');
      input.value = '';
      return;
    }

    this.categoryUploadError.set(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.formCategoryImage.set(reader.result);
      }
    };
    reader.readAsDataURL(file);
    input.value = '';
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
      image: this.formCategoryImage().trim(),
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

  // --- MODAL HANDLERS: FRAGRANCE GROUP (ERD Bảng 2.7 fragrance_group) ---
  openGroupModal(group?: FragranceGroup): void {
    if (group) {
      this.editingGroupId.set(group.id);
      this.formGroupName.set(group.name);
      this.formGroupSlug.set(group.slug);
    } else {
      this.editingGroupId.set(null);
      this.formGroupName.set('');
      this.formGroupSlug.set('');
    }
    this.activeModal.set('group');
  }

  saveGroup(): void {
    if (this.isSaving()) return;
    const name = this.formGroupName().trim();
    if (!name) {
      this.showToast('Vui lòng nhập tên nhóm hương!');
      return;
    }

    const payload = {
      name,
      slug: this.formGroupSlug().trim() || undefined,
    };

    const editId = this.editingGroupId();
    this.isSaving.set(true);

    if (editId) {
      this.apiService
        .updateFragranceGroupApi(editId, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            this.fragranceGroups.update((list) => list.map((g) => (g.id === editId ? updated : g)));
            this.closeModal();
            this.showToast(`Đã cập nhật nhóm hương "${updated.name}" vào MongoDB!`);
          } else {
            this.showToast('Không thể cập nhật nhóm hương (có thể tên hoặc slug bị trùng).');
          }
        });
    } else {
      this.apiService
        .createFragranceGroupApi(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            this.fragranceGroups.update((list) => [created, ...list]);
            this.closeModal();
            this.showToast(`Đã thêm nhóm hương "${created.name}" vào bảng fragrance_group!`);
          } else {
            this.showToast('Không thể tạo nhóm hương (có thể tên hoặc slug đã tồn tại).');
          }
        });
    }
  }

  toggleGroupVisibility(group: FragranceGroup): void {
    const nextActive = group.isActive === false;
    this.apiService
      .updateFragranceGroupApi(group.id, { isActive: nextActive })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          this.fragranceGroups.update((list) => list.map((g) => (g.id === group.id ? updated : g)));
          this.showToast(
            nextActive
              ? `Đã bật hiển thị nhóm hương "${group.name}" trên bộ lọc.`
              : `Đã tạm ẩn nhóm hương "${group.name}".`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái nhóm hương.');
        }
      });
  }

  // --- MODAL HANDLERS: FRAGRANCE NOTE (ERD Bảng 2.6 fragrance) ---
  openNoteModal(note?: AdminScentNote): void {
    const fallbackGroupId = this.fragranceGroups()[0]?.id || 'GRP-WOODY';
    if (note && note.isPersisted) {
      this.editingNoteId.set(note.id);
      this.formNoteName.set(note.name);
      this.formNoteLayer.set(note.defaultLayer);
      this.formNoteGroupId.set(note.fragranceGroupId || fallbackGroupId);
    } else {
      this.editingNoteId.set(null);
      this.formNoteName.set(note?.name || '');
      this.formNoteLayer.set(note?.defaultLayer || 'TOP');
      this.formNoteGroupId.set(note?.fragranceGroupId || fallbackGroupId);
    }
    this.activeModal.set('note');
  }

  saveNote(): void {
    if (this.isSaving()) return;
    const name = this.formNoteName().trim();
    if (!name) {
      this.showToast('Vui lòng nhập tên nốt hương!');
      return;
    }

    const payload = {
      name,
      defaultLayer: this.formNoteLayer(),
      fragranceGroupId: this.formNoteGroupId() || undefined,
    };
    const editId = this.editingNoteId();
    this.isSaving.set(true);

    if (editId) {
      this.apiService
        .updateFragranceApi(editId, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            this.rawFragrances.update((list) => list.map((f) => (f.id === editId ? updated : f)));
            this.closeModal();
            this.showToast(`Đã cập nhật nốt hương "${updated.name}" vào MongoDB!`);
          } else {
            this.showToast('Không thể cập nhật nốt hương (có thể trùng tên hoặc lỗi Backend).');
          }
        });
    } else {
      this.apiService
        .createFragranceApi(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            this.rawFragrances.update((list) => [created, ...list]);
            this.closeModal();
            this.showToast(`Đã thêm nốt hương "${created.name}" vào bảng fragrance!`);
          } else {
            this.showToast('Không thể tạo nốt hương (có thể tên đã tồn tại hoặc cần khởi động lại Backend).');
          }
        });
    }
  }

  toggleNoteVisibility(note: AdminScentNote, event: Event): void {
    event.stopPropagation();
    if (!note.isPersisted) {
      this.showToast('Vui lòng khởi động lại Backend để bật quản trị bảng fragrance.');
      return;
    }
    const nextActive = !note.isActive;
    this.apiService
      .updateFragranceApi(note.id, { isActive: nextActive })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          this.rawFragrances.update((list) => list.map((f) => (f.id === note.id ? updated : f)));
          this.showToast(
            nextActive ? `Đã bật sử dụng nốt "${note.name}".` : `Đã tạm ẩn nốt "${note.name}".`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái nốt hương.');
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
