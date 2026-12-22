// [FLOW-09] Marketing & CRM (Admin) — Quản lý Mã giảm giá Voucher (/admin/vouchers)
/**
 * @file vouchers.component.ts
 * @description Quản Lý Mã Giảm Giá (Admin Vouchers Management).
 * Tuân thủ 100% Sơ đồ ERD Bảng 3.2 `vouchers` & liên kết thực tế với Bảng 3.3 `orders`.
 * Hỗ trợ CRUD đầy đủ (Tạo, Sửa, Bật/Tắt, Xóa có xác nhận), Reactive Forms, xem trước mã trực tiếp,
 * danh sách đơn hàng đã áp dụng và xuất báo cáo CSV chuẩn UTF-8.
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
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { Voucher, VoucherDiscountType, isPercentVoucher } from '../../../core/models/voucher.model';
import { Order } from '../../../core/models/order.model';

export type VoucherComputedStatus = 'active' | 'upcoming' | 'paused' | 'exhausted' | 'expired';

export interface AdminVoucherView {
  raw: Voucher;
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: VoucherDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  usageLimit: number | null;
  usedCount: number;
  usagePercent: number;
  startDateStr: string;
  endDateStr: string;
  daysLeft: number | null;
  status: VoucherComputedStatus;
  statusLabel: string;
  isActive: boolean;
  appliedOrders: Order[];
  appliedRevenue: number;
  appliedDiscountTotal: number;
}

@Component({
  selector: 'app-admin-vouchers',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    CurrencyVndPipe,
    PaginationComponent,
  ],
  templateUrl: './vouchers.component.html',
  styleUrl: './vouchers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'handleEscape()',
  },
})
export class VouchersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly rawVouchers = signal<Voucher[]>([]);
  readonly rawOrders = signal<Order[]>([]);

  // Bộ lọc & phân trang
  readonly searchQuery = signal<string>('');
  readonly statusFilter = signal<'all' | VoucherComputedStatus>('all');
  readonly typeFilter = signal<'all' | VoucherDiscountType>('all');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(6);

  readonly hasActiveFilters = computed<boolean>(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.statusFilter() !== 'all' ||
      this.typeFilter() !== 'all',
  );

  // Slide-over Drawer (Tạo mới / Chỉnh sửa)
  readonly isDrawerOpen = signal<boolean>(false);
  readonly editingVoucherId = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly formError = signal<string | null>(null);

  // Modal xác nhận xóa
  readonly pendingDeleteVoucher = signal<AdminVoucherView | null>(null);
  readonly isDeleting = signal<boolean>(false);

  // Toast phản hồi
  readonly toastMessage = signal<string | null>(null);

  // Reactive Form chuẩn ERD Bảng 3.2 `vouchers` (ENUM PERCENT|FIXED, usage_limit tùy chọn)
  readonly voucherForm = this.fb.group({
    code: this.fb.nonNullable.control('', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]),
    description: this.fb.nonNullable.control('', [Validators.maxLength(255)]),
    discountType: this.fb.nonNullable.control<VoucherDiscountType>('PERCENT', [Validators.required]),
    discountValue: this.fb.nonNullable.control(15, [Validators.required, Validators.min(1)]),
    maxDiscount: this.fb.nonNullable.control(300000, [Validators.min(0)]),
    minOrderValue: this.fb.nonNullable.control(1000000, [Validators.min(0)]),
    usageLimit: this.fb.control<number | null>(null, [Validators.min(1)]),
    startDate: this.fb.nonNullable.control(this.toDateInputValue(new Date()), [Validators.required]),
    endDate: this.fb.nonNullable.control(
      this.toDateInputValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
      [Validators.required],
    ),
    isActive: this.fb.nonNullable.control(true),
  });

  // Preview signal đồng bộ theo form
  readonly formPreview = signal(this.voucherForm.getRawValue());

  ngOnInit(): void {
    this.voucherForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.formPreview.set(this.voucherForm.getRawValue());
      });

    this.refreshData(false);
  }

  refreshData(showFeedback = true): void {
    this.apiService
      .fetchVouchers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.rawVouchers.set(list || []);
        if (showFeedback) {
          this.showToast(`Đã đồng bộ ${(list || []).length} mã giảm giá từ máy chủ.`);
        }
      });

    this.apiService
      .fetchOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((orders) => {
        if (orders) {
          this.rawOrders.set(orders);
        }
      });
  }

  /**
   * Chuẩn hóa dữ liệu voucher kết hợp đơn hàng thực tế (ERD 3.2 × 3.3)
   */
  readonly vouchersList = computed<AdminVoucherView[]>(() => {
    const vouchers = this.rawVouchers();
    const orders = this.rawOrders().filter((o) => o.status !== 'CANCELLED');
    const now = Date.now();

    return vouchers.map((v) => {
      const startMs = v.startDate ? new Date(v.startDate).getTime() : 0;
      const rawExpiry = v.expiryDate || v.endDate;
      const endMs = rawExpiry ? new Date(rawExpiry).getTime() : Number.MAX_SAFE_INTEGER;
      const limit = v.usageLimit != null && v.usageLimit > 0 ? v.usageLimit : null;
      const appliedOrders = orders.filter(
        (o) =>
          o.voucherId === v.id ||
          (o.voucherCode && o.voucherCode.trim().toUpperCase() === v.code.trim().toUpperCase())
      );

      const used = Math.max(v.usedCount || 0, appliedOrders.length);
      const canonicalType: VoucherDiscountType = isPercentVoucher(v.discountType) ? 'PERCENT' : 'FIXED';

      let status: VoucherComputedStatus = 'active';
      let statusLabel = 'Đang hoạt động';

      if (!v.isActive) {
        status = 'paused';
        statusLabel = 'Tạm dừng';
      } else if (endMs < now) {
        status = 'expired';
        statusLabel = 'Đã hết hạn';
      } else if (startMs > now) {
        status = 'upcoming';
        statusLabel = 'Sắp diễn ra';
      } else if (limit !== null && used >= limit) {
        status = 'exhausted';
        statusLabel = 'Đã hết lượt';
      }

      const daysLeft =
        rawExpiry && endMs >= now ? Math.ceil((endMs - now) / (1000 * 60 * 60 * 24)) : null;

      const appliedRevenue = appliedOrders.reduce((sum, o) => sum + (o.finalTotal ?? 0), 0);
      const appliedDiscountTotal = appliedOrders.reduce(
        (sum, o) => sum + (o.discountAmount ?? 0),
        0
      );

      return {
        raw: v,
        id: v.id,
        code: v.code,
        title: v.title || v.code,
        description: v.description || '',
        discountType: canonicalType,
        discountValue: v.discountValue,
        minOrderValue: v.minOrderValue || 0,
        maxDiscount: v.maxDiscount,
        usageLimit: limit,
        usedCount: used,
        usagePercent: limit ? Math.min(100, Math.round((used / limit) * 100)) : 0,
        startDateStr: v.startDate ? new Date(v.startDate).toLocaleDateString('vi-VN') : '—',
        endDateStr: rawExpiry ? new Date(rawExpiry).toLocaleDateString('vi-VN') : '—',
        daysLeft,
        status,
        statusLabel,
        isActive: v.isActive,
        appliedOrders,
        appliedRevenue,
        appliedDiscountTotal,
      };
    });
  });

  // 4 KPI thực tế 100% từ MongoDB `vouchers` × `orders`
  readonly totalVouchersCount = computed(() => this.vouchersList().length);
  readonly activeVouchersCount = computed(
    () => this.vouchersList().filter((v) => v.status === 'active').length
  );
  readonly attentionCount = computed(
    () =>
      this.vouchersList().filter(
        (v) =>
          v.status === 'exhausted' ||
          v.status === 'expired' ||
          (v.status === 'active' && v.daysLeft !== null && v.daysLeft <= 7)
      ).length
  );
  readonly expiringSoonCount = computed(
    () =>
      this.vouchersList().filter(
        (v) => v.status === 'active' && v.daysLeft !== null && v.daysLeft <= 7
      ).length
  );
  readonly totalUsedCount = computed(() =>
    this.vouchersList().reduce((sum, v) => sum + v.usedCount, 0)
  );
  readonly totalLimitQuota = computed(() =>
    this.vouchersList().reduce((sum, v) => sum + (v.usageLimit ?? 0), 0)
  );
  readonly overallUsageRate = computed(() => {
    const limit = this.totalLimitQuota();
    return limit > 0 ? Math.round((this.totalUsedCount() / limit) * 100) : 0;
  });
  readonly realVoucherOrders = computed(() =>
    this.rawOrders().filter(
      (o) =>
        o.status !== 'CANCELLED' &&
        Boolean(o.voucherId || o.voucherCode || (o.discountAmount ?? 0) > 0)
    )
  );
  readonly realVoucherRevenue = computed(() =>
    this.realVoucherOrders().reduce((sum, o) => sum + (o.finalTotal ?? 0), 0)
  );
  readonly realVoucherDiscountTotal = computed(() =>
    this.realVoucherOrders().reduce((sum, o) => sum + (o.discountAmount ?? 0), 0)
  );

  // Danh sách đã lọc & phân trang
  readonly filteredVouchers = computed<AdminVoucherView[]>(() => {
    const q = this.searchQuery().toLowerCase().trim();
    const st = this.statusFilter();
    const tp = this.typeFilter();

    return this.vouchersList().filter((v) => {
      const matchQuery =
        !q ||
        v.code.toLowerCase().includes(q) ||
        v.title.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q);
      const matchStatus = st === 'all' || v.status === st;
      const matchType = tp === 'all' || v.discountType === tp;
      return matchQuery && matchStatus && matchType;
    });
  });

  readonly pagedVouchers = computed<AdminVoucherView[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredVouchers().slice(start, start + this.pageSize());
  });

  readonly editingVoucher = computed<AdminVoucherView | null>(() => {
    const id = this.editingVoucherId();
    if (!id) return null;
    return this.vouchersList().find((v) => v.id === id) || null;
  });

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('all');
    this.typeFilter.set('all');
    this.currentPage.set(1);
  }

  openCreateDrawer(): void {
    this.editingVoucherId.set(null);
    this.formError.set(null);
    const today = new Date();
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    this.voucherForm.reset({
      code: '',
      description: '',
      discountType: 'PERCENT',
      discountValue: 15,
      maxDiscount: 300000,
      minOrderValue: 1000000,
      usageLimit: null,
      startDate: this.toDateInputValue(today),
      endDate: this.toDateInputValue(nextMonth),
      isActive: true,
    });
    this.formPreview.set(this.voucherForm.getRawValue());
    this.isDrawerOpen.set(true);
  }

  openEditDrawer(v: AdminVoucherView): void {
    this.editingVoucherId.set(v.id);
    this.formError.set(null);
    const rawExpiry = v.raw.expiryDate || v.raw.endDate;
    this.voucherForm.reset({
      code: v.code,
      description: v.description,
      discountType: v.discountType,
      discountValue: v.discountValue,
      maxDiscount: v.maxDiscount ?? 0,
      minOrderValue: v.minOrderValue,
      usageLimit: v.usageLimit,
      startDate: this.toDateInputValue(v.raw.startDate ? new Date(v.raw.startDate) : new Date()),
      endDate: this.toDateInputValue(
        rawExpiry ? new Date(rawExpiry) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      ),
      isActive: v.isActive,
    });
    this.formPreview.set(this.voucherForm.getRawValue());
    this.isDrawerOpen.set(true);
  }

  closeDrawer(): void {
    this.isDrawerOpen.set(false);
    this.editingVoucherId.set(null);
    this.formError.set(null);
  }

  handleEscape(): void {
    if (this.isDrawerOpen()) {
      this.closeDrawer();
    }
  }

  generateRandomCode(): void {
    const prefixes = ['AUT', 'PRIVE', 'NICHE', 'SCENT', 'ATELIER'];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.voucherForm.controls.code.setValue(`${prefix}${suffix}`);
  }

  setDiscountType(type: VoucherDiscountType): void {
    this.voucherForm.controls.discountType.setValue(type);
    if (type === 'PERCENT' && this.voucherForm.controls.discountValue.value > 100) {
      this.voucherForm.controls.discountValue.setValue(15);
    } else if (type === 'FIXED' && this.voucherForm.controls.discountValue.value <= 100) {
      this.voucherForm.controls.discountValue.setValue(200000);
    }
  }

  submitVoucherForm(): void {
    this.formError.set(null);
    if (this.voucherForm.invalid) {
      this.voucherForm.markAllAsTouched();
      this.formError.set('Vui lòng kiểm tra lại các trường bắt buộc (mã ≥ 3 ký tự, giá trị giảm > 0).');
      return;
    }

    const val = this.voucherForm.getRawValue();
    const cleanCode = val.code.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{3,50}$/.test(cleanCode)) {
      this.formError.set('Mã voucher chỉ gồm chữ in hoa không dấu, số, dấu gạch ngang (-) hoặc gạch dưới (_).');
      return;
    }

    if (val.discountType === 'PERCENT' && val.discountValue > 100) {
      this.formError.set('Mức giảm theo phần trăm không được vượt quá 100%.');
      return;
    }

    const startIso = new Date(`${val.startDate}T00:00:00`).toISOString();
    const endIso = new Date(`${val.endDate}T23:59:59`).toISOString();
    if (new Date(endIso).getTime() <= new Date(startIso).getTime()) {
      this.formError.set('Ngày hết hạn phải sau ngày bắt đầu hiệu lực.');
      return;
    }

    const parsedLimit =
      val.usageLimit !== null && val.usageLimit !== undefined && Number(val.usageLimit) > 0
        ? Math.floor(Number(val.usageLimit))
        : null;

    const payload: Partial<Voucher> = {
      code: cleanCode,
      description: val.description.trim(),
      discountType: val.discountType,
      discountValue: Number(val.discountValue),
      minOrderValue: Math.max(0, Number(val.minOrderValue) || 0),
      maxDiscount:
        val.discountType === 'PERCENT' && Number(val.maxDiscount) > 0
          ? Number(val.maxDiscount)
          : undefined,
      usageLimit: parsedLimit,
      startDate: startIso,
      expiryDate: endIso,
      endDate: endIso,
      isActive: val.isActive,
    };

    this.isSaving.set(true);
    const editId = this.editingVoucherId();

    if (editId) {
      this.apiService
        .updateVoucher(editId, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((updated) => {
          this.isSaving.set(false);
          if (updated) {
            this.rawVouchers.update((list) =>
              list.map((item) => (item.id === editId ? updated : item))
            );
            this.closeDrawer();
            this.showToast(`Đã cập nhật mã giảm giá ${updated.code} thành công.`);
          } else {
            this.formError.set('Không thể cập nhật mã. Hãy kiểm tra quyền Admin hoặc khởi động lại Backend.');
          }
        });
    } else {
      this.apiService
        .createVoucher(payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((created) => {
          this.isSaving.set(false);
          if (created) {
            this.rawVouchers.update((list) => [created, ...list]);
            this.closeDrawer();
            this.showToast(`Đã tạo mã giảm giá ${created.code} và lưu vào cơ sở dữ liệu.`);
          } else {
            this.formError.set('Không thể tạo mã (mã có thể đã tồn tại hoặc Backend cần khởi động lại).');
          }
        });
    }
  }

  toggleVoucherStatus(v: AdminVoucherView): void {
    const nextActive = !v.isActive;
    this.apiService
      .updateVoucher(v.id, { isActive: nextActive })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((updated) => {
        if (updated) {
          this.rawVouchers.update((list) =>
            list.map((item) => (item.id === v.id ? updated : item))
          );
          this.showToast(
            nextActive
              ? `Đã kích hoạt mã giảm giá ${v.code}.`
              : `Đã tạm dừng mã giảm giá ${v.code}.`
          );
        } else {
          this.showToast('Không thể cập nhật trạng thái mã. Hãy khởi động lại Backend nếu vừa thêm API.');
        }
      });
  }

  requestDelete(v: AdminVoucherView): void {
    this.pendingDeleteVoucher.set(v);
  }

  cancelDelete(): void {
    this.pendingDeleteVoucher.set(null);
  }

  confirmDelete(): void {
    const target = this.pendingDeleteVoucher();
    if (!target || this.isDeleting()) return;

    this.isDeleting.set(true);
    this.apiService
      .deleteVoucher(target.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        this.isDeleting.set(false);
        if (res.success) {
          this.rawVouchers.update((list) => list.filter((item) => item.id !== target.id));
          this.pendingDeleteVoucher.set(null);
          this.showToast(`Đã xóa vĩnh viễn mã giảm giá ${target.code}.`);
        } else {
          this.showToast('Không thể xóa mã giảm giá. Vui lòng thử lại.');
        }
      });
  }

  copyCode(code: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => { });
    }
    this.showToast(`Đã sao chép mã ${code}.`);
  }

  exportVouchersCsv(): void {
    const list = this.filteredVouchers();
    const rows = [
      [
        'Mã Voucher',
        'Tên Chương Trình',
        'Mô Tả',
        'Loại Giảm',
        'Giá Trị Giảm',
        'Giảm Tối Đa',
        'Đơn Tối Thiểu',
        'Đã Dùng',
        'Giới Hạn',
        'Bắt Đầu',
        'Hết Hạn',
        'Trạng Thái',
      ],
      ...list.map((v) => [
        v.code,
        v.title,
        v.description,
        v.discountType === 'PERCENT' ? 'Phần trăm (%)' : 'Tiền cố định (VNĐ)',
        String(v.discountValue),
        v.maxDiscount ? String(v.maxDiscount) : '',
        String(v.minOrderValue),
        String(v.usedCount),
        v.usageLimit !== null ? String(v.usageLimit) : 'Không giới hạn',
        v.startDateStr,
        v.endDateStr,
        v.statusLabel,
      ]),
    ];

    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `authentic-vouchers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Đã xuất file CSV gồm ${list.length} mã giảm giá.`);
  }

  private toDateInputValue(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) {
        this.toastMessage.set(null);
      }
    }, 3500);
  }
}
