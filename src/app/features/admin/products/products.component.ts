/**
 * @file products.component.ts
 * @description Quản lý Sản Phẩm & Định Cấu Hình Biến Thể Chiết (Admin Products & Decant Formulation).
 * Quản lý tồn kho dung tích chai gốc (flacon-level), tỷ lệ hao hụt, định giá san chiết các biến thể 2ml, 5ml, 10ml, Fullbox,
 * slide-over drawer cấu hình tác phẩm và modal khui nạp chai mới cho Sommelier.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';

/**
 * Biến thể dung tích và định mức chiết rót
 */
export interface AdminProductVariant {
  id?: string;
  name: string;
  subtitle?: string;
  volumeMl: number;
  deductLabel: string;
  price: number;
  packagingSpec: string;
  isBestChoice?: boolean;
  isActive: boolean;
  isOutOfStock?: boolean;
}

/**
 * Hồ sơ sản phẩm nước hoa trong Atelier San Chiết
 */
export interface AdminProductItem {
  id: string;
  sku: string;
  name: string;
  brand: string;
  concentration: string;
  concentrationKey: 'extrait' | 'edp' | 'edt' | 'cologne';
  scentFamily: 'woody' | 'oriental' | 'floral' | 'gourmand' | 'amber';
  scentFamilyLabel: string;
  gender: 'Homme' | 'Femme' | 'Unisex';
  description: string;
  image: string;
  isNiche?: boolean;
  stockStatus: 'active' | 'low' | 'hidden';

  // Quản lý kho chai gốc & thể tích ml
  bottleCount: number;
  bottleCapacityMl: number;
  totalCapacityMl: number;
  currentJuiceMl: number;
  soldOrExtractedMl: number;
  flaconBreakdown: string;
  flaconWarning?: string;

  // Danh mục biến thể san chiết
  variants: AdminProductVariant[];

  // Kim tự tháp tầng hương
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
}

