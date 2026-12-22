// [FLOW-10] Báo cáo & Cài đặt (Admin) — Cấu hình thông tin cửa hàng & bật/tắt Phương thức thanh toán (/admin/settings)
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
  ElementRef,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { StoreConfigService } from '../../../core/services/store-config.service';
import { PaymentMethod } from '../../../core/models/payment-method.model';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import {
  SettingsTab,
  PaymentStatusFilter,
  PaymentMethodUsageStat,
  StoreOperationalConfig,
  DEFAULT_STORE_CONFIG,
  VIETQR_SUPPORTED_BANKS,
} from './models/settings.model';

@Component({
  selector: 'app-admin-settings',
  imports: [CommonModule, ReactiveFormsModule, CurrencyVndPipe],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscapeKey()',
  },
})
export class SettingsComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly storeConfigService = inject(StoreConfigService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly supportedBanks = VIETQR_SUPPORTED_BANKS;
  readonly qrPreviewTick = signal<number>(0);

  private readonly pmCodeInput =
    viewChild<ElementRef<HTMLInputElement>>('pmCodeInput');
  private readonly pmNameInput =
    viewChild<ElementRef<HTMLInputElement>>('pmNameInput');

  private toastTimerId: ReturnType<typeof setTimeout> | null = null;
  private focusTimerId: ReturnType<typeof setTimeout> | null = null;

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

  readonly hasActiveFilters = computed<boolean>(
    () => this.searchQuery().trim().length > 0 || this.statusFilter() !== 'ALL',
  );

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
    bankBin: [DEFAULT_STORE_CONFIG.bankBin, [Validators.required]],
    bankName: [DEFAULT_STORE_CONFIG.bankName, [Validators.required]],
    bankBranch: [DEFAULT_STORE_CONFIG.bankBranch],
    bankAccountNumber: [
      DEFAULT_STORE_CONFIG.bankAccountNumber,
      [Validators.required, Validators.pattern(/^[0-9A-Za-z\s]{6,25}$/)],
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
  readonly usageStatsByCode = computed<Record<string, PaymentMethodUsageStat>>(
    () => {
      const orders = this.apiService.orders();
      const stats: Record<string, PaymentMethodUsageStat> = {};

      for (const order of orders) {
        if (order.status === 'CANCELLED') continue;
        const rawCode = (order.paymentMethod || '').trim().toUpperCase();
        const rawId = (order.paymentMethodId || '').trim().toLowerCase();

        const key =
          rawCode || rawId.replace(/^pm-/, '').toUpperCase() || 'UNKNOWN';

        if (!stats[key]) {
          stats[key] = { orderCount: 0, totalRevenue: 0 };
        }
        stats[key].orderCount += 1;
        stats[key].totalRevenue += Number(order.finalTotal ?? 0);
      }

      return stats;
    }
  );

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

  // Danh sách phương thức thanh toán sau khi lọc & sắp xếp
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

  /**
   * Ảnh VietQR động chuẩn NAPAS247 xem trước trực tiếp từ dữ liệu đang nhập trong form
   */
  readonly livePreviewQrUrl = computed<string>(() => {
    this.qrPreviewTick();
    const raw = this.storeForm.getRawValue();
    return this.storeConfigService.buildVietQrUrl({
      amount: 50000,
      addInfo: 'TEST AUTHENTIC',
      template: 'compact2',
      override: {
        bankBin: raw.bankBin,
        bankAccountNumber: raw.bankAccountNumber,
        bankAccountHolder: raw.bankAccountHolder,
      },
    });
  });

  readonly livePreviewBankLabel = computed<string>(() => {
    this.qrPreviewTick();
    const bin = this.storeForm.controls.bankBin.value;
    const bank = this.storeConfigService.findBankByBin(bin);
    return bank ? `${bank.shortName} (BIN ${bank.bin})` : bin;
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.clearTimers();
    });

    this.storeForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.qrPreviewTick.update((v) => v + 1);
      });

    this.loadStoreConfig();
    this.loadPaymentMethods();
  }

  onBankBinChange(): void {
    const bin = this.storeForm.controls.bankBin.value;
    const bank = this.storeConfigService.findBankByBin(bin);
    if (bank) {
      this.storeForm.patchValue({
        bankName: bank.shortName,
        bankBranch: bank.fullName,
      });
    }
    this.qrPreviewTick.update((v) => v + 1);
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
    const value = (event.target as HTMLSelectElement)
      .value as PaymentStatusFilter;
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

    this.methodForm.reset({
      code: '',
      name: '',
      description: '',
      instructions: '',
      isActive: true,
    });
    this.isModalOpen.set(true);
    this.focusModalField('code');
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
      description: method.description,
      instructions: method.instructions ?? '',
      isActive: method.isActive,
    });
    this.isModalOpen.set(true);
    this.focusModalField('name');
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
    const editing = this.editingMethod();
    const normalizedCode = raw.code.trim().toUpperCase();
    const normalizedName = raw.name.trim().toLowerCase();

    const duplicate = this.paymentMethods().find(
      (m) =>
        m.id !== editing?.id &&
        (m.code.trim().toUpperCase() === normalizedCode ||
          m.name.trim().toLowerCase() === normalizedName)
    );
    if (duplicate) {
      this.formError.set(
        duplicate.name.trim().toLowerCase() === normalizedName
          ? `Tên phương thức "${raw.name.trim()}" đã tồn tại (ERD payment_methods.name UNIQUE).`
          : `Mã phương thức "${normalizedCode}" đã tồn tại.`
      );
      return;
    }

    const payload: Partial<PaymentMethod> = {
      code: normalizedCode,
      name: raw.name.trim(),
      icon: editing?.icon || 'payments',
      displayOrder: editing?.displayOrder ?? this.paymentMethods().length + 1,
      description: raw.description.trim(),
      instructions: raw.instructions.trim(),
      isActive: Boolean(raw.isActive),
    };

    this.isSubmitting.set(true);
    this.formError.set(null);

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
   * Lưu cấu hình vận hành cửa hàng, tài khoản VietQR & biểu phí vận chuyển vào StoreConfigService
   */
  saveStoreConfig(): void {
    if (this.storeForm.invalid) {
      this.storeForm.markAllAsTouched();
      this.showToast(
        'Vui lòng điền đầy đủ thông tin cửa hàng và tài khoản ngân hàng hợp lệ.',
        'error'
      );
      return;
    }

    const raw = this.storeForm.getRawValue();
    this.storeConfigService.updateConfig(raw);
    this.storeForm.patchValue(this.storeConfigService.config(), {
      emitEvent: false,
    });
    this.qrPreviewTick.update((v) => v + 1);
    const saved = this.storeConfigService.config();
    this.showToast(
      `Đã lưu cấu hình & đồng bộ VietQR (${saved.bankName} • ${saved.bankAccountNumber}) tới Checkout và POS.`
    );
  }

  /**
   * Khôi phục cấu hình cửa hàng mặc định (Timo 963388 • 0708411705 • TRUONG QUOC KHANH)
   */
  resetStoreDefaults(): void {
    const fresh = this.storeConfigService.resetDefaults();
    this.storeForm.reset(fresh);
    this.qrPreviewTick.update((v) => v + 1);
    this.showToast(
      'Đã khôi phục cấu hình mặc định (Timo 963388 • 0708411705 • TRUONG QUOC KHANH).'
    );
  }

  private focusModalField(target: 'code' | 'name'): void {
    if (this.focusTimerId) {
      clearTimeout(this.focusTimerId);
    }
    this.focusTimerId = setTimeout(() => {
      const ref = target === 'code' ? this.pmCodeInput() : this.pmNameInput();
      ref?.nativeElement.focus();
      this.focusTimerId = null;
    }, 30);
  }

  private clearTimers(): void {
    if (this.toastTimerId) {
      clearTimeout(this.toastTimerId);
      this.toastTimerId = null;
    }
    if (this.focusTimerId) {
      clearTimeout(this.focusTimerId);
      this.focusTimerId = null;
    }
  }

  private loadStoreConfig(): void {
    this.storeForm.reset(this.storeConfigService.config());
    this.qrPreviewTick.update((v) => v + 1);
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
