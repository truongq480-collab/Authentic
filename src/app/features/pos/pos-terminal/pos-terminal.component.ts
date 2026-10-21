/**
 * @file pos-terminal.component.ts
 * @description Trạm Thu Ngân POS Atelier & Điều Phối San Chiết Trực Tiếp (POS Terminal #01).
 * Hỗ trợ 1-touch ML selector, quét mã vạch HID / camera, CRM thượng khách VIP Gold,
 * khắc laser miễn phí, thanh toán đa phương thức (Tiền mặt, VietQR, Thẻ) và phím tắt F1-F9.
 */

import {
  Component,
  ChangeDetectionStrategy,
  signal,
  computed,
  inject,
  OnInit,
  OnDestroy,
  DestroyRef,
  ElementRef,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { PosCartService } from '../../../core/services/pos-cart.service';
import { BarcodeService } from '../../../core/services/barcode.service';
import { PrintService } from '../../../core/services/print.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';

export interface PosVariantOption {
  volumeLabel: string;
  volumeMl: number;
  specTitle: string;
  price: number;
  priceShort: string;
  isHot?: boolean;
  isFull?: boolean;
}

export interface PosPerfumeCard {
  id: string;
  name: string;
  brand: string;
  brandShort: string;
  concentration: string;
  flaconStockMl: number;
  stockStatus: 'safe' | 'low' | 'refill';
  notes: string;
  categoryTag: string;
  lotCode: string;
  image: string;
  category: 'nam' | 'nu' | 'unisex' | 'niche' | 'fullbox';
  isHot: boolean;
  variants: PosVariantOption[];
}

export interface PosCartLineItem {
  id: string;
  perfumeName: string;
  brand: string;
  volumeLabel: string;
  specTitle: string;
  unitPrice: number;
  quantity: number;
  laserEngraving?: {
    enabled: boolean;
    text: string;
  };
}

export interface VipCustomer {
  phone: string;
  name: string;
  tier: string;
  tierBadge: string;
  points: number;
  discountRate: number; // e.g. 0.05
}

@Component({
  selector: 'app-pos-terminal',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, NgOptimizedImage],
  templateUrl: './pos-terminal.component.html',
  styleUrl: './pos-terminal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleGlobalKeydown($event)',
  },
})
export class PosTerminalComponent implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly posCartService = inject(PosCartService);
  private readonly barcodeService = inject(BarcodeService);
  private readonly printService = inject(PrintService);
  private readonly destroyRef = inject(DestroyRef);

  // ViewChild for search input focus (F2)
  readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  // Danh mục danh thiếp nước hoa salon
  readonly perfumes = signal<PosPerfumeCard[]>([
    {
      id: 'perf-mfk-br540',
      name: 'Baccarat Rouge 540',
      brand: 'Maison Francis Kurkdjian',
      brandShort: 'MFK',
      concentration: 'Extrait de Parfum',
      flaconStockMl: 85,
      stockStatus: 'safe',
      notes: 'Hổ phách, Hạnh nhân đắng, Gỗ tuyết tùng',
      categoryTag: 'Signature',
      lotCode: 'Lot #BR24B',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCKVl9qvwU5HcVlGmGykQCmsM3QMQ4LDF-LwfoXyqRly-i9kdOUwHQ7mSsPR_MGexv9CnJEaTJ2xPrSXZafR2-IH9aW-nRllDo6vj3G8jfR7NurJUZfv27aTJD2hMjdj1Y8g0f8d6QoY4fh-Tox9L0AKJ4i2OAXPK8hlBQC6fL9DDywJNmzW-OHFO08CDnzCxGk0jcExYOHGPFpdffxD4n5DEf1P3klTXHprNr92yZ1yzGO4r9RNLe2kg',
      category: 'unisex',
      isHot: true,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 180000, priceShort: '180k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 420000, priceShort: '420k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 790000,
          priceShort: '790k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 70,
          specTitle: '70ml Nguyên Hộp Seal',
          price: 7850000,
          priceShort: '7.85tr',
          isFull: true,
        },
      ],
    },
    {
      id: 'perf-lelabo-santal33',
      name: 'Santal 33',
      brand: 'Le Labo',
      brandShort: 'Le Labo',
      concentration: 'Eau de Parfum',
      flaconStockMl: 22,
      stockStatus: 'low',
      notes: 'Gỗ đàn hương, Da thuộc, Giấy cói',
      categoryTag: 'Cult Wood',
      lotCode: 'Batch 2311',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBXF9nKKKV9mUAQLNhjmc9KdAre4GAbkPqYmsXfkoYePxRWCzRlnEiJismACJkMpqZy4Dzh70SDvBKtuB6Z3XIscB7tdtStl1iuGKaXSEd7_VHodN2DefmCOyrB0f9Ds44g1-t64fUui_UU-ttF6EyVyp9Q4fkihZ0uaE1ZXIwpfA3nPaBRZjZsRD8OLK0Odp9J4RYng7frovcCrFpCfcc-AqDduBH6HdcyktyJUcH6sIoLf_vWdX6BRw',
      category: 'unisex',
      isHot: true,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 130000, priceShort: '130k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 310000, priceShort: '310k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 580000,
          priceShort: '580k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 100,
          specTitle: '100ml In Tên Khách Hàng',
          price: 6450000,
          priceShort: '6.45tr',
          isFull: true,
        },
      ],
    },
    {
      id: 'perf-kilian-angelsshare',
      name: "Angels' Share",
      brand: 'Kilian',
      brandShort: 'Kilian',
      concentration: 'Eau de Parfum',
      flaconStockMl: 60,
      stockStatus: 'safe',
      notes: 'Rượu Cognac, Quế hồi, Hạt đậu Tonka',
      categoryTag: 'Gourmand',
      lotCode: 'Batch A42',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCpaRihteeq14xQGDmegfTt0rMTdDgfsvwu1Y709jOnl_BCsdvM4j8A3G1eGv6HIAq7W8wAquXtR7ru2s0XDvwRa25VS-z2mddWGipW8QN5YX3CwcuEr3kZtIBRjIvsUe7QVxQvH7JJvql1ayOHiqAVwcPiylwP337qPUazcPEFa1fCWSjJrJoCjhe4J-QS9xYCxTILTtx_6j1TQM3vmpd01OiZrTgG5Jusy_nhvGiYUgnlUYpvQ2Omiw',
      category: 'unisex',
      isHot: true,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 160000, priceShort: '160k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 380000, priceShort: '380k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 690000,
          priceShort: '690k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 50,
          specTitle: '50ml Crystal Flacon',
          price: 5600000,
          priceShort: '5.60tr',
          isFull: true,
        },
      ],
    },
    {
      id: 'perf-tf-lostcherry',
      name: 'Lost Cherry',
      brand: 'Tom Ford',
      brandShort: 'Tom Ford',
      concentration: 'Eau de Parfum',
      flaconStockMl: 6,
      stockStatus: 'refill',
      notes: 'Quả anh đào đen, Rượu mùi, Hạnh nhân',
      categoryTag: 'Cần nạp flacon',
      lotCode: 'A72',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC54HbAtn5oPqIy5xfwrHJj9B5MEfLuUdY_56GLbbDv7IKax0_E-_iC7bLMUKhsTCrH0M6DxthmStuAy2tn9c1GrxmzFaMAMC8f6gQ3cCxg8gZkT0e0FH38CdhIgz6jZQ93C62PKQBkDOkAkYoX0uGBxyjJv05phOkybColrsM5zvADYlLHt-zZe-Z05Q9eSrRlqdO1Ty6vTNt4oA1TD3KTGVEv_2nmFTL2zqypSVmtlhsBwyUux0PADA',
      category: 'nu',
      isHot: true,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 190000, priceShort: '190k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 450000, priceShort: '450k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 850000,
          priceShort: '850k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 50,
          specTitle: '50ml Hộp Nguyên Seal',
          price: 8900000,
          priceShort: '8.90tr',
          isFull: true,
        },
      ],
    },
    {
      id: 'perf-roja-elysium',
      name: 'Elysium Pour Homme',
      brand: 'Roja Parfums',
      brandShort: 'Roja',
      concentration: 'Parfum Cologne',
      flaconStockMl: 92,
      stockStatus: 'safe',
      notes: 'Quả bưởi, Cỏ hương bài, Long diên hương',
      categoryTag: 'Haute Luxe',
      lotCode: 'RJ-2024',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuDAl9Z-ldW-WbqdErf0Lmz7yx4ZxNVwkQQ2b30C5g2I5FNr0HAP95u6d5fAZM4XXIK54S1MzPS5h8jpCaz9DmFa3Vhm-KkhrS450yOPVNtojRbUBW1UVakrtfBLJ3D15RztavLnsZFHQkseKVNM47cjXeE1GH461EMiIxnTvmsimiLovbZunrJmArALLYv8ieiLzDLhSoU0v9GBDcXksX1lrB7GvgJUhwwQ5KCbF0b1nxCzEJ5RtLrcxw',
      category: 'nam',
      isHot: false,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 150000, priceShort: '150k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 360000, priceShort: '360k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 680000,
          priceShort: '680k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 100,
          specTitle: '100ml Full Crystal Bottle',
          price: 7200000,
          priceShort: '7.20tr',
          isFull: true,
        },
      ],
    },
    {
      id: 'perf-byredo-blanche',
      name: 'Blanche',
      brand: 'Byredo',
      brandShort: 'Byredo',
      concentration: 'Eau de Parfum',
      flaconStockMl: 18,
      stockStatus: 'low',
      notes: 'Hoa hồng trắng, Aldehydes, Xạ hương',
      categoryTag: 'Clean Linen',
      lotCode: 'BY-552',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuD-J-B5t9KVq2yOWNw5hrr_nwhxzqXTq6BdxGBLNMdd9G_Nslb0ay7X4bH5X5EJ1EhBfu0mSdlzqFo30CV2kgvcmL0eP1kOIlMpT8Z055ijObfrpfNlbErYbplikzhYAu9OSo5e4dBU6J6ZNjoqOT6VJlkZ_RYALeb0Zp7GbU6ljuvEvYAwNE6uAJMl3UPU-fNjZgtdu-HCx0QQ4yKmg-aQVTvRj9vbZ0rOAzdyWAJu5e1BnSGXNyOlsg',
      category: 'nu',
      isHot: false,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 110000, priceShort: '110k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 260000, priceShort: '260k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 490000,
          priceShort: '490k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 100,
          specTitle: '100ml Chai Seal Hãng',
          price: 5400000,
          priceShort: '5.40tr',
          isFull: true,
        },
      ],
    },
    {
      id: 'perf-diptyque-tamdao',
      name: 'Tam Dao',
      brand: 'Diptyque',
      brandShort: 'Diptyque',
      concentration: 'Eau de Parfum',
      flaconStockMl: 45,
      stockStatus: 'safe',
      notes: 'Gỗ bách xù, Đàn hương Goa, Gỗ tuyết tùng',
      categoryTag: 'Woody Asia',
      lotCode: 'TD-88',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuAOwQ2SkElMpcVcglH-VEckIgl26mgxomuNUtVxTacQx68_jW2a5KeEw-17ZP8ExgCWNyCKtzjRzSVw4nLs5hBR3UHQpe87BHLYW3iekKZib3ElZDwqMWEX52b5nxSZN45nPGitucf6PrJ_rCY_VkA0wk5NdmVx_0E2M9TRtJo5aUsjtA49M-FPD-xe3Qdmlot4gsEL968jEEMqdOr6lN4Hq_lnNcWnrY1Tf5F0XaPNnAgjyojiRk_kpg',
      category: 'unisex',
      isHot: false,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 95000, priceShort: '95k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 230000, priceShort: '230k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 440000,
          priceShort: '440k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 75,
          specTitle: '75ml Hộp Đen Sang Trọng',
          price: 4650000,
          priceShort: '4.65tr',
          isFull: true,
        },
      ],
    },
    {
      id: 'perf-creed-aventus',
      name: 'Aventus',
      brand: 'Creed',
      brandShort: 'Creed',
      concentration: 'Millesime EDP',
      flaconStockMl: 110,
      stockStatus: 'safe',
      notes: 'Dứa nướng hun khói, Bạch dương, Xạ hương',
      categoryTag: 'Iconic Master',
      lotCode: 'Lot #F0003',
      image:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCpExvJ9MBYC3JhTPCMQPmoZI5go9NfmkdG6FJYh2UMTumvfgTsH_B_i2F1aPIDnp0Nz2iq08in1rNS8MqkvKRIW9dmQH4Uqj0XIjlliUo3fM0_O32C2aunFrB-QzTo9XAdEdf7M59zzyylHJhHhXYNnBB-bwgXgDZNNozkmPIY1y1WMg-lpxHYCEUFJXfd_SAPQT0tEEXhOgUqYpawPdoYzipHCSwil8vSsapcAvj1knio0rnwzHQ1WA',
      category: 'nam',
      isHot: true,
      variants: [
        { volumeLabel: '2ml', volumeMl: 2, specTitle: '2ml Vial Sample', price: 170000, priceShort: '170k' },
        { volumeLabel: '5ml', volumeMl: 5, specTitle: '5ml Ống Borosilicate', price: 410000, priceShort: '410k' },
        {
          volumeLabel: '10ml',
          volumeMl: 10,
          specTitle: '10ml Gold Decant',
          price: 780000,
          priceShort: '780k',
          isHot: true,
        },
        {
          volumeLabel: 'Full',
          volumeMl: 100,
          specTitle: '100ml Chai Flacon Hãng',
          price: 8200000,
          priceShort: '8.20tr',
          isFull: true,
        },
      ],
    },
  ]);

  // Bộ lọc
  readonly searchKeyword = signal<string>('');
  readonly selectedCategory = signal<string>('all');
  readonly selectedBrand = signal<string>('all');

  // Danh sách thương hiệu để lọc
  readonly availableBrands = [
    'MFK',
    'Le Labo',
    'Kilian',
    'Tom Ford',
    'Roja Parfums',
    'Byredo',
    'Diptyque',
    'Creed',
  ];

  // Tab Đơn hàng (Hold Bills)
  readonly activeBillId = signal<string>('bill-1');
  readonly holdBills = signal<Array<{ id: string; label: string; amount: number; isHeld: boolean }>>([
    { id: 'bill-1', label: 'Đơn #01', amount: 2256120, isHeld: false },
    { id: 'bill-2', label: 'Đơn #02 (Treo)', amount: 1250000, isHeld: true },
  ]);

  // Thượng khách VIP
  readonly currentVip = signal<VipCustomer>({
    phone: '0918.455.889',
    name: 'Nguyễn Ngọc Trâm',
    tier: 'Gold Member',
    tierBadge: 'VIP',
    points: 4850,
    discountRate: 0.05,
  });

  // Điểm tích lũy sử dụng (mặc định 200 điểm = 20.000đ)
  readonly usedPoints = signal<number>(200);

  // Giỏ hàng hiện tại (khởi tạo với 3 sản phẩm như prototype)
  readonly cartItems = signal<PosCartLineItem[]>([
    {
      id: 'cart-1',
      perfumeName: 'Baccarat Rouge 540 Extrait',
      brand: 'Maison Francis Kurkdjian',
      volumeLabel: '10ml',
      specTitle: 'Ống chiết 10ml borosilicate nắp gold',
      unitPrice: 790000,
      quantity: 1,
      laserEngraving: {
        enabled: true,
        text: 'N.N.T',
      },
    },
    {
      id: 'cart-2',
      perfumeName: 'Tom Ford Lost Cherry EDP',
      brand: 'Tom Ford',
      volumeLabel: '10ml',
      specTitle: 'Ống chiết 10ml borosilicate nắp gold',
      unitPrice: 850000,
      quantity: 1,
      laserEngraving: {
        enabled: true,
        text: 'CHERRY BLOSSOM',
      },
    },
    {
      id: 'cart-3',
      perfumeName: 'Le Labo Santal 33 EDP',
      brand: 'Le Labo',
      volumeLabel: '10ml',
      specTitle: 'Ống chiết 10ml borosilicate nắp gold',
      unitPrice: 580000,
      quantity: 1,
    },
  ]);

  // Phương thức thanh toán: 'cash' | 'qr' | 'pos'
  readonly payMethod = signal<'cash' | 'qr' | 'pos'>('cash');

  // Tiền khách đưa
  readonly cashGiven = signal<number>(2500000);
  readonly cashGivenInputString = signal<string>('2.500.000');

  // Thông báo Toast
  readonly toastMessage = signal<string | null>(null);

  // Tính toán tiền giỏ hàng
  readonly subtotal = computed<number>(() => {
    return this.cartItems().reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
  });

  readonly vipDiscountAmount = computed<number>(() => {
    return Math.round(this.subtotal() * this.currentVip().discountRate);
  });

  readonly pointDiscountAmount = computed<number>(() => {
    // 1 điểm = 100đ
    return this.usedPoints() * 100;
  });

  readonly taxableAmount = computed<number>(() => {
    return Math.max(0, this.subtotal() - this.vipDiscountAmount() - this.pointDiscountAmount());
  });

  readonly vatAmount = computed<number>(() => {
    // Thuế GTGT 8%
    return Math.round(this.taxableAmount() * 0.08);
  });

  readonly grandTotal = computed<number>(() => {
    return this.taxableAmount() + this.vatAmount();
  });

  readonly changeReturn = computed<number>(() => {
    return Math.max(0, this.cashGiven() - this.grandTotal());
  });

  // Lọc sản phẩm danh mục
  readonly filteredPerfumes = computed<PosPerfumeCard[]>(() => {
    const q = this.searchKeyword().toLowerCase().trim();
    const cat = this.selectedCategory();
    const br = this.selectedBrand().toLowerCase();

    return this.perfumes().filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q) ||
        p.lotCode.toLowerCase().includes(q);

      let matchCat = true;
      if (cat === 'hot') matchCat = p.isHot;
      else if (cat === 'nam') matchCat = p.category === 'nam';
      else if (cat === 'nu') matchCat = p.category === 'nu';
      else if (cat === 'unisex') matchCat = p.category === 'unisex';
      else if (cat === 'fullbox') matchCat = p.variants.some((v) => v.isFull);

      const matchBrand =
        br === 'all' || p.brand.toLowerCase().includes(br) || p.brandShort.toLowerCase() === br;

      return matchSearch && matchCat && matchBrand;
    });
  });

  ngOnInit(): void {
    this.barcodeService.setGlobalActive(true);
    this.barcodeService.barcodeScanned$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((scannedCode) => {
        this.handleBarcodeScan(scannedCode);
      });
  }

  ngOnDestroy(): void {
    this.barcodeService.setGlobalActive(false);
  }

  // 1-Touch Thêm dung tích chiết vào giỏ POS
  quickAddToCart(perfume: PosPerfumeCard, variant: PosVariantOption): void {
    const existingIndex = this.cartItems().findIndex(
      (it) => it.perfumeName === perfume.name && it.volumeLabel === variant.volumeLabel
    );

    if (existingIndex >= 0) {
      this.updateQuantity(this.cartItems()[existingIndex].id, 1);
    } else {
      const newItem: PosCartLineItem = {
        id: `pos-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        perfumeName: perfume.name,
        brand: perfume.brand,
        volumeLabel: variant.volumeLabel,
        specTitle: `Ống chiết ${variant.volumeLabel} borosilicate nắp gold`,
        unitPrice: variant.price,
        quantity: 1,
        laserEngraving:
          this.currentVip().discountRate > 0
            ? { enabled: true, text: this.currentVip().name.split(' ').pop() || 'L\'ÉLIXIR' }
            : undefined,
      };

      this.cartItems.update((items) => [newItem, ...items]);
    }

    this.showToast(`Đã thêm ${perfume.name} (${variant.volumeLabel}) vào đơn hàng quầy.`);
  }

  updateQuantity(itemId: string, delta: number): void {
    this.cartItems.update((items) =>
      items
        .map((it) => {
          if (it.id === itemId) {
            const newQty = it.quantity + delta;
            return newQty > 0 ? { ...it, quantity: newQty } : null;
          }
          return it;
        })
        .filter((it): it is PosCartLineItem => it !== null)
    );
  }

  removeItem(itemId: string): void {
    this.cartItems.update((items) => items.filter((it) => it.id !== itemId));
    this.showToast('Đã xóa món hàng khỏi đơn.');
  }

  toggleLaserEngraving(item: PosCartLineItem): void {
    this.cartItems.update((items) =>
      items.map((it) => {
        if (it.id === item.id) {
          const currentEngraving = it.laserEngraving;
          return {
            ...it,
            laserEngraving: currentEngraving
              ? { ...currentEngraving, enabled: !currentEngraving.enabled }
              : { enabled: true, text: 'L\'ÉLIXIR' },
          };
        }
        return it;
      })
    );
  }

  // Phương thức thanh toán
  setPaymentMethod(method: 'cash' | 'qr' | 'pos'): void {
    this.payMethod.set(method);
    if (method === 'cash') {
      this.setCashGivenExact();
    }
  }

  onCashInputChange(val: string): void {
    const rawNum = parseInt(val.replace(/[^0-9]/g, ''), 10) || 0;
    this.cashGiven.set(rawNum);
    this.cashGivenInputString.set(rawNum.toLocaleString('vi-VN'));
  }

  setCashQuick(amount: number | 'exact'): void {
    if (amount === 'exact') {
      const total = this.grandTotal();
      this.cashGiven.set(total);
      this.cashGivenInputString.set(total.toLocaleString('vi-VN'));
    } else {
      this.cashGiven.set(amount);
      this.cashGivenInputString.set(amount.toLocaleString('vi-VN'));
    }
  }

  setCashGivenExact(): void {
    this.setCashQuick('exact');
  }

  // Tạm giữ đơn (Hold Bill F3)
  holdBill(): void {
    if (this.cartItems().length === 0) {
      this.showToast('Giỏ hàng trống, không có đơn để tạm treo.');
      return;
    }

    const currentTotal = this.grandTotal();
    const newHoldId = `bill-${Date.now()}`;
    const nextIndex = this.holdBills().length + 1;

    this.holdBills.update((bills) => [
      ...bills,
      { id: newHoldId, label: `Đơn #0${nextIndex} (Treo)`, amount: currentTotal, isHeld: true },
    ]);

    this.cartItems.set([]);
    this.showToast(
      'Đã chuyển Đơn hàng vào hàng chờ xử lý (Decant Hold Queue). Sẵn sàng phục vụ khách tiếp theo.'
    );
  }

  // Chuyển đơn hàng (F1 Tạo đơn mới hoặc đổi tab)
  createNewBill(): void {
    if (this.cartItems().length > 0) {
      this.holdBill();
    } else {
      this.showToast('Đang ở đơn hàng mới sẵn sàng tính tiền.');
    }
  }

  // Thanh toán và in hóa đơn (F9)
  completeCheckout(): void {
    if (this.cartItems().length === 0) {
      this.showToast('Vui lòng thêm sản phẩm vào giỏ trước khi thanh toán.');
      return;
    }

    const totalStr = this.grandTotal().toLocaleString('vi-VN') + 'đ';

    // In hóa đơn nhiệt K80
    this.printService.printReceipt();

    this.showToast(
      `Thanh toán thành công ${totalStr}! Lệnh chiết chân không và hóa đơn nhiệt K80 đang được in tại quầy.`
    );

    // Dọn giỏ chuẩn bị cho khách tiếp theo
    setTimeout(() => {
      this.cartItems.set([]);
      this.setCashQuick(0);
    }, 1800);
  }

  // Xử lý súng quét Barcode HID
  handleBarcodeScan(code: string): void {
    this.showToast(`Đã nhận mã quét: ${code}. Đang khớp với flacon salon...`);
    const match = this.perfumes().find(
      (p) => p.lotCode.toLowerCase().includes(code.toLowerCase()) || p.id.includes(code.toLowerCase())
    );

    if (match) {
      const defaultVariant = match.variants.find((v) => v.isHot) || match.variants[0];
      this.quickAddToCart(match, defaultVariant);
    }
  }

  // Phím tắt bàn phím POS chuẩn ngành F1-F9
  handleGlobalKeydown(e: KeyboardEvent): void {
    if (e.key === 'F1') {
      e.preventDefault();
      this.createNewBill();
    } else if (e.key === 'F2') {
      e.preventDefault();
      const el = this.searchInputRef();
      if (el) el.nativeElement.focus();
    } else if (e.key === 'F3') {
      e.preventDefault();
      this.holdBill();
    } else if (e.key === 'F6') {
      e.preventDefault();
      this.setPaymentMethod('cash');
    } else if (e.key === 'F8') {
      e.preventDefault();
      this.setPaymentMethod('pos');
    } else if (e.key === 'F9') {
      e.preventDefault();
      this.completeCheckout();
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }

  onScanBarcodeClick(): void {
    const code = prompt('Mô phỏng súng quét mã vạch hoặc nhập Lot code (VD: BR24B, 2311, A42):', 'BR24B');
    if (code) {
      this.handleBarcodeScan(code);
    }
  }

  changeCustomerPrompt(): void {
    const phone = prompt('Nhập số điện thoại khách hàng thành viên VIP:', '0918.455.889');
    if (phone) {
      this.currentVip.set({
        phone,
        name: phone === '0918.455.889' ? 'Nguyễn Ngọc Trâm' : 'Khách Thượng Lưu VIP',
        tier: 'Gold Member',
        tierBadge: 'VIP',
        points: 4850,
        discountRate: 0.05,
      });
      this.showToast(`Đã nhận diện hồ sơ thành viên VIP: ${this.currentVip().name}`);
    }
  }
}