@Component({
  selector: 'app-admin-products',
  imports: [CommonModule, FormsModule, CurrencyVndPipe, PaginationComponent],
  templateUrl: './products.component.html',
  styleUrl: './products.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsComponent {
  private readonly apiService = inject(ApiService);
  private readonly inventoryService = inject(InventoryService);

  // Danh sách nước hoa mẫu chuẩn Haute Parfumerie
  readonly products = signal<AdminProductItem[]>([
    {
      id: 'PROD-MFK-BR540-EXT',
      sku: 'MFK-BR540-EXT',
      name: 'Baccarat Rouge 540 Extrait',
      brand: 'Maison Francis Kurkdjian',
      concentration: 'Extrait de Parfum',
      concentrationKey: 'extrait',
      scentFamily: 'amber',
      scentFamilyLabel: 'Ambré Boisé • Nghệ tây & Long diên hương',
      gender: 'Unisex',
      description:
        'Bản Extrait khuếch đại hào quang sang trọng tột bậc với vị hạnh nhân đắng Ma-rốc hòa quyện cùng nghệ tây nồng ấm, được nâng đỡ bởi hổ phách xám tự nhiên và gỗ tuyết tùng Virginia kiêu hãnh.',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBYqGut73LbL_8rBSReer5QTipdYOU1knkAHvzZFAEnDg31_lHt6Pw3uSwQwtmO2Q_WUTdDZM8UK_aDM78trnSqqMpzLrTkCdDtKpwF3skO2vnYRpr8IzP4Fb1HF9q2ALtErs4HUYiLIcHhytkUd6W1eQIGub9ij5HeuPRnsJ53b7ji8DYT5VVZElbM5yy3DP3Sbaej5_T8xsJkfgCEpQJHDy2z-3kWDBZCkej0Bfz9ULdd3xYS-x1KUQ',
      isNiche: true,
      stockStatus: 'active',
      bottleCount: 2,
      bottleCapacityMl: 70,
      totalCapacityMl: 140,
      currentJuiceMl: 124,
      soldOrExtractedMl: 16,
      flaconBreakdown: 'Chai #1: Đang chiết (54ml) • Chai #2: Còn seal (70ml)',
      variants: [
        {
          name: 'Vial Thử Hương (2ml)',
          subtitle: 'Dành cho khách test mùi',
          volumeMl: 2,
          deductLabel: 'Trừ 2 ml',
          price: 190000,
          packagingSpec: 'Ống thủy tinh nắp bấm bạc',
          isActive: true,
        },
        {
          name: 'Travel Atomizer (5ml)',
          subtitle: 'Xịt bỏ túi du lịch tiện lợi',
          volumeMl: 5,
          deductLabel: 'Trừ 5 ml',
          price: 450000,
          packagingSpec: 'Vỏ xoay kim loại Champagne',
          isActive: true,
        },
        {
          name: 'Signature Decant (10ml)',
          subtitle: 'Trải nghiệm trọn vẹn 1-2 tháng',
          volumeMl: 10,
          deductLabel: 'Trừ 10 ml',
          price: 890000,
          packagingSpec: "Chai vuông dày bo góc dập logo L'Élixir",
          isBestChoice: true,
          isActive: true,
        },
        {
          name: 'Chai Fullbox Gốc (70ml)',
          subtitle: 'Nguyên seal nhà sản xuất',
          volumeMl: 70,
          deductLabel: 'Trừ 1 chai gốc',
          price: 8500000,
          packagingSpec: 'Nguyên hộp, túi giấy & Ribbon hãng',
          isActive: true,
        },
      ],
      topNotes: ['Nghệ tây (Saffron)', 'Hạnh nhân đắng (Bitter Almond)'],
      heartNotes: ['Hoa nhài Ai Cập (Egyptian Jasmine)', 'Gỗ tuyết tùng (Cedarwood)'],
      baseNotes: ['Long diên hương (Ambergris)', 'Xạ hương gỗ (Woody Musk)'],
    },
    {
      id: 'PROD-LL-SAN33-100',
      sku: 'LL-SAN33-100',
      name: 'Santal 33 Eau de Parfum',
      brand: 'Le Labo',
      concentration: 'Eau de Parfum',
      concentrationKey: 'edp',
      scentFamily: 'woody',
      scentFamilyLabel: 'Woody Aromatic • Đàn hương, Diên vĩ & Giấy cói',
      gender: 'Unisex',
      description:
        'Hương thơm biểu tượng tôn vinh tinh thần tự do của miền viễn Tây nước Mỹ với hương gỗ đàn hương Úc, tuyết tùng, thảo quả và da thuộc mộc mạc.',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBBQ8pvOjVgnmul8Gq3K1b45yzki69nOv2xWM9_F3h4BTcwo3kO5OMvpGO6SLvpQwfd9-RqrVYEqwymKI5PbGCI-uOQmq-wd609kIQDdb3f7mhsH3RtIChMTWI5KCTcYtmFflCg0PVI3sm3YAxfIeX4-i6GmATFZjreC44Hhu6dW4iQNEdopq6XYtf87p4pcZ3d7nJh9Ebn3RyMK4vXIF-ht6T9WVL1ImwGTbBNJPiLbSpH8Zfx0rEilg',
      isNiche: true,
      stockStatus: 'low',
      bottleCount: 1,
      bottleCapacityMl: 100,
      totalCapacityMl: 100,
      currentJuiceMl: 11,
      soldOrExtractedMl: 89,
      flaconBreakdown: 'Chai duy nhất sắp cạn',
      flaconWarning: 'Cần khui thêm flacon mới (<15ml)',
      variants: [
        {
          name: 'Vial Thử Hương (2ml)',
          subtitle: 'Tạm khóa do sắp hết ml',
          volumeMl: 2,
          deductLabel: 'Trừ 2 ml',
          price: 140000,
          packagingSpec: 'Ống thủy tinh nắp bấm bạc',
          isActive: false,
        },
        {
          name: 'Travel Atomizer (5ml)',
          subtitle: 'Xịt bỏ túi du lịch tiện lợi',
          volumeMl: 5,
          deductLabel: 'Trừ 5 ml',
          price: 320000,
          packagingSpec: 'Vỏ xoay kim loại Matte Gray',
          isActive: true,
        },
        {
          name: 'Signature Decant (10ml)',
          subtitle: 'Trải nghiệm trọn vẹn 1-2 tháng',
          volumeMl: 10,
          deductLabel: 'Trừ 10 ml',
          price: 590000,
          packagingSpec: "Chai vuông dập logo L'Élixir",
          isBestChoice: true,
          isActive: true,
        },
        {
          name: 'Chai Fullbox Gốc (100ml)',
          subtitle: 'Tạm hết hàng nguyên chai',
          volumeMl: 100,
          deductLabel: 'Trừ 1 chai gốc',
          price: 7200000,
          packagingSpec: 'Hộp carton thủ công in tên riêng',
          isActive: false,
          isOutOfStock: true,
        },
      ],
      topNotes: ['Bạch đậu khấu (Cardamom)', 'Hoa tím (Violet)'],
      heartNotes: ['Hoa diên vĩ (Iris)', 'Giấy cói (Papyrus)'],
      baseNotes: ['Gỗ đàn hương (Sandalwood)', 'Tuyết tùng (Cedarwood)', 'Da thuộc (Leather)'],
    },
    {
      id: 'PROD-FM-POAL-100',
      sku: 'FM-POAL-100',
      name: 'Portrait of a Lady',
      brand: 'Editions de Parfums Frédéric Malle',
      concentration: 'Eau de Parfum',
      concentrationKey: 'edp',
      scentFamily: 'oriental',
      scentFamilyLabel: 'Oriental Rose • Hoa hồng Thổ Nhĩ Kỳ & Hoắc hương',
      gender: 'Femme',
      description:
        'Kiệt tác vĩ đại chứa đến 400 đóa hồng Thổ Nhĩ Kỳ trên mỗi chai 100ml kết hợp cùng hoắc hương thượng hạng, nhang trầm và gia vị huyền bí.',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBm3yY3I_8nddWgQvKCD0t91lH0ID6OIcqrw12qZu2wWc9d2jumgWUmyy2PitaJvUZqJaPx7JT257BPNjI9RBKjda_CR-S1qyJWXw4ikP9PbDXesX2VefW_YxkUvAO3_np9EOojZtv_LFkMhNfMLxJClSBNqbG-4u1nBc4xvVpnWMt0Emeeti-R3mAgRqbICs9WEAPI_VcX-I1akCONURkPtp6mNpW8KfIPSNBD4luCbrFYb7e_o-Gh_w',
      isNiche: true,
      stockStatus: 'active',
      bottleCount: 3,
      bottleCapacityMl: 100,
      totalCapacityMl: 300,
      currentJuiceMl: 235,
      soldOrExtractedMl: 65,
      flaconBreakdown: 'Chai #1: Còn 35ml • Chai #2, #3: Nguyên seal (200ml)',
      variants: [
        {
          name: 'Vial Thử Hương (2ml)',
          subtitle: 'Dành cho khách test mùi',
          volumeMl: 2,
          deductLabel: 'Trừ 2 ml',
          price: 210000,
          packagingSpec: 'Ống thủy tinh nắp bấm bạc',
          isActive: true,
        },
        {
          name: 'Travel Atomizer (5ml)',
          subtitle: 'Xịt bỏ túi du lịch tiện lợi',
          volumeMl: 5,
          deductLabel: 'Trừ 5 ml',
          price: 480000,
          packagingSpec: 'Vỏ xoay kim loại Red Velvet',
          isActive: true,
        },
        {
          name: 'Signature Decant (10ml)',
          subtitle: 'Trải nghiệm trọn vẹn 1-2 tháng',
          volumeMl: 10,
          deductLabel: 'Trừ 10 ml',
          price: 920000,
          packagingSpec: "Chai vuông dày bo góc dập logo L'Élixir",
          isBestChoice: true,
          isActive: true,
        },
        {
          name: 'Chai Fullbox Gốc (100ml)',
          subtitle: 'Nguyên seal nhà sản xuất',
          volumeMl: 100,
          deductLabel: 'Trừ 1 chai gốc',
          price: 9200000,
          packagingSpec: 'Hộp sách đỏ Frédéric Malle đặc trưng',
          isActive: true,
        },
      ],
      topNotes: ['Hoa hồng Thổ Nhĩ Kỳ', 'Quả mâm xôi', 'Quả lý chua đen'],
      heartNotes: ['Hoắc hương (Patchouli)', 'Nhang trầm', 'Đinh hương'],
      baseNotes: ['Gỗ đàn hương', 'Hổ phách', 'Xạ hương trắng'],
    },
    {
      id: 'PROD-MFK-GRS-70',
      sku: 'MFK-GRS-70',
      name: 'Grand Soir Eau de Parfum',
      brand: 'Maison Francis Kurkdjian',
      concentration: 'Eau de Parfum',
      concentrationKey: 'edp',
      scentFamily: 'amber',
      scentFamilyLabel: 'Ambré Oriental • Nhựa Benjoin, Vani & Đậu Tonka',
      gender: 'Unisex',
      description:
        'Hương thơm tái hiện đêm Paris hoa lệ rực rỡ dưới ánh đèn vàng với hổ phách nồng ấm, nhựa bồ đề Siam và vị kem vani mịn như lụa.',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCsilQ89SggJQhJFMVM7sl_fCk4a_SFwL5lZuPgvzpH3mv2MdOcLnnhnOPhVifGq9kAYIqYM3rT0WLgeu-qG6HdV5YYtq85sU9D9DkL7cZeu8Y0JhRbYyn7Xo57GwvEav4usgFFmsc6RngxeMvlfsOGWQy-Jyibl832yMWsICs_cucGS1LaObw0N2L9rPEi7lQePFiwM9XLVOuDr7_kNPJI-oQJ2HzEz2Mbka-WfgUW5YcYzPEeIlpgDQ',
      isNiche: true,
      stockStatus: 'active',
      bottleCount: 1,
      bottleCapacityMl: 70,
      totalCapacityMl: 70,
      currentJuiceMl: 48,
      soldOrExtractedMl: 22,
      flaconBreakdown: 'Kho đủ cho ~4 đơn 10ml • Mức dự trữ an toàn',
      variants: [
        {
          name: 'Vial Thử Hương (2ml)',
          subtitle: 'Dành cho khách test mùi',
          volumeMl: 2,
          deductLabel: 'Trừ 2 ml',
          price: 160000,
          packagingSpec: 'Ống thủy tinh nắp bấm bạc',
          isActive: true,
        },
        {
          name: 'Travel Atomizer (5ml)',
          subtitle: 'Xịt bỏ túi du lịch tiện lợi',
          volumeMl: 5,
          deductLabel: 'Trừ 5 ml',
          price: 380000,
          packagingSpec: 'Vỏ xoay kim loại Amber Gold',
          isActive: true,
        },
        {
          name: 'Signature Decant (10ml)',
          subtitle: 'Trải nghiệm trọn vẹn 1-2 tháng',
          volumeMl: 10,
          deductLabel: 'Trừ 10 ml',
          price: 720000,
          packagingSpec: "Chai vuông dày bo góc dập logo L'Élixir",
          isBestChoice: true,
          isActive: true,
        },
        {
          name: 'Chai Fullbox Gốc (70ml)',
          subtitle: 'Nguyên seal nhà sản xuất',
          volumeMl: 70,
          deductLabel: 'Trừ 1 chai gốc',
          price: 6800000,
          packagingSpec: 'Nguyên hộp, túi giấy & Ribbon hãng',
          isActive: true,
        },
      ],
      topNotes: ['Tây Ban Nha Labdanum (Nhựa cistus)'],
      heartNotes: ['Nhựa bồ đề (Benzoin Siam)', 'Đậu Tonka Brazil'],
      baseNotes: ['Hổ phách (Amber Accord)', 'Vani ngọt ngào'],
    },
    {
      id: 'PROD-TF-LCH-50',
      sku: 'TF-LCH-50',
      name: 'Lost Cherry Eau de Parfum',
      brand: 'Tom Ford Private Blend',
      concentration: 'Eau de Parfum',
      concentrationKey: 'edp',
      scentFamily: 'gourmand',
      scentFamilyLabel: 'Warm Sweet Gourmand • Anh đào đen & Rượu Liqueur',
      gender: 'Unisex',
      description:
        'Chuyến phiêu lưu khứu giác vào vùng đất cấm với anh đào chín mọng ngâm rượu anh đào Griotte và hạnh nhân đắng đầy mê hoặc.',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBv_wmrfYDOzH6S0we94rPKfI2ZGVxnkuyGIsABKLrPl5Gc0u68u9_qIAqIJR2i3r1gENMHrJcU4nEj8fapAwhS775AYs3xr5fUFOovoriWrmVN0osT_ZDEbPkp0yvPbSQY5Vzmo-Dn2uyin-gQZ4rMYmJ0TRiEPIONNaEI5NFf6a39nHHg5nUb-O1-aJvhIidruLVZwKdzvgvhpmY2_gz_GTP9vsUJ7V2dkZPtTr4xsHk1wur0tN4mXg',
      isNiche: false,
      stockStatus: 'hidden',
      bottleCount: 0,
      bottleCapacityMl: 50,
      totalCapacityMl: 50,
      currentJuiceMl: 0,
      soldOrExtractedMl: 50,
      flaconBreakdown: 'Chờ đợt hàng Paris về • Dự kiến 3 ngày',
      variants: [
        {
          name: 'Vial Thử Hương (2ml)',
          subtitle: 'Dành cho khách test mùi',
          volumeMl: 2,
          deductLabel: 'Trừ 2 ml',
          price: 220000,
          packagingSpec: 'Ống thủy tinh nắp bấm bạc',
          isActive: false,
        },
        {
          name: 'Travel Atomizer (5ml)',
          subtitle: 'Xịt bỏ túi du lịch tiện lợi',
          volumeMl: 5,
          deductLabel: 'Trừ 5 ml',
          price: 520000,
          packagingSpec: 'Vỏ xoay kim loại Cherry Red',
          isActive: false,
        },
        {
          name: 'Signature Decant (10ml)',
          subtitle: 'Trải nghiệm trọn vẹn 1-2 tháng',
          volumeMl: 10,
          deductLabel: 'Trừ 10 ml',
          price: 990000,
          packagingSpec: "Chai vuông dập logo L'Élixir",
          isBestChoice: true,
          isActive: false,
        },
        {
          name: 'Chai Fullbox Gốc (50ml)',
          subtitle: 'Hộp đỏ Tom Ford Private Blend',
          volumeMl: 50,
          deductLabel: 'Trừ 1 chai gốc',
          price: 9800000,
          packagingSpec: 'Hộp mica đỏ nguyên seal',
          isActive: false,
        },
      ],
      topNotes: ['Anh đào đen (Black Cherry)', 'Rượu Cherry Liqueur', 'Hạnh nhân đắng'],
      heartNotes: ['Xi-rô anh đào Griotte', 'Hoa hồng Thổ Nhĩ Kỳ', 'Hoa nhài Sambac'],
      baseNotes: ['Nhựa Peru Balsam', 'Đậu Tonka nướng', 'Gỗ đàn hương', 'Cỏ vetiver'],
    },
  ]);

  // Bộ lọc
  readonly searchQuery = signal<string>('');
  readonly concentrationFilter = signal<string>('');
  readonly scentFilter = signal<string>('');
  readonly stockStatusFilter = signal<'all' | 'active' | 'low' | 'hidden'>('all');

  resetFilters(): void {
    this.searchQuery.set('');
    this.concentrationFilter.set('');
    this.scentFilter.set('');
    this.stockStatusFilter.set('all');
  }

  // Thông báo phản hồi Toast
  readonly toastMessage = signal<string | null>(null);

  // Thống kê nhanh cấp cao (Top Highlights)
  readonly totalDecantMl = signal<number>(14850);
  readonly activeFlaconBottles = signal<number>(128);
  readonly averageMargin = signal<number>(342);
  readonly totalSkuCount = signal<number>(412);

  readonly lowStockCount = computed(() => {
    return this.products().filter((p) => p.stockStatus === 'low').length;
  });

  // Danh sách đã lọc
  readonly filteredProducts = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const conc = this.concentrationFilter();
    const scent = this.scentFilter();
    const status = this.stockStatusFilter();

    return this.products().filter((p) => {
      // Tìm kiếm từ khóa
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.scentFamilyLabel.toLowerCase().includes(q);

      // Lọc theo nồng độ
      const matchConc = !conc || p.concentrationKey === conc;

      // Lọc theo nhóm hương
      const matchScent = !scent || p.scentFamily === scent;

      // Lọc theo trạng thái kho
      const matchStatus =
        status === 'all' ||
        (status === 'active' && p.stockStatus === 'active') ||
        (status === 'low' && p.stockStatus === 'low') ||
        (status === 'hidden' && p.stockStatus === 'hidden');

      return matchQuery && matchConc && matchScent && matchStatus;
    });
  });

  // --- PHÂN TRANG (PAGINATION) ---
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(5);

  /** Danh sách sản phẩm cắt theo trang hiện tại */
  readonly pagedProducts = computed<AdminProductItem[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredProducts().slice(start, start + this.pageSize());
  });

  // --- TRẠNG THÁI SLIDE-OVER DRAWER (CẤU HÌNH BIẾN THỂ & GIÁ CHIẾT) ---
  readonly isDrawerOpen = signal<boolean>(false);
  readonly drawerMode = signal<'new' | 'edit'>('new');
  readonly editingProductId = signal<string | null>(null);

  // Form Fields trong Drawer
  readonly drawerName = signal<string>('');
  readonly drawerBrand = signal<string>('');
  readonly drawerConcentration = signal<string>('Extrait de Parfum (25% - 40%)');
  readonly drawerGender = signal<'Homme' | 'Femme' | 'Unisex'>('Unisex');
  readonly drawerDescription = signal<string>('');

  readonly drawerBottles = signal<number>(2);
  readonly drawerBottleMl = signal<number>(70);
  readonly drawerSoldMl = signal<number>(16);

  readonly drawerTotalMl = computed(() => this.drawerBottles() * this.drawerBottleMl());
  readonly drawerRemainingMl = computed(() =>
    Math.max(0, this.drawerTotalMl() - this.drawerSoldMl())
  );

  readonly drawerVariants = signal<AdminProductVariant[]>([]);
  readonly drawerTopNotes = signal<string[]>([]);
  readonly drawerHeartNotes = signal<string[]>([]);
  readonly drawerBaseNotes = signal<string[]>([]);

  // --- TRẠNG THÁI QUICK REFILL MODAL (KHUI CHAI MỚI) ---
  readonly isRefillModalOpen = signal<boolean>(false);
  readonly refillProduct = signal<AdminProductItem | null>(null);
  readonly refillAction = signal<'add' | 'adjust'>('add');
  readonly refillBottleCount = signal<number>(1);
  readonly refillNote = signal<string>(
    'Ngọc Trâm (Senior Sommelier) - Khui thêm phục vụ đơn VIP'
  );

  // Mở Drawer thêm mới hoặc chỉnh sửa
  openProductDrawer(mode: 'new' | 'edit', item?: AdminProductItem): void {
    this.drawerMode.set(mode);
    if (mode === 'new' || !item) {
      this.editingProductId.set(null);
      this.drawerName.set('');
      this.drawerBrand.set('');
      this.drawerConcentration.set('Extrait de Parfum (25% - 40%)');
      this.drawerGender.set('Unisex');
      this.drawerDescription.set('');
      this.drawerBottles.set(2);
      this.drawerBottleMl.set(70);
      this.drawerSoldMl.set(0);
      this.drawerVariants.set([
        {
          name: 'Vial Thử Hương (2ml)',
          subtitle: 'Dành cho khách test mùi',
          volumeMl: 2,
          deductLabel: 'Trừ 2 ml',
          price: 180000,
          packagingSpec: 'Ống thủy tinh nắp bấm bạc',
          isActive: true,
        },
        {
          name: 'Travel Atomizer (5ml)',
          subtitle: 'Xịt bỏ túi du lịch tiện lợi',
          volumeMl: 5,
          deductLabel: 'Trừ 5 ml',
          price: 420000,
          packagingSpec: 'Vỏ xoay kim loại cao cấp',
          isActive: true,
        },
        {
          name: 'Signature Decant (10ml)',
          subtitle: 'Trải nghiệm trọn vẹn 1-2 tháng',
          volumeMl: 10,
          deductLabel: 'Trừ 10 ml',
          price: 790000,
          packagingSpec: "Chai vuông dập logo L'Élixir",
          isBestChoice: true,
          isActive: true,
        },
        {
          name: 'Chai Fullbox Gốc',
          subtitle: 'Nguyên seal nhà sản xuất',
          volumeMl: 70,
          deductLabel: 'Trừ 1 chai gốc',
          price: 7500000,
          packagingSpec: 'Nguyên hộp & ruy-băng hãng',
          isActive: true,
        },
      ]);
      this.drawerTopNotes.set(['Cam Bergamot', 'Bạch đậu khấu']);
      this.drawerHeartNotes.set(['Hoa diên vĩ', 'Gỗ tuyết tùng']);
      this.drawerBaseNotes.set(['Hổ phách xám', 'Xạ hương']);
    } else {
      this.editingProductId.set(item.id);
      this.drawerName.set(item.name);
      this.drawerBrand.set(item.brand);
      this.drawerConcentration.set(
        item.concentration.includes('Extrait')
          ? 'Extrait de Parfum (25% - 40%)'
          : 'Eau de Parfum (EDP)'
      );
      this.drawerGender.set(item.gender);
      this.drawerDescription.set(item.description);
      this.drawerBottles.set(item.bottleCount);
      this.drawerBottleMl.set(item.bottleCapacityMl);
      this.drawerSoldMl.set(item.soldOrExtractedMl);
      this.drawerVariants.set(JSON.parse(JSON.stringify(item.variants)));
      this.drawerTopNotes.set([...item.topNotes]);
      this.drawerHeartNotes.set([...item.heartNotes]);
      this.drawerBaseNotes.set([...item.baseNotes]);
    }
    this.isDrawerOpen.set(true);
  }

  closeProductDrawer(): void {
    this.isDrawerOpen.set(false);
  }

  // Thêm biến thể mới trong Drawer
  addNewVariantRow(): void {
    this.drawerVariants.update((vars) => [
      ...vars,
      {
        name: '30ml Travel Decant',
        subtitle: 'Dung tích trải nghiệm lớn',
        volumeMl: 30,
        deductLabel: 'Trừ 30 ml',
        price: 1850000,
        packagingSpec: 'Chai thủy tinh trụ cổ vàng',
        isActive: true,
      },
    ]);
  }

  removeVariantRow(index: number): void {
    this.drawerVariants.update((vars) => vars.filter((_, i) => i !== index));
  }

  setBestChoice(variantIndex: number): void {
    this.drawerVariants.update((vars) =>
      vars.map((v, i) => ({
        ...v,
        isBestChoice: i === variantIndex,
      }))
    );
  }

  // Thêm/Xóa Note hương trong Kim tự tháp
  addNote(tier: 'top' | 'heart' | 'base', event: KeyboardEvent, inputEl: HTMLInputElement): void {
    if (event.key === 'Enter' && inputEl.value.trim()) {
      event.preventDefault();
      const val = inputEl.value.trim();
      if (tier === 'top') {
        this.drawerTopNotes.update((n) => [...n, val]);
      } else if (tier === 'heart') {
        this.drawerHeartNotes.update((n) => [...n, val]);
      } else {
        this.drawerBaseNotes.update((n) => [...n, val]);
      }
      inputEl.value = '';
    }
  }

  removeNote(tier: 'top' | 'heart' | 'base', index: number): void {
    if (tier === 'top') {
      this.drawerTopNotes.update((n) => n.filter((_, i) => i !== index));
    } else if (tier === 'heart') {
      this.drawerHeartNotes.update((n) => n.filter((_, i) => i !== index));
    } else {
      this.drawerBaseNotes.update((n) => n.filter((_, i) => i !== index));
    }
  }

  // Lưu thông tin cấu hình từ Drawer
  saveProductConfiguration(): void {
    const id = this.editingProductId();
    if (id) {
      // Cập nhật sản phẩm hiện hữu
      this.products.update((list) =>
        list.map((p) => {
          if (p.id !== id) return p;
          const totalCap = this.drawerTotalMl();
          const remain = this.drawerRemainingMl();
          return {
            ...p,
            name: this.drawerName(),
            brand: this.drawerBrand(),
            gender: this.drawerGender(),
            description: this.drawerDescription(),
            bottleCount: this.drawerBottles(),
            bottleCapacityMl: this.drawerBottleMl(),
            totalCapacityMl: totalCap,
            currentJuiceMl: remain,
            soldOrExtractedMl: this.drawerSoldMl(),
            variants: this.drawerVariants(),
            topNotes: this.drawerTopNotes(),
            heartNotes: this.drawerHeartNotes(),
            baseNotes: this.drawerBaseNotes(),
            stockStatus: remain < 15 ? 'low' : p.stockStatus === 'hidden' ? 'hidden' : 'active',
          };
        })
      );
    } else {
      // Thêm sản phẩm mới
      const newSku = `AUT-${Date.now().toString().slice(-4)}`;
      const newProd: AdminProductItem = {
        id: `PROD-${Date.now()}`,
        sku: newSku,
        name: this.drawerName() || 'Nước Hoa Mới (Atelier)',
        brand: this.drawerBrand() || "L'Élixir Paris",
        concentration: 'Extrait de Parfum',
        concentrationKey: 'extrait',
        scentFamily: 'amber',
        scentFamilyLabel: 'Haute Parfumerie Creation',
        gender: this.drawerGender(),
        description: this.drawerDescription() || 'Hương thơm chế tác độc bản.',
        image:
          'https://lh3.googleusercontent.com/aida-public/AB6AXuBYqGut73LbL_8rBSReer5QTipdYOU1knkAHvzZFAEnDg31_lHt6Pw3uSwQwtmO2Q_WUTdDZM8UK_aDM78trnSqqMpzLrTkCdDtKpwF3skO2vnYRpr8IzP4Fb1HF9q2ALtErs4HUYiLIcHhytkUd6W1eQIGub9ij5HeuPRnsJ53b7ji8DYT5VVZElbM5yy3DP3Sbaej5_T8xsJkfgCEpQJHDy2z-3kWDBZCkej0Bfz9ULdd3xYS-x1KUQ',
        isNiche: true,
        stockStatus: 'active',
        bottleCount: this.drawerBottles(),
        bottleCapacityMl: this.drawerBottleMl(),
        totalCapacityMl: this.drawerTotalMl(),
        currentJuiceMl: this.drawerRemainingMl(),
        soldOrExtractedMl: this.drawerSoldMl(),
        flaconBreakdown: `Chai #1: Đang chiết (${this.drawerRemainingMl()}ml)`,
        variants: this.drawerVariants(),
        topNotes: this.drawerTopNotes(),
        heartNotes: this.drawerHeartNotes(),
        baseNotes: this.drawerBaseNotes(),
      };
      this.products.update((list) => [newProd, ...list]);
    }

    this.closeProductDrawer();
    this.showToast('Đã lưu định mức giá và cấu hình dung tích thành công!');
  }

  // --- THAO TÁC QUICK REFILL MODAL ---
  openQuickRefillModal(item: AdminProductItem): void {
    this.refillProduct.set(item);
    this.refillAction.set('add');
    this.refillBottleCount.set(1);
    this.isRefillModalOpen.set(true);
  }

  closeQuickRefillModal(): void {
    this.isRefillModalOpen.set(false);
    this.refillProduct.set(null);
  }

  setRefillAction(action: 'add' | 'adjust'): void {
    this.refillAction.set(action);
  }

  confirmRefillAction(): void {
    const p = this.refillProduct();
    if (!p) return;

    if (this.refillAction() === 'add') {
      const addedMl = this.refillBottleCount() * p.bottleCapacityMl;
      this.products.update((list) =>
        list.map((item) => {
          if (item.id !== p.id) return item;
          const newCurrent = item.currentJuiceMl + addedMl;
          const newTotal = item.totalCapacityMl + addedMl;
          return {
            ...item,
            bottleCount: item.bottleCount + this.refillBottleCount(),
            totalCapacityMl: newTotal,
            currentJuiceMl: newCurrent,
            stockStatus: newCurrent >= 15 && item.stockStatus === 'low' ? 'active' : item.stockStatus,
            flaconBreakdown: `Đã khui thêm +${this.refillBottleCount()} chai (${addedMl}ml). Kho đủ chiết.`,
          };
        })
      );
      this.showToast(`Đã ghi nhận khui ${this.refillBottleCount()} chai mới (+${addedMl}ml) vào kho!`);
    } else {
      this.showToast('Đã hiệu chỉnh hao hụt thực tế sau ca chiết.');
    }

    this.closeQuickRefillModal();
  }

  // Đổi trạng thái Ẩn/Hiện sản phẩm
  toggleProductVisibility(item: AdminProductItem): void {
    this.products.update((list) =>
      list.map((p) => {
        if (p.id !== item.id) return p;
        const newStatus = p.stockStatus === 'hidden' ? 'active' : 'hidden';
        return { ...p, stockStatus: newStatus };
      })
    );

    const isHidden = item.stockStatus !== 'hidden';
    this.showToast(
      isHidden
        ? `Đã tạm ẩn "${item.name}" khỏi hệ thống catalog online.`
        : `Đã kích hoạt hiển thị "${item.name}" công khai.`
    );
  }

  // Toast feedback
  showToast(message: string): void {
    this.toastMessage.set(message);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  exportDataNotification(): void {
    this.showToast('Đang xuất tệp Excel danh mục sản phẩm và định mức chiết (0.4s)...');
  }

  openBulkDrawer(): void {
    this.showToast('Mở giao diện nhập kho chai gốc hàng loạt từ nhà cung cấp...');
  }

  showAtelierPreview(): void {
    this.showToast('Đang chuẩn bị bản xem trước hiển thị trải nghiệm khách hàng...');
  }
}
