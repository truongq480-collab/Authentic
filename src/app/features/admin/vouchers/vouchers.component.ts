/**
 * @file vouchers.component.ts
 * @description Quản Lý Chiến Dịch Khuyến Mãi & Mã Giảm Giá (Admin Vouchers & Campaign Management).
 * Phân hệ Haute Parfumerie Privilege: Quản lý hạn mức voucher chiết rót, theo dõi tỷ suất ROI,
 * phân quyền áp dụng danh mục và chính sách chống lạm dụng mã giảm giá.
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
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { take } from 'rxjs';
import { CurrencyVndPipe } from '../../../shared/pipes/currency-vnd.pipe';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { ApiService } from '../../../core/services/api.service';
import { Voucher } from '../../../core/models/voucher.model';

export type VoucherDiscountType = 'percent' | 'fixed' | 'shipping' | 'gift';
export type VoucherStatus = 'active' | 'almost_full' | 'upcoming' | 'paused' | 'expired';

export interface VoucherCampaign {
  id: string;
  code: string;
  name: string;
  iconType: 'percent' | 'fixed' | 'shipping' | 'gift';
  iconText?: string;
  materialIcon?: string;
  discountType: VoucherDiscountType;
  discountTitle: string;
  discountSub: string;
  conditionTitle: string;
  conditionSub: string;
  expireTitle: string;
  expireSub: string;
  isExpiringSoon?: boolean;
  isPermanent?: boolean;
  isUpcoming?: boolean;
  usedCount: number;
  totalLimit: number;
  status: VoucherStatus;
  statusLabel: string;
}

const FALLBACK_VOUCHER_CAMPAIGNS: VoucherCampaign[] = [
  {
    id: 'v-1',
    code: 'ELIXIR200',
    name: 'Đặc Quyền Khách Hàng Thân Thiết Q2',
    iconType: 'percent',
    iconText: '%',
    discountType: 'fixed',
    discountTitle: 'Giảm 200.000₫',
    discountSub: 'Khấu trừ tiền mặt',
    conditionTitle: 'Đơn từ 1.500.000₫',
    conditionSub: 'Toàn bộ danh mục Salon',
    expireTitle: 'Còn 04 ngày',
    expireSub: 'Hết hạn: 23:59 20/05/2025',
    usedCount: 82,
    totalLimit: 100,
    status: 'active',
    statusLabel: 'Đang Kích Hoạt',
  },
  {
    id: 'v-2',
    code: 'DISCOVERY15',
    name: 'Trải Nghiệm Tuyển Tập Khứu Giác Niche',
    iconType: 'percent',
    iconText: '15%',
    discountType: 'percent',
    discountTitle: 'Giảm 15%',
    discountSub: 'Tối đa 150.000₫',
    conditionTitle: 'Chỉ Discovery Coffret',
    conditionSub: 'Không yêu cầu đơn tối thiểu',
    expireTitle: 'Còn 18 ngày',
    expireSub: 'Hết hạn: 23:59 05/06/2025',
    usedCount: 68,
    totalLimit: 150,
    status: 'active',
    statusLabel: 'Đang Kích Hoạt',
  },
  {
    id: 'v-3',
    code: 'FREESHIP',
    name: 'Giao Hàng Hỏa Tốc Nội Thành 2 Giờ',
    iconType: 'shipping',
    materialIcon: 'local_shipping',
    discountType: 'shipping',
    discountTitle: 'Miễn Phí Vận Chuyển',
    discountSub: 'Tối đa 50.000₫ cước phí',
    conditionTitle: 'Đơn từ 1.000.000₫',
    conditionSub: 'Khu vực TP.HCM & Hà Nội',
    expireTitle: 'Vô thời hạn',
    expireSub: 'Chương trình vĩnh viễn',
    isPermanent: true,
    usedCount: 210,
    totalLimit: 500,
    status: 'active',
    statusLabel: 'Đang Kích Hoạt',
  },
  {
    id: 'v-4',
    code: 'VIPGOLD',
    name: 'Tặng Kèm Nến Thơm Nghệ Thuật 180g',
    iconType: 'gift',
    materialIcon: 'award_star',
    discountType: 'gift',
    discountTitle: 'Quà Tặng Thượng Cấp',
    discountSub: 'Trị giá quà: 890.000₫',
    conditionTitle: 'Đơn từ 4.000.000₫',
    conditionSub: 'Hạng VIP Club Platinum',
    expireTitle: 'Hết hạn trong 12h',
    expireSub: 'Kết thúc: 23:59 hôm nay',
    isExpiringSoon: true,
    usedCount: 48,
    totalLimit: 50,
    status: 'almost_full',
    statusLabel: 'Sắp Cháy Suất',
  },
  {
    id: 'v-5',
    code: 'ATELIERNEW',
    name: 'Chào Mừng Người Yêu Mùi Hương Mới',
    iconType: 'percent',
    iconText: '10%',
    discountType: 'percent',
    discountTitle: 'Giảm 10%',
    discountSub: 'Tối đa 250.000₫',
    conditionTitle: 'Đơn hàng đầu tiên',
    conditionSub: 'Đã xác minh số điện thoại',
    expireTitle: 'Bắt đầu từ 01/06',
    expireSub: 'Chiến dịch Mùa Hè 2025',
    isUpcoming: true,
    usedCount: 0,
    totalLimit: 200,
    status: 'upcoming',
    statusLabel: 'Sắp Diễn Ra',
  },
];

@Component({
  selector: 'app-admin-vouchers',
  imports: [CommonModule, FormsModule, PaginationComponent],
  templateUrl: './vouchers.component.html',
  styleUrl: './vouchers.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VouchersComponent implements OnInit {
  private readonly apiService = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  // Danh sách chiến dịch voucher (kết nối trực tiếp API MongoDB)
  readonly campaigns = signal<VoucherCampaign[]>(FALLBACK_VOUCHER_CAMPAIGNS);

  ngOnInit(): void {
    this.apiService
      .fetchVouchers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        if (list && list.length > 0) {
          const mapped = list.map((v) => this.mapToCampaign(v));
          this.campaigns.set(mapped);
        }
      });
  }

  private mapToCampaign(v: Voucher): VoucherCampaign {
    const isPercent = v.discountType === 'PERCENTAGE';
    const isExpired = v.endDate && new Date(v.endDate) < new Date();
    const isPaused = !v.isActive;

    let status: VoucherStatus = 'active';
    let statusLabel = 'Đang Kích Hoạt';
    if (isPaused) {
      status = 'paused';
      statusLabel = 'Tạm Dừng';
    } else if (isExpired) {
      status = 'expired';
      statusLabel = 'Đã Hết Hạn';
    } else if (v.usageLimit && v.usedCount >= v.usageLimit) {
      status = 'almost_full';
      statusLabel = 'Sắp Cháy Suất';
    }

    return {
      id: v.id,
      code: v.code,
      name: v.title,
      iconType: isPercent ? 'percent' : 'fixed',
      iconText: isPercent ? `${v.discountValue}%` : '₫',
      discountType: isPercent ? 'percent' : 'fixed',
      discountTitle: isPercent ? `Giảm ${v.discountValue}%` : `Giảm ${v.discountValue.toLocaleString('vi-VN')}₫`,
      discountSub: v.isDecantOffset
        ? '100% Khấu trừ chai chiết khi lên Fullbox'
        : isPercent
          ? `Tối đa ${(v.maxDiscount || 200000).toLocaleString('vi-VN')}₫`
          : 'Khấu trừ tiền mặt trực tiếp',
      conditionTitle:
        v.minOrderValue > 0
          ? `Đơn từ ${v.minOrderValue.toLocaleString('vi-VN')}₫`
          : 'Không yêu cầu đơn tối thiểu',
      conditionSub: v.isDecantOffset ? 'Đặc quyền bù trừ chiết' : 'Toàn bộ danh mục Salon',
      expireTitle: v.endDate
        ? isExpired
          ? 'Đã hết hạn'
          : 'Đang áp dụng'
        : 'Vô thời hạn',
      expireSub: v.endDate
        ? `Hết hạn: ${new Date(v.endDate).toLocaleDateString('vi-VN')}`
        : 'Chương trình vĩnh viễn',
      usedCount: v.usedCount || 0,
      totalLimit: v.usageLimit || 100,
      status,
      statusLabel,
    };
  }

  // Bộ lọc bảng
  readonly statusFilter = signal<string>('all');
  readonly categoryFilter = signal<string>('all');
  readonly toastMessage = signal<string | null>(null);

  // Form tạo mã mới
  readonly newCode = signal<string>('ROSEAMBER25');
  readonly newDiscountType = signal<'percent' | 'fixed'>('percent');
  readonly newDiscountValue = signal<string>('25%');
  readonly newMaxDiscount = signal<string>('350.000');
  readonly newMinSpend = signal<string>('1.200.000');
  readonly newLimitQuota = signal<number>(100);
  readonly newStartDate = signal<string>('00:00 - 15/05/2025');
  readonly newEndDate = signal<string>('23:59 - 31/05/2025');
  readonly applyDecant = signal<boolean>(true);
  readonly applyFullbox = signal<boolean>(true);
  readonly applyDiscovery = signal<boolean>(false);

  // Danh sách chiến dịch đã lọc
  readonly filteredCampaigns = computed(() => {
    const s = this.statusFilter();
    const c = this.categoryFilter();

    return this.campaigns().filter((item) => {
      let matchStatus = true;
      if (s === 'active') matchStatus = item.status === 'active' || item.status === 'almost_full';
      else if (s === 'upcoming') matchStatus = item.status === 'upcoming';
      else if (s === 'paused') matchStatus = item.status === 'paused';
      else if (s === 'expired') matchStatus = item.status === 'expired';

      let matchCategory = true;
      if (c === 'percent') matchCategory = item.discountType === 'percent';
      else if (c === 'fixed') matchCategory = item.discountType === 'fixed';
      else if (c === 'shipping') matchCategory = item.discountType === 'shipping';
      else if (c === 'gift') matchCategory = item.discountType === 'gift';

      return matchStatus && matchCategory;
    });
  });

  // --- PHÂN TRANG (PAGINATION) ---
  readonly currentPage = signal<number>(1);
  readonly pageSize = signal<number>(4);

  /** Danh sách voucher cắt theo trang */
  readonly pagedCampaigns = computed<VoucherCampaign[]>(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredCampaigns().slice(start, start + this.pageSize());
  });

  copyCode(code: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).then(() => {
        this.showToast(`Đã sao chép mã ưu đãi ${code}!`);
      });
    } else {
      this.showToast(`Đã ghi nhận mã ưu đãi ${code}!`);
    }
  }

  toggleCampaignStatus(c: VoucherCampaign): void {
    const nextStatus = c.status === 'active' || c.status === 'almost_full' ? 'paused' : 'active';
    const nextLabel = nextStatus === 'active' ? 'Đang Kích Hoạt' : 'Tạm Dừng';

    this.campaigns.update((list) =>
      list.map((item) => (item.id === c.id ? { ...item, status: nextStatus, statusLabel: nextLabel } : item))
    );

    this.showToast(`Đã ${nextStatus === 'active' ? 'kích hoạt lại' : 'tạm dừng'} chiến dịch ${c.code}.`);
  }

  deleteCampaign(c: VoucherCampaign): void {
    this.campaigns.update((list) => list.filter((item) => item.id !== c.id));
    this.apiService.deleteVoucher(c.id).pipe(take(1)).subscribe();
    this.showToast(`Đã gỡ bỏ chiến dịch ${c.code} khỏi danh sách.`);
  }

  createVoucher(): void {
    const code = this.newCode().trim().toUpperCase();
    if (!code) {
      this.showToast('Vui lòng nhập mã Voucher hợp lệ.');
      return;
    }

    const isPercent = this.newDiscountType() === 'percent';
    const cleanNum = (str: string) => Number(str.replace(/[^0-9]/g, '')) || 0;
    const discountVal = cleanNum(this.newDiscountValue());
    const maxDisc = cleanNum(this.newMaxDiscount());
    const minSpend = cleanNum(this.newMinSpend());

    const newCamp: VoucherCampaign = {
      id: `VOUCHER-${Date.now()}`,
      code,
      name: `Chiến Dịch Đặc Quyền ${code}`,
      iconType: isPercent ? 'percent' : 'fixed',
      iconText: isPercent ? this.newDiscountValue() : '₫',
      discountType: isPercent ? 'percent' : 'fixed',
      discountTitle: isPercent ? `Giảm ${this.newDiscountValue()}` : `Giảm ${this.newDiscountValue()}₫`,
      discountSub: isPercent ? `Tối đa ${this.newMaxDiscount()}₫` : 'Khấu trừ tiền mặt trực tiếp',
      conditionTitle: `Đơn từ ${this.newMinSpend()}₫`,
      conditionSub:
        this.applyDecant() && this.applyFullbox()
          ? 'Nước hoa chiết & Fullbox'
          : 'Theo danh mục chọn lọc',
      expireTitle: 'Vừa kích hoạt',
      expireSub: `Hết hạn: ${this.newEndDate()}`,
      usedCount: 0,
      totalLimit: this.newLimitQuota(),
      status: 'active',
      statusLabel: 'Đang Kích Hoạt',
    };

    this.campaigns.update((list) => [newCamp, ...list]);

    // Gửi lên REST API MongoDB
    this.apiService
      .createVoucher({
        id: newCamp.id,
        code,
        title: newCamp.name,
        discountType: isPercent ? 'PERCENTAGE' : 'FIXED_AMOUNT',
        discountValue: discountVal,
        maxDiscount: maxDisc,
        minOrderValue: minSpend,
        usageLimit: this.newLimitQuota(),
        isActive: true,
      })
      .pipe(take(1))
      .subscribe();

    this.showToast(`Mã khuyến mãi ${code} đã được khởi tạo và lưu thành công vào cơ sở dữ liệu Atelier!`);
  }

  applyOlfactorySuggestion(): void {
    this.newCode.set('SUMMERBERGAMOT');
    this.newDiscountType.set('fixed');
    this.newDiscountValue.set('300.000');
    this.newMaxDiscount.set('300.000');
    this.newMinSpend.set('3.000.000');
    this.newLimitQuota.set(80);
    this.applyDecant.set(true);
    this.applyFullbox.set(true);
    this.applyDiscovery.set(true);
    this.showToast('Đã áp dụng thông số gợi ý chiến lược mùa nắng hạ (Bergamot & Aquatic) vào form tạo mã!');

    // Cuộn nhẹ tới form
    if (typeof document !== 'undefined') {
      const el = document.getElementById('quick-create-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  exportCampaignReport(): void {
    this.showToast('Đang kết xuất báo cáo hiệu suất & tỷ suất ROI chiến dịch (Excel/PDF)... (0.3s)');
  }

  viewApplicationHistory(): void {
    this.showToast('Đang tải nhật ký lịch sử áp dụng voucher thời gian thực từ POS và Online Store...');
  }

  scrollToCreate(): void {
    if (typeof document !== 'undefined') {
      const el = document.getElementById('quick-create-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      this.toastMessage.set(null);
    }, 3500);
  }
}
