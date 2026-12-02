import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import { CartService } from '../../../core/services/cart.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { Product, PerfumeVariant } from '../../../core/models/product.model';
import { GiftBoxType } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { ScrollRevealDirective } from '../../../shared/directives/scroll-reveal.directive';
import {
  GIFT_CRAFT_PILLARS,
  GIFT_OCCASION_OPTIONS,
  GiftCraftPillar,
  GiftOccasionOption,
} from '../models/gift-set.model';

@Component({
  selector: 'app-gifts-page',
  imports: [RouterLink, FormsModule, NgOptimizedImage, CurrencyVndPipe, ScrollRevealDirective],
  templateUrl: './gifts-page.component.html',
  styleUrl: './gifts-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GiftsPageComponent {
  private readonly apiService = inject(ApiService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);

  readonly craftPillars: GiftCraftPillar[] = GIFT_CRAFT_PILLARS;
  readonly occasionOptions: GiftOccasionOption[] = GIFT_OCCASION_OPTIONS;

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

  // Tùy chọn thiệp viết tay & hộp quà đồng bộ thẳng vào CartService
  readonly selectedBoxType = signal<GiftBoxType>(this.cartService.selectedGiftBox());
  readonly includeWaxSeal = signal<boolean>(this.cartService.hasWaxSeal());
  readonly includeHandwrittenCard = signal<boolean>(this.cartService.hasHandwrittenCard());
  readonly cardOccasion = signal<string>(this.cartService.cardOccasion());
  readonly recipientName = signal<string>(this.cartService.cardRecipientName());
  readonly giftMessage = signal<string>(this.cartService.giftNote());
  readonly toastMessage = signal<string | null>(null);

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
    const variants = (product.variants || []).filter((v) => v.isAvailable !== false);
    const list = variants.length > 0 ? variants : product.variants || [];
    const chosenId = this.selectedVariantMap()[product.id];
    return list.find((v) => v.id === chosenId) || list[0];
  }

  selectVariant(productId: string, variantId: string): void {
    this.selectedVariantMap.update((curr) => ({ ...curr, [productId]: variantId }));
  }

  getEffectivePrice(variant: PerfumeVariant | undefined): number {
    if (!variant) return 0;
    const raw = variant as PerfumeVariant & { salePrice?: number | null };
    if (typeof raw.salePrice === 'number' && raw.salePrice > 0 && raw.salePrice < variant.price) {
      return raw.salePrice;
    }
    return variant.price;
  }

  hasSalePrice(variant: PerfumeVariant | undefined): boolean {
    if (!variant) return false;
    const raw = variant as PerfumeVariant & { salePrice?: number | null };
    return typeof raw.salePrice === 'number' && raw.salePrice > 0 && raw.salePrice < variant.price;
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
    const added = this.wishlistService.toggleWishlist({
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
    this.showToast(
      added
        ? `Đã thêm "${product.name}" vào Danh sách yêu thích.`
        : `Đã gỡ "${product.name}" khỏi Danh sách yêu thích.`
    );
  }

  saveGiftCardPreferences(): void {
    this.cartService.setGiftBox(this.selectedBoxType());
    this.cartService.setWaxSeal(this.includeWaxSeal());
    this.cartService.setHandwrittenCard(this.includeHandwrittenCard());
    this.cartService.setCardOccasion(this.cardOccasion());
    this.cartService.setCardRecipient(this.recipientName().trim());
    this.cartService.setGiftNote(this.giftMessage().trim());
    this.showToast('Đã lưu tùy chọn hộp quà & lời chúc thiệp viết tay cho đơn hàng của bạn.');
  }

  addGiftSetToCart(product: Product): void {
    const variant = this.getActiveVariant(product);
    if (!variant) return;

    this.cartService.addItem(product, variant, 1);
    this.cartService.setGiftBox(this.selectedBoxType());
    this.cartService.setWaxSeal(this.includeWaxSeal());
    this.cartService.setHandwrittenCard(this.includeHandwrittenCard());
    this.cartService.setCardOccasion(this.cardOccasion());
    if (this.recipientName().trim()) {
      this.cartService.setCardRecipient(this.recipientName().trim());
    }
    if (this.giftMessage().trim()) {
      this.cartService.setGiftNote(this.giftMessage().trim());
    }
    this.cartService.openDrawer();
    this.showToast(`Đã thêm "${product.name}" (${variant.label}) vào giỏ hàng.`);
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

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3400);
  }
}
