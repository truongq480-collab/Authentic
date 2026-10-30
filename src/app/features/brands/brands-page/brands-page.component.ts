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
import { MOCK_SPOTLIGHT_BRANDS, MOCK_DIRECTORY_BRANDS } from '../../../mock-data/brands.mock';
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

  // Master data signals derived from live MongoDB API with rich editorial fallback
  readonly directoryBrands = computed<BrandDirectoryItem[]>(() => {
    const apiBrands = this.apiService.brands();
    const products = this.apiService.products();

    if (!apiBrands || apiBrands.length === 0) {
      return MOCK_DIRECTORY_BRANDS;
    }

    return apiBrands.map((b) => {
      const existingMock = MOCK_DIRECTORY_BRANDS.find(
        (m) => m.slug === b.slug || m.name.toLowerCase() === b.name.toLowerCase()
      );
      if (existingMock) {
        return {
          ...existingMock,
          name: b.name,
          description: b.description || existingMock.description,
        };
      }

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

      const brandProducts = products.filter(
        (p) =>
          p.brand.toLowerCase() === b.name.toLowerCase() ||
          p.brand.toLowerCase() === b.slug.toLowerCase()
      );

      return {
        id: b.id,
        name: b.name,
        slug: b.slug,
        origin,
        originType,
        locationText: b.country || 'Châu Âu',
        establishedText: `Est. ${b.foundedYear || 2000}`,
        letter: b.name.trim().charAt(0).toUpperCase() || 'A',
        description: b.description,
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

  readonly spotlightBrands = computed<BrandSpotlight[]>(() => {
    const apiBrands = this.apiService.brands();
    const products = this.apiService.products();

    if (!apiBrands || apiBrands.length === 0) {
      return MOCK_SPOTLIGHT_BRANDS;
    }

    const featured = apiBrands.filter((b) => b.isFeatured);
    return (featured.length > 0 ? featured : apiBrands.slice(0, 4)).slice(0, 4).map((b) => {
      const existingMock = MOCK_SPOTLIGHT_BRANDS.find(
        (m) => m.slug === b.slug || m.name.toLowerCase() === b.name.toLowerCase()
      );
      if (existingMock) {
        return {
          ...existingMock,
          name: b.name,
          description: b.description || existingMock.description,
        };
      }

      const countryLower = (b.country || '').toLowerCase();
      let origin: BrandOrigin = 'other';
      if (countryLower.includes('pháp') || countryLower.includes('france')) origin = 'france';
      else if (countryLower.includes('anh') || countryLower.includes('uk')) origin = 'uk';
      else if (countryLower.includes('ý') || countryLower.includes('italy')) origin = 'italy';

      const brandProducts = products.filter(
        (p) =>
          p.brand.toLowerCase() === b.name.toLowerCase() ||
          p.brand.toLowerCase() === b.slug.toLowerCase()
      );

      return {
        id: b.id,
        name: b.name,
        slug: b.slug,
        origin,
        locationBadge: b.country || 'Châu Âu',
        highlightBadge: b.logoText || 'Haute Parfumerie',
        estText: `EST. ${b.foundedYear || 2000}`,
        tierTag: 'Haute Parfumerie',
        tierIcon: 'stars',
        description: b.description,
        iconicScents: brandProducts.map((p) => p.name).slice(0, 3),
        productCountText: `${brandProducts.length} Mùi (Fullbox & Decant)`,
        image: b.bannerImage,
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
