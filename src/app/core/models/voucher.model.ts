/**
 * @file voucher.model.ts
 * @description Global Data Model cho Mã Giảm Giá (Chuẩn ERD 18 bảng — Bảng 3.2 `vouchers`).
 */

export type VoucherDiscountType = 'PERCENT' | 'FIXED';

export interface Voucher {
  id: string;
  code: string;
  title?: string;
  description: string;
  discountType: VoucherDiscountType | 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  startDate: string;
  /** Cột chuẩn ERD Bảng 3.2: `expiry_date` */
  expiryDate?: string;
  /** Alias tương thích cho `expiryDate` */
  endDate: string;
  /** NULL / undefined = không giới hạn lượt dùng */
  usageLimit?: number | null;
  usedCount: number;
  isDecantOffset?: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export function isPercentVoucher(type?: string): boolean {
  const upper = (type || '').toUpperCase();
  return upper === 'PERCENT' || upper === 'PERCENTAGE';
}

