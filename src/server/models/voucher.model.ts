/**
 * @file voucher.model.ts
 * @description Mongoose Schema cho collection 'vouchers' (Khuyến mãi & Mã giảm giá).
 * Bao gồm cơ chế 100% Decant Cost Offset cho khách hàng mua Fullbox.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export interface IVoucher extends Document {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue: number;
  maxDiscount?: number;
  startDate: Date;
  endDate: Date;
  usageLimit?: number;
  usedCount: number;
  isDecantOffset: boolean;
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
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    discountType: {
      type: String,
      enum: ['PERCENTAGE', 'FIXED_AMOUNT'],
      required: true,
    },
    discountValue: { type: Number, required: true, min: 0 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    isDecantOffset: { type: Boolean, default: false, index: true },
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

export const VoucherModel = (mongoose.models['Voucher'] as Model<IVoucher>) || model<IVoucher>('Voucher', VoucherSchema);
