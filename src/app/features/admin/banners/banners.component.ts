// [FLOW-09] Marketing & CRM (Admin) — Quản lý Banner quảng cáo Trang chủ (/admin/banners)
/**
 * @file banners.component.ts
 * @description Quản lý Banner Quảng Cáo (Bảng 4.2 `banner` trong ERD 19 bảng).
 * Hỗ trợ 3 vị trí: HOME_SLIDER, HOME_MIDDLE, SIDEBAR; sắp xếp sort_order, hẹn lịch start_date/end_date,
 * tải ảnh trực tiếp từ máy hoặc dán URL, xóa mềm (is_active = false).
 */

import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  OnInit,
  DestroyRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import type {
  Banner,
  BannerPosition,
  BannerComputedStatus,
} from '../../../core/models/banner.model';

export interface AdminBannerView extends Banner {
  positionLabel: string;
  computedStatus: BannerComputedStatus;
  statusLabel: string;
  scheduleLabel: string;
}

export interface TargetLinkOption {
  value: string;
  label: string;
}

const PRESET_TARGET_LINKS: readonly TargetLinkOption[] = [
  { value: '', label: 'Không gắn liên kết' },
  { value: '/products', label: 'Tất cả sản phẩm (/products)' },
  { value: '/products?sort=newest', label: 'Sản phẩm mới nhất (/products?sort=newest)' },
  { value: '/products?gender=nam', label: 'Nước hoa Nam (/products?gender=nam)' },
  { value: '/products?gender=nu', label: 'Nước hoa Nữ (/products?gender=nu)' },
  { value: '/products?gender=unisex', label: 'Nước hoa Unisex (/products?gender=unisex)' },
  { value: '/gifts', label: 'Bộ quà tặng (/gifts)' },
  { value: '/brands', label: 'Thương hiệu (/brands)' },
  { value: '/promotions', label: 'Ưu đãi & Mã giảm giá (/promotions)' },
  { value: '/knowledge', label: 'Kiến thức nước hoa (/knowledge)' },
];

const POSITION_LABELS: Record<BannerPosition, string> = {
  HOME_SLIDER: 'Slider Trang Chủ',
  HOME_MIDDLE: 'Giữa Trang Chủ',
  SIDEBAR: 'Thanh Bên Sản Phẩm',
};

