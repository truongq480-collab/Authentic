import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  inject,
  signal,
  computed,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { Category } from '../../../core/models/category.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ScrollRevealDirective } from '../../../shared/directives/scroll-reveal.directive';
import { GIFT_CRAFT_PILLARS, GiftCraftPillar } from '../models/gift-set.model';

@Component({
  selector: 'app-gifts-page',
  imports: [RouterLink, FormsModule, NgOptimizedImage, CurrencyVndPipe, ScrollRevealDirective],
  templateUrl: './gifts-page.component.html',
  styleUrl: './gifts-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GiftsPageComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly destroyRef = inject(DestroyRef);

  readonly craftPillars: GiftCraftPillar[] = GIFT_CRAFT_PILLARS;
  readonly dbCategories = signal<Category[]>([]);

  /** Ảnh banner Bộ Quà Tặng: ưu tiên ảnh quản trị tải lên cho danh mục CAT-COFFRET */
  readonly giftBannerImage = computed<string>(() => {
    const catCoffret = this.dbCategories().find((c) => c.id === 'CAT-COFFRET');
    return catCoffret?.image?.trim() || '/images/promo-trio-authentic.jpg';
  });

  ngOnInit(): void {
    this.apiService.fetchProducts().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.apiService
      .getCategories(false)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((cats) => this.dbCategories.set(cats || []));
  }

  /**
   * 100% dữ liệu động lấy trực tiếp từ mục Bộ Quà Tặng Discovery trong Admin
   * (MongoDB collection `perfumes` với `categoryId === 'CAT-COFFRET'`).
   */
  readonly giftProducts = computed<Product[]>(() =>
    this.apiService.products().filter((p) => p.isActive && p.categoryId === 'CAT-COFFRET')
  );

  /** Danh sách thương hiệu thực tế đang có bộ quà tặng */
  readonly availableBrands = computed<string[]>(() => {
    const set = new Set<string>();
    for (const p of this.giftProducts()) {
      if (p.brand?.trim()) set.add(p.brand.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  });

  // Bộ lọc & sắp xếp
  readonly searchQuery = signal<string>('');
  readonly selectedBrand = signal<string>('all');
  readonly sortBy = signal<'featured' | 'price-asc' | 'price-desc'>('featured');

  /** Biến thể đang chọn trên từng thẻ bộ quà tặng (productId -> variantId) */
  readonly selectedVariantMap = signal<Record<string, string>>({});

  readonly filteredGiftProducts = computed<Product[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const brand = this.selectedBrand();
    const sort = this.sortBy();

    const filtered = this.giftProducts().filter((p) => {
      const matchBrand = brand === 'all' || p.brand === brand;
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return matchBrand && matchQ;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'price-asc') {
        return this.getEffectivePrice(this.getActiveVariant(a)) - this.getEffectivePrice(this.getActiveVariant(b));
      }
      if (sort === 'price-desc') {
        return this.getEffectivePrice(this.getActiveVariant(b)) - this.getEffectivePrice(this.getActiveVariant(a));
      }
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
  });

  getActiveVariant(product: Product): PerfumeVariant {
    const all = product.variants || [];
    const inStock = all.filter((v) => v.isActive !== false && v.isAvailable !== false && (v.stock ?? 0) > 0);
    const available = all.filter((v) => v.isActive !== false && v.isAvailable !== false);
    const list = inStock.length > 0 ? inStock : available.length > 0 ? available : all;
    const chosenId = this.selectedVariantMap()[product.id];
    const chosen = all.find((v) => v.id === chosenId);
    return chosen || list[0];
  }

  selectVariant(productId: string, variantId: string): void {
    this.selectedVariantMap.update((curr) => ({ ...curr, [productId]: variantId }));
  }

  getEffectivePrice(variant: PerfumeVariant | undefined): number {
    return variant?.price ?? 0;
  }

  getNotesPreview(product: Product): string {
    const notes = [
      ...(product.scentNotes?.top || []).slice(0, 2),
      ...(product.scentNotes?.middle || []).slice(0, 1),
    ];
    return notes.join(' · ');
  }

  isFavorite(productId: string): boolean {
    return this.wishlistService.isWishlisted(productId);
  }

  toggleFavorite(product: Product): void {
    const variant = this.getActiveVariant(product);
    this.wishlistService.toggleWishlist({
      id: product.id,
      perfumeId: product.id,
      brand: product.brand,
      name: product.name,
      subtitle: product.description ? product.description.slice(0, 60) + '...' : '',
      tag: 'Bộ Quà Tặng',
      collectionBadge: variant?.label || 'Discovery Set',
      decantPrice: this.getEffectivePrice(variant) || product.fullboxPrice,
      image: product.thumbnail || product.images?.[0] || '/images/promo-trio-authentic.jpg',
      notes: this.getNotesPreview(product),
      stockStatus: 'in_stock',
    });
  }

  addGiftSetToCart(product: Product): void {
    const variant = this.getActiveVariant(product);
    if (!variant || (variant.stock ?? 0) <= 0 || variant.isActive === false) return;

    this.cartService.addItem(product, variant, 1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedBrand.set('all');
    this.sortBy.set('featured');
  }

  scrollToCatalog(): void {
    if (typeof document === 'undefined') return;
    document.getElementById('gifts-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
