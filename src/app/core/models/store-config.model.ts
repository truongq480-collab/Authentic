/**
 * @file store-config.model.ts
 * @description Cấu hình vận hành cửa hàng, tài khoản ngân hàng thụ hưởng chuẩn VietQR/NAPAS247
 * và biểu phí vận chuyển dùng chung cho Admin Settings, Checkout Online và Máy Thu Ngân POS.
 */

export interface VietQrBankOption {
  /** Mã BIN chuẩn NAPAS/VietQR (VD: '963388' cho Timo, '970436' cho Vietcombank) */
  bin: string;
  /** Mã viết tắt ngân hàng */
  code: string;
  /** Tên ngắn hiển thị trên giao diện */
  shortName: string;
  /** Tên đầy đủ ngân hàng */
  fullName: string;
}

export const VIETQR_SUPPORTED_BANKS: ReadonlyArray<VietQrBankOption> = [
  {
    bin: '963388',
    code: 'TIMO',
    shortName: 'Timo (by BVBank)',
    fullName: 'Ngân hàng số Timo by BVBank',
  },
  {
    bin: '970454',
    code: 'BVB',
    shortName: 'BVBank (Bản Việt)',
    fullName: 'Ngân hàng TMCP Bản Việt (BVBank)',
  },
  {
    bin: '970436',
    code: 'VCB',
    shortName: 'Vietcombank',
    fullName: 'Ngân hàng TMCP Ngoại thương Việt Nam (VCB)',
  },
  {
    bin: '970422',
    code: 'MB',
    shortName: 'MBBank',
    fullName: 'Ngân hàng TMCP Quân Đội (MBBank)',
  },
  {
    bin: '970407',
    code: 'TCB',
    shortName: 'Techcombank',
    fullName: 'Ngân hàng TMCP Kỹ Thương Việt Nam (Techcombank)',
  },
  {
    bin: '970416',
    code: 'ACB',
    shortName: 'ACB',
    fullName: 'Ngân hàng TMCP Á Châu (ACB)',
  },
  {
    bin: '970418',
    code: 'BIDV',
    shortName: 'BIDV',
    fullName: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam (BIDV)',
  },
  {
    bin: '970415',
    code: 'ICB',
    shortName: 'VietinBank',
    fullName: 'Ngân hàng TMCP Công Thương Việt Nam (VietinBank)',
  },
  {
    bin: '970432',
    code: 'VPB',
    shortName: 'VPBank',
    fullName: 'Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)',
  },
  {
    bin: '970423',
    code: 'TPB',
    shortName: 'TPBank',
    fullName: 'Ngân hàng TMCP Tiên Phong (TPBank)',
  },
  {
    bin: '970403',
    code: 'STB',
    shortName: 'Sacombank',
    fullName: 'Ngân hàng TMCP Sài Gòn Thương Tín (Sacombank)',
  },
  {
    bin: '970441',
    code: 'VIB',
    shortName: 'VIB',
    fullName: 'Ngân hàng TMCP Quốc Tế Việt Nam (VIB)',
  },
];

export interface StoreOperationalConfig {
  brandName: string;
  taxCode: string;
  businessLicense: string;
  hotline: string;
  email: string;
  visitingHours: string;
  hcmAddress: string;
  hnAddress: string;
  /** Mã BIN chuẩn NAPAS/VietQR dùng để sinh mã QR chuyển khoản thật */
  bankBin: string;
  /** Tên ngân hàng thụ hưởng */
  bankName: string;
  /** Chi nhánh hoặc mô tả phụ ngân hàng */
  bankBranch: string;
  /** Số tài khoản nhận tiền */
  bankAccountNumber: string;
  /** Tên chủ tài khoản (in hoa không dấu theo chuẩn VietQR) */
  bankAccountHolder: string;
  freeshipThreshold: number;
  standardShippingRate: number;
  expressColdShippingRate: number;
  shockproofPackaging: boolean;
  gelIcePackExtrait: boolean;
}

export const STORE_CONFIG_STORAGE_KEY = 'authentic_store_operational_config_v2';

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
  bankBin: '963388',
  bankName: 'Timo (by BVBank)',
  bankBranch: 'Ngân hàng số Timo by BVBank',
  bankAccountNumber: '0708411705',
  bankAccountHolder: 'TRUONG QUOC KHANH',
  freeshipThreshold: 1000000,
  standardShippingRate: 30000,
  expressColdShippingRate: 45000,
  shockproofPackaging: true,
  gelIcePackExtrait: true,
};
