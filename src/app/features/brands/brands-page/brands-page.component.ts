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
   * Danh sách 4 Nhà hương nổi bật nhất dựa trên dữ liệu công khai (`brands` + `product` theo FK `brand_id`),
   * không gọi API đơn hàng nội bộ `GET /api/v1/orders` trên trang công khai.
   */
  readonly spotlightBrands = computed<BrandSpotlight[]>(() => {
    const apiBrands = this.apiService.brands();
    const products = this.apiService.products();

    if (!apiBrands || apiBrands.length === 0) {
      return [];
    }

    const rankedBrands = apiBrands
      .map((b) => {
        const bNameLower = (b.name || '').trim().toLowerCase();
        const bSlugLower = (b.slug || '').trim().toLowerCase();

        const brandProducts = products.filter(
          (p) =>
            (p.brandId && p.brandId === b.id) ||
            (p.brand || '').trim().toLowerCase() === bNameLower ||
            (bSlugLower && (p.brand || '').trim().toLowerCase() === bSlugLower)
        );

        const hotCount = brandProducts.filter((p) => Boolean(p.isHot || p.isFeatured)).length;
        const totalReviews = brandProducts.reduce((sum, p) => sum + (Number(p.reviewCount) || 0), 0);

        return {
          brand: b,
          brandProducts,
          hotCount,
          productCount: brandProducts.length,
          totalReviews,
        };
      })
      .sort((a, b) => {
        if (b.hotCount !== a.hotCount) {
          return b.hotCount - a.hotCount;
        }
        if (b.productCount !== a.productCount) {
          return b.productCount - a.productCount;
        }
        return b.totalReviews - a.totalReviews;
      });

    return rankedBrands.slice(0, 4).map(({ brand: b, brandProducts, hotCount }) => {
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
        tierTag: hotCount > 0 ? `${hotCount} mùi hương nổi bật` : 'Haute Parfumerie',
        tierIcon: hotCount > 0 ? 'local_fire_department' : 'stars',
        description: b.description || '',
        iconicScents: brandProducts.map((p) => p.name).slice(0, 3),
        productCountText: `${brandProducts.length} Mùi (Fullbox & Decant)`,
        image:
          brandProducts[0]?.thumbnail ||
          b.bannerImage ||
          b.banner ||
          '/images/hero-main-authentic.jpg',
      };
    });
  });

  // Filter signals
  readonly searchQuery = signal<string>('');
  readonly selectedLetter = signal<string>('ALL');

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
    const letter = this.selectedLetter();

    return this.directoryBrands().filter((card) => {
      // 1. Text Search query
      const title = card.name.toLowerCase();
      const desc = card.description.toLowerCase();
      const scents = card.topScents.toLowerCase();
      const matchesSearch = !query || title.includes(query) || desc.includes(query) || scents.includes(query);

      // 2. Letter Filter
      const matchesLetter = letter === 'ALL' || card.letter.toUpperCase() === letter;

      return matchesSearch && matchesLetter;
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
    this.selectedLetter.set('ALL');
  }
}
