// [FLOW-02] Khám phá & Sản phẩm — Danh mục nước hoa, bộ lọc, tìm kiếm & phân trang (/products)
import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit, DestroyRef, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DecimalPipe, NgOptimizedImage } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { BrandInfo } from '../../../core/models/brand.model';
import { Category } from '../../../core/models/category.model';
import { FragranceGroup } from '../../../core/models/fragrance-group.model';
import { FragranceNote } from '../../../core/models/fragrance.model';
import type { Banner } from '../../../core/models/banner.model';
import { isProductMatchSearch } from '../../../core/utils/vietnamese-search.util';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

export interface FilterChip {
  id: string;
  label: string;
  type: 'brand' | 'category' | 'gender' | 'concentration' | 'scentFamily' | 'price' | 'productType' | 'search';
}

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, FormsModule, CurrencyVndPipe, ProductCardComponent, PaginationComponent],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  /** Chỉ lấy nước hoa lẻ cho trang Bộ Sưu Tập /products (tách biệt với Bộ Quà Tặng CAT-COFFRET ở /gifts) */
  readonly allProducts = computed<Product[]>(() =>
    this.apiService
      .products()
      .filter((p) => p.categoryId !== 'CAT-COFFRET' && p.categoryId !== 'CAT-ACCESSORY')
  );
  readonly brands = this.apiService.brands;

  // Filter signals (Hỗ trợ multi-select cho các ô tích checkbox)
  readonly selectedBrands = signal<string[]>([]);
  readonly selectedProductTypes = signal<string[]>([]);
  readonly selectedConcentrations = signal<string[]>([]);
  readonly selectedCategory = signal<string>('all');
  readonly selectedGender = signal<string>('all');
  readonly selectedScentFamilies = signal<string[]>([]);
  readonly selectedPriceRange = signal<string>('all');
  readonly searchQuery = signal<string>('');
  readonly brandSearchQuery = signal<string>('');
  readonly scentFamilySearchQuery = signal<string>('');

  // Tương thích ngược (Backward compatibility)
  readonly selectedBrand = computed<string>(() => this.selectedBrands()[0] || 'all');
  readonly selectedProductType = computed<'all' | 'decant' | 'fullbox'>(() => (this.selectedProductTypes()[0] as 'all' | 'decant' | 'fullbox') || 'all');
  readonly selectedConcentration = computed<string>(() => this.selectedConcentrations()[0] || 'all');
  readonly selectedScentFamily = computed<string>(() => this.selectedScentFamilies()[0] || 'all');

  // Dual Range Slider Signals
  readonly catalogMinPrice = computed<number>(() => 0);
  readonly catalogMaxPrice = computed<number>(() => {
    const prods = this.allProducts();
    let max = 0;
    for (const p of prods) {
      if (Array.isArray(p.variants)) {
        for (const v of p.variants) {
          if (typeof v.price === 'number' && v.price > max) max = v.price;
        }
      }
      if (p.fullboxPrice && p.fullboxPrice > max) max = p.fullboxPrice;
    }
    return max > 0 ? Math.ceil(max / 500000) * 500000 : 15000000;
  });

  readonly sliderMinPrice = signal<number>(0);
  readonly sliderMaxPrice = signal<number>(15000000);
  readonly isCustomPriceActive = signal<boolean>(false);
  readonly activeThumb = signal<'min' | 'max' | null>(null);

  constructor() {
    // Tự động đồng bộ mốc sliderMaxPrice theo catalogMaxPrice thực tế khi dữ liệu tải xong
    effect(() => {
      const max = this.catalogMaxPrice();
      if (!this.isCustomPriceActive() && max > 0) {
        this.sliderMaxPrice.set(max);
      }
    });
  }

  readonly sliderMinPercent = computed<number>(() => {
    const min = this.catalogMinPrice();
    const max = this.catalogMaxPrice();
    if (max <= min) return 0;
    const current = Math.max(min, this.sliderMinPrice());
    return Math.min(100, Math.max(0, ((current - min) / (max - min)) * 100));
  });

  readonly sliderMaxPercent = computed<number>(() => {
    const min = this.catalogMinPrice();
    const max = this.catalogMaxPrice();
    if (max <= min) return 100;
    const current = Math.min(max, this.sliderMaxPrice());
    return Math.min(100, Math.max(0, ((current - min) / (max - min)) * 100));
  });

  // Sort & Layout signals
  readonly sortBy = signal<'popular' | 'bestseller' | 'newest' | 'price-asc' | 'price-desc' | 'rating'>('bestseller');
  readonly gridCols = signal<3 | 4>(3);

  // Pagination signals
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(9);

  // UI state signals
  readonly isFilterDrawerOpen = signal<boolean>(false);
  // Đã chuyển thông báo thêm giỏ hàng & yêu thích sang Rich Card Loại 1 (CartAddedToastComponent)

  // Dữ liệu động từ bảng categories (ERD 2.2), fragrance_group (ERD 2.7) & fragrance (ERD 2.6)
  readonly dbCategories = signal<Category[]>([]);
  readonly fragranceGroups = signal<FragranceGroup[]>([]);
  readonly fragranceNotes = signal<FragranceNote[]>([]);
  readonly sidebarBanners = signal<Banner[]>([]);

  // Danh sách danh mục động từ bảng ERD 2.2 categories (Nam, Nữ, Unisex...)
  readonly categoryList = computed<Category[]>(() => {
    const cats = this.dbCategories();
    if (cats.length > 0) {
      const order: Record<string, number> = { 'CAT-MEN': 1, 'CAT-WOMEN': 2, 'CAT-UNISEX': 3 };
      return [...cats].sort((a, b) => (order[a.id] ?? 99) - (order[b.id] ?? 99) || a.name.localeCompare(b.name, 'vi'));
    }
    return [
      { id: 'CAT-MEN', name: 'Nước Hoa Nam', slug: 'nuoc-hoa-nam', isActive: true },
      { id: 'CAT-WOMEN', name: 'Nước Hoa Nữ', slug: 'nuoc-hoa-nu', isActive: true },
      { id: 'CAT-UNISEX', name: 'Nước Hoa Unisex', slug: 'nuoc-hoa-unisex', isActive: true },
    ];
  });

  // Danh mục nhóm hương động từ DB (fallback 6 nhóm cơ bản khi API chưa kịp trả về)
  readonly scentFamilyList = computed<{ id: string; key: string; label: string }[]>(() => {
    const groups = this.fragranceGroups();
    if (groups.length > 0) {
      return groups.map((g) => ({ id: g.id, key: g.slug, label: g.name }));
    }
    return [
      { id: 'GRP-WOODY', key: 'woody', label: 'Gỗ quý' },
      { id: 'GRP-FLORAL', key: 'floral', label: 'Hoa cỏ' },
      { id: 'GRP-CITRUS', key: 'citrus', label: 'Cam chanh' },
      { id: 'GRP-ORIENTAL', key: 'oriental', label: 'Phương Đông' },
      { id: 'GRP-LEATHER', key: 'leather', label: 'Da thuộc & Gia vị' },
      { id: 'GRP-GOURMAND', key: 'gourmand', label: 'Ngọt ngào & Vani' },
    ];
  });

  /** Bản đồ nhóm hương -> tập tên nốt hương (lowercase) phục vụ JOIN ERD: product -> product_fragrance -> fragrance -> fragrance_group */
  private readonly groupNoteNamesMap = computed<Map<string, Set<string>>>(() => {
    const map = new Map<string, Set<string>>();
    for (const note of this.fragranceNotes()) {
      const gid = note.fragranceGroupId;
      if (!gid || !note.name) continue;
      const set = map.get(gid) ?? new Set<string>();
      set.add(note.name.trim().toLowerCase());
      map.set(gid, set);
    }
    return map;
  });

  // Danh sách nhóm hương đã lọc theo ô tìm kiếm (đồng bộ giao diện với Thương hiệu)
  readonly filteredScentFamiliesList = computed<{ id: string; key: string; label: string }[]>(() => {
    const query = this.scentFamilySearchQuery().trim().toLowerCase();
    const list = this.scentFamilyList();
    if (!query) return list;
    return list.filter((f) => f.label.toLowerCase().includes(query));
  });

  // Danh sách thương hiệu đã lọc theo ô tìm kiếm hãng
  readonly filteredBrandsList = computed<BrandInfo[]>(() => {
    const list = this.brands();
    const query = this.brandSearchQuery().trim().toLowerCase();
    if (!query) return list;
    return list.filter((b) => b.name.toLowerCase().includes(query));
  });

  ngOnInit(): void {
    // Luôn đồng bộ danh sách sản phẩm mới nhất từ MongoDB khi mở trang Sản phẩm
    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();

    // Nạp danh mục sản phẩm (ERD 2.2), Nhóm hương (ERD 2.7) & Nốt hương (ERD 2.6) từ MongoDB
    this.apiService
      .getCategories(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cats) => this.dbCategories.set(cats || []));

    this.apiService
      .getFragranceGroups(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((groups) => this.fragranceGroups.set(groups || []));

    this.apiService
      .getFragrances(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((notes) => this.fragranceNotes.set(notes || []));

    this.apiService
      .fetchBanners({ position: 'SIDEBAR' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((banners) => this.sidebarBanners.set(banners || []));

    // Đồng bộ URL query params với state Signals (bảo vệ bộ nhớ qua takeUntilDestroyed)
    this.route.queryParams
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const queryText = params['q'] ?? params['search'];
        if (queryText !== undefined) {
          this.searchQuery.set(queryText);
        }
        if (params['category']) {
          this.selectedCategory.set(String(params['category']).trim());
        }
        if (params['sort']) {
          const s = String(params['sort']).trim().toLowerCase();
          if (
            s === 'newest' ||
            s === 'bestseller' ||
            s === 'popular' ||
            s === 'price-asc' ||
            s === 'price-desc' ||
            s === 'rating'
          ) {
            this.sortBy.set(s);
          }
        }
        if (params['gender']) {
          const g = String(params['gender']).trim().toLowerCase();
          if (g === 'nam' || g === 'men' || g === 'male') this.selectedGender.set('Men');
          else if (g === 'nu' || g === 'nữ' || g === 'women' || g === 'female') this.selectedGender.set('Women');
          else if (g === 'unisex') this.selectedGender.set('Unisex');
          else this.selectedGender.set('all');
        }
        if (params['group']) {
          const gParam = params['group'];
          const slugs = (Array.isArray(gParam) ? gParam : String(gParam).split(','))
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          this.selectedScentFamilies.set(slugs);
        }
        if (params['brand']) {
          const b = params['brand'];
          this.selectedBrands.set(Array.isArray(b) ? b : b.split(','));
        }
        if (params['concentration']) {
          const c = params['concentration'];
          this.selectedConcentrations.set(Array.isArray(c) ? c : c.split(','));
        }
        if (params['type']) {
          const t = params['type'];
          this.selectedProductTypes.set(Array.isArray(t) ? t : t.split(','));
        }
        if (params['priceRange']) {
          this.selectedPriceRange.set(params['priceRange']);
        }
      });
  }

  // Active filter chips list
  readonly activeChips = computed<FilterChip[]>(() => {
    const chips: FilterChip[] = [];

    if (this.searchQuery().trim()) {
      chips.push({
        id: 'search',
        label: `Tìm kiếm: "${this.searchQuery().trim()}"`,
        type: 'search',
      });
    }

    if (this.selectedCategory() !== 'all') {
      const cat = this.resolveCategoryByKey(this.selectedCategory());
      chips.push({
        id: 'category',
        label: `Danh mục: ${cat?.name || this.selectedCategory()}`,
        type: 'category',
      });
    }
    if (this.selectedGender() !== 'all') {
      const gLabel = this.selectedGender() === 'Men' ? 'Nam' : this.selectedGender() === 'Women' ? 'Nữ' : 'Unisex';
      chips.push({ id: 'gender', label: `Giới tính: ${gLabel}`, type: 'gender' });
    }
    for (const fam of this.selectedScentFamilies()) {
      const match = this.scentFamilyList().find(
        (s) => s.key.toLowerCase() === fam.toLowerCase() || s.id === fam
      );
      chips.push({ id: `scentFamily-${fam}`, label: `Nhóm hương: ${match?.label || fam}`, type: 'scentFamily' });
    }
    for (const b of this.selectedBrands()) {
      chips.push({ id: `brand-${b}`, label: `Thương hiệu: ${b}`, type: 'brand' });
    }
    const typeLabels: Record<string, string> = {
      decant: 'Chai chiết (Decant)',
      fullbox: 'Fullbox nguyên seal',
    };
    for (const t of this.selectedProductTypes()) {
      chips.push({ id: `productType-${t}`, label: `Định dạng: ${typeLabels[t] || t}`, type: 'productType' });
    }
    if (this.selectedPriceRange() !== 'all') {
      let label = '';
      if (this.selectedPriceRange() === 'custom') {
        label = `Khoảng giá: ${this.sliderMinPrice().toLocaleString('vi-VN')}đ - ${this.sliderMaxPrice().toLocaleString('vi-VN')}đ`;
      } else {
        const priceLabels: Record<string, string> = {
          '<500k': 'Dưới 500k',
          '500k-1.5m': '500k - 1.500.000đ',
          '1.5m-3.5m': '1.500.000đ - 3.500.000đ',
          '>3.5m': 'Trên 3.500.000đ',
        };
        label = `Khoảng giá: ${priceLabels[this.selectedPriceRange()] || this.selectedPriceRange()}`;
      }
      chips.push({ id: 'price', label, type: 'price' });
    }
    for (const c of this.selectedConcentrations()) {
      chips.push({ id: `concentration-${c}`, label: `Nồng độ: ${c}`, type: 'concentration' });
    }

    return chips;
  });

  // Filtered products calculation
  readonly filteredProducts = computed<Product[]>(() => {
    let list = this.allProducts().filter((p) => p.isActive);

    // Tìm kiếm tự do theo query (hỗ trợ toàn diện Tiếng Việt có dấu, không dấu & từ khóa ngữ nghĩa)
    const query = this.searchQuery().trim();
    if (query) {
      list = list.filter((p) => isProductMatchSearch(p, query));
    }

    // Lọc theo thương hiệu (hỗ trợ chọn nhiều checkbox)
    if (this.selectedBrands().length > 0) {
      const selected = this.selectedBrands().map((b) => b.toLowerCase());
      list = list.filter((p) => selected.includes(p.brand.toLowerCase()));
    }

    // Lọc theo danh mục ERD 2.2 (categories: Nước Hoa Nam / Nữ / Unisex...)
    if (this.selectedCategory() !== 'all') {
      const key = this.selectedCategory();
      list = list.filter((p) => this.doesProductMatchCategory(p, key));
    }

    // Lọc theo giới tính chuẩn ERD 2.3 (MALE | FEMALE | UNISEX) — tách biệt hoàn toàn với categories
    if (this.selectedGender() !== 'all') {
      const target = this.selectedGender().toLowerCase();
      list = list.filter((p) => {
        const g = (p.gender || '').toLowerCase();
        if (target === 'men' || target === 'male') return g === 'men' || g === 'male' || g === 'nam';
        if (target === 'women' || target === 'female') return g === 'women' || g === 'female' || g === 'nữ' || g === 'nu';
        return g === 'unisex';
      });
    }

    // Lọc theo nồng độ (hỗ trợ chọn nhiều checkbox)
    if (this.selectedConcentrations().length > 0) {
      const selected = this.selectedConcentrations().map((c) => c.toLowerCase());
      list = list.filter((p) => {
        const pConc = (p.concentration || '').toLowerCase();
        return selected.some((c) => {
          if (c === 'extrait') return pConc.includes('extrait');
          if (c === 'edp') return pConc.includes('edp') || pConc.includes('eau de parfum');
          if (c === 'edt') return pConc.includes('edt') || pConc.includes('eau de toilette');
          if (c === 'edc') return pConc.includes('edc') || pConc.includes('eau de cologne') || pConc.includes('fraîche') || pConc.includes('fraiche');
          return pConc === c;
        });
      });
    }

    // Lọc theo nhóm hương chuẩn ERD 2.7 (product -> product_fragrance -> fragrance -> fragrance_group_id)
    if (this.selectedScentFamilies().length > 0) {
      const selected = this.selectedScentFamilies();
      list = list.filter((p) => selected.some((groupKey) => this.doesProductMatchFragranceGroup(p, groupKey)));
    }

    // Lọc theo loại định dạng (Decant vs Fullbox - hỗ trợ chọn nhiều checkbox)
    if (this.selectedProductTypes().length > 0) {
      const hasDecant = this.selectedProductTypes().includes('decant');
      const hasFullbox = this.selectedProductTypes().includes('fullbox');
      if (hasDecant && !hasFullbox) {
        list = list.filter((p) => p.variants.some((v) => v.isDecant));
      } else if (!hasDecant && hasFullbox) {
        list = list.filter((p) => p.variants.some((v) => !v.isDecant));
      } else if (hasDecant && hasFullbox) {
        list = list.filter((p) => p.variants.some((v) => v.isDecant) || p.variants.some((v) => !v.isDecant));
      }
    }

    // Lọc theo khoảng giá
    if (this.selectedPriceRange() !== 'all') {
      const range = this.selectedPriceRange();
      if (range === 'custom') {
        const minVal = this.sliderMinPrice();
        const maxVal = this.sliderMaxPrice();
        list = list.filter((p) => {
          const prices: number[] = [];
          if (Array.isArray(p.variants)) {
            for (const v of p.variants) {
              if (typeof v.price === 'number') prices.push(v.price);
            }
          }
          if (typeof p.fullboxPrice === 'number' && p.fullboxPrice > 0) {
            prices.push(p.fullboxPrice);
          }
          if (prices.length === 0) return false;
          return prices.some((price) => price >= minVal && price <= maxVal);
        });
      } else {
        list = list.filter((p) => {
          const minPrice = Math.min(...p.variants.map((v) => v.price));
          if (range === '<500k') return minPrice < 500000;
          if (range === '500k-1.5m') return minPrice >= 500000 && minPrice <= 1500000;
          if (range === '1.5m-3.5m') return minPrice > 1500000 && minPrice <= 3500000;
          if (range === '>3.5m') return minPrice > 3500000 || p.fullboxPrice > 3500000;
          return true;
        });
      }
    }

    // Sắp xếp
    const sort = this.sortBy();
    return [...list].sort((a, b) => {
      if (sort === 'price-asc') {
        const minA = Math.min(...a.variants.map((v) => v.price));
        const minB = Math.min(...b.variants.map((v) => v.price));
        return minA - minB;
      }
      if (sort === 'price-desc') {
        const maxA = Math.max(...a.variants.map((v) => v.price));
        const maxB = Math.max(...b.variants.map((v) => v.price));
        return maxB - maxA;
      }
      if (sort === 'rating') {
        return b.rating - a.rating;
      }
      if (sort === 'newest') {
        const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tB - tA;
      }
      if (sort === 'bestseller') {
        return (b.reviewCount || 0) - (a.reviewCount || 0);
      }
      // 'popular' / 'featured'
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
  });

  // Total pages
  readonly totalPages = computed<number>(() => {
    return Math.max(1, Math.ceil(this.filteredProducts().length / this.pageSize()));
  });

  // Paginated products
  readonly paginatedProducts = computed<Product[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredProducts().slice(start, start + this.pageSize());
  });

  // Vị trí phân trang hiển thị
  readonly paginationStart = computed<number>(() => {
    if (this.filteredProducts().length === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  readonly paginationEnd = computed<number>(() => {
    return Math.min(this.currentPage() * this.pageSize(), this.filteredProducts().length);
  });

  // Danh sách các trang để render nút
  readonly pageNumbers = computed<number[]>(() => {
    const total = this.totalPages();
    const arr: number[] = [];
    for (let i = 1; i <= total; i++) {
      arr.push(i);
    }
    return arr;
  });

  // Tóm tắt khoảng giá thực tế của toàn bộ danh mục sản phẩm
  readonly priceRangeSummary = computed<string>(() => {
    const fmt = (n: number) => n.toLocaleString('vi-VN') + 'đ';
    if (this.isCustomPriceActive()) {
      return `${fmt(this.sliderMinPrice())} - ${fmt(this.sliderMaxPrice())}`;
    }
    const prods = this.allProducts();
    if (!prods || prods.length === 0) return '0đ - 15.000.000đ';
    return `${fmt(this.catalogMinPrice())} - ${fmt(this.catalogMaxPrice())}`;
  });

  // =========================================================================
  // HELPER METHODS FOR COUNTS & PRICES
  // =========================================================================

  getPriceRangeCount(range: '<500k' | '500k-1.5m' | '1.5m-3.5m' | '>3.5m'): number {
    return this.allProducts().filter((p) => {
      const prices = p.variants?.map((v) => v.price) || [];
      if (prices.length === 0) return false;
      const minPrice = Math.min(...prices);
      if (range === '<500k') return minPrice < 500000;
      if (range === '500k-1.5m') return minPrice >= 500000 && minPrice <= 1500000;
      if (range === '1.5m-3.5m') return minPrice > 1500000 && minPrice <= 3500000;
      if (range === '>3.5m') return minPrice > 3500000 || (p.fullboxPrice && p.fullboxPrice > 3500000);
      return false;
    }).length;
  }

  getConcentrationCount(conc: string): number {
    const cLower = conc.toLowerCase();
    return this.allProducts().filter((p) => {
      const pConc = (p.concentration || '').toLowerCase();
      if (cLower === 'extrait') return pConc.includes('extrait');
      if (cLower === 'edp') return pConc.includes('edp') || pConc.includes('eau de parfum');
      if (cLower === 'edt') return pConc.includes('edt') || pConc.includes('eau de toilette');
      if (cLower === 'edc') return pConc.includes('edc') || pConc.includes('eau de cologne') || pConc.includes('fraîche') || pConc.includes('fraiche');
      return pConc === cLower;
    }).length;
  }

  getBrandCount(brandName: string): number {
    return this.allProducts().filter((p) => p.brand.toLowerCase() === brandName.toLowerCase()).length;
  }

  /**
   * Kiểm tra một sản phẩm có thuộc nhóm hương (fragrance_group) thông qua:
   * 1) Quan hệ ERD: product.scentNotes (product_fragrance) -> fragrance.fragrance_group_id
   * 2) Tương thích ngược với trường product.scentFamily theo slug (woody, floral, citrus...)
   */
  doesProductMatchFragranceGroup(product: Product, groupSlugOrId: string): boolean {
    const normalizedKey = groupSlugOrId.trim().toLowerCase();
    const matchedGroup = this.scentFamilyList().find(
      (g) => g.key.toLowerCase() === normalizedKey || g.id.toLowerCase() === normalizedKey
    );

    // 1. Suy ra nhóm hương từ nốt hương (ERD 2.6 + 2.7 + 2.8)
    if (matchedGroup) {
      const noteSet = this.groupNoteNamesMap().get(matchedGroup.id);
      if (noteSet && noteSet.size > 0) {
        const productNotes = [
          ...(product.scentNotes?.top || []),
          ...(product.scentNotes?.middle || []),
          ...(product.scentNotes?.base || []),
        ].map((n) => n.trim().toLowerCase());
        if (productNotes.some((n) => noteSet.has(n))) {
          return true;
        }
      }
    }

    // 2. Fallback theo scentFamily (slug = woody/floral/citrus/oriental/leather/gourmand/aromatic/aquatic)
    const slug = matchedGroup?.key.toLowerCase() || normalizedKey;
    return (product.scentFamily || []).some((fam) => fam.toLowerCase() === slug);
  }

  resolveCategoryByKey(key: string): Category | undefined {
    const normalized = key.trim().toLowerCase();
    return this.categoryList().find(
      (c) => c.id.toLowerCase() === normalized || c.slug.toLowerCase() === normalized
    );
  }

  isCategorySelected(cat: Category): boolean {
    const current = this.selectedCategory().trim().toLowerCase();
    if (current === 'all') return false;
    return current === cat.id.toLowerCase() || current === cat.slug.toLowerCase();
  }

  doesProductMatchCategory(product: Product, categoryIdOrSlug: string): boolean {
    const matched = this.resolveCategoryByKey(categoryIdOrSlug);
    const targetId = (matched?.id || categoryIdOrSlug).toUpperCase();

    if (product.categoryId && product.categoryId.toUpperCase() === targetId) {
      return true;
    }

    // Fallback tương thích theo trường gender nếu bản ghi chưa gán categoryId
    const gender = (product.gender || '').toLowerCase();
    if (targetId === 'CAT-MEN') return gender === 'men' || gender === 'nam' || gender === 'male';
    if (targetId === 'CAT-WOMEN') return gender === 'women' || gender === 'nữ' || gender === 'nu' || gender === 'female';
    if (targetId === 'CAT-UNISEX') return gender === 'unisex';
    return false;
  }

  getCategoryCount(cat: Category): number {
    return this.allProducts().filter((p) => p.isActive && this.doesProductMatchCategory(p, cat.id)).length;
  }

  toggleCategory(cat: Category): void {
    const nextValue = this.isCategorySelected(cat) ? 'all' : cat.slug;
    this.selectedCategory.set(nextValue);
    this.selectedGender.set('all');
    this.currentPage.set(1);
    this.router.navigate([], {
      queryParams: {
        category: nextValue === 'all' ? null : nextValue,
        gender: null,
      },
      queryParamsHandling: 'merge',
    });
  }

  getScentFamilyCount(groupSlugOrId: string): number {
    return this.allProducts().filter(
      (p) => p.isActive && this.doesProductMatchFragranceGroup(p, groupSlugOrId)
    ).length;
  }

  getDecantCount(): number {
    return this.allProducts().filter((p) => p.variants.some((v) => v.isDecant)).length;
  }

  getFullboxCount(): number {
    return this.allProducts().filter((p) => p.variants.some((v) => !v.isDecant)).length;
  }

  getMinPrice(p: Product): number {
    const prices = (p.variants || [])
      .filter((v) => v.isActive !== false && Number(v.price) > 0)
      .map((v) => Number(v.price));
    return prices.length > 0 ? Math.min(...prices) : Number(p.fullboxPrice) || 0;
  }

  getMaxPrice(p: Product): number {
    const prices = (p.variants || [])
      .filter((v) => v.isActive !== false && Number(v.price) > 0)
      .map((v) => Number(v.price));
    return prices.length > 0 ? Math.max(...prices) : Number(p.fullboxPrice) || 0;
  }

  getDecantPrice(p: Product): number {
    const decant = p.variants.find((v) => v.volumeMl === 10) || p.variants.find((v) => v.isDecant) || p.variants[0];
    return decant ? decant.price : p.variants[0]?.price || 0;
  }

  getDecantLabel(p: Product): string {
    const decant = p.variants.find((v) => v.volumeMl === 10) || p.variants.find((v) => v.isDecant) || p.variants[0];
    return decant ? `Chiết ${decant.volumeMl}ml chuẩn` : 'Chiết 10ml chuẩn';
  }

  getFullboxPrice(p: Product): number {
    const full = p.variants.find((v) => !v.isDecant) || p.variants[p.variants.length - 1];
    return full ? full.price : p.fullboxPrice || 0;
  }

  getFullboxLabel(p: Product): string {
    const full = p.variants.find((v) => !v.isDecant) || p.variants[p.variants.length - 1];
    return full ? `Fullbox ${full.volumeMl}ml Seal` : `Fullbox ${p.originalVolumeMl || 100}ml Seal`;
  }

  getNotesSummary(p: Product): string {
    const notes = [...(p.scentNotes.top || []).slice(0, 2), ...(p.scentNotes.middle || []).slice(0, 1)];
    return notes.join(' • ');
  }

  // =========================================================================
  // ACTIONS & INTERACTIONS
  // =========================================================================

  toggleFavorite(product: Product, event: MouseEvent): void {
    event.stopPropagation();
    this.wishlistService.toggleWishlist({
      id: product.id,
      perfumeId: product.id,
      brand: product.brand,
      name: product.name,
      subtitle: product.description ? product.description.slice(0, 60) + '...' : '',
      tag: 'Yêu thích',
      collectionBadge: product.concentration,
      decantPrice: this.getDecantPrice(product),
      image: product.thumbnail || product.images?.[0] || '',
      notes: this.getNotesSummary(product),
      stockStatus: 'in_stock',
    });
  }

  toggleFavoriteProduct(product: Product): void {
    this.wishlistService.toggleWishlist({
      id: product.id,
      perfumeId: product.id,
      brand: product.brand,
      name: product.name,
      subtitle: product.description ? product.description.slice(0, 60) + '...' : '',
      tag: 'Yêu thích',
      collectionBadge: product.concentration,
      decantPrice: this.getDecantPrice(product),
      image: product.thumbnail || product.images?.[0] || '',
      notes: '',
      stockStatus: 'in_stock',
    });
  }

  isFavorite(productId: string): boolean {
    return this.wishlistService.isWishlisted(productId);
  }

  onSearchChange(query: string): void {
    this.searchQuery.set(query);
    this.currentPage.set(1);
    const qParam = query.trim() ? query.trim() : null;
    this.router.navigate([], {
      queryParams: { q: qParam },
      queryParamsHandling: 'merge',
    });
  }

  onClearSearch(): void {
    this.searchQuery.set('');
    this.currentPage.set(1);
    this.router.navigate([], {
      queryParams: { q: null, search: null },
      queryParamsHandling: 'merge',
    });
  }

  removeChip(chip: FilterChip): void {
    if (chip.type === 'search') {
      this.onClearSearch();
      return;
    }
    if (chip.type === 'category') {
      this.selectedCategory.set('all');
      this.router.navigate([], {
        queryParams: { category: null, gender: null },
        queryParamsHandling: 'merge',
      });
    }
    if (chip.type === 'gender') this.selectedGender.set('all');
    if (chip.type === 'scentFamily') {
      const fam = chip.id.replace('scentFamily-', '');
      this.selectedScentFamilies.update((arr) => arr.filter((x) => x !== fam));
    }
    if (chip.type === 'brand') {
      const b = chip.id.replace('brand-', '');
      this.selectedBrands.update((arr) => arr.filter((x) => x !== b));
    }
    if (chip.type === 'productType') {
      const t = chip.id.replace('productType-', '');
      this.selectedProductTypes.update((arr) => arr.filter((x) => x !== t));
    }
    if (chip.type === 'price') this.resetPriceSlider();
    if (chip.type === 'concentration') {
      const c = chip.id.replace('concentration-', '');
      this.selectedConcentrations.update((arr) => arr.filter((x) => x !== c));
    }
    this.currentPage.set(1);
  }

  clearAllFilters(): void {
    this.selectedBrands.set([]);
    this.selectedCategory.set('all');
    this.selectedGender.set('all');
    this.selectedConcentrations.set([]);
    this.selectedScentFamilies.set([]);
    this.resetPriceSlider();
    this.selectedProductTypes.set([]);
    this.searchQuery.set('');
    this.brandSearchQuery.set('');
    this.scentFamilySearchQuery.set('');
    this.currentPage.set(1);
    this.router.navigate([], { queryParams: {} });
  }

  setGender(gender: 'Men' | 'Women' | 'Unisex' | 'all'): void {
    this.selectedGender.set(this.selectedGender() === gender ? 'all' : gender);
    this.currentPage.set(1);
  }

  isScentFamilySelected(family: string): boolean {
    return this.selectedScentFamilies().includes(family);
  }

  toggleScentFamily(family: string): void {
    this.selectedScentFamilies.update((list) =>
      list.includes(family) ? list.filter((x) => x !== family) : [...list, family]
    );
    this.currentPage.set(1);
  }

  setScentFamily(family: string): void {
    this.toggleScentFamily(family);
  }

  // =========================================================================
  // MULTI-SELECT CHECKBOX TOGGLE HELPERS
  // =========================================================================

  isBrandSelected(brand: string): boolean {
    return this.selectedBrands().includes(brand);
  }

  toggleBrand(brand: string): void {
    this.selectedBrands.update((brands) =>
      brands.includes(brand) ? brands.filter((b) => b !== brand) : [...brands, brand]
    );
    this.currentPage.set(1);
  }

  setBrand(brand: string): void {
    this.toggleBrand(brand);
  }

  isProductTypeSelected(type: string): boolean {
    return this.selectedProductTypes().includes(type);
  }

  toggleProductType(type: string): void {
    this.selectedProductTypes.update((types) =>
      types.includes(type) ? types.filter((t) => t !== type) : [...types, type]
    );
    this.currentPage.set(1);
  }

  setProductType(type: 'all' | 'decant' | 'fullbox'): void {
    if (type === 'all') {
      this.selectedProductTypes.set([]);
    } else {
      this.toggleProductType(type);
    }
    this.currentPage.set(1);
  }

  isConcentrationSelected(conc: string): boolean {
    return this.selectedConcentrations().includes(conc);
  }

  toggleConcentration(conc: string): void {
    this.selectedConcentrations.update((concs) =>
      concs.includes(conc) ? concs.filter((c) => c !== conc) : [...concs, conc]
    );
    this.currentPage.set(1);
  }

  setConcentration(conc: string): void {
    this.toggleConcentration(conc);
  }

  setPriceRange(range: string): void {
    if (this.selectedPriceRange() === range) {
      this.resetPriceSlider();
      return;
    }
    this.selectedPriceRange.set(range);
    this.isCustomPriceActive.set(true);
    if (range === '<500k') {
      this.sliderMinPrice.set(this.catalogMinPrice());
      this.sliderMaxPrice.set(500000);
    } else if (range === '500k-1.5m') {
      this.sliderMinPrice.set(500000);
      this.sliderMaxPrice.set(1500000);
    } else if (range === '1.5m-3.5m') {
      this.sliderMinPrice.set(1500000);
      this.sliderMaxPrice.set(3500000);
    } else if (range === '>3.5m') {
      this.sliderMinPrice.set(3500000);
      this.sliderMaxPrice.set(this.catalogMaxPrice());
    }
    this.currentPage.set(1);
  }

  onTrackClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0) return;
    const clickX = event.clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const min = this.catalogMinPrice();
    const max = this.catalogMaxPrice();
    const rawVal = min + ratio * (max - min);
    const step = 50000;
    const clickedPrice = Math.round(rawVal / step) * step;

    const currentMin = this.sliderMinPrice();
    const currentMax = this.sliderMaxPrice();

    const distToMin = Math.abs(clickedPrice - currentMin);
    const distToMax = Math.abs(clickedPrice - currentMax);

    if (distToMin <= distToMax) {
      const newMin = Math.min(clickedPrice, currentMax - step);
      this.sliderMinPrice.set(Math.max(min, newMin));
      this.activeThumb.set('min');
    } else {
      const newMax = Math.max(clickedPrice, currentMin + step);
      this.sliderMaxPrice.set(Math.min(max, newMax));
      this.activeThumb.set('max');
    }

    this.isCustomPriceActive.set(true);
    this.selectedPriceRange.set('custom');
    this.currentPage.set(1);
  }

  onMinSliderChange(event: Event): void {
    this.activeThumb.set('min');
    const target = event.target as HTMLInputElement;
    let val = Number(target.value);
    const max = this.sliderMaxPrice();
    const step = 50000;
    if (val > max - step) {
      val = Math.max(0, max - step);
      target.value = String(val);
    }
    this.sliderMinPrice.set(val);
    this.isCustomPriceActive.set(true);
    this.selectedPriceRange.set('custom');
    this.currentPage.set(1);
  }

  onMaxSliderChange(event: Event): void {
    this.activeThumb.set('max');
    const target = event.target as HTMLInputElement;
    let val = Number(target.value);
    const min = this.sliderMinPrice();
    const step = 50000;
    if (val < min + step) {
      val = min + step;
      target.value = String(val);
    }
    this.sliderMaxPrice.set(val);
    this.isCustomPriceActive.set(true);
    this.selectedPriceRange.set('custom');
    this.currentPage.set(1);
  }

  resetPriceSlider(): void {
    this.sliderMinPrice.set(this.catalogMinPrice());
    this.sliderMaxPrice.set(this.catalogMaxPrice());
    this.isCustomPriceActive.set(false);
    this.selectedPriceRange.set('all');
    this.activeThumb.set(null);
    this.currentPage.set(1);
  }

  setGridCols(cols: 3 | 4): void {
    this.gridCols.set(cols);
  }

  onSortChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as
      | 'popular'
      | 'bestseller'
      | 'newest'
      | 'price-asc'
      | 'price-desc'
      | 'rating';
    this.sortBy.set(val);
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  }

  onProductCardClick(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  onAddToCart(product: Product, type: 'decant' | 'fullbox', event: MouseEvent): void {
    event.stopPropagation();
    const activeVariants = (product.variants || []).filter(
      (v) => v.isActive !== false && (v.stock ?? 0) > 0
    );
    const targetVariant =
      type === 'decant'
        ? activeVariants.find((v) => v.volumeMl === 10) || activeVariants.find((v) => v.isDecant) || activeVariants[0]
        : activeVariants.find((v) => !v.isDecant) || activeVariants[activeVariants.length - 1];

    if (targetVariant) {
      this.cartService.addItem(product, targetVariant, 1);
    }
  }

  /** Trả về tối đa 3 biến thể chiết phổ biến (5ml, 10ml, 20ml) cho thanh Quick-Add */
  getQuickDecantVariants(product: Product) {
    const preferred = [5, 10, 20];
    const decants = (product.variants || []).filter((v) => v.isDecant);
    const ordered = preferred
      .map((ml) => decants.find((v) => v.volumeMl === ml))
      .filter((v): v is NonNullable<typeof v> => Boolean(v));
    if (ordered.length > 0) return ordered;
    return (product.variants || []).slice(0, 3);
  }

  /** Ảnh góc thứ 2 nếu khác ảnh đại diện (hiệu ứng cross-fade khi hover trên desktop) */
  getSecondaryImage(product: Product): string | null {
    const alt = (product.images || []).find((img) => img && img !== product.thumbnail);
    return alt || null;
  }

  /** Thêm nhanh đúng dung tích chiết vào giỏ và trượt mở Mini-Cart Drawer */
  onQuickAddVariant(product: Product, variant: PerfumeVariant, event?: MouseEvent): void {
    event?.stopPropagation();
    this.cartService.addItem(product, variant, 1);
  }

  toggleFilterDrawer(): void {
    this.isFilterDrawerOpen.update((open) => !open);
  }
}
