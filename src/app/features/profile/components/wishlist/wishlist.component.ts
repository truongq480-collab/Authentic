/**
 * @file wishlist.component.ts
 * @description Component hiển thị và quản lý Bộ Sưu Tập Yêu Thích của khách hàng tại Authentic.
 * - Đồng bộ 100% thiết kế thẻ sản phẩm (.catalog-card + QuickAddTrayComponent) với trang Sản phẩm (/products).
 * - Lọc chính xác theo nốt hương chủ đạo từ dữ liệu thực tế của sản phẩm.
 */

import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  OnInit,
  inject,
  input,
  output,
  signal,
  computed,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { WishlistItem, ScentGroupKey } from '../../models/profile.model';
import { ApiService } from '../../../../core/services/api.service';
import { PerfumeVariant, Product } from '../../../../core/models/product.model';
import { ProductCardComponent } from '../../../../shared/components/product-card/product-card.component';

export interface WishlistCartAction {
  item: WishlistItem;
  volumeMl: number;
}

export interface EnrichedWishlistItem {
  item: WishlistItem;
  product: Product | null;
  productId: string;
  secondaryImage: string | null;
  notesSummary: string;
  decantLabel: string;
  decantPrice: number;
  fullboxLabel: string;
  fullboxPrice: number;
  variants: PerfumeVariant[];
  scentGroups: Exclude<ScentGroupKey, 'all'>[];
}

const SCENT_KEYWORDS: Record<Exclude<ScentGroupKey, 'all'>, string[]> = {
  woody_smoke: [
    'go',
    'tram huong',
    'oud',
    'khoi',
    'smoke',
    'tuyet tung',
    'cedar',
    'dan huong',
    'sandalwood',
    'vetiver',
    'co huong bai',
    'cam lai',
    'rosewood',
    'da thuoc',
    'leather',
    'bach dau khau',
    'cardamom',
    'woody',
    'patchouli',
    'hoac huong',
  ],
  amber_vanilla: [
    'ho phach',
    'amber',
    'vani',
    'vanilla',
    'tonka',
    'benzoin',
    'caramel',
    'mat ong',
    'honey',
    'nhua thom',
    'resin',
    'oriental',
    'ngot',
    'gourmand',
    'praline',
    'saffron',
    'nghe tay',
  ],
  liquor_cognac: [
    'ruou',
    'cognac',
    'rum',
    'whisky',
    'whiskey',
    'liqueur',
    'que',
    'cinnamon',
    'gia vi',
    'spice',
    'spicy',
    'thuoc la',
    'tobacco',
    'booze',
    'tieu',
    'pepper',
  ],
  white_floral: [
    'hoa',
    'floral',
    'hoa hong',
    'rose',
    'mau don',
    'peony',
    'nhai',
    'jasmine',
    'neroli',
    'xa huong',
    'musk',
    'an-de-hit',
    'aldehyde',
    'cam',
    'bergamot',
    'chanh',
    'citrus',
    'fresh',
    'thanh mat',
  ],
};

