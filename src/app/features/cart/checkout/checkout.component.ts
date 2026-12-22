// [FLOW-03] Giỏ hàng & Thanh toán (CORE) — Trang Thanh toán (/checkout): địa chỉ, VietQR/COD, đặt đơn & xác nhận
/**
 * @file checkout.component.ts
 * @description Trình điều khiển trang Giao Hàng & Thanh Toán Cao Cấp (Haute Parfumerie Checkout Step 2)
 * Quản lý các luồng: Thông tin địa chỉ khách hàng VIP, 2 phương thức vận chuyển chuyên dụng,
 * 5 cổng thanh toán bảo mật, tóm tắt giỏ hàng sticky và tạo đơn hàng thực tế vào hệ thống Lab San Chiết.
 */

import { Component, ChangeDetectionStrategy, inject, signal, computed, OnInit, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { take, catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { CartService } from '../../../core/services/cart.service';
import { ApiService } from '../../../core/services/api.service';
import { StoreConfigService } from '../../../core/services/store-config.service';
import { AuthService, UserProfile } from '../../../core/services/auth.service';
import { StorageService } from '../../../core/services/storage.service';
import { LocationService } from '../../../core/services/location.service';
import { UserAddressItem } from '../../profile/models/profile.model';
import { ServerShippingAddressDto } from '../../../core/models/user.model';
import { PaymentMethod } from '../../../core/models/payment-method.model';
import { DecantOrderItem, Order, VatInvoiceInfo, GiftBoxType, CalligraphyStyle, GiftPackagingSelection, normalizeOrderStatus } from '../../../core/models/order.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import {
  CARD_OCCASION_PRESETS,
  type CardOccasionPreset,
  type CheckoutProductGroup,
  type CheckoutWardOption,
} from './models/checkout.model';
import { CartItem } from '../../../core/models/cart.model';
import { CheckoutQrModalComponent } from './components/checkout-qr-modal/checkout-qr-modal.component';
import {
  SearchableSelectComponent,
  type SearchableSelectOption,
} from '../../../shared/components/searchable-select/searchable-select.component';

export { CARD_OCCASION_PRESETS };
export type { CardOccasionPreset };

@Component({
  selector: 'app-checkout',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, CheckoutQrModalComponent, SearchableSelectComponent],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutComponent implements OnInit, OnDestroy {
  private readonly cartService = inject(CartService);
  private readonly apiService = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly storeConfigService = inject(StoreConfigService);
  private readonly storage = inject(StorageService);
  private readonly locationService = inject(LocationService);
  private readonly http = inject(HttpClient);

  // --- THÔNG TIN HỘI VIÊN AUTHENTIC PRIVÉ (ERD BẢNG 3.3) ---
  readonly isLoggedIn = computed<boolean>(() => this.authService.isLoggedIn());
  readonly currentUser = computed<UserProfile | null>(() => this.authService.currentUser());

  constructor() {
    // Tự động cập nhật thông tin nhận hàng ngay khi khách đăng nhập thành công
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.populateUserAddress(user);
      }
    });
  }

  ngOnInit(): void {
    // Kiểm tra đăng nhập bắt buộc theo chuẩn ERD Bảng 3.3
    if (!this.authService.isLoggedIn()) {
      this.authService.openLogin();
      this.showToast('Quý khách vui lòng đăng nhập tài khoản để tiến hành thanh toán (ERD Bảng 3.3).');
    }

    // Tự động tải danh mục phương thức thanh toán mới nhất từ API (ERD Bảng 3.1)
    this.apiService.fetchPaymentMethods().subscribe();

    // Tự động nạp thông tin địa chỉ mặc định từ tài khoản người dùng đang đăng nhập
    this.populateUserAddress(this.authService.currentUser());

    // Nếu giỏ hàng đang rỗng và người dùng vừa đặt hàng xong trong phiên này, khôi phục đơn vừa đặt
    if (this.cartItems().length === 0) {
      const lastOrderId = this.storage.getItem<string | null>('authentic_last_placed_order_id', null);
      if (lastOrderId) {
        const found = this.apiService.orders().find((o) => o.id === lastOrderId);
        if (found) {
          this.placedOrder.set(found);
          this.orderCode.set(found.id);
          this.paidAmount.set(found.finalTotal);
          this.isOrderPlaced.set(true);
        }
      }
    }
  }

  // --- DỮ LIỆU TỪ CART SERVICE (CHỈ THANH TOÁN CÁC SẢN PHẨM ĐƯỢC TÍCH CHỌN) ---
  readonly cartItems = this.cartService.selectedItems;
  readonly totalQuantity = this.cartService.selectedQuantityCount;
  readonly subtotal = this.cartService.selectedSubtotal;
  readonly appliedVoucher = this.cartService.appliedVoucher;
  readonly vipDiscountAmount = this.cartService.vipDiscountAmount;
  readonly voucherDiscountAmount = this.cartService.selectedVoucherDiscount;
  readonly totalSavings = this.cartService.selectedTotalSavings;
  readonly selectedComplimentaryVial = this.cartService.selectedComplimentaryVial;
  readonly giftNote = this.cartService.giftNote;

  /**
   * Gom các biến thể cùng 1 sản phẩm vào chung 1 khối trong Tóm Tắt Đơn Hàng
   * (giữ nguyên thứ tự mới nhất → cũ nhất từ CartService).
   */
  readonly groupedItems = computed<CheckoutProductGroup[]>(() => {
    const items = this.cartItems();
    const map = new Map<string, CartItem[]>();
    for (const item of items) {
      const bucket = map.get(item.product.id);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(item.product.id, [item]);
      }
    }

    const groups: CheckoutProductGroup[] = [];
    for (const [productId, groupItems] of map.entries()) {
      const sorted = [...groupItems].sort(
        (a, b) => (a.selectedVariant.volumeMl || 0) - (b.selectedVariant.volumeMl || 0)
      );
      groups.push({
        productId,
        product: sorted[0].product,
        items: sorted,
        totalQuantity: sorted.reduce((sum, it) => sum + it.quantity, 0),
        totalSubtotal: sorted.reduce((sum, it) => sum + it.subtotal, 0),
      });
    }
    return groups;
  });

  /** Nhãn dung tích chuẩn (Chiết 10ml / Chai 100ml, không lặp chữ Fullbox) */
  getVariantDisplayLabel(item: CartItem): string {
    const variant = item.selectedVariant;
    if (!variant) return 'Tiêu chuẩn';
    if (item.product.categoryId === 'CAT-COFFRET') {
      return variant.label || 'Bộ quà tặng';
    }
    const vol = variant.volumeMl;
    const isDecant = variant.isDecant ?? (vol > 0 && vol < 50);
    if (vol > 0) {
      return isDecant ? `Chiết ${vol}ml` : `Chai ${vol}ml`;
    }
    return variant.label || 'Tiêu chuẩn';
  }

  /** Phí giao hỏa tốc 2H động theo StoreConfigService */
  readonly expressShippingFee = computed<number>(() => {
    const sub = this.subtotal();
    const { freeshipThreshold, expressColdShippingRate } = this.storeConfigService.config();
    if (sub <= 0 || sub >= freeshipThreshold) return 0;
    return expressColdShippingRate;
  });

  /** Phí giao tiêu chuẩn động theo StoreConfigService */
  readonly standardShippingFee = computed<number>(() => {
    const sub = this.subtotal();
    const { freeshipThreshold, standardShippingRate } = this.storeConfigService.config();
    if (sub <= 0 || sub >= freeshipThreshold) return 0;
    return standardShippingRate;
  });

  /** Phí vận chuyển thực tế theo phương thức giao hàng đang chọn */
  readonly shippingFee = computed<number>(() => {
    return this.shippingMethod() === 'express_2h'
      ? this.expressShippingFee()
      : this.standardShippingFee();
  });

  /** Tổng tiền thanh toán cuối cùng trên /checkout */
  readonly finalTotal = computed<number>(() => {
    const sub = this.subtotal();
    if (sub <= 0) return 0;
    const discounted = Math.max(0, sub - this.vipDiscountAmount() - this.voucherDiscountAmount());
    return discounted + this.shippingFee();
  });

  // --- DỊCH VỤ GÓI QUÀ BESPOKE (CHỈ GIỮ READ-ONLY CHO STEP 3 VẬN ĐƠN CŨ) ---
  readonly selectedGiftBox = this.cartService.selectedGiftBox;
  readonly hasWaxSeal = this.cartService.hasWaxSeal;
  readonly hasHandwrittenCard = this.cartService.hasHandwrittenCard;
  readonly cardOccasion = this.cartService.cardOccasion;
  readonly cardRecipientName = this.cartService.cardRecipientName;
  readonly cardSenderName = this.cartService.cardSenderName;
  readonly cardCalligraphyStyle = this.cartService.cardCalligraphyStyle;
  readonly giftPackagingFee = this.cartService.selectedGiftPackagingFee;
  readonly occasionPresets = signal<CardOccasionPreset[]>(CARD_OCCASION_PRESETS);

  // --- THÔNG TIN GIAO NHẬN HÀNG (SECTION 1) ---
  readonly fullName = signal<string>('');
  readonly phone = signal<string>('');
  readonly email = signal<string>('');

  // --- BỘ LỌC ĐỊA CHỈ 2 CẤP (TỈNH / THÀNH PHỐ -> PHƯỜNG / XÃ SAU SÁP NHẬP) ---
  readonly provinces = this.locationService.provinces;
  readonly selectedProvince = signal<string>('Thành phố Hồ Chí Minh');
  readonly selectedWard = signal<string>('Phường Bến Nghé');

  readonly provinceOptions = computed<SearchableSelectOption[]>(() =>
    this.provinces().map((p) => ({ value: p.name, label: p.name }))
  );

  readonly wardOptions = computed<SearchableSelectOption[]>(() =>
    this.availableWards().map((w) => ({ value: w.name, label: w.label }))
  );

  /**
   * Danh sách toàn bộ Phường / Xã trực thuộc Tỉnh / Thành phố đang chọn (2 cấp).
   */
  readonly availableWards = computed<CheckoutWardOption[]>(() => {
    const prov = this.provinces().find((p) => p.name === this.selectedProvince());
    if (!prov) return [];

    return prov.wards.map((w) => ({
      code: w.code,
      name: w.name,
      label: w.legacyHint ? `${w.name} (${w.legacyHint})` : w.name,
    }));
  });

  readonly detailedAddress = signal<string>('');
  readonly deliveryNotes = signal<string>('');

  // --- DRAFT SIGNALS CHO POPUP THÊM ĐỊA CHỈ MỚI (Không làm thay đổi Box 1 bên ngoài cho tới khi bấm Lưu) ---
  readonly draftFullName = signal<string>('');
  readonly draftPhone = signal<string>('');
  readonly draftProvince = signal<string>('Thành phố Hồ Chí Minh');
  readonly draftWard = signal<string>('');
  readonly draftDetailedAddress = signal<string>('');

  readonly draftWardOptions = computed<SearchableSelectOption[]>(() => {
    const prov = this.provinces().find((p) => p.name === this.draftProvince());
    if (!prov) return [];
    return prov.wards.map((w) => ({
      value: w.name,
      label: w.legacyHint ? `${w.name} (${w.legacyHint})` : w.name,
    }));
  });

  onDraftProvinceChange(provName: string): void {
    this.draftProvince.set(provName);
    const firstWard = this.draftWardOptions()[0]?.value || '';
    this.draftWard.set(firstWard);
  }

  // --- SỔ ĐỊA CHỈ ĐÃ LƯU (ERD BẢNG 1.2: shipping_address) ---
  readonly savedAddresses = signal<UserAddressItem[]>([]);
  readonly isAddressPickerOpen = signal<boolean>(false);
  readonly isAddingNewAddress = signal<boolean>(false);
  readonly isSavingAddress = signal<boolean>(false);
  readonly saveAsDefaultAddress = signal<boolean>(true);
  readonly selectedSavedAddressId = signal<string | null>(null);

  /** Địa chỉ đang được chọn từ sổ địa chỉ đã lưu */
  readonly selectedSavedAddress = computed<UserAddressItem | null>(() => {
    const list = this.savedAddresses();
    if (list.length === 0) return null;
    const id = this.selectedSavedAddressId();
    return (id ? list.find((a) => a.id === id) : null) ?? list.find((a) => a.isDefault) ?? list[0] ?? null;
  });

  /**
   * Kiểu B:
   * - Đã có địa chỉ lưu trong `shipping_address` -> Hiển thị dạng Text Card gọn gàng.
   * - Tài khoản mới tạo chưa có địa chỉ (hoặc bấm "+ Thêm địa chỉ mới") -> Mở form inline lần đầu.
   */
  readonly shouldShowInlineAddressForm = computed<boolean>(() => {
    return this.savedAddresses().length === 0;
  });

  /** Chuỗi địa chỉ giao hàng đầy đủ để hiển thị trên thẻ Text */
  readonly formattedShippingAddress = computed<string>(() => {
    const saved = this.selectedSavedAddress();
    if (!this.isAddingNewAddress() && saved?.fullAddress) {
      return saved.fullAddress;
    }
    return [this.detailedAddress().trim(), this.selectedWard(), this.selectedProvince()]
      .filter(Boolean)
      .join(', ');
  });

  // --- THÔNG TIN XUẤT HÓA ĐƠN ĐIỆN TỬ VAT (FT-03) ---
  readonly requiresVatInvoice = signal<boolean>(false);
  readonly vatCompanyName = signal<string>('');
  readonly vatTaxCode = signal<string>('');
  readonly vatAddress = signal<string>('');
  readonly vatEmail = signal<string>('');

  /**
   * Kiểm tra định dạng Mã Số Thuế doanh nghiệp hợp lệ (10 chữ số hoặc 13 chữ số)
   * Theo quy chuẩn Tổng Cục Thuế Việt Nam
   */
  readonly isTaxCodeValid = computed<boolean>(() => {
    const code = this.vatTaxCode().trim().replace(/\s+/g, '');
    if (!code) return false;
    return /^\d{10}$/.test(code) || /^\d{13}$/.test(code) || /^\d{10}-\d{3}$/.test(code);
  });

  /**
   * Kiểm tra toàn bộ form VAT đã hợp lệ chưa
   */
  readonly isVatFormValid = computed<boolean>(() => {
    if (!this.requiresVatInvoice()) return true;
    return (
      this.vatCompanyName().trim().length >= 3 &&
      this.isTaxCodeValid() &&
      this.vatAddress().trim().length >= 5 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.vatEmail().trim())
    );
  });

  // --- PHƯƠNG THỨC GIAO HÀNG (SECTION 2) ---
  readonly shippingMethod = signal<'express_2h' | 'standard'>('express_2h');

  // --- PHƯƠNG THỨC THANH TOÁN ĐỘNG (BẢNG 3.1 ERD: payment_methods — chỉ hiển thị phương thức Online, ẩn CASH POS) ---
  readonly paymentMethods = this.apiService.paymentMethods;
  readonly onlinePaymentMethods = computed<PaymentMethod[]>(() =>
    this.paymentMethods().filter(
      (m) =>
        m.isActive !== false &&
        !['CASH', 'CARD', 'CREDIT_CARD'].includes(m.code.toUpperCase()) &&
        !m.name.toLowerCase().includes('thẻ quốc tế')
    )
  );
  readonly selectedPaymentCode = signal<string>('VIETQR');

  readonly selectedPaymentMethod = computed<PaymentMethod | undefined>(() => {
    const list = this.onlinePaymentMethods();
    return list.find((m) => m.code === this.selectedPaymentCode()) || list[0];
  });

  readonly isPaymentPaid = computed<boolean>(() => {
    return this.placedOrder()?.paymentStatus === 'PAID';
  });

  readonly selectedPayment = computed<'vietqr' | 'cod'>(() => {
    return this.selectedPaymentCode() === 'COD' ? 'cod' : 'vietqr';
  });

  // --- TRẠNG THÁI HOÀN TẤT ĐƠN HÀNG & POPUP VIETQR MODAL ---
  readonly isPlacingOrder = signal<boolean>(false);
  readonly orderSubmitError = signal<string | null>(null);
  readonly isOrderPlaced = signal<boolean>(false);
  readonly showQrModal = signal<boolean>(false);
  readonly isVerifyingPayment = signal<boolean>(false);
  readonly countdownSeconds = signal<number>(900); // 15:00
  private countdownTimer: ReturnType<typeof setInterval> | null = null;

  readonly formattedCountdown = computed<string>(() => {
    const totalSec = this.countdownSeconds();
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  });

  readonly orderCode = signal<string>('');
  readonly paidAmount = signal<number>(0);
  readonly placedOrder = signal<Order | null>(null);
  readonly toastMessage = signal<string | null>(null);
  readonly isWaybillExpanded = signal<boolean>(false);
  readonly printDate = signal<string>(
    new Date().toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  );

  /**
   * Bật / tắt mở rộng Thẻ Vận Đơn (4 khối giao nhận + 2 thanh ghi chú & thanh toán)
   */
  toggleWaybill(): void {
    this.isWaybillExpanded.update((v) => !v);
  }

  // --- THÔNG TIN TÀI KHOẢN NGÂN HÀNG VIETQR (ĐỒNG BỘ TỪ /admin/settings) ---
  readonly bankDetails = computed(() => {
    const cfg = this.storeConfigService.config();
    const bank = this.storeConfigService.activeBank();
    return {
      bankBin: cfg.bankBin,
      bankName: cfg.bankName || bank.shortName,
      accountNumber: cfg.bankAccountNumber,
      accountHolder: cfg.bankAccountHolder,
      branch: cfg.bankBranch || bank.fullName,
    };
  });

  /**
   * Sao chép thông tin chuyển khoản 1-chạm vào clipboard
   */
  copyTransferInfo(text: string, label: string): void {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          this.showToast(`Đã sao chép ${label}: ${text}`);
        })
        .catch(() => {
          this.fallbackCopy(text, label);
        });
    } else {
      this.fallbackCopy(text, label);
    }
  }

  private fallbackCopy(text: string, label: string): void {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.showToast(`Đã sao chép ${label}: ${text}`);
    } catch {
      this.showToast(`${label}: ${text}`);
    }
  }

  /**
   * Tạo URL ảnh VietQR động chuẩn NAPAS247 tích hợp mã đơn hàng và số tiền từ StoreConfigService
   */
  readonly vietQrUrl = computed<string>(() => {
    const code = this.orderCode();
    const amount = this.paidAmount();
    return this.storeConfigService.buildVietQrUrl({
      amount,
      addInfo: code,
      template: 'compact2',
    });
  });

  /**
   * Chọn phương thức giao hàng
   */
  setShippingMethod(method: 'express_2h' | 'standard'): void {
    this.shippingMethod.set(method);
    this.showToast(
      method === 'express_2h'
        ? 'Đã chọn Giao Hỏa Tốc 2H bằng thùng giữ lạnh 20°C - 22°C'
        : 'Đã chọn Giao Nhanh Tiêu Chuẩn Toàn Quốc niêm phong sáp đỏ'
    );
  }

  /**
   * Chọn phương thức thanh toán
   */
  setPayment(method: 'vietqr' | 'cod' | string): void {
    const code = method.toUpperCase();
    this.selectedPaymentCode.set(code);
    const found = this.paymentMethods().find((m) => m.code === code);
    if (found) {
      this.showToast(`Đã chọn phương thức: ${found.name}`);
    }
  }

  /**
   * Chọn phương thức thanh toán theo mã Code động (ERD Bảng 3.1)
   */
  setPaymentByCode(code: string): void {
    this.selectedPaymentCode.set(code);
    const found = this.paymentMethods().find((m) => m.code === code);
    if (found) {
      this.showToast(`Đã chọn phương thức: ${found.name}`);
    }
  }

  /**
   * Khi đổi Tỉnh / Thành phố: Tự động chọn Phường / Xã đầu tiên của tỉnh đó
   */
  onProvinceChange(provinceName: string): void {
    this.selectedProvince.set(provinceName);
    const wards = this.availableWards();
    if (wards.length > 0) {
      this.selectedWard.set(wards[0].name);
    } else {
      this.selectedWard.set('');
    }
  }

  /**
   * Khi đổi Phường / Xã
   */
  onWardChange(wardName: string): void {
    this.selectedWard.set(wardName);
  }

  /**
   * Tự động nạp thông tin địa chỉ từ tài khoản Profile hoặc Sổ địa chỉ (tách biệt chặt theo userId)
   */
  private populateUserAddress(user: UserProfile | null): boolean {
    // Reset trạng thái địa chỉ cũ trước khi nạp tài khoản mới (chống rò rỉ dữ liệu giữa 2 tài khoản)
    this.selectedSavedAddressId.set(null);
    this.isAddressPickerOpen.set(false);
    this.isAddingNewAddress.set(false);
    this.detailedAddress.set('');
    this.deliveryNotes.set('');

    if (!user) {
      this.savedAddresses.set([]);
      this.fullName.set('');
      this.phone.set('');
      this.email.set('');
      return false;
    }

    // 1. Kiểm tra Sổ địa chỉ cá nhân của tài khoản trong StorageService
    const key = `authentic_user_addresses_${user.id}`;
    const savedAddresses = this.storage
      .getItem<UserAddressItem[]>(key, [])
      .filter((a) => !a.isSalonPickup);
    this.savedAddresses.set(savedAddresses);

    // Đồng bộ danh sách địa chỉ mới nhất từ MongoDB (Bảng 1.2 ERD: shipping_address)
    this.http
      .get<{ success: boolean; data: ServerShippingAddressDto[] }>(
        `${environment.apiUrl}/shipping-addresses`
      )
      .pipe(take(1), catchError(() => of(null)))
      .subscribe((res) => {
        if (res && res.success && Array.isArray(res.data)) {
          const mapped: UserAddressItem[] = res.data
            .map<UserAddressItem>((d) => ({
              id: d.id,
              recipientName: d.receiverName || d.recipientName || '',
              phone: d.receiverPhone || d.phone || '',
              province: d.province || '',
              ward: d.ward || '',
              streetAddress: d.streetAddress || '',
              fullAddress: d.receiverAddress || d.fullAddress || '',
              addressType: (d.addressType as UserAddressItem['addressType']) || 'home',
              isDefault: d.isDefault ?? false,
            }))
            .filter((a) => !a.isSalonPickup);
          this.storage.setItem(key, mapped);
          this.savedAddresses.set(mapped);

          if (mapped.length > 0 && !this.isAddingNewAddress()) {
            const defaultServerAddr = mapped.find((a) => a.isDefault) || mapped[0];
            if (defaultServerAddr) {
              this.applySavedAddressItem(defaultServerAddr, user, false);
            }
          }
        }
      });

    // Ưu tiên địa chỉ mặc định, hoặc địa chỉ đầu tiên
    const defaultAddr = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];

    if (defaultAddr) {
      this.applySavedAddressItem(defaultAddr, user, false);
      return true;
    }

    // 2. Tài khoản mới tạo chưa có địa chỉ trong `shipping_address`:
    // Điền sẵn Họ tên & SĐT từ tài khoản, tự mở form inline lần đầu (Kiểu B)
    this.fullName.set(user.name || '');
    this.phone.set(user.phone || '');
    this.email.set(user.email || '');
    if (user.city) this.selectedProvince.set(user.city);
    return true;
  }

  /**
   * Mở / đóng danh sách chọn Sổ địa chỉ đã lưu (ERD Bảng 1.2 `shipping_address`)
   */
  useSavedAddress(): void {
    const user = this.authService.currentUser();
    if (!user) {
      this.authService.openLogin();
      this.showToast('Quý khách vui lòng đăng nhập để sử dụng Sổ địa chỉ đã lưu!');
      return;
    }

    this.isAddingNewAddress.set(false);
    this.isAddressPickerOpen.update((v) => !v);
  }

  /**
   * Mở form thêm địa chỉ mới ngay bên trong Popup Modal (chỉ cập nhật draft, không đổi Box 1 bên ngoài)
   */
  openNewAddressForm(): void {
    const user = this.authService.currentUser();
    this.isAddressPickerOpen.set(true);
    this.isAddingNewAddress.set(true);
    this.saveAsDefaultAddress.set(this.savedAddresses().length === 0);
    this.draftFullName.set(user?.name || '');
    this.draftPhone.set(user?.phone || '');
    const defaultProv = this.selectedProvince() || 'Thành phố Hồ Chí Minh';
    this.draftProvince.set(defaultProv);
    const firstWard = this.draftWardOptions()[0]?.value || '';
    this.draftWard.set(firstWard);
    this.draftDetailedAddress.set('');
  }

  /**
   * Quay lại danh sách địa chỉ đã lưu ngay trong Popup Modal
   */
  cancelNewAddressForm(): void {
    const current = this.selectedSavedAddress();
    this.isAddingNewAddress.set(false);
    if (current) {
      this.applySavedAddressItem(current, this.authService.currentUser(), false);
      this.isAddressPickerOpen.set(true);
    }
  }

  /**
   * Đóng Popup Modal chọn / thêm địa chỉ
   */
  closeAddressModal(): void {
    if (this.isAddingNewAddress()) {
      const current = this.selectedSavedAddress();
      this.isAddingNewAddress.set(false);
      if (current) {
        this.applySavedAddressItem(current, this.authService.currentUser(), false);
      }
    }
    this.isAddressPickerOpen.set(false);
  }

  /**
   * Lưu địa chỉ mới vào MongoDB (`POST /api/v1/shipping-addresses`) và thu gọn Box 1 về dạng Text Card
   */
  saveAddressToBook(notify = true): void {
    const user = this.authService.currentUser();
    if (!user?.id) {
      this.authService.openLogin();
      return;
    }

    const fromModal = this.isAddingNewAddress();
    const receiverName = (fromModal ? this.draftFullName() : this.fullName()).trim();
    const receiverPhone = (fromModal ? this.draftPhone() : this.phone()).trim();
    const provinceVal = fromModal ? this.draftProvince() : this.selectedProvince();
    const wardVal = fromModal ? this.draftWard() : this.selectedWard();
    const street = (fromModal ? this.draftDetailedAddress() : this.detailedAddress()).trim();

    if (!receiverName || !receiverPhone || !street) {
      this.showToast('Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Địa chỉ chi tiết (*)!');
      return;
    }

    const fullAddr = [street, wardVal, provinceVal]
      .filter(Boolean)
      .join(', ');
    const shouldBeDefault = this.savedAddresses().length === 0 || this.saveAsDefaultAddress();

    this.isSavingAddress.set(true);
    this.http
      .post<{ success: boolean; data: ServerShippingAddressDto }>(
        `${environment.apiUrl}/shipping-addresses`,
        {
          receiverName,
          receiverPhone,
          receiverAddress: fullAddr,
          province: provinceVal,
          ward: wardVal,
          streetAddress: street,
          addressType: 'home',
          isDefault: shouldBeDefault,
        }
      )
      .pipe(take(1), catchError(() => of(null)))
      .subscribe((res) => {
        this.isSavingAddress.set(false);
        if (res?.success && res.data?.id) {
          const created: UserAddressItem = {
            id: res.data.id,
            recipientName: res.data.receiverName || receiverName,
            phone: res.data.receiverPhone || receiverPhone,
            province: res.data.province || provinceVal,
            ward: res.data.ward || wardVal,
            streetAddress: res.data.streetAddress || street,
            fullAddress: res.data.receiverAddress || fullAddr,
            addressType: (res.data.addressType as UserAddressItem['addressType']) || 'home',
            isDefault: res.data.isDefault ?? shouldBeDefault,
          };

          this.savedAddresses.update((list) => {
            const base = created.isDefault ? list.map((a) => ({ ...a, isDefault: false })) : [...list];
            return [created, ...base.filter((a) => a.id !== created.id)];
          });
          this.storage.setItem(`authentic_user_addresses_${user.id}`, this.savedAddresses());
          this.applySavedAddressItem(created, user, false);
          this.isAddingNewAddress.set(false);
          if (notify) {
            this.showToast('Đã lưu địa chỉ vào Sổ địa chỉ cá nhân!');
          }
        } else if (notify) {
          this.showToast('Không thể lưu địa chỉ lên máy chủ. Vui lòng thử lại.');
        }
      });
  }

  /**
   * Áp dụng một địa chỉ bất kỳ từ Sổ địa chỉ (`shipping_address`) vào thẻ Text giao hàng
   */
  applySavedAddressItem(addr: UserAddressItem, userOverride?: UserProfile | null, notify = true): void {
    const user = userOverride ?? this.authService.currentUser();
    this.selectedSavedAddressId.set(addr.id);
    this.fullName.set(addr.recipientName || user?.name || '');
    this.phone.set((addr.phone || user?.phone || '').replace(/\*/g, '9'));
    if (user?.email) this.email.set(user.email);
    if (addr.province) {
      this.selectedProvince.set(addr.province);
    }
    if (addr.ward) {
      this.selectedWard.set(addr.ward);
    }
    this.detailedAddress.set(addr.streetAddress || addr.fullAddress || '');
    if (addr.handlingInstructions) {
      this.deliveryNotes.set(addr.handlingInstructions);
    }
    this.isAddressPickerOpen.set(false);
    this.isAddingNewAddress.set(false);
    if (notify) {
      this.showToast(`Đã chọn địa chỉ nhận hàng: ${addr.recipientName || user?.name || ''}`);
    }
  }

  /**
   * Bật/Tắt tùy chọn xuất Hóa Đơn Điện Tử VAT
   */
  toggleVatInvoice(): void {
    const nextState = !this.requiresVatInvoice();
    this.requiresVatInvoice.set(nextState);
    if (nextState && !this.vatEmail()) {
      this.vatEmail.set(this.email());
    }
  }

  /**
   * Điền nhanh thông tin doanh nghiệp mẫu để kiểm thử tính năng xuất hóa đơn VAT
   */
  fillSampleVatData(): void {
    this.requiresVatInvoice.set(true);
    this.vatCompanyName.set('CÔNG TY CỔ PHẦN HAUTE LUXURY VIỆT NAM');
    this.vatTaxCode.set('0316889988');
    this.vatAddress.set('Tầng 18 Landmark 81, 720A Điện Biên Phủ, Phường 22, Bình Thạnh, TP. Hồ Chí Minh');
    this.vatEmail.set(this.email() || 'ke-toan@hauteluxury.vn');
    this.showToast('Đã điền thông tin doanh nghiệp mẫu thành công!');
  }

  /**
   * Chọn loại hộp quà tặng (standard_velvet hoặc bespoke_lacquer)
   */
  selectGiftBox(box: GiftBoxType): void {
    this.cartService.setGiftBox(box);
    this.showToast(
      box === 'bespoke_lacquer'
        ? 'Đã chọn Hộp Sơn Mài Thủ Công Khắc Laser & Dát Kim Authentic'
        : 'Đã chọn Hộp Nhung Đen & Túi Giấy Quai Lụa Tiêu Chuẩn'
    );
  }

  /**
   * Bật/Tắt con dấu niêm phong sáp đỏ hoàng gia
   */
  toggleWaxSeal(): void {
    this.cartService.toggleWaxSeal();
    this.showToast(
      this.hasWaxSeal()
        ? 'Đã kích hoạt Niêm Phong Con Dấu Sáp Đỏ Thủ Công Authentic'
        : 'Đã tắt niêm phong sáp đỏ'
    );
  }

  /**
   * Bật/Tắt gửi kèm thiệp viết tay
   */
  toggleHandwrittenCard(): void {
    this.cartService.toggleHandwrittenCard();
    this.showToast(
      this.hasHandwrittenCard()
        ? 'Đã mở bảng tùy chỉnh Thiệp Viết Tay Chữ Nghệ Thuật'
        : 'Đã tắt thiệp viết tay'
    );
  }

  /**
   * Chọn dịp chúc mừng nhanh và nạp văn bản mẫu cao cấp
   */
  selectOccasion(preset: CardOccasionPreset): void {
    this.cartService.setCardOccasion(preset.id);
    if (!this.cardRecipientName()) {
      this.cartService.setCardRecipient(preset.defaultRecipient);
    }
    if (!this.cardSenderName()) {
      this.cartService.setCardSender(preset.defaultSender);
    }
    this.cartService.setGiftNote(preset.defaultMessage);
    this.showToast(`Đã áp dụng mẫu thiệp: ${preset.name}`);
  }

  /**
   * Chọn kiểu chữ Calligraphy
   */
  selectCalligraphyStyle(style: CalligraphyStyle): void {
    this.cartService.setCardCalligraphyStyle(style);
    this.showToast(
      style === 'royal_gold'
        ? 'Đã chọn Nét Chữ Mực Nhũ Vàng Hoàng Gia (Royal Gold)'
        : 'Đã chọn Nét Bút Máy Mực Nâu Cổ Điển (Classic Sepia)'
    );
  }

  onRecipientChange(val: string): void {
    this.cartService.setCardRecipient(val);
  }

  onSenderChange(val: string): void {
    this.cartService.setCardSender(val);
  }

  onGiftNoteInput(val: string): void {
    this.cartService.setGiftNote(val);
  }

  /**
   * Mở modal đăng nhập tài khoản
   */
  openLogin(): void {
    this.authService.openLogin();
  }

  /**
   * Mở modal đăng ký hội viên
   */
  openRegister(): void {
    this.authService.openRegister();
  }

  /**
   * Xác nhận đặt hàng & chờ máy chủ xác thực tạo đơn (`POST /api/v1/orders`).
   * BẮT BUỘC ĐĂNG NHẬP THEO ERD (Bảng 3.3 orders.user_id NOT NULL).
   * Chỉ xóa giỏ hàng và mở VietQR / Bước 3 khi server trả về thành công (chống mất giỏ khi lỗi 4xx/5xx).
   */
  placeOrder(): void {
    if (this.isPlacingOrder()) return;

    const user = this.authService.currentUser();
    if (!this.authService.isLoggedIn() || !user) {
      this.authService.openLogin();
      this.showToast('Quý khách vui lòng đăng nhập tài khoản để tiến hành đặt hàng (Theo quy chuẩn ERD Bảng 3.3).');
      return;
    }

    const items = this.cartItems();
    if (items.length === 0) {
      this.showToast('Giỏ hàng của quý khách đang trống!');
      return;
    }

    if (!this.fullName().trim() || !this.phone().trim() || !this.detailedAddress().trim()) {
      this.showToast('Vui lòng điền đầy đủ các thông tin giao nhận bắt buộc (*)!');
      return;
    }

    if (this.requiresVatInvoice() && !this.isVatFormValid()) {
      this.showToast('Vui lòng kiểm tra lại thông tin Hóa Đơn VAT (Mã số thuế 10-13 số, Tên Cty, Địa chỉ, Email)!');
      return;
    }

    const orderItems: DecantOrderItem[] = items.map((ci, idx) => ({
      itemId: `ITEM-ONL-${idx + 1}`,
      productId: ci.product.id,
      volumeId: ci.selectedVariant.id,
      productName: ci.product.name,
      brand: ci.product.brand,
      concentration: ci.product.concentration,
      volumeMl: ci.selectedVariant.volumeMl,
      isDecant: ci.selectedVariant.isDecant,
      quantity: ci.quantity,
      unitPrice: ci.unitPrice,
      priceAtPurchase: ci.unitPrice,
      totalPrice: ci.subtotal,
      image: ci.product.thumbnail || ci.product.images?.[0] || '',
      sourceFlaconId: `FLACON-${ci.product.id.slice(5, 12)}-001 (#1)`,
      sourceBatchCode: '23241A',
      volumeToExtractPerUnitMl: ci.selectedVariant.volumeMl,
      totalVolumeToExtractMl: ci.selectedVariant.volumeMl * ci.quantity,
      requiredVialType: ci.selectedVariant.isDecant
        ? `Vỏ chai chiết Borosilicate ${ci.selectedVariant.volumeMl}ml + Vòi vi hạt mạ vàng 18K`
        : 'Chai gốc nguyên seal Fullbox',
      isExtracted: !ci.selectedVariant.isDecant,
    }));

    const finalAmount = this.finalTotal();
    const fullAddress = this.formattedShippingAddress();
    const shippingDesc =
      this.shippingMethod() === 'express_2h'
        ? '[HỎA TỐC 2H BẢO ÔN 20-22°C]'
        : '[GIAO NHANH TIÊU CHUẨN TOÀN QUỐC]';

    const activePayment = this.selectedPaymentMethod();
    const paymentCode = activePayment?.code || this.selectedPaymentCode();
    const paymentMethodId = activePayment?.id;

    // Nếu tài khoản mới nhập địa chỉ lần đầu mà bấm đặt hàng luôn -> tự động lưu vào Sổ địa chỉ
    const shouldAutoSaveFirstAddress = this.savedAddresses().length === 0;

    this.isPlacingOrder.set(true);
    this.orderSubmitError.set(null);

    this.apiService
      .submitOnlineOrderApi({
        orderChannel: 'ONLINE',
        userId: user.id,
        status: 'PENDING',
        customer: {
          name: this.fullName().trim(),
          phone: this.phone().trim(),
          email: this.email() || user.email,
          shippingAddress: fullAddress,
          customerNote: this.deliveryNotes().trim() || shippingDesc,
        },
        items: orderItems,
        subtotal: this.subtotal(),
        discountAmount: this.vipDiscountAmount() + this.voucherDiscountAmount(),
        voucherId: this.voucherDiscountAmount() > 0 ? this.appliedVoucher()?.id : undefined,
        voucherCode: this.voucherDiscountAmount() > 0 ? this.appliedVoucher()?.code : undefined,
        shippingFee: this.shippingFee(),
        finalTotal: finalAmount,
        paymentMethod: paymentCode,
        paymentMethodId,
        paymentStatus: 'UNPAID',
        shippingMethod: this.shippingMethod(),
      })
      .pipe(take(1))
      .subscribe((res) => {
        this.isPlacingOrder.set(false);
        if (!res.success || !res.data) {
          const errMsg =
            res.error || 'Không thể tạo đơn hàng lúc này. Giỏ hàng của bạn vẫn được giữ nguyên.';
          this.orderSubmitError.set(errMsg);
          this.showToast(errMsg);
          return;
        }

        if (shouldAutoSaveFirstAddress) {
          this.saveAddressToBook(false);
        }

        const createdOrder = res.data;
        const displayCode = createdOrder.orderCode || createdOrder.id;
        this.orderCode.set(displayCode);
        this.paidAmount.set(createdOrder.finalTotal ?? finalAmount);
        this.placedOrder.set(createdOrder);
        this.storage.setItem('authentic_last_placed_order_id', createdOrder.id);
        this.cartService.removeSelectedItems();

        if (paymentCode === 'VIETQR') {
          this.openQrModal();
        } else {
          this.isOrderPlaced.set(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
  }

  /**
   * Mở Popup Cổng Thanh Toán VietQR & kích hoạt bộ đếm ngược 15 phút
   */
  openQrModal(): void {
    this.showQrModal.set(true);
    this.countdownSeconds.set(900); // 15 phút
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
    }
    this.countdownTimer = setInterval(() => {
      this.countdownSeconds.update((sec) => {
        if (sec <= 1) {
          if (this.countdownTimer) {
            clearInterval(this.countdownTimer);
            this.countdownTimer = null;
          }
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
  }

  /**
   * Đóng Popup Modal và hiển thị màn hình Hoàn tất đơn hàng
   */
  closeQrModal(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
    this.showQrModal.set(false);
    this.isOrderPlaced.set(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Khách xác nhận đã hoàn tất chuyển khoản: mô phỏng kiểm tra giao dịch & kích hoạt đơn hàng
   */
  confirmPaymentDone(): void {
    this.isVerifyingPayment.set(true);
    setTimeout(() => {
      this.isVerifyingPayment.set(false);
      this.closeQrModal();
      this.showToast('Hệ thống đã ghi nhận thanh toán! Đơn hàng đang được điều phối vào Phòng Lab.');
    }, 1200);
  }

  /**
   * Khách chọn chuyển khoản sau
   */
  payLater(): void {
    this.closeQrModal();
    this.showToast('Đơn hàng đã được lưu trữ an toàn. Quý khách có thể chuyển khoản bất kỳ lúc nào.');
  }


  /**
   * Sao chép mã đơn hàng 1-chạm
   */
  copyOrderCode(): void {
    this.copyTransferInfo(this.orderCode(), 'Mã đơn hàng');
  }

  /**
   * Sao chép mã vận đơn bưu chính 1-chạm
   */
  copyWaybillCode(): void {
    const code = this.placedOrder()?.trackingNumber || this.orderCode();
    this.copyTransferInfo(code, 'Mã vận đơn bưu chính');
  }

  /**
   * Tải / xem ảnh QR code
   */
  downloadQr(): void {
    window.open(this.vietQrUrl(), '_blank');
    this.showToast('Đang mở ảnh QR độ phân giải cao để lưu về máy!');
  }

  /**
   * Kiểm tra bước trong Stepper 5 bước đã hoàn tất hay chưa dựa theo trạng thái đơn hàng thực tế
   */
  isStepCompleted(stepNum: number): boolean {
    const status = normalizeOrderStatus(this.placedOrder()?.status);
    if (status === 'COMPLETED') return true;
    if (status === 'SHIPPING') return stepNum <= 2;
    if (status === 'CONFIRMED') return stepNum <= 1;
    return stepNum <= 1;
  }

  /**
   * Kiểm tra bước trong Stepper 5 bước đang chạy (active) hay chưa
   */
  isStepActive(stepNum: number): boolean {
    const status = normalizeOrderStatus(this.placedOrder()?.status);
    if (status === 'COMPLETED' || status === 'CANCELLED') return false;
    if (status === 'SHIPPING') return stepNum === 3;
    if (status === 'CONFIRMED') return stepNum === 2;
    return stepNum === 1;
  }

  ngOnDestroy(): void {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  }

  /**
   * Toast phản hồi ngắn
   */
  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
