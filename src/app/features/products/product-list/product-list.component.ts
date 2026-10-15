import { Component, ChangeDetectionStrategy, signal, computed, inject, OnInit } from '@angular/core';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { Product, PerfumeVariant, ScentFamily } from '../../../core/models/product.model';

interface FilterChip {
  id: string;
  label: string;
  type: 'brand' | 'gender' | 'concentration' | 'scentFamily' | 'price' | 'size' | 'productType';
}

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, FormsModule, ProductCardComponent],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductListComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly allProducts = this.apiService.products;
  readonly brands = this.apiService.brands;

  // Filter signals
  readonly selectedBrand = signal<string>('all');
  readonly selectedGender = signal<string>('all');
  readonly selectedConcentration = signal<string>('all');
  readonly selectedScentFamily = signal<string>('all');
  readonly selectedPriceRange = signal<string>('all');
  readonly selectedProductType = signal<'all' | 'decant' | 'fullbox'>('all');
  readonly selectedSize = signal<string>('all');
  readonly searchQuery = signal<string>('');

  // Sort & Layout signals
  readonly sortBy = signal<'featured' | 'price-asc' | 'price-desc' | 'rating' | 'name'>('featured');
  readonly gridCols = signal<3 | 4>(3);

  // Pagination signals
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(9);

  // Mobile drawer & toast notification
  readonly isFilterDrawerOpen = signal<boolean>(false);
  readonly cartToast = signal<string | null>(null);

  // Scent families dictionary
  readonly scentFamilyList: { key: ScentFamily; label: string }[] = [
    { key: 'Woody', label: 'Gỗ Trầm Hương' },
    { key: 'Oriental', label: 'Phương Đông & Hổ Phách' },
    { key: 'Floral', label: 'Hoa Cỏ Quý Tộc' },
    { key: 'Citrus', label: 'Cam Chanh Tươi Mát' },
    { key: 'Aromatic', label: 'Thảo Mộc & Xạ Hương' },
    { key: 'Gourmand', label: 'Ngọt Ngào Men Say' },
    { key: 'Leather', label: 'Da Thuộc Đẳng Cấp' },
    { key: 'Aquatic', label: 'Biển Cả Tự Do' },
  ];

  ngOnInit(): void {
    // Sync URL query params with state
    this.route.queryParams.subscribe((params) => {
      if (params['brand']) this.selectedBrand.set(params['brand']);
      if (params['gender']) {
        const g = params['gender'].toLowerCase();
        if (g === 'nam' || g === 'men') this.selectedGender.set('Men');
        else if (g === 'nu' || g === 'nữ' || g === 'women') this.selectedGender.set('Women');
        else this.selectedGender.set('Unisex');
      }
      if (params['concentration']) this.selectedConcentration.set(params['concentration']);
      if (params['size']) this.selectedSize.set(params['size']);
      if (params['type']) {
        const t = params['type'];
        if (t === 'decant' || t === 'fullbox') this.selectedProductType.set(t);
      }
    });
  }

  // Active filter chips list
  readonly activeChips = computed<FilterChip[]>(() => {
    const chips: FilterChip[] = [];

    if (this.selectedBrand() !== 'all') {
      chips.push({ id: 'brand', label: `Hãng: ${this.selectedBrand()}`, type: 'brand' });
    }
    if (this.selectedGender() !== 'all') {
      const gLabel = this.selectedGender() === 'Men' ? 'Nam' : this.selectedGender() === 'Women' ? 'Nữ' : 'Unisex';
      chips.push({ id: 'gender', label: `Giới tính: ${gLabel}`, type: 'gender' });
    }
    if (this.selectedConcentration() !== 'all') {
      chips.push({ id: 'concentration', label: `Nồng độ: ${this.selectedConcentration()}`, type: 'concentration' });
    }
    if (this.selectedScentFamily() !== 'all') {
      const match = this.scentFamilyList.find((s) => s.key === this.selectedScentFamily());
      chips.push({ id: 'scentFamily', label: `Nhóm hương: ${match?.label || this.selectedScentFamily()}`, type: 'scentFamily' });
    }
    if (this.selectedPriceRange() !== 'all') {
      const priceLabels: Record<string, string> = {
        '<1m': 'Dưới 1 triệu',
        '1m-3m': '1 - 3 triệu',
        '3m-6m': '3 - 6 triệu',
        '>6m': 'Trên 6 triệu',
      };
      chips.push({ id: 'price', label: `Giá: ${priceLabels[this.selectedPriceRange()]}`, type: 'price' });
    }
    if (this.selectedSize() !== 'all') {
      chips.push({ id: 'size', label: `Dung tích: ${this.selectedSize()}ml`, type: 'size' });
    }
    if (this.selectedProductType() !== 'all') {
      chips.push({
        id: 'productType',
        label: this.selectedProductType() === 'decant' ? 'Chỉ Nước Hoa Chiết' : 'Chỉ Chai Fullbox',
        type: 'productType',
      });
    }

    return chips;
  });

  // Filtered products calculation
  readonly filteredProducts = computed<Product[]>(() => {
    let list = this.allProducts().filter((p) => p.isActive);

    // Search query
    const query = this.searchQuery().trim().toLowerCase();
    if (query) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.brand.toLowerCase().includes(query) ||
          p.scentNotes.top.some((n) => n.toLowerCase().includes(query)) ||
          p.scentNotes.middle.some((n) => n.toLowerCase().includes(query))
      );
    }

    // Brand filter
    if (this.selectedBrand() !== 'all') {
      list = list.filter((p) => p.brand.toLowerCase() === this.selectedBrand().toLowerCase());
    }

    // Gender filter
    if (this.selectedGender() !== 'all') {
      list = list.filter((p) => p.gender === this.selectedGender() || p.gender === 'Unisex');
    }

    // Concentration filter
    if (this.selectedConcentration() !== 'all') {
      list = list.filter((p) => p.concentration === this.selectedConcentration());
    }

    // Scent family filter
    if (this.selectedScentFamily() !== 'all') {
      list = list.filter((p) => p.scentFamily.includes(this.selectedScentFamily() as ScentFamily));
    }

    // Product Type filter (decant vs fullbox)
    if (this.selectedProductType() === 'decant') {
      list = list.filter((p) => p.variants.some((v) => v.isDecant));
    } else if (this.selectedProductType() === 'fullbox') {
      list = list.filter((p) => p.variants.some((v) => !v.isDecant));
    }

    // Size filter
    if (this.selectedSize() !== 'all') {
      const vol = Number(this.selectedSize());
      list = list.filter((p) => p.variants.some((v) => v.volumeMl === vol));
    }

    // Price range filter (dựa trên giá của biến thể 10ml hoặc giá thấp nhất)
    if (this.selectedPriceRange() !== 'all') {
      const range = this.selectedPriceRange();
      list = list.filter((p) => {
        const minVariantPrice = Math.min(...p.variants.map((v) => v.price));
        if (range === '<1m') return minVariantPrice < 1000000;
        if (range === '1m-3m') return minVariantPrice >= 1000000 && minVariantPrice <= 3000000;
        if (range === '3m-6m') return minVariantPrice > 3000000 && minVariantPrice <= 6000000;
        if (range === '>6m') return minVariantPrice > 6000000;
        return true;
      });
    }

    // Sorting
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
      if (sort === 'name') {
        return a.name.localeCompare(b.name, 'vi');
      }
      // 'featured'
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

  // Brand item count lookup
  getBrandCount(brandName: string): number {
    return this.allProducts().filter((p) => p.brand.toLowerCase() === brandName.toLowerCase()).length;
  }

  // Scent family count lookup
  getScentFamilyCount(family: ScentFamily): number {
    return this.allProducts().filter((p) => p.scentFamily.includes(family)).length;
  }

  // Filter modifiers
  removeChip(chip: FilterChip): void {
    if (chip.type === 'brand') this.selectedBrand.set('all');
    if (chip.type === 'gender') this.selectedGender.set('all');
    if (chip.type === 'concentration') this.selectedConcentration.set('all');
    if (chip.type === 'scentFamily') this.selectedScentFamily.set('all');
    if (chip.type === 'price') this.selectedPriceRange.set('all');
    if (chip.type === 'size') this.selectedSize.set('all');
    if (chip.type === 'productType') this.selectedProductType.set('all');
    this.currentPage.set(1);
  }

  clearAllFilters(): void {
    this.selectedBrand.set('all');
    this.selectedGender.set('all');
    this.selectedConcentration.set('all');
    this.selectedScentFamily.set('all');
    this.selectedPriceRange.set('all');
    this.selectedProductType.set('all');
    this.selectedSize.set('all');
    this.searchQuery.set('');
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      window.scrollTo({ top: 200, behavior: 'smooth' });
    }
  }

  onProductCardClick(product: Product): void {
    this.router.navigate(['/products', product.id]);
  }

  onAddToCart(event: { product: Product; variant: PerfumeVariant }): void {
    this.cartService.addItem(event.product, event.variant, 1);
    this.cartToast.set(`Đã thêm ${event.product.name} (${event.variant.volumeMl}ml) vào giỏ hàng`);
    setTimeout(() => {
      this.cartToast.set(null);
    }, 3500);
  }

  toggleFilterDrawer(): void {
    this.isFilterDrawerOpen.update((open) => !open);
  }
}