@Component({
  selector: 'app-admin-banners',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, PaginationComponent],
  templateUrl: './banners.component.html',
  styleUrl: './banners.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'handleEscape()',
  },
})
export class BannersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly rawBanners = signal<Banner[]>([]);
  readonly isLoading = signal<boolean>(false);

  // Bộ lọc & phân trang
  readonly searchQuery = signal<string>('');
  readonly statusFilter = signal<'all' | BannerComputedStatus>('all');
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(6);

  readonly hasActiveFilters = computed<boolean>(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.statusFilter() !== 'all'
  );

  // Modal Tạo / Sửa
  readonly isModalOpen = signal<boolean>(false);
  readonly editingBannerId = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly formError = signal<string | null>(null);
  readonly uploadError = signal<string | null>(null);

  // Toast phản hồi
  readonly toastMessage = signal<string | null>(null);

  readonly bannerForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    image: ['', [Validators.required]],
    linkUrl: ['', [Validators.maxLength(255)]],
    position: ['HOME_SLIDER' as BannerPosition, [Validators.required]],
    sortOrder: [0, [Validators.required, Validators.min(0)]],
    startDate: [''],
    endDate: [''],
    isActive: [true],
  });

  readonly formPreview = signal(this.bannerForm.getRawValue());
  readonly productTargetLinks = signal<TargetLinkOption[]>([]);

  readonly targetLinkOptions = computed<readonly TargetLinkOption[]>(() => {
    const baseOptions: TargetLinkOption[] = [...PRESET_TARGET_LINKS, ...this.productTargetLinks()];
    const currentVal = (this.formPreview().linkUrl || '').trim();
    if (!currentVal || baseOptions.some((opt) => opt.value === currentVal)) {
      return baseOptions;
    }
    return [...baseOptions, { value: currentVal, label: `Đường dẫn hiện tại (${currentVal})` }];
  });

  ngOnInit(): void {
    this.bannerForm.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.formPreview.set(this.bannerForm.getRawValue()));

    this.apiService
      .fetchProducts()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((products) => {
        const opts: TargetLinkOption[] = (products || [])
          .filter((p) => p.isActive !== false)
          .map((p) => ({
            value: `/products/${p.id}`,
            label: `Sản phẩm: ${p.brand} — ${p.name} (/products/${p.id})`,
          }));
        this.productTargetLinks.set(opts);
      });

    this.loadBanners();
  }

  loadBanners(showToast = false): void {
    this.isLoading.set(true);
    this.apiService
      .fetchBanners({ includeInactive: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.isLoading.set(false);
        this.rawBanners.set(list || []);
        if (showToast) {
          this.showToast(`Đã làm mới ${list.length} banner từ hệ thống.`);
        }
      });
  }

  private computeStatus(b: Banner): BannerComputedStatus {
    if (!b.isActive) return 'inactive';
    const now = Date.now();
    if (b.startDate) {
      const startMs = new Date(b.startDate).getTime();
      if (Number.isFinite(startMs) && startMs > now) return 'scheduled';
    }
    if (b.endDate) {
      const endMs = new Date(b.endDate).getTime();
      if (Number.isFinite(endMs) && endMs < now) return 'expired';
    }
    return 'live';
  }

  private formatDateShort(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('vi-VN');
  }

  private toDateInputValue(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  }

  readonly allBanners = computed<AdminBannerView[]>(() => {
    const statusLabels: Record<BannerComputedStatus, string> = {
      live: 'Đang hiển thị',
      scheduled: 'Sắp diễn ra',
      expired: 'Đã hết hạn',
      inactive: 'Đang tắt',
    };

    return this.rawBanners().map((b) => {
      const computedStatus = this.computeStatus(b);
      const startStr = this.formatDateShort(b.startDate);
      const endStr = this.formatDateShort(b.endDate);
      let scheduleLabel = 'Hiển thị liên tục';
      if (startStr && endStr) {
        scheduleLabel = `${startStr} – ${endStr}`;
      } else if (startStr) {
        scheduleLabel = `Từ ${startStr}`;
      } else if (endStr) {
        scheduleLabel = `Đến ${endStr}`;
      }

      return {
        ...b,
        positionLabel: POSITION_LABELS[b.position] || b.position,
        computedStatus,
        statusLabel: statusLabels[computedStatus],
        scheduleLabel,
      };
    });
  });

  // 4 KPI thực tế
  readonly totalBannersCount = computed(() => this.allBanners().length);
  readonly liveBannersCount = computed(
    () => this.allBanners().filter((b) => b.computedStatus === 'live').length
  );
  readonly scheduledOrExpiredCount = computed(
    () =>
      this.allBanners().filter(
        (b) => b.computedStatus === 'scheduled' || b.computedStatus === 'expired'
      ).length
  );
  readonly inactiveBannersCount = computed(
    () => this.allBanners().filter((b) => b.computedStatus === 'inactive').length
  );

  readonly filteredBanners = computed<AdminBannerView[]>(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const st = this.statusFilter();

    return this.allBanners().filter((b) => {
      const matchQ =
        !q ||
        b.title.toLowerCase().includes(q) ||
        (b.linkUrl || '').toLowerCase().includes(q) ||
        b.id.toLowerCase().includes(q);
      const matchSt = st === 'all' || b.computedStatus === st;
      return matchQ && matchSt;
    });
  });

  readonly pagedBanners = computed<AdminBannerView[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredBanners().slice(start, start + this.pageSize());
  });

  onFilterChange(): void {
    this.currentPage.set(1);
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('all');
    this.currentPage.set(1);
  }

  openCreateModal(): void {
    this.editingBannerId.set(null);
    this.formError.set(null);
    this.uploadError.set(null);
    this.bannerForm.reset({
      title: '',
      image: '',
      linkUrl: '/products',
      position: 'HOME_SLIDER',
      sortOrder: this.allBanners().length,
      startDate: '',
      endDate: '',
      isActive: true,
    });
    this.formPreview.set(this.bannerForm.getRawValue());
    this.isModalOpen.set(true);
  }

  openEditModal(banner: AdminBannerView): void {
    this.editingBannerId.set(banner.id);
    this.formError.set(null);
    this.uploadError.set(null);
    this.bannerForm.reset({
      title: banner.title,
      image: banner.image,
      linkUrl: banner.linkUrl || '',
      position: 'HOME_SLIDER',
      sortOrder: banner.sortOrder ?? 0,
      startDate: this.toDateInputValue(banner.startDate),
      endDate: this.toDateInputValue(banner.endDate),
      isActive: banner.isActive !== false,
    });
    this.formPreview.set(this.bannerForm.getRawValue());
    this.isModalOpen.set(true);
  }

  closeModal(): void {
    if (this.isSaving()) return;
    this.isModalOpen.set(false);
    this.editingBannerId.set(null);
    this.formError.set(null);
    this.uploadError.set(null);
  }

  handleEscape(): void {
    if (this.isModalOpen()) {
      this.closeModal();
    }
  }

  clearBannerImage(): void {
    this.bannerForm.controls.image.setValue('');
    this.uploadError.set(null);
  }

  /**
   * Khi Admin dán URL ảnh mới (https://... hoặc /images/...), tự động thay thế toàn bộ giá trị cũ
   * để tránh bị nối chuỗi `/images/cu.jpghttps://moi...`.
   */
  onBannerImagePaste(event: ClipboardEvent): void {
    const pasted = event.clipboardData?.getData('text')?.trim() || '';
    if (/^(https?:\/\/|\/images\/|data:image\/)/i.test(pasted)) {
      event.preventDefault();
      this.bannerForm.controls.image.setValue(pasted);
      this.uploadError.set(null);
    }
  }

  onBannerFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      this.uploadError.set('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.uploadError.set('Dung lượng ảnh không được vượt quá 2MB.');
      input.value = '';
      return;
    }

    this.uploadError.set(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.bannerForm.controls.image.setValue(reader.result);
      }
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  submitBannerForm(): void {
    if (this.bannerForm.invalid) {
      this.bannerForm.markAllAsTouched();
      this.formError.set('Vui lòng nhập đầy đủ tiêu đề và hình ảnh banner.');
      return;
    }

    const raw = this.bannerForm.getRawValue();
    if (raw.startDate && raw.endDate && raw.endDate < raw.startDate) {
      this.formError.set('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.');
      return;
    }

    const payload = {
      title: raw.title.trim(),
      image: raw.image.trim(),
      linkUrl: raw.linkUrl.trim(),
      position: raw.position,
      sortOrder: Math.max(0, Number(raw.sortOrder) || 0),
      startDate: raw.startDate ? new Date(`${raw.startDate}T00:00:00`).toISOString() : null,
      endDate: raw.endDate ? new Date(`${raw.endDate}T23:59:59`).toISOString() : null,
      isActive: raw.isActive,
    };

    this.isSaving.set(true);
    this.formError.set(null);

    const editId = this.editingBannerId();
    const request$ = editId
      ? this.apiService.updateBanner(editId, payload)
      : this.apiService.createBanner(payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((res) => {
      this.isSaving.set(false);
      if (res.success && res.data) {
        this.isModalOpen.set(false);
        this.editingBannerId.set(null);
        this.loadBanners();
        this.showToast(
          editId ? `Đã cập nhật banner "${payload.title}".` : `Đã tạo mới banner "${payload.title}".`
        );
      } else {
        this.formError.set(res.message || 'Không thể lưu banner lúc này.');
      }
    });
  }

  toggleBannerActive(banner: AdminBannerView, event: Event): void {
    event.stopPropagation();
    const nextState = !banner.isActive;
    this.apiService
      .updateBanner(banner.id, { isActive: nextState })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        if (res.success) {
          this.rawBanners.update((list) =>
            list.map((b) => (b.id === banner.id ? { ...b, isActive: nextState } : b))
          );
          this.showToast(
            nextState
              ? `Đã bật hiển thị banner "${banner.title}".`
              : `Đã tạm tắt banner "${banner.title}".`
          );
        }
      });
  }

  adjustSortOrder(banner: AdminBannerView, delta: number, event: Event): void {
    event.stopPropagation();
    const nextOrder = Math.max(0, (banner.sortOrder ?? 0) + delta);
    if (nextOrder === banner.sortOrder) return;

    this.apiService
      .updateBanner(banner.id, { sortOrder: nextOrder })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => {
        if (res.success) {
          this.loadBanners();
          this.showToast(`Đã đổi thứ tự "${banner.title}" thành #${nextOrder}.`);
        }
      });
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(null), 3500);
  }
}
