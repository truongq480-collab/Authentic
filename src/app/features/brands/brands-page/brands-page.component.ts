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
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BrandOrigin, BrandSpotlight, BrandDirectoryItem } from '../models/brand.model';
import { ApiService } from '../../../core/services/api.service';

export interface OriginFilterOption {
  id: BrandOrigin;
  label: string;
}

@Component({
  selector: 'app-brands-page',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './brands-page.component.html',
  styleUrl: './brands-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandsPageComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  // Master data signals derived directly from live MongoDB API
  readonly directoryBrands = computed<BrandDirectoryItem[]>(() => {
    const apiBrands = this.apiService.brands();
    const products = this.apiService.products();

    if (!apiBrands || apiBrands.length === 0) {
      return [];
    }

    return apiBrands.map((b) => {
      const countryLower = (b.country || '').toLowerCase();
      let origin: BrandOrigin = 'other';
      let originType: BrandDirectoryItem['originType'] = 'mideast';

      if (countryLower.includes('pháp') || countryLower.includes('france')) {
        origin = 'france';
        originType = 'france';
      } else if (countryLower.includes('anh') || countryLower.includes('uk')) {
        origin = 'uk';
        originType = 'uk';
      } else if (countryLower.includes('ý') || countryLower.includes('italy')) {
        origin = 'italy';
        originType = 'italy';
      } else if (countryLower.includes('mỹ') || countryLower.includes('usa')) {
        origin = 'other';
        originType = 'usa';
      } else if (countryLower.includes('thụy điển') || countryLower.includes('sweden')) {
        origin = 'other';
        originType = 'sweden';
      } else if (countryLower.includes('thổ nhĩ kỳ') || countryLower.includes('turkey')) {
        origin = 'other';
        originType = 'turkey';
      }

      const bNameLower = (b.name || '').toLowerCase();
      const bSlugLower = (b.slug || '').toLowerCase();
      const brandProducts = products.filter(
        (p) =>
          (p.brand || '').toLowerCase() === bNameLower ||
          (bSlugLower && (p.brand || '').toLowerCase() === bSlugLower)
      );

      return {
        id: b.id,
        name: b.name,
        slug: b.slug || bNameLower.replace(/[^a-z0-9]+/g, '-'),
        origin,
        originType,
        locationText: b.country || 'Châu Âu',
        establishedText: `Est. ${b.foundedYear || 2000}`,
        letter: (b.name || 'A').trim().charAt(0).toUpperCase() || 'A',
        description: b.description || '',
        fullboxCount:
          brandProducts.filter((p) => p.fullboxPrice > 0).length || brandProducts.length || 1,
        decantCount:
          brandProducts.reduce(
            (sum, p) => sum + p.variants.filter((v) => v.volumeMl <= 20).length,
            0
          ) || 1,
        topScents: brandProducts.map((p) => p.name).slice(0, 3).join(', ') || 'Đặc quyền chế tác',
        actionText: `Xem ${brandProducts.length > 0 ? brandProducts.length : 'tất cả'} sản phẩm`,
      };
    });
  });

  /**
   * Danh sách 4 Nhà hương nổi bật nhất dựa trên tổng số lượng nước hoa bán ra (từ bảng orders),
   * kết hợp tie-breaker theo số lượng sản phẩm hiện có và lượt đánh giá khi số lượng bán bằng nhau.
   */
  readonly spotlightBrands = computed<BrandSpotlight[]>(() => {
    const apiBrands = this.apiService.brands();
    const products = this.apiService.products();
    const orders = this.apiService.orders();

    if (!apiBrands || apiBrands.length === 0) {
      return [];
    }

    // 1. Thống kê tổng số lượng sản phẩm tiêu thụ (soldCount) theo từng hãng từ các đơn hàng hợp lệ
    const soldByBrandMap = new Map<string, number>();
    for (const order of orders) {
      if (order.status === 'CANCELLED' || !Array.isArray(order.items)) {
        continue;
      }
      for (const item of order.items) {
        let brandKey = (item.brand || '').trim().toLowerCase();
        if (!brandKey && item.productId) {
          const matchedProd = products.find((p) => p.id === item.productId);
          brandKey = (matchedProd?.brand || '').trim().toLowerCase();
        }
        if (brandKey) {
          const qty = Number(item.quantity) || 1;
          soldByBrandMap.set(brandKey, (soldByBrandMap.get(brandKey) || 0) + qty);
        }
      }
    }

    // 2. Gắn chỉ số tiêu thụ & số lượng sản phẩm cho từng nhà hương để xếp hạng
    const rankedBrands = apiBrands
      .map((b) => {
        const bNameLower = (b.name || '').trim().toLowerCase();
        const bSlugLower = (b.slug || '').trim().toLowerCase();

        const brandProducts = products.filter(
          (p) =>
            (p.brand || '').trim().toLowerCase() === bNameLower ||
            (bSlugLower && (p.brand || '').trim().toLowerCase() === bSlugLower)
        );

        const soldByName = soldByBrandMap.get(bNameLower) || 0;
        const soldBySlug =
          bSlugLower && bSlugLower !== bNameLower ? soldByBrandMap.get(bSlugLower) || 0 : 0;
        const soldCount = soldByName + soldBySlug;

        const totalReviews = brandProducts.reduce((sum, p) => sum + (Number(p.reviewCount) || 0), 0);

        return {
          brand: b,
          brandProducts,
          soldCount,
          productCount: brandProducts.length,
          totalReviews,
        };
      })
      .sort((a, b) => {
        // Ưu tiên 1: Số lượng nước hoa bán ra nhiều nhất
        if (b.soldCount !== a.soldCount) {
          return b.soldCount - a.soldCount;
        }
        // Ưu tiên 2: Số lượng sản phẩm đang có mặt trong danh mục
        if (b.productCount !== a.productCount) {
          return b.productCount - a.productCount;
        }
        // Ưu tiên 3: Tổng lượt đánh giá sản phẩm của hãng
        return b.totalReviews - a.totalReviews;
      });

    // 3. Lấy ra Top 4 hãng tiêu thụ nhiều nhất để hiển thị
    return rankedBrands.slice(0, 4).map(({ brand: b, brandProducts, soldCount }) => {
      const countryLower = (b.country || '').toLowerCase();
      let origin: BrandOrigin = 'other';
      if (countryLower.includes('pháp') || countryLower.includes('france')) origin = 'france';
      else if (countryLower.includes('anh') || countryLower.includes('uk')) origin = 'uk';
      else if (countryLower.includes('ý') || countryLower.includes('italy')) origin = 'italy';

      const bNameLower = (b.name || '').toLowerCase();

      return {
        id: b.id,
        name: b.name,
        slug: b.slug || bNameLower.replace(/[^a-z0-9]+/g, '-'),
        origin,
        locationBadge: b.country || 'Châu Âu',
        highlightBadge: b.logoText || b.logo || 'Haute Parfumerie',
        estText: `EST. ${b.foundedYear || 2000}`,
        tierTag: soldCount > 0 ? `Đã bán ${soldCount} sản phẩm` : 'Haute Parfumerie',
        tierIcon: soldCount > 0 ? 'local_fire_department' : 'stars',
        description: b.description || '',
        iconicScents: brandProducts.map((p) => p.name).slice(0, 3),
        productCountText: `${brandProducts.length} Mùi (Fullbox & Decant)`,
        image:
          b.bannerImage ||
          b.banner ||
          'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop',
      };
    });
  });

  // Filter signals
  readonly searchQuery = signal<string>('');
  readonly selectedOrigin = signal<BrandOrigin>('all');
  readonly selectedLetter = signal<string>('ALL');

  // Exact 5 Origin Filter Pills from Stitch
  readonly originOptions: OriginFilterOption[] = [
    { id: 'all', label: 'Tất cả' },
    { id: 'france', label: 'Pháp (Paris & Grasse)' },
    { id: 'uk', label: 'Anh Quốc (British)' },
    { id: 'italy', label: 'Ý (Italian Sartorial)' },
    { id: 'other', label: 'Trung Đông & Thụy Điển' },
  ];

  // Exact A-Z Letters from Stitch
  readonly alphabetLetters: string[] = [
    'ALL', 'A', 'B', 'C', 'D', 'E', 'F', 'K', 'L', 'M', 'N', 'P', 'R', 'T', 'X', 'Z'
  ];

  // Curated criteria for Section 5 (Curation Philosophy)
  readonly philosophyCriteria = [
    {
      step: '01',
      title: 'Thẩm Định Nguồn Gốc 5 Bước',
      icon: 'source_notes',
      description: 'Hợp tác trực tiếp cùng đại diện thương hiệu tại Grasse, Paris, London. Mọi lô hàng đều được cấp chứng thư nguồn gốc hải quan và mã batch code đồng bộ quốc tế.'
    },
    {
      step: '02',
      title: 'Bảo Quản Chuẩn Lab 18°C - 20°C',
      icon: 'thermostat',
      description: 'Kho lưu trữ chuyên dụng với kính cản tia UV, độ ẩm duy trì 45-55% và nhiệt độ vàng 18°C - 20°C giúp tinh dầu tự nhiên không bị biến tính hay phân rã theo thời gian.'
    },
    {
      step: '03',
      title: 'Chiết Decant Vô Trùng Áp Lực',
      icon: 'vaccines',
      description: 'Thao tác chiết thủ công bằng xi lanh y tế vô trùng chuyên biệt cho từng mùi hương, đảm bảo trọn vẹn từng giọt hương nguyên bản không lẫn tạp khí.'
    }
  ];

  // Derived state: Filtered brands list based on Stitch logic
  readonly filteredBrands = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const origin = this.selectedOrigin();
    const letter = this.selectedLetter();

    return this.directoryBrands().filter((card) => {
      // 1. Text Search query
      const title = card.name.toLowerCase();
      const desc = card.description.toLowerCase();
      const scents = card.topScents.toLowerCase();
      const matchesSearch = !query || title.includes(query) || desc.includes(query) || scents.includes(query);

      // 2. Origin Filter
      let matchesOrigin = true;
      if (origin === 'france') {
        matchesOrigin = card.originType === 'france';
      } else if (origin === 'uk') {
        matchesOrigin = card.originType === 'uk';
      } else if (origin === 'italy') {
        matchesOrigin = card.originType === 'italy';
      } else if (origin === 'other') {
        matchesOrigin = ['usa', 'sweden', 'mideast', 'turkey'].includes(card.originType);
      }

      // 3. Letter Filter
      const matchesLetter = letter === 'ALL' || card.letter.toUpperCase() === letter;

      return matchesSearch && matchesOrigin && matchesLetter;
    });
  });

  // Derived state: Results count label matching Stitch format
  readonly resultsCountLabel = computed(() => {
    const current = this.filteredBrands().length;
    const total = this.directoryBrands().length;
    return `Hiển thị ${current} trên ${total} đối tác tuyển chọn`;
  });

  ngOnInit(): void {
    this.apiService.fetchBrands().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.apiService.fetchProducts().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.apiService.fetchOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  /**
   * Set active country/origin filter
   */
  setOrigin(origin: BrandOrigin): void {
    this.selectedOrigin.set(origin);
  }

  /**
   * Set active A-Z alphabetical letter filter
   */
  setLetter(letter: string): void {
    this.selectedLetter.set(letter);
  }

  /**
   * Reset all filter constraints
   */
  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedOrigin.set('all');
    this.selectedLetter.set('ALL');
  }
}
