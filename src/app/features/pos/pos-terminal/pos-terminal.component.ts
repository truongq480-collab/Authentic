// [FLOW-06] Bán hàng tại quầy POS — Màn hình POS (/pos): tách Nước hoa/Bộ Quà Tặng, popup biến thể, chốt đơn & in K80
/**
 * @file pos-terminal.component.ts
 * @description Trạm Thu Ngân POS 1 Trang Duy Nhất (Single-Page Full-Viewport 100vh) cho AUTHENTIC Haute Parfumerie.
 * - Kết nối 100% dữ liệu thật MongoDB: `product`, `volume`, `brands`, `fragrance`, `vouchers`, `payment_methods`, `user`, `orders`.
 * - Thanh Header 60px tích hợp trực tiếp ô Tìm kiếm & Quét mã vạch Barcode HID (F2).
 * - Lưới sản phẩm 1 chạm chọn dung tích theo tồn kho thực tế (`volume.stock`).
 * - Giỏ hàng hỗ trợ tìm & tạo nhanh khách hàng (`+ Khách mới`), ghi chú từng món, áp Voucher thật (`PERCENT | FIXED`),
 *   thanh toán Tiền mặt / VietQR động / Thẻ và xem trước hóa đơn nhiệt K80 ngay tại chỗ.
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
import { NgOptimizedImage } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of, take } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiService, CreateOrderDto } from '../../../core/services/api.service';
import { AuthService, UserProfile } from '../../../core/services/auth.service';
import { BarcodeService } from '../../../core/services/barcode.service';
import { PrintService } from '../../../core/services/print.service';
import { StoreConfigService } from '../../../core/services/store-config.service';
import { PosCartService } from '../../../core/services/pos-cart.service';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { Product } from '../../../core/models/product.model';
import { DecantOrderItem } from '../../../core/models/order.model';
import { isPercentVoucher } from '../../../core/models/voucher.model';
import { ApiResponse } from '../../../core/models/api-response.model';
import type {
  PosProductTypeFilter,
  PosPaymentToggle,
  PosVariantOption,
  PosPerfumeCard,
  PosCartLineItem,
  PosCustomerSelection,
  PosAppliedVoucher,
  PosK80ReceiptSnapshot,
} from '../models/pos-terminal.model';

const DEFAULT_GUEST_CUSTOMER: PosCustomerSelection = {
  userId: null,
  name: 'Khách lẻ tại quầy',
  phone: '',
  email: '',
  isGuest: true,
};

@Component({
  selector: 'app-pos-terminal',
  imports: [NgOptimizedImage, FormsModule, ReactiveFormsModule, RouterLink, CurrencyVndPipe],
  templateUrl: './pos-terminal.component.html',
  styleUrl: './pos-terminal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'handleGlobalKeydown($event)',
    '(document:click)': 'onDocumentClick($event)',
  },
})
export class PosTerminalComponent implements OnInit, OnDestroy {
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly barcodeService = inject(BarcodeService);
  private readonly printService = inject(PrintService);
  private readonly storeConfigService = inject(StoreConfigService);
  private readonly posCartService = inject(PosCartService);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly searchInputRef = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  // --- HEADER & SESSION STATE ---
  readonly isOnline = this.posCartService.isOnline;
  readonly storeConfig = this.storeConfigService.config;
  readonly currentUser = this.authService.currentUser;

  readonly cashierName = computed<string>(() => this.currentUser()?.name || 'Thu ngân quầy');
  readonly isAdmin = computed<boolean>(() => this.currentUser()?.role?.toLowerCase() === 'admin');
  readonly boutiqueLocation = computed<string>(() => {
    const addr = this.storeConfig().hcmAddress || '';
    return addr ? addr.split(',')[0].trim() : 'Boutique Đồng Khởi';
  });

  // --- CATALOG & 1-ROW FILTER STATE (100% REAL MONGODB) ---
  readonly perfumes = signal<PosPerfumeCard[]>([]);
  readonly activeCatalogTab = signal<'perfumes' | 'coffret'>('perfumes');
  readonly isLoadingCatalog = signal<boolean>(false);
  readonly searchKeyword = signal<string>('');
  readonly selectedType = signal<PosProductTypeFilter>('all');
  readonly selectedBrand = signal<string>('all');
  readonly selectedScent = signal<string>('all');

  /** Tách bạch Nước hoa lẻ và Bộ Quà Tặng Discovery (CAT-COFFRET) */
  readonly perfumeCatalogItems = computed<PosPerfumeCard[]>(() =>
    this.perfumes().filter((p) => p.categoryId !== 'CAT-COFFRET' && !p.isAccessory)
  );

  readonly coffretCatalogItems = computed<PosPerfumeCard[]>(() =>
    this.perfumes().filter((p) => p.categoryId === 'CAT-COFFRET')
  );

  readonly activeCatalogItems = computed<PosPerfumeCard[]>(() =>
    this.activeCatalogTab() === 'coffret' ? this.coffretCatalogItems() : this.perfumeCatalogItems()
  );

  setCatalogTab(tab: 'perfumes' | 'coffret'): void {
    if (this.activeCatalogTab() === tab) return;
    this.activeCatalogTab.set(tab);
    this.selectedBrand.set('all');
    this.selectedScent.set('all');
  }

  /** Danh sách thương hiệu nạp động theo tab đang chọn */
  readonly availableBrands = computed<string[]>(() => {
    const set = new Set<string>();
    for (const p of this.activeCatalogItems()) {
      if (p.brand) set.add(p.brand.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  /** Danh sách nhóm hương nạp động theo tab đang chọn */
  readonly availableScents = computed<string[]>(() => {
    const set = new Set<string>();
    for (const p of this.activeCatalogItems()) {
      for (const fam of p.scentFamilies) {
        if (fam) set.add(fam);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  });

  readonly filteredPerfumes = computed<PosPerfumeCard[]>(() => {
    const q = this.searchKeyword().toLowerCase().trim();
    const type = this.selectedType();
    const brand = this.selectedBrand().toLowerCase();
    const scent = this.selectedScent().toLowerCase();

    return this.activeCatalogItems().filter((p) => {
      if (type === 'decant' && !p.variants.some((v) => v.isDecant)) return false;
      if (type === 'fullbox' && (p.isAccessory || !p.variants.some((v) => v.isFull))) return false;
      if (type === 'accessory' && !p.isAccessory) return false;
      if (brand !== 'all' && p.brand.toLowerCase() !== brand) return false;
      if (scent !== 'all' && !p.scentFamilies.some((s) => s.toLowerCase() === scent)) return false;

      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.notesText.toLowerCase().includes(q) ||
        p.variants.some((v) => v.sku.toLowerCase().includes(q))
      );
    });
  });

  // --- CUSTOMER SEARCH & QUICK ADD CUSTOMER ('+') ---
  readonly customerSearchQuery = signal<string>('');
  readonly customerSearchResults = signal<UserProfile[]>([]);
  readonly isSearchingCustomer = signal<boolean>(false);
  readonly showCustomerDropdown = signal<boolean>(false);
  readonly selectedCustomer = signal<PosCustomerSelection>({ ...DEFAULT_GUEST_CUSTOMER });

  readonly isAddCustomerModalOpen = signal<boolean>(false);
  readonly isCreatingCustomer = signal<boolean>(false);
  readonly addCustomerError = signal<string | null>(null);
  readonly newCustomerForm = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\s-]{9,15}$/)]],
    email: ['', [Validators.email]],
  });

  readonly customerInitials = computed<string>(() => {
    const cust = this.selectedCustomer();
    if (cust.isGuest) return 'KL';
    const parts = cust.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return (parts[0] || 'KH').slice(0, 2).toUpperCase();
  });

  // --- CART & PER-ITEM NOTES ---
  readonly cartItems = signal<PosCartLineItem[]>([]);
  readonly editingNoteItemId = signal<string | null>(null);
  readonly draftNoteText = signal<string>('');

  readonly totalCartQuantity = computed<number>(() =>
    this.cartItems().reduce((sum, item) => sum + item.quantity, 0)
  );

  // --- REAL VOUCHERS (ERD 3.2: PERCENT | FIXED) ---
  readonly voucherInput = signal<string>('');
  readonly appliedVoucher = signal<PosAppliedVoucher | null>(null);
  readonly voucherError = signal<string | null>(null);
  readonly isCheckingVoucher = signal<boolean>(false);

  // --- TOTALS & PAYMENT (CASH / VIETQR / CARD) ---
  readonly subtotal = computed<number>(() =>
    this.cartItems().reduce((sum, it) => sum + it.unitPrice * it.quantity, 0)
  );

  readonly voucherDiscountAmount = computed<number>(() => {
    const applied = this.appliedVoucher();
    if (!applied || this.subtotal() <= 0) return 0;
    return Math.min(this.subtotal(), applied.discountAmount);
  });

  readonly grandTotal = computed<number>(() =>
    Math.max(0, this.subtotal() - this.voucherDiscountAmount())
  );

  readonly payMethod = signal<PosPaymentToggle>('cash');
  readonly cashGiven = signal<number>(0);
  readonly cashGivenInputString = signal<string>('0');

  readonly changeDue = computed<number>(() => this.cashGiven() - this.grandTotal());

  readonly quickCashOptions = computed<number[]>(() => {
    const total = this.grandTotal();
    if (total <= 0) return [500000, 1000000, 2000000];
    const round100k = Math.ceil(total / 100000) * 100000;
    const round500k = Math.ceil(total / 500000) * 500000;
    const opts = new Set<number>([
      round100k === total ? total + 100000 : round100k,
      round500k <= round100k ? round100k + 500000 : round500k,
      round500k + 500000,
    ]);
    return Array.from(opts).slice(0, 3);
  });

  readonly posVietQrUrl = computed<string>(() =>
    this.storeConfigService.buildVietQrUrl({
      amount: this.grandTotal(),
      addInfo: 'POS AUTHENTIC',
      template: 'compact',
    })
  );

  // --- VARIANT PICKER POPUP MODAL ---
  readonly selectedPerfumeForVariant = signal<PosPerfumeCard | null>(null);

  // --- CHECKOUT, K80 RECEIPT MODAL & SHORTCUTS MODAL ---
  readonly isSubmitting = signal<boolean>(false);
  readonly checkoutError = signal<string | null>(null);
  readonly isK80ModalOpen = signal<boolean>(false);
  readonly k80Receipt = signal<PosK80ReceiptSnapshot | null>(null);
  readonly isShortcutsModalOpen = signal<boolean>(false);
  readonly toastMessage = signal<string | null>(null);
  private toastTimerId: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    const cached = this.apiService.products();
    if (cached?.length) {
      this.perfumes.set(
        cached.filter((p) => p.isActive !== false).map((p) => this.mapProductToPosCard(p))
      );
    }

    this.reloadProducts(false);
    this.apiService.fetchBrands().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    this.apiService.fetchPaymentMethods().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();

    // Lắng nghe máy quét mã vạch Barcode HID toàn cục
    this.barcodeService.setGlobalActive(true);
    this.barcodeService.barcodeScanned$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((code) => this.handleBarcodeScan(code));
  }

  ngOnDestroy(): void {
    this.barcodeService.setGlobalActive(false);
    if (this.toastTimerId) clearTimeout(this.toastTimerId);
  }

  /** Đồng bộ sản phẩm & tồn kho thực tế từ MongoDB */
  reloadProducts(notify = true): void {
    this.isLoadingCatalog.set(true);
    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (prods) => {
          this.isLoadingCatalog.set(false);
          const activeCards = (prods || [])
            .filter((p) => p.isActive !== false)
            .map((p) => this.mapProductToPosCard(p));
          this.perfumes.set(activeCards);
          if (notify) {
            this.showToast(`Đã đồng bộ ${activeCards.length} sản phẩm & tồn kho từ MongoDB.`);
          }
        },
        error: () => {
          this.isLoadingCatalog.set(false);
          if (notify) {
            this.showToast('Không thể đồng bộ tồn kho từ máy chủ.');
          }
        },
      });
  }

  private mapProductToPosCard(p: Product): PosPerfumeCard {
    const activeVariants = (p.variants || [])
      .filter((v) => v.isActive !== false)
      .sort((a, b) => (a.volumeMl || 0) - (b.volumeMl || 0));

    const variants: PosVariantOption[] = activeVariants.map((v) => {
      const isFull = !v.isDecant || v.volumeMl >= 50;
      const priceShort =
        v.price >= 1000000
          ? `${(v.price / 1000000).toFixed(2).replace(/\.?0+$/, '')}tr`
          : `${Math.round(v.price / 1000)}k`;

      return {
        variantId: v.id,
        volumeLabel: isFull ? `Full ${v.volumeMl}ml` : `${v.volumeMl}ml`,
        volumeMl: v.volumeMl,
        price: v.price,
        priceShort,
        stock: Math.max(0, v.stock || 0),
        sku: v.sku || `${p.id}-${v.volumeMl}ML`,
        isDecant: Boolean(v.isDecant) && v.volumeMl < 50,
        isFull,
      };
    });

    const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
    const hasLowStock = variants.some((v) => v.stock > 0 && v.stock <= 3);

    let coverImg = p.thumbnail || '';
    if (Array.isArray(p.productImages) && p.productImages.length > 0) {
      const sorted = [...p.productImages].sort(
        (a, b) =>
          Number(Boolean(b.isPrimary)) - Number(Boolean(a.isPrimary)) ||
          (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
      );
      coverImg = sorted[0]?.link || coverImg;
    } else if (!coverImg && Array.isArray(p.images) && p.images.length > 0) {
      coverImg = p.images[0];
    }

    const notesText = [
      ...(p.scentNotes?.top || []).slice(0, 2),
      ...(p.scentNotes?.middle || []).slice(0, 2),
      ...(p.scentNotes?.base || []).slice(0, 2),
    ].join(' · ');

    const scentFamilies = Array.isArray(p.scentFamily)
      ? p.scentFamily.map((s) => s.trim()).filter(Boolean)
      : [];

    return {
      id: p.id,
      name: p.name,
      brand: p.brand || 'Authentic',
      concentration: p.concentration || 'EDP',
      totalStock,
      hasLowStock,
      scentFamilies,
      notesText,
      categoryId: p.categoryId || '',
      isAccessory: p.categoryId === 'CAT-ACCESSORY',
      image: coverImg,
      variants,
      rawProduct: p,
    };
  }

  // --- VARIANT PICKER POPUP & CART MANAGEMENT ---
  openVariantPicker(perfume: PosPerfumeCard): void {
    if (perfume.variants.length === 0) {
      this.showToast(`${perfume.name} hiện chưa có biến thể mở bán.`);
      return;
    }
    this.selectedPerfumeForVariant.set(perfume);
  }

  closeVariantPicker(): void {
    this.selectedPerfumeForVariant.set(null);
  }

  selectVariantFromPopup(perfume: PosPerfumeCard, variant: PosVariantOption): void {
    this.quickAddToCart(perfume, variant);
    if (variant.stock > 0) {
      this.closeVariantPicker();
    }
  }

  getPerfumePriceRange(perfume: PosPerfumeCard): { min: number; max: number } {
    const prices = perfume.variants.map((v) => v.price).filter((p) => p > 0);
    if (prices.length === 0) return { min: 0, max: 0 };
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }

  quickAddToCart(perfume: PosPerfumeCard, variant: PosVariantOption): void {
    this.checkoutError.set(null);
    if (variant.stock <= 0) {
      this.showToast(`${perfume.name} (${variant.volumeLabel}) hiện đã hết hàng.`);
      return;
    }

    const existing = this.cartItems().find(
      (it) => it.productId === perfume.id && it.variantId === variant.variantId
    );

    if (existing) {
      if (existing.quantity >= variant.stock) {
        this.showToast(`Đã đạt tối đa tồn kho (${variant.stock} sản phẩm) cho ${perfume.name} (${variant.volumeLabel}).`);
        return;
      }
      this.updateQuantity(existing.id, 1);
    } else {
      const rawVariant =
        perfume.rawProduct.variants.find((v) => v.id === variant.variantId) ||
        perfume.rawProduct.variants[0];

      const newItem: PosCartLineItem = {
        id: `pos-${perfume.id}-${variant.variantId}`,
        productId: perfume.id,
        variantId: variant.variantId,
        perfumeName: perfume.name,
        brand: perfume.brand,
        concentration: perfume.concentration,
        volumeMl: variant.volumeMl,
        isDecant: variant.isDecant,
        volumeLabel: variant.volumeLabel,
        sku: variant.sku,
        image: perfume.image,
        unitPrice: variant.price,
        quantity: 1,
        maxStock: variant.stock,
        note: '',
        rawProduct: perfume.rawProduct,
        rawVariant,
      };
      this.cartItems.update((items) => [newItem, ...items]);
    }

    if (this.payMethod() === 'cash') {
      this.setCashQuick('exact');
    }
    this.showToast(`+1 ${perfume.name} (${variant.volumeLabel})`);
  }

  updateQuantity(itemId: string, delta: number): void {
    this.checkoutError.set(null);
    this.cartItems.update((items) =>
      items
        .map((it) => {
          if (it.id !== itemId) return it;
          const next = it.quantity + delta;
          if (next > it.maxStock) {
            this.showToast(`Tồn kho chỉ còn ${it.maxStock} sản phẩm.`);
            return it;
          }
          return next > 0 ? { ...it, quantity: next } : null;
        })
        .filter((it): it is PosCartLineItem => it !== null)
    );
    if (this.payMethod() === 'cash') {
      this.setCashQuick('exact');
    }
  }

  removeItem(itemId: string): void {
    this.cartItems.update((items) => items.filter((it) => it.id !== itemId));
    if (this.editingNoteItemId() === itemId) {
      this.editingNoteItemId.set(null);
    }
    if (this.payMethod() === 'cash') {
      this.setCashQuick('exact');
    }
  }

  toggleItemNoteEditor(item: PosCartLineItem): void {
    if (this.editingNoteItemId() === item.id) {
      this.editingNoteItemId.set(null);
      return;
    }
    this.editingNoteItemId.set(item.id);
    this.draftNoteText.set(item.note || '');
  }

  saveItemNote(itemId: string): void {
    const clean = this.draftNoteText().trim();
    this.cartItems.update((items) =>
      items.map((it) => (it.id === itemId ? { ...it, note: clean } : it))
    );
    this.editingNoteItemId.set(null);
  }

  applyQuickNotePreset(itemId: string, preset: string): void {
    const current = this.draftNoteText().trim();
    const next = current ? `${current}, ${preset}` : preset;
    this.draftNoteText.set(next);
    this.saveItemNote(itemId);
  }

  cancelCurrentOrder(): void {
    if (this.cartItems().length === 0 && this.selectedCustomer().isGuest && !this.appliedVoucher()) {
      return;
    }
    this.cartItems.set([]);
    this.removeVoucher();
    this.resetGuestCustomer(false);
    this.setCashQuick(0);
    this.checkoutError.set(null);
    this.editingNoteItemId.set(null);
    this.showToast('Đã hủy đơn hàng hiện tại.');
  }

  // --- CUSTOMER SEARCH & QUICK ADD ('+') ---
  searchCustomers(): void {
    const q = this.customerSearchQuery().trim();
    if (!q) {
      this.customerSearchResults.set([]);
      this.showCustomerDropdown.set(false);
      return;
    }

    this.isSearchingCustomer.set(true);
    this.showCustomerDropdown.set(true);
    this.authService
      .getUsers({ search: q, role: 'CUSTOMER', limit: 6 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isSearchingCustomer.set(false);
        this.customerSearchResults.set(res.items || []);
      });
  }

  selectCustomer(user: UserProfile): void {
    this.selectedCustomer.set({
      userId: user.id,
      name: user.name,
      phone: user.phone || '',
      email: user.email || '',
      isGuest: false,
    });
    this.customerSearchQuery.set('');
    this.customerSearchResults.set([]);
    this.showCustomerDropdown.set(false);
    this.showToast(`Đã gắn khách hàng: ${user.name}`);
  }

  resetGuestCustomer(notify = true): void {
    this.selectedCustomer.set({ ...DEFAULT_GUEST_CUSTOMER });
    this.customerSearchQuery.set('');
    this.customerSearchResults.set([]);
    this.showCustomerDropdown.set(false);
    if (notify) {
      this.showToast('Đã chuyển về Khách lẻ tại quầy.');
    }
  }

  openAddCustomerModal(): void {
    this.addCustomerError.set(null);
    this.newCustomerForm.reset({ name: '', phone: '', email: '' });
    this.showCustomerDropdown.set(false);
    this.isAddCustomerModalOpen.set(true);
  }

  closeAddCustomerModal(): void {
    if (this.isCreatingCustomer()) return;
    this.isAddCustomerModalOpen.set(false);
    this.addCustomerError.set(null);
  }

  /** Tạo nhanh tài khoản CUSTOMER vào MongoDB mà không ghi đè phiên đăng nhập của thu ngân */
  submitNewCustomer(): void {
    this.addCustomerError.set(null);
    if (this.newCustomerForm.invalid) {
      this.newCustomerForm.markAllAsTouched();
      this.addCustomerError.set('Vui lòng nhập Họ tên (≥ 2 ký tự) và Số điện thoại hợp lệ (9–15 số).');
      return;
    }

    const { name, phone, email } = this.newCustomerForm.getRawValue();
    const cleanPhone = phone.replace(/\D/g, '');
    const resolvedEmail = email.trim() || `pos.${cleanPhone}@authentic.vn`;

    this.isCreatingCustomer.set(true);
    this.http
      .post<ApiResponse<{ user: UserProfile; token: string }>>(
        `${environment.apiUrl}/auth/register`,
        {
          name: name.trim(),
          phone: phone.trim(),
          email: resolvedEmail,
          password: `Pos@${cleanPhone.slice(-6) || '202601'}`,
          agreedToTerms: true,
        }
      )
      .pipe(
        take(1),
        catchError((err) =>
          of({
            success: false,
            error: err?.error?.error || 'Không thể tạo khách hàng mới (Email hoặc SĐT có thể đã tồn tại).',
            data: undefined,
          })
        )
      )
      .subscribe((res) => {
        this.isCreatingCustomer.set(false);
        if (res.success && res.data?.user) {
          const u = res.data.user;
          this.selectedCustomer.set({
            userId: u.id,
            name: u.name,
            phone: u.phone || phone.trim(),
            email: u.email || resolvedEmail,
            isGuest: false,
          });
          this.isAddCustomerModalOpen.set(false);
          this.showToast(`Đã tạo khách hàng "${u.name}" và gắn vào đơn.`);
        } else {
          this.addCustomerError.set(
            (res as { error?: string }).error || 'Không thể tạo khách hàng mới lúc này.'
          );
        }
      });
  }

  // --- REAL VOUCHER VALIDATION (ERD 3.2: PERCENT | FIXED) ---
  applyVoucherCode(): void {
    const code = this.voucherInput().trim().toUpperCase();
    this.voucherError.set(null);
    if (!code) return;

    this.isCheckingVoucher.set(true);
    this.apiService
      .fetchVouchers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((vouchers) => {
        this.isCheckingVoucher.set(false);
        const match = vouchers.find((v) => v.code.trim().toUpperCase() === code);
        if (!match) {
          this.appliedVoucher.set(null);
          this.voucherError.set(`Không tìm thấy mã "${code}".`);
          return;
        }
        if (match.isActive === false) {
          this.appliedVoucher.set(null);
          this.voucherError.set(`Mã "${code}" hiện đang tạm ngưng.`);
          return;
        }
        const now = Date.now();
        if (match.startDate && new Date(match.startDate).getTime() > now) {
          this.appliedVoucher.set(null);
          this.voucherError.set(`Mã "${code}" chưa đến thời gian áp dụng.`);
          return;
        }
        const expiry = match.expiryDate || match.endDate;
        if (expiry && new Date(expiry).getTime() < now) {
          this.appliedVoucher.set(null);
          this.voucherError.set(`Mã "${code}" đã hết hạn sử dụng.`);
          return;
        }
        if (
          typeof match.usageLimit === 'number' &&
          match.usageLimit > 0 &&
          (match.usedCount ?? 0) >= match.usageLimit
        ) {
          this.appliedVoucher.set(null);
          this.voucherError.set(`Mã "${code}" đã hết lượt sử dụng.`);
          return;
        }

        const sub = this.subtotal();
        if (match.minOrderValue && sub < match.minOrderValue) {
          this.appliedVoucher.set(null);
          this.voucherError.set(
            `Đơn tối thiểu ${match.minOrderValue.toLocaleString('vi-VN')}₫ để áp mã này.`
          );
          return;
        }

        const isPercent = isPercentVoucher(match.discountType);
        const rawDiscount = isPercent
          ? Math.round((sub * match.discountValue) / 100)
          : match.discountValue;
        const capped =
          isPercent && match.maxDiscount && match.maxDiscount > 0
            ? Math.min(rawDiscount, match.maxDiscount)
            : rawDiscount;
        const discountAmount = Math.min(sub, Math.max(0, capped));

        this.appliedVoucher.set({
          id: match.id,
          code: match.code,
          description: isPercent
            ? `Giảm ${match.discountValue}%${match.maxDiscount ? ` (tối đa ${match.maxDiscount.toLocaleString('vi-VN')}₫)` : ''}`
            : `Giảm ${match.discountValue.toLocaleString('vi-VN')}₫`,
          discountAmount,
        });
        this.voucherInput.set('');
        if (this.payMethod() === 'cash') {
          this.setCashQuick('exact');
        }
        this.showToast(`Đã áp mã ${match.code} (-${discountAmount.toLocaleString('vi-VN')}₫).`);
      });
  }

  removeVoucher(): void {
    this.appliedVoucher.set(null);
    this.voucherInput.set('');
    this.voucherError.set(null);
    if (this.payMethod() === 'cash') {
      this.setCashQuick('exact');
    }
  }

  // --- PAYMENT CONTROLS ---
  setPaymentMethod(method: PosPaymentToggle): void {
    this.payMethod.set(method);
    if (method === 'cash') {
      this.setCashQuick('exact');
    }
  }

  onCashInputChange(val: string): void {
    const rawNum = parseInt(val.replace(/[^0-9]/g, ''), 10) || 0;
    this.cashGiven.set(rawNum);
    this.cashGivenInputString.set(rawNum.toLocaleString('vi-VN'));
  }

  setCashQuick(amount: number | 'exact'): void {
    const target = amount === 'exact' ? this.grandTotal() : amount;
    this.cashGiven.set(target);
    this.cashGivenInputString.set(target.toLocaleString('vi-VN'));
  }

  // --- REAL MONGODB CHECKOUT + IN-PLACE K80 THERMAL RECEIPT MODAL ---
  completeCheckout(): void {
    if (this.isSubmitting()) return;
    if (this.cartItems().length === 0) {
      this.showToast('Vui lòng thêm sản phẩm vào đơn trước khi thanh toán.');
      return;
    }

    const total = this.grandTotal();
    if (this.payMethod() === 'cash' && this.cashGiven() < total) {
      this.checkoutError.set('Tiền khách đưa chưa đủ tổng thanh toán.');
      this.showToast('Tiền khách đưa chưa đủ tổng thanh toán!');
      return;
    }

    const currentUser = this.currentUser();
    const customer = this.selectedCustomer();
    const paymentCodeMap: Record<PosPaymentToggle, 'CASH' | 'VIETQR' | 'CARD'> = {
      cash: 'CASH',
      qr: 'VIETQR',
      card: 'CARD',
    };
    const paymentLabelMap: Record<PosPaymentToggle, string> = {
      cash: 'Tiền mặt',
      qr: 'Chuyển khoản VietQR',
      card: 'Thẻ POS',
    };

    const paymentCode = paymentCodeMap[this.payMethod()];
    const matchedPm = this.apiService
      .paymentMethods()
      .find((m) => m.code.toUpperCase() === paymentCode);

    const itemsSnapshot = [...this.cartItems()];
    const itemNotesList = itemsSnapshot
      .filter((it) => it.note.trim().length > 0)
      .map((it) => `${it.perfumeName} (${it.volumeLabel}): ${it.note.trim()}`);

    const combinedNote = [
      `Bán tại quầy POS (${paymentLabelMap[this.payMethod()]})`,
      ...itemNotesList,
    ].join(' | ');

    const orderItems: DecantOrderItem[] = itemsSnapshot.map((it) => ({
      itemId: it.id,
      productId: it.productId,
      volumeId: it.variantId,
      productName: it.perfumeName,
      brand: it.brand,
      concentration: it.concentration,
      volumeMl: it.volumeMl,
      isDecant: it.isDecant,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      priceAtPurchase: it.unitPrice,
      totalPrice: it.unitPrice * it.quantity,
      image: it.image,
      sourceBatchCode: it.sku,
      volumeToExtractPerUnitMl: it.isDecant ? it.volumeMl : 0,
      totalVolumeToExtractMl: it.isDecant ? it.volumeMl * it.quantity : 0,
      requiredVialType: it.isDecant ? `Borosilicate ${it.volumeMl}ml` : 'Fullbox Seal',
      isExtracted: true,
      technicianName: this.cashierName(),
    }));

    const dto: CreateOrderDto = {
      orderChannel: 'POS',
      userId: customer.userId || currentUser?.id || 'USR-CASHIER-01',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
      paymentMethod: paymentCode,
      paymentMethodId: matchedPm?.id,
      cashierName: this.cashierName(),
      customer: {
        name: customer.name,
        phone: customer.phone || '0900000000',
        email: customer.email || undefined,
        customerNote: combinedNote,
      },
      items: orderItems,
      subtotal: this.subtotal(),
      discountAmount: this.voucherDiscountAmount(),
      voucherId: this.appliedVoucher()?.id,
      voucherCode: this.appliedVoucher()?.code,
      shippingFee: 0,
      finalTotal: total,
    };

    const cashGivenSnapshot = this.payMethod() === 'cash' ? this.cashGiven() : total;
    const subtotalSnapshot = this.subtotal();
    const discountSnapshot = this.voucherDiscountAmount();
    const voucherCodeSnapshot = this.appliedVoucher()?.code;

    this.isSubmitting.set(true);
    this.checkoutError.set(null);

    this.apiService
      .submitPosOrderApi(dto)
      .pipe(take(1))
      .subscribe((res) => {
        this.isSubmitting.set(false);
        if (!res.success || !res.data) {
          const msg = res.error || 'Không thể lưu hóa đơn POS. Giỏ hàng vẫn được giữ nguyên.';
          this.checkoutError.set(msg);
          this.showToast(msg);
          return;
        }

        const savedOrder = res.data;
        const cfg = this.storeConfig();

        this.k80Receipt.set({
          orderCode: savedOrder.orderCode || savedOrder.id,
          createdAtText: new Date(savedOrder.createdAt || Date.now()).toLocaleString('vi-VN'),
          storeName: cfg.brandName || 'AUTHENTIC Haute Parfumerie',
          storeAddress: cfg.hcmAddress || '68 Đồng Khởi, P. Bến Nghé, TP. Hồ Chí Minh',
          storeHotline: cfg.hotline || '1900 8899',
          cashierName: this.cashierName(),
          customerName: customer.name,
          customerPhone: customer.phone,
          paymentMethodLabel: paymentLabelMap[this.payMethod()],
          paymentCode,
          items: itemsSnapshot.map((it) => ({
            name: it.perfumeName,
            volumeLabel: it.volumeLabel,
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            totalPrice: it.unitPrice * it.quantity,
            note: it.note || undefined,
          })),
          subtotal: subtotalSnapshot,
          voucherCode: voucherCodeSnapshot,
          discountAmount: discountSnapshot,
          grandTotal: savedOrder.finalTotal ?? total,
          cashGiven: cashGivenSnapshot,
          changeDue: Math.max(0, cashGivenSnapshot - (savedOrder.finalTotal ?? total)),
        });

        this.isK80ModalOpen.set(true);
        this.cartItems.set([]);
        this.removeVoucher();
        this.resetGuestCustomer(false);
        this.setCashQuick(0);
        this.reloadProducts(false);
        this.showToast(`Đã lưu hóa đơn ${savedOrder.orderCode || savedOrder.id} & trừ tồn kho!`);
      });
  }

  printK80Receipt(): void {
    this.printService.printReceipt();
  }

  /** Liên kết nút trạng thái máy in trên Header trực tiếp tới hộp thoại in của máy */
  triggerHeaderPrint(): void {
    this.printService.printReceipt();
  }

  closeK80AndStartNewOrder(): void {
    this.isK80ModalOpen.set(false);
    this.k80Receipt.set(null);
    this.focusSearchForScan(false);
  }

  // --- BARCODE SCANNING & KEYBOARD SHORTCUTS ---
  handleBarcodeScan(code: string): void {
    const clean = code.trim().toLowerCase();
    if (!clean) return;

    for (const perfume of this.perfumes()) {
      const matchedVariant = perfume.variants.find((v) => v.sku.toLowerCase() === clean);
      if (matchedVariant) {
        this.quickAddToCart(perfume, matchedVariant);
        this.searchKeyword.set('');
        return;
      }
    }
    this.showToast(`Không tìm thấy biến thể khớp mã SKU "${code}".`);
  }

  focusSearchForScan(notify = true): void {
    const el = this.searchInputRef();
    if (el) {
      el.nativeElement.focus();
      el.nativeElement.select();
    }
    if (notify) {
      this.showToast('Sẵn sàng nhận súng quét Barcode HID hoặc gõ mã SKU.');
    }
  }

  openShortcutsModal(): void {
    this.isShortcutsModalOpen.set(true);
  }

  closeAllModals(): void {
    this.closeVariantPicker();
    this.isShortcutsModalOpen.set(false);
    this.closeAddCustomerModal();
    if (this.isK80ModalOpen()) {
      this.closeK80AndStartNewOrder();
    }
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/admin/login']);
  }

  onDocumentClick(event: MouseEvent): void {
    if (!this.showCustomerDropdown()) return;
    const target = event.target as HTMLElement | null;
    if (!target?.closest('.pos-customer__search-wrap')) {
      this.showCustomerDropdown.set(false);
    }
  }

  handleGlobalKeydown(e: KeyboardEvent): void {
    if (e.key === 'F2') {
      e.preventDefault();
      this.focusSearchForScan(false);
    } else if (e.key === 'F9') {
      e.preventDefault();
      if (!this.isK80ModalOpen() && !this.isAddCustomerModalOpen() && !this.selectedPerfumeForVariant()) {
        this.completeCheckout();
      }
    } else if (e.key === 'Escape') {
      if (
        this.selectedPerfumeForVariant() ||
        this.isK80ModalOpen() ||
        this.isAddCustomerModalOpen() ||
        this.isShortcutsModalOpen()
      ) {
        e.preventDefault();
        this.closeAllModals();
      } else if (this.showCustomerDropdown()) {
        this.showCustomerDropdown.set(false);
      }
    } else if (e.key === 'Enter' && this.isK80ModalOpen()) {
      e.preventDefault();
      this.printK80Receipt();
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    if (this.toastTimerId) clearTimeout(this.toastTimerId);
    this.toastTimerId = setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3200);
  }
}