function normalizeVietnamese(inputText: string): string {
  return (inputText || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

@Component({
  selector: 'app-profile-wishlist',
  imports: [RouterLink, ProductCardComponent],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Danh sách sản phẩm trong Wishlist được truyền từ Profile */
  readonly items = input<WishlistItem[]>([]);

  /** Bộ lọc nốt hương cảm quan chủ đạo */
  readonly selectedScentGroup = signal<ScentGroupKey>('all');

  /** Sự kiện gỡ sản phẩm khỏi Wishlist */
  readonly removeItem = output<string>();

  /** Sự kiện thêm một sản phẩm (kèm dung tích đã chọn) vào giỏ hàng */
  readonly addToCart = output<WishlistCartAction>();

  /** Sự kiện thêm toàn bộ danh sách đang hiển thị vào giỏ hàng */
  readonly addAllToCart = output<WishlistCartAction[]>();

  /** Sự kiện chia sẻ danh sách yêu thích */
  readonly shareList = output<void>();

  ngOnInit(): void {
    if (this.apiService.products().length === 0) {
      this.apiService.fetchProducts().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
  }

  /** Làm giàu dữ liệu Wishlist từ danh mục sản phẩm thật để đồng bộ thẻ .catalog-card với /products */
  readonly enrichedItems = computed<EnrichedWishlistItem[]>(() => {
    const products = this.apiService.products();

    return this.items().map((item) => {
      const matched = this.findProduct(products, item);
      const variants = matched?.variants || [];
      const decantVariant =
        variants.find((v) => v.volumeMl === 10) ||
        variants.find((v) => v.isDecant) ||
        variants[0];
      const fullboxVariant =
        variants.find((v) => !v.isDecant) ||
        variants.find((v) => v.volumeMl >= 50);

      const secondaryImage =
        matched?.images?.find((img) => img && img !== matched.thumbnail) || null;

      const topNotes = matched?.scentNotes?.top || matched?.scentNotes?.topNotes || [];
      const midNotes = matched?.scentNotes?.middle || matched?.scentNotes?.heartNotes || [];
      const notesFromProduct = [...topNotes.slice(0, 2), ...midNotes.slice(0, 1)]
        .filter(Boolean)
        .join(', ');

      return {
        item,
        product: matched || null,
        productId: matched?.id || item.perfumeId || item.id,
        secondaryImage,
        notesSummary: notesFromProduct || item.notes || 'Hương thơm đặc trưng Authentic',
        decantLabel: decantVariant ? `Chiết ${decantVariant.volumeMl}ml` : 'Chiết 10ml',
        decantPrice: decantVariant?.price ?? item.decantPrice ?? 0,
        fullboxLabel: fullboxVariant
          ? `Fullbox ${fullboxVariant.volumeMl}ml`
          : matched?.originalVolumeMl
            ? `Fullbox ${matched.originalVolumeMl}ml`
            : 'Fullbox',
        fullboxPrice: fullboxVariant?.price ?? matched?.fullboxPrice ?? item.fullboxPrice ?? 0,
        variants,
        scentGroups: this.detectScentGroups(item, matched),
      };
    });
  });

  /** Danh sách sản phẩm sau khi lọc theo nốt hương chủ đạo */
  readonly filteredItems = computed<EnrichedWishlistItem[]>(() => {
    const scent = this.selectedScentGroup();
    const list = this.enrichedItems();
    if (scent === 'all') return list;
    return list.filter((entry) => entry.scentGroups.includes(scent));
  });

  /** Đếm số lượng sản phẩm khớp cho từng nhóm hương */
  readonly scentGroupCounts = computed<Record<Exclude<ScentGroupKey, 'all'>, number>>(() => {
    const list = this.enrichedItems();
    return {
      woody_smoke: list.filter((e) => e.scentGroups.includes('woody_smoke')).length,
      amber_vanilla: list.filter((e) => e.scentGroups.includes('amber_vanilla')).length,
      liquor_cognac: list.filter((e) => e.scentGroups.includes('liquor_cognac')).length,
      white_floral: list.filter((e) => e.scentGroups.includes('white_floral')).length,
    };
  });

  setScentGroupFilter(group: ScentGroupKey): void {
    if (this.selectedScentGroup() === group) {
      this.selectedScentGroup.set('all');
    } else {
      this.selectedScentGroup.set(group);
    }
  }

  resetFilters(): void {
    this.selectedScentGroup.set('all');
  }

  toProduct(entry: EnrichedWishlistItem): Product {
    if (entry.product) {
      return entry.product;
    }
    return {
      id: entry.productId,
      name: entry.item.name,
      brand: entry.item.brand,
      concentration: 'EDP',
      gender: 'UNISEX',
      origin: 'France',
      scentFamily: [],
      scentNotes: { top: [], middle: [], base: [] },
      description: entry.item.subtitle || '',
      thumbnail: entry.item.image,
      images: entry.item.image ? [entry.item.image] : [],
      originalVolumeMl: 100,
      fullboxPrice: entry.fullboxPrice || entry.decantPrice || 0,
      variants: entry.variants,
      rating: 5,
      reviewCount: 0,
      isFeatured: false,
      isActive: true,
    };
  }

  onCardClick(entry: EnrichedWishlistItem): void {
    this.router.navigate(['/products', entry.productId]);
  }

  onRemove(id: string, event?: MouseEvent): void {
    event?.stopPropagation();
    this.removeItem.emit(id);
  }

  onQuickAddVariant(entry: EnrichedWishlistItem, variant: PerfumeVariant): void {
    this.addToCart.emit({
      item: entry.item,
      volumeMl: variant.volumeMl,
    });
  }

  onAddTierToCart(entry: EnrichedWishlistItem, tier: 'decant' | 'fullbox', event: MouseEvent): void {
    event.stopPropagation();
    const variants = entry.variants;
    const chosen =
      tier === 'fullbox'
        ? variants.find((v) => !v.isDecant) || variants.find((v) => v.volumeMl >= 50)
        : variants.find((v) => v.volumeMl === 10) || variants.find((v) => v.isDecant);

    this.addToCart.emit({
      item: entry.item,
      volumeMl: chosen?.volumeMl ?? 10,
    });
  }

  onAddAllToCart(): void {
    const current = this.filteredItems();
    if (current.length > 0) {
      this.addAllToCart.emit(
        current.map((entry) => ({
          item: entry.item,
          volumeMl: 10,
        }))
      );
    }
  }

  onShare(): void {
    this.shareList.emit();
  }

  private findProduct(products: Product[], item: WishlistItem): Product | undefined {
    const targetId = item.perfumeId || item.id;
    return (
      products.find((p) => p.id === targetId || p.slug === targetId) ||
      products.find((p) => p.name.trim().toLowerCase() === item.name.trim().toLowerCase())
    );
  }

  private detectScentGroups(item: WishlistItem, product?: Product): Exclude<ScentGroupKey, 'all'>[] {
    const matchedGroups = new Set<Exclude<ScentGroupKey, 'all'>>();

    if (item.scentGroup) {
      matchedGroups.add(item.scentGroup);
    }

    const noteParts: string[] = [
      item.notes || '',
      item.name || '',
      item.subtitle || '',
      ...(product?.scentFamily || []),
      ...(product?.scentNotes?.top || []),
      ...(product?.scentNotes?.middle || []),
      ...(product?.scentNotes?.base || []),
      ...(product?.scentNotes?.topNotes || []),
      ...(product?.scentNotes?.heartNotes || []),
      ...(product?.scentNotes?.baseNotes || []),
    ];

    const haystack = normalizeVietnamese(noteParts.join(' '));
    const keys = Object.keys(SCENT_KEYWORDS) as Exclude<ScentGroupKey, 'all'>[];

    for (const group of keys) {
      if (SCENT_KEYWORDS[group].some((kw) => haystack.includes(kw))) {
        matchedGroups.add(group);
      }
    }

    return Array.from(matchedGroups);
  }
}
