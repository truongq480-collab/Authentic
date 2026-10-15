import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BrandOrigin, BrandSpotlight, BrandDirectoryItem } from '../../../core/models/brand.model';
import { MOCK_SPOTLIGHT_BRANDS, MOCK_DIRECTORY_BRANDS } from '../../../mock-data/brands.mock';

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
export class BrandsPageComponent {
  // Master data signals
  readonly spotlightBrands = signal<BrandSpotlight[]>(MOCK_SPOTLIGHT_BRANDS);
  readonly directoryBrands = signal<BrandDirectoryItem[]>(MOCK_DIRECTORY_BRANDS);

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
    return `Hiển thị ${current} trên 24 đối tác tuyển chọn`;
  });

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
