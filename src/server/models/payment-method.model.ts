/**
 * @file payment-method.model.ts
 * @description Mongoose Schema & Interface cho collection 'payment_methods' (Bảng 3.1 ERD).
 * Quản lý danh mục phương thức thanh toán động (COD, VietQR, MoMo, VNPay, Card...),
 * hỗ trợ Admin bật/tắt hoặc điều chỉnh thứ tự hiển thị tại trang Checkout.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IPaymentMethod extends Document {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  isActive: boolean;
  displayOrder: number;
  instructions?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentMethodSchema = new Schema<IPaymentMethod>(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      unique: true,
      maxlength: 100,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    icon: {
      type: String,
      default: 'payments',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
      index: true,
    },
    instructions: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'payment_methods',
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret['_id'];
        delete ret['__v'];
        return ret;
      },
    },
  }
);

export const PaymentMethodModel: Model<IPaymentMethod> =
  (mongoose.models['PaymentMethod'] as Model<IPaymentMethod>) ||
  model<IPaymentMethod>('PaymentMethod', PaymentMethodSchema);

