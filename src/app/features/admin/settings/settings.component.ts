/**
 * @file settings.component.ts
 * @description Quản trị Phương Thức Thanh Toán Động (Bảng 3.1 ERD: payment_methods)
 * và Cấu Hình Vận Hành Cửa Hàng Authentic Haute Parfumerie.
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
import {
  ReactiveFormsModule,
  FormBuilder,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { PaymentMethod } from '../../../core/models/payment-method.model';

export type SettingsTab = 'payments' | 'store';
export type PaymentStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface PaymentMethodUsageStat {
  orderCount: number;
  totalRevenue: number;
}

export interface StoreOperationalConfig {
  brandName: string;
  taxCode: string;
  businessLicense: string;
  hotline: string;
  email: string;
  visitingHours: string;
  hcmAddress: string;
  hnAddress: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  freeshipThreshold: number;
  standardShippingRate: number;
  expressColdShippingRate: number;
  shockproofPackaging: boolean;
  gelIcePackExtrait: boolean;
}

const STORE_CONFIG_STORAGE_KEY = 'authentic_store_operational_config_v1';

const DEFAULT_STORE_CONFIG: StoreOperationalConfig = {
  brandName: 'Authentic Haute Parfumerie',
  taxCode: '0318924510',
  businessLicense:
    'GPKD số 0318924510 do Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh cấp',
  hotline: '1900 6889',
  email: 'concierge@authentic.vn',
  visitingHours: '09:00 - 21:30 (Hàng ngày)',
  hcmAddress: '72 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
  hnAddress: '15 Tràng Tiền, Quận Hoàn Kiếm, TP. Hà Nội',
  bankName: 'Vietcombank - Chi nhánh TP. Hồ Chí Minh',
  bankAccountNumber: '0071008899668',
  bankAccountHolder: 'CONG TY TNHH AUTHENTIC HAUTE PARFUMERIE',
  freeshipThreshold: 1000000,
  standardShippingRate: 30000,
  expressColdShippingRate: 45000,
  shockproofPackaging: true,
  gelIcePackExtrait: true,
};

export const PAYMENT_ICON_OPTIONS: ReadonlyArray<{
  icon: string;
  label: string;
}> = [
  { icon: 'qr_code_2', label: 'Mã QR (VietQR)' },
  { icon: 'local_shipping', label: 'Giao vận (COD)' },
  { icon: 'account_balance_wallet', label: 'Ví điện tử (MoMo)' },
  { icon: 'credit_score', label: 'Cổng thanh toán (VNPay)' },
  { icon: 'credit_card', label: 'Thẻ Quốc tế (Visa/Master)' },
  { icon: 'payments', label: 'Tiền mặt tại Quầy (POS)' },
  { icon: 'account_balance', label: 'Chuyển khoản Ngân hàng' },
  { icon: 'contactless', label: 'Thanh toán Không chạm (NFC)' },
];

@Component({
  selector: 'app-admin-settings',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscapeKey()',
  },
})
export class SettingsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  private toastTimerId: ReturnType<typeof setTimeout> | null = null;

  readonly iconOptions = PAYMENT_ICON_OPTIONS;

  // Điều hướng Tab: Mặc định hiển thị Bảng 3.1 ERD (Phương Thức Thanh Toán)
  readonly activeTab = signal<SettingsTab>('payments');

  // Danh sách phương thức thanh toán từ MongoDB (bao gồm cả active & inactive)
  readonly paymentMethods = signal<PaymentMethod[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isSubmitting = signal<boolean>(false);
  readonly togglingId = signal<string | null>(null);

  // Bộ lọc Tab 1
  readonly searchQuery = signal<string>('');
  readonly statusFilter = signal<PaymentStatusFilter>('ALL');

  // Trạng thái Centered Modal Thêm / Sửa Phương Thức Thanh Toán
  readonly isModalOpen = signal<boolean>(false);
  readonly editingMethod = signal<PaymentMethod | null>(null);
  readonly formError = signal<string | null>(null);

  // Toast phản hồi thao tác
  readonly toastMessage = signal<string | null>(null);
  readonly toastType = signal<'success' | 'error'>('success');

  // Reactive Form cho Bảng 3.1 ERD (payment_methods)
  readonly methodForm = this.fb.nonNullable.group({
    code: [
      '',
      [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(30),
        Validators.pattern(/^[A-Za-z0-9_-]+$/),
      ],
    ],
    name: [
      '',
      [Validators.required, Validators.minLength(3), Validators.maxLength(100)],
    ],
    icon: ['payments', [Validators.required]],
    displayOrder: [1, [Validators.required, Validators.min(1), Validators.max(99)]],
    description: [
      '',
      [Validators.required, Validators.minLength(5), Validators.maxLength(255)],
    ],
    instructions: ['', [Validators.maxLength(500)]],
    isActive: [true],
  });

  // Reactive Form cho Cấu hình Cửa hàng & Biểu phí Vận chuyển
  readonly storeForm = this.fb.nonNullable.group({
    brandName: [
      DEFAULT_STORE_CONFIG.brandName,
      [Validators.required, Validators.minLength(3)],
    ],
    taxCode: [DEFAULT_STORE_CONFIG.taxCode, [Validators.required]],
    businessLicense: [
      DEFAULT_STORE_CONFIG.businessLicense,
      [Validators.required],
    ],
    hotline: [DEFAULT_STORE_CONFIG.hotline, [Validators.required]],
    email: [
      DEFAULT_STORE_CONFIG.email,
      [Validators.required, Validators.email],
    ],
    visitingHours: [DEFAULT_STORE_CONFIG.visitingHours, [Validators.required]],
    hcmAddress: [DEFAULT_STORE_CONFIG.hcmAddress, [Validators.required]],
    hnAddress: [DEFAULT_STORE_CONFIG.hnAddress, [Validators.required]],
    bankName: [DEFAULT_STORE_CONFIG.bankName, [Validators.required]],
    bankAccountNumber: [
      DEFAULT_STORE_CONFIG.bankAccountNumber,
      [Validators.required],
    ],
    bankAccountHolder: [
      DEFAULT_STORE_CONFIG.bankAccountHolder,
      [Validators.required],
    ],
    freeshipThreshold: [
      DEFAULT_STORE_CONFIG.freeshipThreshold,
      [Validators.required, Validators.min(0)],
    ],
    standardShippingRate: [
      DEFAULT_STORE_CONFIG.standardShippingRate,
      [Validators.required, Validators.min(0)],
    ],
    expressColdShippingRate: [
      DEFAULT_STORE_CONFIG.expressColdShippingRate,
      [Validators.required, Validators.min(0)],
    ],
    shockproofPackaging: [DEFAULT_STORE_CONFIG.shockproofPackaging],
    gelIcePackExtrait: [DEFAULT_STORE_CONFIG.gelIcePackExtrait],
  });

  /**
   * Đối chiếu thống kê số đơn hàng & doanh thu thực tế theo từng phương thức thanh toán
   * Liên kết Bảng 3.1 (payment_methods) và Bảng 3.3 (orders.payment_method_id)
   */
  readonly usageStatsByCode = computed<Record<string, PaymentMethodUsageStat>>(() => {
    const orders = this.apiService.orders();
    const stats: Record<string, PaymentMethodUsageStat> = {};

    for (const order of orders) {
      if (order.status === 'CANCELLED') continue;
      const rawCode = (order.paymentMethod || '').trim().toUpperCase();
      const rawId = (order.paymentMethodId || '').trim().toLowerCase();

      const key =
        rawCode ||
        rawId.replace(/^pm-/, '').toUpperCase() ||
        'UNKNOWN';

      if (!stats[key]) {
        stats[key] = { orderCount: 0, totalRevenue: 0 };
      }
      stats[key].orderCount += 1;
      stats[key].totalRevenue += Number(order.finalTotal ?? 0);
    }

    return stats;
  });

  // 4 Chỉ số KPI thực tế từ MongoDB
  readonly totalMethodsCount = computed(() => this.paymentMethods().length);

  readonly activeMethodsCount = computed(
    () => this.paymentMethods().filter((m) => m.isActive).length
  );

  readonly inactiveMethodsCount = computed(
    () => this.paymentMethods().filter((m) => !m.isActive).length
  );

  readonly topPaymentMethodStat = computed<{
    name: string;
    code: string;
    orderCount: number;
  }>(() => {
    const methods = this.paymentMethods();
    const stats = this.usageStatsByCode();

    let bestName = 'Chưa phát sinh đơn';
    let bestCode = '—';
    let maxOrders = 0;

    for (const method of methods) {
      const code = method.code.toUpperCase();
      const count = stats[code]?.orderCount ?? 0;
      if (count > maxOrders) {
        maxOrders = count;
        bestName = method.name;
        bestCode = code;
      }
    }

    return { name: bestName, code: bestCode, orderCount: maxOrders };
  });

  // Danh sách phương thức thanh toán sau khi lọc & sắp xếp theo displayOrder
  readonly filteredPaymentMethods = computed<PaymentMethod[]>(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();

    return [...this.paymentMethods()]
      .filter((method) => {
        if (status === 'ACTIVE' && !method.isActive) return false;
        if (status === 'INACTIVE' && method.isActive) return false;

        if (!query) return true;
        return (
          method.code.toLowerCase().includes(query) ||
          method.name.toLowerCase().includes(query) ||
          method.description.toLowerCase().includes(query) ||
          (method.instructions ?? '').toLowerCase().includes(query)
        );
      })
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
  });

  ngOnInit(): void {
    this.loadStoreConfig();
    this.loadPaymentMethods();
  }

  /**
   * Tải danh sách phương thức thanh toán từ MongoDB (bao gồm cả phương thức đang tạm tắt)
   */
  loadPaymentMethods(): void {
    this.isLoading.set(true);
    this.apiService
      .fetchPaymentMethods(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (methods) => {
          this.paymentMethods.set(methods);
          this.isLoading.set(false);
        },
        error: () => {
          this.isLoading.set(false);
          this.showToast(
            'Không thể tải danh sách phương thức thanh toán từ máy chủ.',
            'error'
          );
        },
      });
  }

  setTab(tab: SettingsTab): void {
    this.activeTab.set(tab);
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
  }

  onStatusFilterChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value as PaymentStatusFilter;
    this.statusFilter.set(value);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('ALL');
  }

  getUsageForMethod(method: PaymentMethod): PaymentMethodUsageStat {
    const stats = this.usageStatsByCode();
    return stats[method.code.toUpperCase()] ?? { orderCount: 0, totalRevenue: 0 };
  }

  getChannelBadgeLabel(code: string): string {
    const normalized = code.toUpperCase();
    if (normalized === 'CASH') return 'Tại Quầy POS';
    if (normalized === 'COD') return 'Checkout Online';
    return 'Online & POS';
  }

  /**
   * Mở Centered Modal tạo mới phương thức thanh toán (ERD Bảng 3.1)
   */
  openCreateModal(): void {
    this.editingMethod.set(null);
    this.formError.set(null);
    const nextOrder = this.paymentMethods().length + 1;

    this.methodForm.reset({
      code: '',
      name: '',
      icon: 'payments',
      displayOrder: nextOrder,
      description: '',
      instructions: '',
      isActive: true,
    });
    this.methodForm.controls.code.enable();
    this.isModalOpen.set(true);
  }

  /**
   * Mở Centered Modal chỉnh sửa phương thức thanh toán
   */
  openEditModal(method: PaymentMethod): void {
    this.editingMethod.set(method);
    this.formError.set(null);

    this.methodForm.reset({
      code: method.code,
      name: method.name,
      icon: method.icon || 'payments',
      displayOrder: method.displayOrder || 1,
      description: method.description,
      instructions: method.instructions ?? '',
      isActive: method.isActive,
    });
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.isSubmitting()) return;
    this.isModalOpen.set(false);
    this.editingMethod.set(null);
    this.formError.set(null);
  }

  onEscapeKey(): void {
    if (this.isModalOpen()) {
      this.closeModal();
    }
  }

  selectIcon(iconName: string): void {
    this.methodForm.controls.icon.setValue(iconName);
  }

  /**
   * Lưu phương thức thanh toán (Tạo mới hoặc Cập nhật) vào MongoDB
   */
  submitPaymentMethod(): void {
    if (this.methodForm.invalid) {
      this.methodForm.markAllAsTouched();
      this.formError.set(
        'Vui lòng kiểm tra và điền đầy đủ các trường bắt buộc hợp lệ.'
      );
      return;
    }

    const raw = this.methodForm.getRawValue();
    const payload: Partial<PaymentMethod> = {
      code: raw.code.trim().toUpperCase(),
      name: raw.name.trim(),
      icon: raw.icon.trim() || 'payments',
      displayOrder: Number(raw.displayOrder) || 1,
      description: raw.description.trim(),
      instructions: raw.instructions.trim(),
      isActive: Boolean(raw.isActive),
    };

    this.isSubmitting.set(true);
    this.formError.set(null);

    const editing = this.editingMethod();
    const request$ = editing
      ? this.apiService.updatePaymentMethod(editing.id, payload)
      : this.apiService.createPaymentMethod(payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (saved) => {
        if (editing) {
          this.paymentMethods.update((list) =>
            list.map((item) => (item.id === saved.id ? saved : item))
          );
          this.showToast(
            `Đã cập nhật phương thức "${saved.name}" (${saved.code}).`
          );
        } else {
          this.paymentMethods.update((list) => [...list, saved]);
          this.showToast(
            `Đã thêm phương thức thanh toán "${saved.name}" (${saved.code}).`
          );
        }
        this.isSubmitting.set(false);
        this.isModalOpen.set(false);
        this.editingMethod.set(null);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const msg =
          err?.error?.error ||
          err?.error?.message ||
          err?.message ||
          'Không thể lưu phương thức thanh toán. Vui lòng thử lại.';
        this.formError.set(msg);
      },
    });
  }

  /**
   * Bật / Tắt trực tiếp phương thức thanh toán qua PATCH /api/v1/payment-methods/:id/toggle
   */
  onToggleMethodStatus(method: PaymentMethod): void {
    if (this.togglingId() === method.id) return;

    const nextActive = !method.isActive;
    this.togglingId.set(method.id);

    this.apiService
      .togglePaymentMethod(method.id, nextActive)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.paymentMethods.update((list) =>
            list.map((item) => (item.id === method.id ? updated : item))
          );
          this.togglingId.set(null);
          this.showToast(
            `Đã ${updated.isActive ? 'kích hoạt' : 'tạm tắt'} phương thức "${updated.name}".`
          );
        },
        error: () => {
          this.togglingId.set(null);
          this.showToast(
            `Không thể đổi trạng thái cho "${method.name}". Vui lòng kiểm tra kết nối máy chủ.`,
            'error'
          );
        },
      });
  }

  /**
   * Lưu cấu hình vận hành cửa hàng & biểu phí vận chuyển
   */
  saveStoreConfig(): void {
    if (this.storeForm.invalid) {
      this.storeForm.markAllAsTouched();
      this.showToast(
        'Vui lòng điền đầy đủ thông tin cửa hàng và biểu phí hợp lệ.',
        'error'
      );
      return;
    }

    const config = this.storeForm.getRawValue();
    try {
      localStorage.setItem(STORE_CONFIG_STORAGE_KEY, JSON.stringify(config));
      this.showToast(
        'Đã lưu thông tin cửa hàng Authentic Haute Parfumerie & biểu phí vận chuyển.'
      );
    } catch {
      this.showToast('Không thể lưu cấu hình vào bộ nhớ trình duyệt.', 'error');
    }
  }

  /**
   * Khôi phục cấu hình cửa hàng mặc định chuẩn Authentic Haute Parfumerie
   */
  resetStoreDefaults(): void {
    this.storeForm.reset(DEFAULT_STORE_CONFIG);
    try {
      localStorage.setItem(
        STORE_CONFIG_STORAGE_KEY,
        JSON.stringify(DEFAULT_STORE_CONFIG)
      );
    } catch {
      // Ignore storage quota errors
    }
    this.showToast(
      'Đã khôi phục thông số mặc định của Authentic Haute Parfumerie.'
    );
  }

  private loadStoreConfig(): void {
    try {
      const raw = localStorage.getItem(STORE_CONFIG_STORAGE_KEY);
      if (!raw) {
        this.storeForm.reset(DEFAULT_STORE_CONFIG);
        return;
      }
      const parsed = JSON.parse(raw) as Partial<StoreOperationalConfig>;
      this.storeForm.reset({
        ...DEFAULT_STORE_CONFIG,
        ...parsed,
      });
    } catch {
      this.storeForm.reset(DEFAULT_STORE_CONFIG);
    }
  }

  showToast(message: string, type: 'success' | 'error' = 'success'): void {
    if (this.toastTimerId) {
      clearTimeout(this.toastTimerId);
    }
    this.toastType.set(type);
    this.toastMessage.set(message);
    this.toastTimerId = setTimeout(() => {
      this.toastMessage.set(null);
      this.toastTimerId = null;
    }, 3500);
  }
}
