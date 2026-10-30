/**
 * @file categories-and-notes.component.ts
 * @description Quản Lý Thuộc Tính & Danh Mục Mùi Hương (Admin Categories & Notes Management).
 * Chuẩn hóa siêu dữ liệu khứu giác: Điều phối danh sách nhà chế tác Niche, 6 trường phái hương cốt lõi,
 * thư viện nốt hương vi mô kim tự tháp và ma trận tương thích khứu giác (Olfactory Vector Matrix).
 */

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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { BrandInfo } from '../../../core/models/brand.model';
import { Product } from '../../../core/models/product.model';

/**
 * Thông tin nhà chế tác hương (Brand / Maison)
 */
export interface AdminBrandItem {
  id: string;
  code: string;
  initials: string;
  name: string;
  country: string;
  countryColor: string;
  flaconCount: number;
  availableJuiceMl: number;
  topSellers: string;
  rank: 1 | 2 | 3;
  stockStatus: 'ready' | 'low' | 'abundant';
  stockLabel: string;
}

/**
 * Trường phái hương cốt lõi (Core Fragrance Family)
 */
export interface AdminFragranceFamily {
  id: string;
  code: string;
  name: string;
  englishName: string;
  description: string;
  hexCode: string;
  hexName: string;
  colorSamples: string[];
  productCount: number;
  icon: string;
}

/**
 * Nốt hương khứu giác trong Kim tự tháp
 */
export interface AdminScentNote {
  id: string;
  symbol: string;
  name: string;
  impression: string;
  tier: 'top' | 'heart' | 'base';
  flaconUsageCount: number;
}

