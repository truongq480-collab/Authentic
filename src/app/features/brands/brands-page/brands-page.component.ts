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

  // Filter options
  readonly originOptions: OriginFilterOption[] = [
    { id: 'all', label: 'Tất cả xuất xứ' },
    { id: 'france', label: 'Pháp (France)' },
    { id: 'uk', label: 'Vương quốc Anh (UK)' },
    { id: 'italy', label: 'Ý (Italy)' },
    { id: 'other', label: 'Khác (Thụy Sĩ, Oman, Mỹ)' },
  ];

  readonly alphabetLetters: string[] = [
    'ALL', 'A', 'B', 'C', 'D', 'F', 'K', 'L', 'M', 'N', 'P', 'R', 'T', 'X', 'Y', 'Z'
  ];

  // Curated criteria for section 5
  readonly philosophyCriteria = [
    {
      step: '01',
      title: '100% Xuất Xứ Ủy Quyền',
      icon: 'verified_user',
      description: 'Mỗi sản phẩm đều có đầy đủ chứng từ CO/CQ và hóa đơn nguồn gốc từ thương hiệu phân phối chính ngạch.'
    },
    {
      step: '02',
      title: 'Bảo Quản Phòng Lab 18-20°C',
      icon: 'thermostat',
      description: 'Kho bảo quản chuyên dụng kiểm soát nhiệt độ, độ ẩm và bức xạ UV nghiêm ngặt suốt 24/7.'
    },
    {
      step: '03',
      title: 'Quy Trình Chiết Hút Chân Không',
      icon: 'science',
      description: 'Chiết decant bằng ống syringe trơ khí argon, bảo toàn 100% nốt hương và không suy hao nồng độ tinh dầu.'
    }
  ];

  // Derived state: Filtered brands list
  readonly filteredBrands = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const origin = this.selectedOrigin();
    const letter = this.selectedLetter();

    return this.directoryBrands().filter((brand) => {
      // 1. Origin match
      if (origin !== 'all' && brand.origin !== origin) {
        return false;
      }

      // 2. Letter match
      if (letter !== 'ALL' && brand.letter.toUpperCase() !== letter) {
        return false;
      }

      // 3. Search query match
      if (query) {
        const matchesName = brand.name.toLowerCase().includes(query);
        const matchesDesc = brand.description.toLowerCase().includes(query);
        const matchesOrigin = brand.originLabel.toLowerCase().includes(query);
        const matchesScents = brand.topScents.toLowerCase().includes(query);
        return matchesName || matchesDesc || matchesOrigin || matchesScents;
      }

      return true;
    });
  });

  // Derived state: Results count label
  readonly resultsCountLabel = computed(() => {
    const total = this.directoryBrands().length;
    const current = this.filteredBrands().length;
    return `Hiển thị ${current} trên ${total} đối tác tuyển chọn`;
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
