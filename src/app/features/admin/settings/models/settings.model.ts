/**
 * @file settings.model.ts
 * @description Các kiểu dữ liệu cho phân hệ Thanh Toán & Cài Đặt (/admin/settings).
 */

export type {
  StoreOperationalConfig,
  VietQrBankOption,
} from '../../../../core/models/store-config.model';

export {
  STORE_CONFIG_STORAGE_KEY,
  DEFAULT_STORE_CONFIG,
  VIETQR_SUPPORTED_BANKS,
} from '../../../../core/models/store-config.model';

export type SettingsTab = 'payments' | 'store';

export type PaymentStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export interface PaymentMethodUsageStat {
  orderCount: number;
  totalRevenue: number;
}
