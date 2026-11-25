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
import { UserAddressItem } from '../../profile/models/profile.model';
import { ServerShippingAddressDto } from '../../../core/models/user.model';
import { PaymentMethod } from '../../../core/models/payment-method.model';
import { DecantOrderItem, Order, VatInvoiceInfo, GiftBoxType, CalligraphyStyle, GiftPackagingSelection } from '../../../core/models/order.model';
import { AdministrativeProvince, AdministrativeDistrict, AdministrativeWard } from '../../../core/models/location.model';
import { POST_MERGER_VIETNAM_LOCATIONS } from '../../../core/constants/vietnam-locations.constant';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PerfumeVolumePipe } from '../../../shared/pipes/perfume-volume.pipe';

export interface CardOccasionPreset {
  id: string;
  name: string;
  icon: string;
  defaultRecipient: string;
  defaultSender: string;
  defaultMessage: string;
}

export const CARD_OCCASION_PRESETS: CardOccasionPreset[] = [
  {
    id: 'BIRTHDAY',
    name: 'Sinh Nhật',
    icon: 'cake',
    defaultRecipient: '',
    defaultSender: '',
    defaultMessage: 'Kính chúc tuổi mới luôn kiêu sa, tỏa sáng rực rỡ và đắm chìm trong hương thơm quyến rũ bất tận!',
  },
  {
    id: 'ANNIVERSARY',
    name: 'Kỷ Niệm Tình Yêu',
    icon: 'favorite',
    defaultRecipient: 'Em Yêu',
    defaultSender: 'Anh',
    defaultMessage: 'Kỷ niệm ngày bên nhau. Mong từng nốt hương nồng nàn này sẽ lưu giữ những khoảnh khắc ngọt ngào nhất của đôi mình!',
  },
  {
    id: 'PARTNER_THANKS',
    name: 'Tri Ân Đối Tác',
    icon: 'handshake',
    defaultRecipient: 'Quý Đối Tác',
    defaultSender: 'Ban Giám Đốc',
    defaultMessage: 'Kính chúc Quý Đối Tác luôn thịnh vượng, hanh thông và gặt hái nhiều thành công rực rỡ!',
  },
  {
    id: 'ROMANCE_VALENTINE',
    name: 'Lãng Mạn & Hẹn Hò',
    icon: 'loyalty',
    defaultRecipient: 'Nàng Thơ',
    defaultSender: 'Người Thương',
    defaultMessage: 'Gửi tặng nàng hương thơm tinh tế nhất, tựa như vẻ đẹp kiêu hãnh và dịu dàng trong mắt anh.',
  },
  {
    id: 'CUSTOM',
    name: 'Lời Chúc Riêng',
    icon: 'edit_note',
    defaultRecipient: 'Bạn Thân',
    defaultSender: 'Mình',
    defaultMessage: 'Món quà đặc biệt dành riêng cho bạn. Chúc bạn luôn rạng rỡ và tràn đầy cảm hứng mỗi ngày!',
  },
];

