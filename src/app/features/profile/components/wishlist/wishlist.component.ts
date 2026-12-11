/**
 * @file wishlist.component.ts
 * @description Component hiển thị và quản lý Bộ Sưu Tập Yêu Thích của khách hàng tại Authentic.
 * - Đồng bộ dung tích & giá bán thực tế từ danh mục sản phẩm (ApiService).
 * - Lọc chính xác theo nốt hương chủ đạo từ dữ liệu thực tế của sản phẩm.
 * - Chọn dung tích trực tiếp trên từng thẻ và thêm vào giỏ hàng.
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
import { RouterLink } from '@angular/router';
import {
  WishlistItem,
  ScentGroupKey,
} from '../../models/profile.model';
import { ApiService } from '../../../../core/services/api.service';
import { Product } from '../../../../core/models/product.model';
import { CurrencyVndPipe } from '../../../../shared/pipes/currency-vnd.pipe';

export interface WishlistVolumeOption {
  volumeMl: number;
  label: string;
  price: number;
  isFullbox: boolean;
  inStock: boolean;
}

export interface WishlistCartAction {
  item: WishlistItem;
  volumeMl: number;
}

export interface EnrichedWishlistItem {
  item: WishlistItem;
  slug: string;
  concentration: string;
  volumes: WishlistVolumeOption[];
  activeVolume: WishlistVolumeOption;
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
  imports: [RouterLink, CurrencyVndPipe],
  templateUrl: './wishlist.component.html',
  styleUrl: './wishlist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishlistComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  /** Danh sách sản phẩm trong Wishlist được truyền từ Profile */
  readonly items = input<WishlistItem[]>([]);

  /** Bộ lọc nốt hương cảm quan chủ đạo */
  readonly selectedScentGroup = signal<ScentGroupKey>('all');

  /** Dung tích đang chọn trên từng thẻ sản phẩm (key = item.id) */
  readonly selectedVolumeMap = signal<Record<string, number>>({});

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

  /** Làm giàu dữ liệu Wishlist từ danh mục sản phẩm thật (variants, slug, nhóm hương) */
  readonly enrichedItems = computed<EnrichedWishlistItem[]>(() => {
    const products = this.apiService.products();
    const volMap = this.selectedVolumeMap();

    return this.items().map((item) => {
      const matched = this.findProduct(products, item);
      const volumes = this.buildVolumeOptions(item, matched);
      const preferredVol = volMap[item.id];
      const activeVolume =
        volumes.find((v) => v.volumeMl === preferredVol) ||
        volumes.find((v) => v.volumeMl === 10) ||
        volumes[0];

      return {
        item,
        slug: matched?.slug || item.perfumeId || item.id,
        concentration: matched?.concentration || item.collectionBadge || 'EDP',
        volumes,
        activeVolume,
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

  /** Đếm số lượng sản phẩm khớp cho từng nhóm hương để hiển thị trực quan */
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

  selectCardVolume(itemId: string, volumeMl: number): void {
    this.selectedVolumeMap.update((prev) => ({
      ...prev,
      [itemId]: volumeMl,
    }));
  }

  onRemove(id: string): void {
    this.removeItem.emit(id);
  }

  onAddToCart(entry: EnrichedWishlistItem): void {
    this.addToCart.emit({
      item: entry.item,
      volumeMl: entry.activeVolume.volumeMl,
    });
  }

  onAddAllToCart(): void {
    const current = this.filteredItems();
    if (current.length > 0) {
      this.addAllToCart.emit(
        current.map((entry) => ({
          item: entry.item,
          volumeMl: entry.activeVolume.volumeMl,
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

  private buildVolumeOptions(item: WishlistItem, product?: Product): WishlistVolumeOption[] {
    if (product?.variants && product.variants.length > 0) {
      const sorted = [...product.variants].sort((a, b) => a.volumeMl - b.volumeMl);
      return sorted.map((v) => ({
        volumeMl: v.volumeMl,
        label: `${v.volumeMl}ml`,
        price: v.price,
        isFullbox: !v.isDecant || v.volumeMl >= 50,
        inStock: v.stock === undefined || v.stock > 0,
      }));
    }

    return [
      {
        volumeMl: 10,
        label: '10ml',
        price: item.decantPrice || 0,
        isFullbox: false,
        inStock: true,
      },
    ];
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
