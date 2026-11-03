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
import { AuthService } from '../../../core/services/auth.service';
import { Product } from '../../../core/models/product.model';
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
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  // ViewChild for search input focus (F2)
  readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  // Danh mục danh thiếp nước hoa salon
  // Danh mục danh thiếp nước hoa salon (đồng bộ trực tiếp từ MongoDB)
  readonly perfumes = signal<PosPerfumeCard[]>([]);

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
    { id: 'bill-1', label: 'Đơn #01', amount: 0, isHeld: false },
  ]);

  // Khách hàng giao dịch (mặc định Khách vãng lai, tra cứu qua SĐT)
  readonly currentVip = signal<VipCustomer>({
    phone: '',
    name: 'Khách Vãng Lai (Salon)',
    tier: 'Khách tiêu chuẩn',
    tierBadge: 'GUEST',
    points: 0,
    discountRate: 0,
  });

  // Điểm tích lũy sử dụng
  readonly usedPoints = signal<number>(0);

  // Giỏ hàng hiện tại (khởi tạo với 3 sản phẩm như prototype)
  // Giỏ hàng hiện tại quầy (khởi tạo rỗng, thêm bằng 1-touch hoặc Barcode)
  readonly cartItems = signal<PosCartLineItem[]>([]);

  // Phương thức thanh toán: 'cash' | 'qr' | 'pos'
  readonly payMethod = signal<'cash' | 'qr' | 'pos'>('cash');

  // Tiền khách đưa
  readonly cashGiven = signal<number>(0);
  readonly cashGivenInputString = signal<string>('0');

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
    const currentProds = this.apiService.products();
    if (currentProds && currentProds.length > 0) {
      this.perfumes.set(currentProds.map((p) => this.mapProductToPosCard(p)));
    }
    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((prods) => {
        if (prods && prods.length > 0) {
          this.perfumes.set(prods.map((p) => this.mapProductToPosCard(p)));
        }
      });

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


  private mapProductToPosCard(p: Product): PosPerfumeCard {
    const brandShort = p.brand.split(' ')[0] || p.brand;
    const remaining = p.originalVolumeMl ? Math.round(p.originalVolumeMl * 0.85) : 85;
    const stockStatus: 'safe' | 'low' | 'refill' =
      remaining <= 10 ? 'refill' : remaining <= 25 ? 'low' : 'safe';

    const notesSummary = [
      ...(p.scentNotes?.top || []).slice(0, 1),
      ...(p.scentNotes?.middle || []).slice(0, 1),
      ...(p.scentNotes?.base || []).slice(0, 1),
    ].join(', ') || 'Nốt hương Niche';

    const cat: 'nam' | 'nu' | 'unisex' | 'niche' | 'fullbox' =
      p.gender === 'Men' ? 'nam' : p.gender === 'Women' ? 'nu' : 'unisex';

    const variants: PosVariantOption[] = (p.variants || []).map((v) => {
      const isFull = v.volumeMl >= 50;
      const priceShort =
        v.price >= 1000000
          ? `${(v.price / 1000000).toFixed(2).replace(/\.00$/, '')}tr`
          : `${Math.round(v.price / 1000)}k`;

      return {
        volumeLabel: isFull ? 'Full' : `${v.volumeMl}ml`,
        volumeMl: v.volumeMl,
        specTitle: isFull ? `${v.volumeMl}ml Chai Fullbox Seal` : `Ống chiết ${v.volumeMl}ml borosilicate`,
        price: v.price,
        priceShort,
        isHot: v.volumeMl === 10,
        isFull,
      };
    });

    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      brandShort,
      concentration: p.concentration,
      flaconStockMl: remaining,
      stockStatus,
      notes: notesSummary,
      categoryTag: p.isFeatured ? 'Signature' : 'Atelier Niche',
      lotCode: (p.variants && p.variants[0]?.sku) || `Lot #${p.id.slice(-4)}`,
      image: p.images && p.images.length > 0 ? p.images[0] : 'assets/images/default-perfume.jpg',
      category: cat,
      isHot: p.isFeatured,
      variants,
    };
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
    const phone = prompt('Nhập số điện thoại hoặc Email khách hàng thành viên VIP:', '');
    if (phone && phone.trim()) {
      const clean = phone.trim();
      this.authService
        .getUsers({ search: clean })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((res) => {
          const match = res.items.find(
            (u) => u.phone === clean || u.email.toLowerCase() === clean.toLowerCase()
          );
          if (match) {
            const discountRate = match.tier === 'DIAMOND' ? 0.1 : match.tier === 'GOLD' ? 0.05 : 0;
            this.currentVip.set({
              phone: match.phone,
              name: match.name,
              tier: match.tier === 'DIAMOND' ? 'VIP Diamond' : match.tier === 'GOLD' ? 'Gold Member' : 'Thành viên mới',
              tierBadge: match.tier || 'MEMBER',
              points: match.points || 0,
              discountRate,
            });
            this.showToast(`Đã nhận diện thành viên: ${match.name} (${this.currentVip().tier})`);
          } else {
            this.currentVip.set({
              phone: clean,
              name: `Khách VIP ${clean.slice(-4)}`,
              tier: 'Thành viên mới',
              tierBadge: 'NEW',
              points: 0,
              discountRate: 0,
            });
            this.showToast(`Ghi nhận khách hàng: ${clean}`);
          }
        });
    }
  }
}