@Component({
  selector: 'app-checkout',
  imports: [CommonModule, FormsModule, RouterLink, CurrencyVndPipe, PerfumeVolumePipe],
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

  // --- DỮ LIỆU TỪ CART SERVICE ---
  readonly cartItems = this.cartService.items;
  readonly subtotal = this.cartService.subtotal;
  readonly shippingFee = this.cartService.shippingFee;
  readonly appliedVoucher = this.cartService.appliedVoucher;
  readonly vipDiscountAmount = this.cartService.vipDiscountAmount;
  readonly voucherDiscountAmount = this.cartService.voucherDiscountAmount;
  readonly finalTotal = this.cartService.finalTotal;
  readonly totalSavings = this.cartService.totalSavings;
  readonly selectedComplimentaryVial = this.cartService.selectedComplimentaryVial;
  readonly giftNote = this.cartService.giftNote;

  // --- DỊCH VỤ GÓI QUÀ BESPOKE & THIỆP NIÊM PHONG SÁP ĐỎ (FT-05) ---
  readonly selectedGiftBox = this.cartService.selectedGiftBox;
  readonly hasWaxSeal = this.cartService.hasWaxSeal;
  readonly hasHandwrittenCard = this.cartService.hasHandwrittenCard;
  readonly cardOccasion = this.cartService.cardOccasion;
  readonly cardRecipientName = this.cartService.cardRecipientName;
  readonly cardSenderName = this.cartService.cardSenderName;
  readonly cardCalligraphyStyle = this.cartService.cardCalligraphyStyle;
  readonly giftPackagingFee = this.cartService.giftPackagingFee;
  readonly occasionPresets = signal<CardOccasionPreset[]>(CARD_OCCASION_PRESETS);

  // --- THÔNG TIN GIAO NHẬN HÀNG (SECTION 1) ---
  readonly fullName = signal<string>('');
  readonly phone = signal<string>('');
  readonly email = signal<string>('');

  // --- BỘ LỌC ĐỊA CHỈ LIÊN HOÀN ĐỘNG SAU SÁP NHẬP (FT-04) ---
  readonly provinces = signal<AdministrativeProvince[]>(POST_MERGER_VIETNAM_LOCATIONS);
  readonly selectedProvince = signal<string>('TP. Hồ Chí Minh');
  readonly selectedDistrict = signal<string>('Quận 1');
  readonly selectedWard = signal<string>('Phường Bến Nghé');

  /**
   * Danh sách Quận / Huyện thuộc Tỉnh / Thành phố đang chọn
   */
  readonly availableDistricts = computed<AdministrativeDistrict[]>(() => {
    const prov = this.provinces().find((p) => p.name === this.selectedProvince());
    return prov ? prov.districts : [];
  });

  /**
   * Danh sách Phường / Xã thuộc Quận / Huyện đang chọn (chuẩn sau sáp nhập)
   */
  readonly availableWards = computed<AdministrativeWard[]>(() => {
    const dist = this.availableDistricts().find((d) => d.name === this.selectedDistrict());
    return dist ? dist.wards : [];
  });

  readonly detailedAddress = signal<string>('');
  readonly deliveryNotes = signal<string>('Giao giờ hành chính, gọi trước khi đến 15 phút');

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

  // --- PHƯƠNG THỨC THANH TOÁN ĐỘNG (BẢNG 3.1 ERD: payment_methods) ---
  readonly paymentMethods = this.apiService.paymentMethods;
  readonly selectedPaymentCode = signal<string>('VIETQR');

  readonly selectedPaymentMethod = computed<PaymentMethod | undefined>(() => {
    const list = this.paymentMethods();
    return list.find((m) => m.code === this.selectedPaymentCode()) || list[0];
  });

  readonly isPaymentPaid = computed<boolean>(() => {
    const code = this.selectedPaymentCode();
    return code === 'VIETQR' || code === 'MOMO' || code === 'VNPAY' || code === 'CARD';
  });

  readonly selectedPayment = computed<'vietqr' | 'cod'>(() => {
    return this.selectedPaymentCode() === 'COD' ? 'cod' : 'vietqr';
  });

  // --- TRẠNG THÁI HOÀN TẤT ĐƠN HÀNG & POPUP VIETQR MODAL ---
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

  // --- QUẢN LÝ VOUCHER TẠI CHECKOUT (FT-01) ---
  readonly voucherCodeInput = signal<string>('');
  readonly availableVouchers = this.cartService.availableVouchers;

  /**
   * Áp dụng mã voucher trực tiếp tại Checkout
   */
  applyVoucher(): void {
    const code = this.voucherCodeInput().trim();
    if (!code) {
      this.showToast('Vui lòng nhập mã ưu đãi!');
      return;
    }

    const result = this.cartService.applyVoucher(code);
    this.showToast(result.message);
    if (result.success) {
      this.voucherCodeInput.set('');
    }
  }

  /**
   * Hủy bỏ mã voucher đang áp dụng
   */
  removeVoucher(): void {
    this.cartService.removeVoucher();
    this.showToast('Đã gỡ bỏ mã giảm giá.');
  }

  /**
   * Chọn nhanh voucher từ gợi ý
   */
  quickApplyVoucher(code: string): void {
    this.voucherCodeInput.set(code);
    this.applyVoucher();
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
   * Khi đổi Tỉnh / Thành phố: Tự động cập nhật Quận và Phường đầu tiên của tỉnh đó
   */
  onProvinceChange(provinceName: string): void {
    this.selectedProvince.set(provinceName);
    const districts = this.availableDistricts();
    if (districts.length > 0) {
      this.selectedDistrict.set(districts[0].name);
      const wards = districts[0].wards;
      if (wards.length > 0) {
        this.selectedWard.set(wards[0].name);
      }
    }
  }

  /**
   * Khi đổi Quận / Huyện: Tự động cập nhật Phường đầu tiên của quận đó
   */
  onDistrictChange(districtName: string): void {
    this.selectedDistrict.set(districtName);
    const wards = this.availableWards();
    if (wards.length > 0) {
      this.selectedWard.set(wards[0].name);
    }
  }

  /**
   * Khi đổi Phường / Xã
   */
  onWardChange(wardName: string): void {
    this.selectedWard.set(wardName);
  }

  /**
   * Tự động nạp thông tin địa chỉ từ tài khoản Profile hoặc Sổ địa chỉ
   */
  private populateUserAddress(user: UserProfile | null): boolean {
    if (!user) {
      // Khách vãng lai: để trống để khách tự nhập thông tin của họ
      this.fullName.set('');
      this.phone.set('');
      this.email.set('');
      this.detailedAddress.set('');
      this.deliveryNotes.set('');
      return false;
    }

    // 1. Kiểm tra Sổ địa chỉ cá nhân của tài khoản trong StorageService
    const key = `authentic_user_addresses_${user.id}`;
    const savedAddresses = this.storage.getItem<UserAddressItem[]>(key, []);

    // Đồng bộ danh sách địa chỉ mới nhất từ MongoDB (Bảng 1.2 ERD: shipping_address)
    this.http
      .get<{ success: boolean; data: ServerShippingAddressDto[] }>(
        `${environment.apiUrl}/shipping-addresses`
      )
      .pipe(take(1), catchError(() => of(null)))
      .subscribe((res) => {
        if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
          const mapped: UserAddressItem[] = res.data.map((d) => ({
            id: d.id,
            recipientName: d.receiverName || d.recipientName || '',
            phone: d.receiverPhone || d.phone || '',
            province: d.province || '',
            district: d.district || '',
            ward: d.ward || '',
            streetAddress: d.streetAddress || '',
            fullAddress: d.receiverAddress || d.fullAddress || '',
            addressType: (d.addressType as UserAddressItem['addressType']) || 'home',
            isDefault: d.isDefault ?? false,
          }));
          this.storage.setItem(key, mapped);

          // Nếu form hiện tại chưa được điền địa chỉ chi tiết, tự động điền từ MongoDB
          if (!this.detailedAddress()) {
            const defaultServerAddr = mapped.find((a) => a.isDefault) || mapped[0];
            if (defaultServerAddr) {
              this.fullName.set(defaultServerAddr.recipientName || user.name);
              this.phone.set(defaultServerAddr.phone.replace(/\*/g, '9') || user.phone);
              if (defaultServerAddr.province) this.selectedProvince.set(defaultServerAddr.province);
              if (defaultServerAddr.district) this.selectedDistrict.set(defaultServerAddr.district);
              if (defaultServerAddr.ward) this.selectedWard.set(defaultServerAddr.ward);
              this.detailedAddress.set(defaultServerAddr.streetAddress);
            }
          }
        }
      });

    // Ưu tiên địa chỉ mặc định, hoặc địa chỉ đầu tiên (không phải điểm salon pickup)
    const defaultAddr =
      savedAddresses.find((a) => a.isDefault && !a.isSalonPickup) ||
      savedAddresses.find((a) => !a.isSalonPickup);

    if (defaultAddr) {
      this.fullName.set(defaultAddr.recipientName || user.name);
      this.phone.set(defaultAddr.phone.replace(/\*/g, '9') || user.phone);
      this.email.set(user.email);
      if (defaultAddr.province) this.selectedProvince.set(defaultAddr.province);
      if (defaultAddr.district) this.selectedDistrict.set(defaultAddr.district);
      if (defaultAddr.ward) this.selectedWard.set(defaultAddr.ward);
      this.detailedAddress.set(defaultAddr.streetAddress);
      if (defaultAddr.handlingInstructions) {
        this.deliveryNotes.set(defaultAddr.handlingInstructions);
      }
      return true;
    }

    // 2. Nếu chưa có sổ địa chỉ riêng, lấy thông tin cơ bản từ UserProfile
    this.fullName.set(user.name);
    this.phone.set(user.phone);
    this.email.set(user.email);
    if (user.city) this.selectedProvince.set(user.city);
    if (user.primaryAddress) {
      this.detailedAddress.set(user.primaryAddress);
    }
    return true;
  }

  /**
   * Tải địa chỉ có sẵn từ sổ địa chỉ của tài khoản đang đăng nhập
   */
  useSavedAddress(): void {
    const user = this.authService.currentUser();
    if (!user) {
      this.authService.openLogin();
      this.showToast('Quý khách vui lòng đăng nhập để sử dụng Sổ địa chỉ đã lưu!');
      return;
    }

    const applied = this.populateUserAddress(user);
    if (applied) {
      this.showToast(`Đã áp dụng địa chỉ mặc định từ Sổ địa chỉ của ${user.name}!`);
    } else {
      this.showToast('Chưa tìm thấy địa chỉ mặc định trong Sổ địa chỉ.');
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
   * Xác nhận đặt hàng & tạo đơn chuyển sang Phòng Lab San Chiết
   * BẮT BUỘC ĐĂNG NHẬP THEO ERD (Bảng 3.3 orders.user_id NOT NULL)
   */
  placeOrder(): void {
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

    if (!this.fullName() || !this.phone() || !this.detailedAddress()) {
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
      productName: ci.product.name,
      brand: ci.product.brand,
      concentration: ci.product.concentration,
      volumeMl: ci.selectedVariant.volumeMl,
      isDecant: ci.selectedVariant.isDecant,
      quantity: ci.quantity,
      unitPrice: ci.unitPrice,
      totalPrice: ci.subtotal,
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
    const fullAddress = `${this.detailedAddress()}, ${this.selectedWard()}, ${this.selectedDistrict()}, ${this.selectedProvince()}`;
    const shippingDesc =
      this.shippingMethod() === 'express_2h'
        ? '[HỎA TỐC 2H BẢO ÔN 20-22°C]'
        : '[GIAO NHANH NIÊM PHONG SÁP ĐỎ]';

    const giftBoxTitle =
      this.selectedGiftBox() === 'bespoke_lacquer'
        ? `[GÓI QUÀ BESPOKE SƠN MÀI${this.hasWaxSeal() ? ' + NIÊM PHONG SÁP ĐỎ' : ''}]`
        : '[GÓI QUÀ HỘP NHUNG TIÊU CHUẨN]';

    const cardSummary =
      this.hasHandwrittenCard() && this.giftNote()
        ? `Thiệp (${this.cardCalligraphyStyle() === 'royal_gold' ? 'Nhũ Vàng' : 'Mực Nâu'}): Gửi ${this.cardRecipientName()} - Từ ${this.cardSenderName()}: "${this.giftNote()}"`
        : '';

    const fullCustomerNote = [
      shippingDesc,
      giftBoxTitle,
      cardSummary,
      this.deliveryNotes() ? `Dặn dò: ${this.deliveryNotes()}` : '',
      `Mẫu thử 2ml: ${this.selectedComplimentaryVial()}`,
    ]
      .filter(Boolean)
      .join(' | ');

    const vatData: VatInvoiceInfo | undefined = this.requiresVatInvoice()
      ? {
          companyName: this.vatCompanyName().trim(),
          taxCode: this.vatTaxCode().trim().toUpperCase(),
          companyAddress: this.vatAddress().trim(),
          invoiceEmail: this.vatEmail().trim(),
        }
      : undefined;

    const giftPackagingData: GiftPackagingSelection = {
      boxType: this.selectedGiftBox(),
      boxName:
        this.selectedGiftBox() === 'bespoke_lacquer'
          ? 'Hộp Sơn Mài Thủ Công Khắc Laser & Dát Kim Authentic'
          : 'Hộp Nhung Đen & Túi Giấy Quai Lụa Tiêu Chuẩn',
      boxFee: this.giftPackagingFee(),
      hasWaxSeal: this.hasWaxSeal(),
      hasHandwrittenCard: this.hasHandwrittenCard(),
      cardOccasion: this.cardOccasion(),
      cardRecipientName: this.cardRecipientName(),
      cardSenderName: this.cardSenderName(),
      cardMessage: this.giftNote(),
      cardCalligraphyStyle: this.cardCalligraphyStyle(),
    };

    const activePayment = this.selectedPaymentMethod();
    const paymentCode = activePayment?.code || this.selectedPaymentCode();
    const paymentMethodId = activePayment?.id;
    const isOnlinePaid =
      paymentCode === 'VIETQR' ||
      paymentCode === 'MOMO' ||
      paymentCode === 'VNPAY' ||
      paymentCode === 'CARD';

    const order = this.apiService.createOrder({
      orderChannel: 'ONLINE',
      userId: user.id,
      customer: {
        name: this.fullName(),
        phone: this.phone(),
        shippingAddress: fullAddress,
        customerNote: fullCustomerNote,
      },
      items: orderItems,
      subtotal: this.subtotal(),
      discountAmount: this.vipDiscountAmount() + this.voucherDiscountAmount(),
      voucherId: this.appliedVoucher()?.id,
      voucherCode: this.appliedVoucher()?.code,
      shippingFee: this.shippingFee(),
      finalTotal: finalAmount,
      paymentMethod: paymentCode,
      paymentMethodId: paymentMethodId,
      paymentStatus: isOnlinePaid ? 'PAID' : 'UNPAID',
      shippingMethod: this.shippingMethod(),
      vatInvoice: vatData,
      giftPackaging: giftPackagingData,
    });

    this.orderCode.set(order.id);
    this.paidAmount.set(finalAmount);
    this.placedOrder.set(order);
    this.storage.setItem('authentic_last_placed_order_id', order.id);
    this.cartService.clearCart();

    if (paymentCode === 'VIETQR') {
      // Mở ngay Cửa Sổ Cổng Thanh Toán VietQR 24/7 trực tiếp trên màn hình
      this.openQrModal();
    } else {
      this.isOrderPlaced.set(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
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
    const status = this.placedOrder()?.status || 'PENDING_DECANT';
    if (status === 'COMPLETED') return true;
    if (status === 'SHIPPING' || status === 'DECANTED_COMPLETED') return stepNum <= 2;
    return stepNum <= 1;
  }

  /**
   * Kiểm tra bước trong Stepper 5 bước đang chạy (active) hay chưa
   */
  isStepActive(stepNum: number): boolean {
    const status = this.placedOrder()?.status || 'PENDING_DECANT';
    if (status === 'COMPLETED') return false;
    if (status === 'SHIPPING' || status === 'DECANTED_COMPLETED') return stepNum === 3;
    return stepNum === 2;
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
