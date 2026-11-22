/**
 * @file settings.model.ts
 * @description Các kiểu dữ liệu và cấu hình mặc định cho phân hệ Thanh Toán & Cài Đặt (/admin/settings).
 */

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

export const STORE_CONFIG_STORAGE_KEY = 'authentic_store_operational_config_v1';

export const DEFAULT_STORE_CONFIG: StoreOperationalConfig = {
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
