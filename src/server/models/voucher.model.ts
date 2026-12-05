/**
 * @file voucher.model.ts
 * @description Mongoose Schema cho collection 'vouchers' (Chuẩn ERD 18 bảng — Bảng 3.2 `vouchers`).
 * Enum chuẩn: `discount_type = ENUM('PERCENT','FIXED')`, `expiry_date DATETIME NN`, `usage_limit` tùy chọn.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

/** Chuẩn ERD Bảng 3.2: ENUM('PERCENT','FIXED') */
export type VoucherDiscountType = 'PERCENT' | 'FIXED';

/** Tương thích chuyển tiếp cho caller cũ gửi 'PERCENTAGE' | 'FIXED_AMOUNT' */
export type DiscountType = VoucherDiscountType | 'PERCENTAGE' | 'FIXED_AMOUNT';

export function normalizeVoucherDiscountType(type?: string): VoucherDiscountType {
  const upper = (type || '').trim().toUpperCase();
  if (upper === 'PERCENT' || upper === 'PERCENTAGE') {
    return 'PERCENT';
  }
  return 'FIXED';
}

export interface IVoucher extends Document {
  id: string;
  code: string;
  title?: string;
  description: string;
  discountType: VoucherDiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  startDate: Date;
  /** Cột chuẩn ERD Bảng 3.2: `expiry_date DATETIME NN` */
  expiryDate: Date;
  /** Alias tương thích cho các client đang đọc `endDate` */
  endDate: Date;
  usageLimit?: number | null;
  usedCount: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VoucherSchema = new Schema<IVoucher>(
  {
    id: { type: String, required: true, unique: true, index: true },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 50,
      index: true,
    },
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true, maxlength: 255 },
    discountType: {
      type: String,
      enum: ['PERCENT', 'FIXED'],
      required: true,
    },
    discountValue: { type: Number, required: true, min: 0.01 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    startDate: { type: Date, required: true },
    expiryDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    usageLimit: { type: Number, min: 1, default: null },
    usedCount: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'vouchers',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

VoucherSchema.pre('validate', function () {
  if (this.discountType) {
    this.discountType = normalizeVoucherDiscountType(this.discountType);
  }
  if (this.expiryDate && !this.endDate) {
    this.endDate = this.expiryDate;
  } else if (this.endDate && !this.expiryDate) {
    this.expiryDate = this.endDate;
  }
});

export const VoucherModel = (mongoose.models['Voucher'] as Model<IVoucher>) || model<IVoucher>('Voucher', VoucherSchema);