@Component({
  selector: 'app-admin-categories-and-notes',
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './categories-and-notes.component.html',
  styleUrl: './categories-and-notes.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriesAndNotesComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  // Tab điều hướng chính
  readonly activeTab = signal<'brands' | 'families' | 'notes'>('brands');

  // Modal đang mở
  readonly activeModal = signal<'brand' | 'note' | 'matrix' | null>(null);

  // Thông báo Toast
  readonly toastMessage = signal<string | null>(null);

  // Thống kê nhanh cấp cao
  readonly exclusiveBrandsCount = signal<number>(34);
  readonly coreFamiliesCount = signal<number>(6);
  readonly notesLibraryCount = signal<number>(148);
  readonly standardizedNotesCount = signal<number>(52);
  readonly totalFlaconJuiceMl = signal<number>(14250);

  // --- TAB 1: BRANDS STATE ---
  readonly brandSearchQuery = signal<string>('');
  readonly brandCountryFilter = signal<string>('all');
  readonly brandSortOption = signal<string>('atelier');

  readonly brands = signal<AdminBrandItem[]>([
    {
      id: 'brand-crd',
      code: 'BR-CRD01',
      initials: 'CR',
      name: 'Creed 1760',
      country: 'Anh Quốc / Pháp',
      countryColor: '#1d4ed8',
      flaconCount: 14,
      availableJuiceMl: 1820,
      topSellers: 'Aventus, Silver Mountain...',
      rank: 1,
      stockStatus: 'ready',
      stockLabel: 'Sẵn Sàng',
    },
    {
      id: 'brand-roja',
      code: 'BR-ROJA02',
      initials: 'RJ',
      name: 'Roja Parfums',
      country: 'Vương Quốc Anh',
      countryColor: '#991b1b',
      flaconCount: 11,
      availableJuiceMl: 940,
      topSellers: 'Elysium, Apex...',
      rank: 1,
      stockStatus: 'low',
      stockLabel: 'Sắp hết chiết',
    },
    {
      id: 'brand-labo',
      code: 'BR-LABO03',
      initials: 'LL',
      name: 'Le Labo',
      country: 'Hoa Kỳ / New York',
      countryColor: '#44403c',
      flaconCount: 22,
      availableJuiceMl: 3100,
      topSellers: 'Santal 33, Another 13...',
      rank: 2,
      stockStatus: 'abundant',
      stockLabel: 'Dồi Dào',
    },
    {
      id: 'brand-kln',
      code: 'BR-KLN04',
      initials: 'KL',
      name: 'Kilian Paris',
      country: 'Pháp',
      countryColor: '#1d4ed8',
      flaconCount: 16,
      availableJuiceMl: 1540,
      topSellers: "Angels' Share, Black Phantom",
      rank: 1,
      stockStatus: 'ready',
      stockLabel: 'Sẵn Sàng',
    },
    {
      id: 'brand-tf',
      code: 'BR-TF05',
      initials: 'TF',
      name: 'Tom Ford Private Blend',
      country: 'Hoa Kỳ',
      countryColor: '#44403c',
      flaconCount: 25,
      availableJuiceMl: 2850,
      topSellers: 'Tobacco Vanille, Oud Wood',
      rank: 1,
      stockStatus: 'abundant',
      stockLabel: 'Dồi Dào',
    },
    {
      id: 'brand-cc',
      code: 'BR-CC06',
      initials: 'CC',
      name: 'Clive Christian',
      country: 'Vương Quốc Anh',
      countryColor: '#991b1b',
      flaconCount: 8,
      availableJuiceMl: 620,
      topSellers: 'No. 1 Imperial, Crab Apple',
      rank: 1,
      stockStatus: 'ready',
      stockLabel: 'Sẵn Sàng',
    },
  ]);

  readonly filteredBrands = computed(() => {
    const q = this.brandSearchQuery().toLowerCase().trim();
    const country = this.brandCountryFilter();

    return this.brands().filter((b) => {
      const matchQ =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.country.toLowerCase().includes(q) ||
        b.code.toLowerCase().includes(q);

      const matchCountry = country === 'all' || b.country.includes(country);

      return matchQ && matchCountry;
    });
  });

  // --- PHÂN TRANG BRANDS ---
  readonly brandPage = signal<number>(1);
  readonly brandPageSize = signal<number>(5);

  /** Danh sách thương hiệu cắt theo trang */
  readonly pagedBrands = computed<AdminBrandItem[]>(() => {
    const start = (this.brandPage() - 1) * this.brandPageSize();
    return this.filteredBrands().slice(start, start + this.brandPageSize());
  });

  // --- TAB 2: FAMILIES STATE ---
  readonly fragranceFamilies = signal<AdminFragranceFamily[]>([
    {
      id: 'ff-01',
      code: '#FF-01',
      name: 'Gỗ & Trầm Hương',
      englishName: 'Woody / Oud Master Collection',
      description:
        'Đặc trưng bởi nốt hương ấm trầm, khô ráo, vững chãi từ đàn hương, tuyết tùng và trầm hương hoàng gia.',
      hexCode: '#704612',
      hexName: 'Amber Wood',
      colorSamples: ['#704612', '#8c5e28', '#ffdcbc'],
      productCount: 35,
      icon: 'forest',
    },
    {
      id: 'ff-02',
      code: '#FF-02',
      name: 'Cam Chanh Tươi Mát',
      englishName: 'Citrus Fresh / Hesperidic',
      description:
        'Tia sáng rực rỡ từ vỏ bưởi hồng, chanh vàng Calabria và cam Bergamot vùng ven Địa Trung Hải.',
      hexCode: '#CCA730',
      hexName: 'Vibrant Citrus',
      colorSamples: ['#cca730', '#ffe088', '#fcf9f4'],
      productCount: 24,
      icon: 'wb_sunny',
    },
    {
      id: 'ff-03',
      code: '#FF-03',
      name: 'Hoa Cỏ Grasse',
      englishName: 'Haute Floral / Rose & Jasmine',
      description:
        'Những đóa hồng tháng Năm, hoa nhài Grandiflorum tinh khiết hái tay lúc tinh mơ từ kinh đô nước hoa Pháp.',
      hexCode: '#BA1A1A',
      hexName: 'Velvet Carmine',
      colorSamples: ['#ba1a1a', '#ffdad6', '#f6f3ee'],
      productCount: 42,
      icon: 'local_florist',
    },
    {
      id: 'ff-04',
      code: '#FF-04',
      name: 'Hổ Phách & Vani',
      englishName: 'Amber / Resinous Oriental',
      description:
        'Độ dày sâu của nhựa cánh kiến trắng benzoin, vani Bourbon ngâm ủ và nhựa hổ phách huyền bí.',
      hexCode: '#815520',
      hexName: 'Deep Amber',
      colorSamples: ['#815520', '#f6bb7c', '#e8e1dd'],
      productCount: 38,
      icon: 'candle',
    },
    {
      id: 'ff-05',
      code: '#FF-05',
      name: 'Da Thuộc & Thuốc Lá',
      englishName: 'Cuir & Tabac Niche',
      description:
        'Tái hiện không gian câu lạc bộ quý ông London: da thuộc thuộc thảo mộc, khói lá xì gà ủ mật ong.',
      hexCode: '#141210',
      hexName: 'Noir Leather',
      colorSamples: ['#31302d', '#615e5b', '#d5c4b5'],
      productCount: 19,
      icon: 'smoking_rooms',
    },
    {
      id: 'ff-06',
      code: '#FF-06',
      name: 'Hương Biển & Gió Núi',
      englishName: 'Aquatic, Marine & Ozonic',
      description:
        'Hơi thở mặn mà của muối biển Địa Trung Hải kết hợp rong biển đỏ và làn sương sớm nguyên sơ.',
      hexCode: '#50453A',
      hexName: 'Mineral Mist',
      colorSamples: ['#676461', '#e8e1dd', '#ffffff'],
      productCount: 12,
      icon: 'waves',
    },
  ]);

  // --- TAB 3: SCENT NOTES STATE ---
  readonly noteSearchQuery = signal<string>('');
  readonly noteStageFilter = signal<'all' | 'top' | 'heart' | 'base'>('all');

  readonly notes = signal<AdminScentNote[]>([
    // Top Notes
    { id: 'note-sf', symbol: 'Sf', name: 'Nghệ Tây (Saffron)', impression: 'Hơi cay nồng, da thuộc đỏ, vương giả', tier: 'top', flaconUsageCount: 18 },
    { id: 'note-bg', symbol: 'Bg', name: 'Cam Bergamot Calabria', impression: 'Tươi mát, thanh sảng, ánh nắng mai', tier: 'top', flaconUsageCount: 27 },
    { id: 'note-rm', symbol: 'Rm', name: 'Rượu Rum Martinique', impression: 'Nồng say, men mía, gỗ sồi ngâm rượu', tier: 'top', flaconUsageCount: 12 },
    { id: 'note-pr', symbol: 'Pr', name: 'Quả Lê Tuyết (Frozen Pear)', impression: 'Mọng nước, giòn ngọt, mát lạnh', tier: 'top', flaconUsageCount: 8 },
    { id: 'note-pp', symbol: 'Pp', name: 'Tiêu Hồng (Pink Pepper)', impression: 'Cay ngọt lấp lánh, tôn nốt hoa', tier: 'top', flaconUsageCount: 15 },

    // Heart Notes
    { id: 'note-js', symbol: 'Js', name: 'Hoa Nhài Grandiflorum', impression: 'Nồng nàn, thanh tao, quý phái Grasse', tier: 'heart', flaconUsageCount: 29 },
    { id: 'note-rs', symbol: 'Rs', name: 'Hoa Hồng Thổ Nhĩ Kỳ', impression: 'Dày dặn, mật ong hoa hồng quyến rũ', tier: 'heart', flaconUsageCount: 31 },
    { id: 'note-cd', symbol: 'Cd', name: 'Gỗ Tuyết Tùng Virginia', impression: 'Khô tĩnh, nét bút chì cổ điển, sang trọng', tier: 'heart', flaconUsageCount: 22 },
    { id: 'note-nm', symbol: 'Nm', name: 'Nhục Đậu Khấu (Nutmeg)', impression: 'Ấm áp, hạt cay nhẹ tạo chiều sâu bí ẩn', tier: 'heart', flaconUsageCount: 14 },
    { id: 'note-ir', symbol: 'Ir', name: 'Diên Vĩ Florence (Iris)', impression: 'Phấn mịn nhung, quý tộc đắt đỏ', tier: 'heart', flaconUsageCount: 17 },

    // Base Notes
    { id: 'note-am', symbol: 'Am', name: 'Long Diên Hương (Ambergris)', impression: 'Khoáng mặn ấm, gắn kết hương da thịt vĩnh cửu', tier: 'base', flaconUsageCount: 21 },
    { id: 'note-tk', symbol: 'Tk', name: 'Đậu Tonka Venezuela', impression: 'Hạnh nhân, vani hun khói, cỏ khô mềm mại', tier: 'base', flaconUsageCount: 26 },
    { id: 'note-sw', symbol: 'Sw', name: 'Gỗ Đàn Hương Mysore', impression: 'Mịn kem sữa béo ngậy, an yên tột bậc', tier: 'base', flaconUsageCount: 34 },
    { id: 'note-om', symbol: 'Om', name: 'Rêu Sồi Rừng Già (Oakmoss)', impression: 'Ẩm ướt đất rừng sau mưa, trụ cột Chypre', tier: 'base', flaconUsageCount: 16 },
    { id: 'note-vn', symbol: 'Vn', name: 'Vani Đen Madagascar', impression: 'Ngọt đậm sâu, không phải vị bánh kẹo hóa học', tier: 'base', flaconUsageCount: 38 },
  ]);

  readonly filteredTopNotes = computed(() => {
    const q = this.noteSearchQuery().toLowerCase().trim();
    return this.notes().filter((n) => n.tier === 'top' && (!q || n.name.toLowerCase().includes(q) || n.impression.toLowerCase().includes(q)));
  });

  readonly filteredHeartNotes = computed(() => {
    const q = this.noteSearchQuery().toLowerCase().trim();
    return this.notes().filter((n) => n.tier === 'heart' && (!q || n.name.toLowerCase().includes(q) || n.impression.toLowerCase().includes(q)));
  });

  readonly filteredBaseNotes = computed(() => {
    const q = this.noteSearchQuery().toLowerCase().trim();
    return this.notes().filter((n) => n.tier === 'base' && (!q || n.name.toLowerCase().includes(q) || n.impression.toLowerCase().includes(q)));
  });

  // Modal form bindings
  readonly newBrandName = signal<string>('');
  readonly newBrandCountry = signal<string>('Pháp');
  readonly newBrandRank = signal<string>('Hạng 1 - VIP Trưng bày trung tâm');
  readonly newBrandPhilosophy = signal<string>('');

  readonly newNoteName = signal<string>('');
  readonly newNoteTier = signal<'top' | 'heart' | 'base'>('top');
  readonly newNoteFamily = signal<string>('Gỗ & Trầm Hương');
  readonly newNoteImpression = signal<string>('');

  ngOnInit(): void {
    // Tải danh mục thương hiệu và sản phẩm từ REST API MongoDB
    this.apiService
      .fetchBrands()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((brandList) => {
        this.updateAdminBrandsList(brandList, this.apiService.products());
      });

    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        this.updateAdminBrandsList(this.apiService.brands(), prods);
      });
  }

  private updateAdminBrandsList(brandList: BrandInfo[], products: Product[]): void {
    if (brandList && brandList.length > 0) {
      const mapped = brandList.map((b) => this.mapBrandToAdminItem(b, products));
      this.brands.set(mapped);
      this.exclusiveBrandsCount.set(mapped.length);
      const totalMl = mapped.reduce((sum, item) => sum + item.availableJuiceMl, 0);
      this.totalFlaconJuiceMl.set(totalMl);
    }
  }

  private mapBrandToAdminItem(b: BrandInfo, products: Product[]): AdminBrandItem {
    const brandProducts = products.filter(
      (p) =>
        p.brand.toLowerCase() === b.name.toLowerCase() ||
        p.brand.toLowerCase() === b.slug.toLowerCase()
    );

    const flaconCount = brandProducts.length || 1;
    const availableJuiceMl = brandProducts.reduce((sum, p) => {
      const juice = p.variants?.reduce((vSum, v) => vSum + (v.isAvailable ? v.volumeMl : 0), 0) || p.originalVolumeMl || 100;
      return sum + (juice > 0 ? juice : 100);
    }, 0);

    const topSellers =
      brandProducts
        .map((p) => p.name)
        .slice(0, 2)
        .join(', ') || 'Đang cập nhật';
    const initials =
      b.name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'BR';

    let countryColor = '#1d4ed8';
    const cLower = (b.country || '').toLowerCase();
    if (cLower.includes('anh') || cLower.includes('uk')) countryColor = '#991b1b';
    else if (cLower.includes('mỹ') || cLower.includes('usa')) countryColor = '#44403c';
    else if (cLower.includes('ý') || cLower.includes('italy')) countryColor = '#15803d';

    let stockStatus: 'ready' | 'low' | 'abundant' = 'ready';
    let stockLabel = 'Sẵn Sàng';
    if (availableJuiceMl < 500) {
      stockStatus = 'low';
      stockLabel = 'Sắp hết chiết';
    } else if (availableJuiceMl > 2000) {
      stockStatus = 'abundant';
      stockLabel = 'Dồi Dào';
    }

    return {
      id: b.id,
      code: `BR-${initials}${b.foundedYear ? b.foundedYear % 100 : '01'}`,
      initials,
      name: b.name,
      country: b.country || 'Quốc tế',
      countryColor,
      flaconCount,
      availableJuiceMl,
      topSellers,
      rank: b.isFeatured ? 1 : 2,
      stockStatus,
      stockLabel,
    };
  }

  switchTab(tab: 'brands' | 'families' | 'notes'): void {
    this.activeTab.set(tab);
  }

  openModal(modal: 'brand' | 'note' | 'matrix'): void {
    this.activeModal.set(modal);
  }

  closeModal(): void {
    this.activeModal.set(null);
  }

  saveBrand(): void {
    const name = this.newBrandName().trim();
    if (!name) {
      this.showToast('Vui lòng nhập tên thương hiệu!');
      return;
    }

    const initials = name
      .split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    const newBrand: AdminBrandItem = {
      id: `brand-${Date.now()}`,
      code: `BR-${initials}${Math.floor(10 + Math.random() * 90)}`,
      initials,
      name,
      country: this.newBrandCountry(),
      countryColor: '#1d4ed8',
      flaconCount: 1,
      availableJuiceMl: 100,
      topSellers: 'Đang cập nhật danh mục',
      rank: 1,
      stockStatus: 'ready',
      stockLabel: 'Sẵn Sàng',
    };

    this.brands.update((list) => [newBrand, ...list]);
    this.exclusiveBrandsCount.update((c) => c + 1);

    // Đồng bộ vào ApiService brands signal
    this.apiService.brands.update((list) => [
      ...list,
      {
        id: newBrand.id,
        name: newBrand.name,
        slug: newBrand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
        country: newBrand.country,
        foundedYear: new Date().getFullYear(),
        description: this.newBrandPhilosophy() || 'Thương hiệu đối tác Niche mới kết nạp.',
        logoText: newBrand.name,
        isFeatured: false,
        bannerImage:
          'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop',
      },
    ]);

    this.newBrandName.set('');
    this.newBrandPhilosophy.set('');
    this.closeModal();
    this.showToast(`Đã thêm thương hiệu "${name}" thành công vào danh mục Niche!`);
  }

  saveNote(): void {
    const name = this.newNoteName().trim();
    if (!name) {
      this.showToast('Vui lòng nhập tên nốt hương!');
      return;
    }

    const symbol = name
      .replace(/[^a-zA-Z]/g, '')
      .slice(0, 2)
      .toUpperCase() || 'Nt';

    const newNote: AdminScentNote = {
      id: `note-${Date.now()}`,
      symbol,
      name,
      impression: this.newNoteImpression() || 'Nốt hương tinh tuyển Atelier',
      tier: this.newNoteTier(),
      flaconUsageCount: 1,
    };

    this.notes.update((list) => [newNote, ...list]);
    this.standardizedNotesCount.update((c) => c + 1);
    this.newNoteName.set('');
    this.newNoteImpression.set('');
    this.closeModal();
    this.showToast(`Đã tạo nốt hương "${name}" trong thư viện khứu giác!`);
  }

  syncAiRecommender(): void {
    this.showToast('Đang tái đồng bộ trọng số thuật toán gợi ý Scent AI Recommender (0.5s)...');
  }

  exportExcel(): void {
    this.showToast('Đang kết xuất tệp Excel hồ sơ thương hiệu & nốt hương (0.3s)...');
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
