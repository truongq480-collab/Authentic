/**
 * @file voucher.model.ts
 * @description Global Data Model cho Mã Ưu Đãi & Khấu Trừ Chiết Decant (Haute Vouchers).
 */

export interface Voucher {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  startDate: string;
  endDate: string;
  usageLimit?: number;
  usedCount: number;
  isDecantOffset: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

