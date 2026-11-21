/**
 * @file order.model.ts
 * @description Mongoose Schema cho collection 'orders' (Đơn hàng Online, POS & Trạm San Chiết Lab).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';
import { PerfumeConcentration } from './perfume.model';

export type OrderChannel = 'ONLINE' | 'POS';
export type OrderDecantStatus =
  | 'PENDING_DECANT'
  | 'DECANTING'
  | 'DECANTED_COMPLETED'
  | 'SHIPPING'
  | 'COMPLETED'
  | 'CANCELLED';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';
export type PaymentMethod = 'CASH' | 'VIETQR' | 'CARD' | 'COD' | 'MOMO' | 'VNPAY' | string;

export interface IDecantOrderItem {
  itemId: string;
  productId: string;
  productName: string;
  brand: string;
  concentration: PerfumeConcentration;
  volumeMl: number;
  isDecant: boolean;
  quantity: number;
  unitPrice: number;
  totalPrice: number;

  // Thuộc tính vật lý cho Trạm san chiết
  sourceFlaconId?: string;
  sourceBatchCode?: string;
  volumeToExtractPerUnitMl: number;
  totalVolumeToExtractMl: number;
  requiredVialType?: string;
  isExtracted: boolean;
  extractedAt?: Date;
  technicianName?: string;
}

export interface ICustomerOrderInfo {
  name: string;
  phone: string;
  email?: string;
  shippingAddress?: string;
  district?: string;
  city?: string;
  customerNote?: string;
}

export interface IOrder extends Document {
  id: string;
  orderCode: string;
  orderChannel: OrderChannel;
  userId: string; // Khóa ngoại bắt buộc: user_id BIGINT FK -> user.id, NN (ERD Bảng 3.3)
  status: OrderDecantStatus;
  customer: ICustomerOrderInfo;
  items: IDecantOrderItem[];
  subtotal: number;
  discountAmount: number;
  voucherId?: string; // Khóa ngoại: voucher_id BIGINT FK -> vouchers.id (ERD Bảng 3.3)
  voucherCode?: string; // Mã voucher khách đã áp dụng
  shippingFee: number;
  finalTotal: number;
  paymentMethod: PaymentMethod;
  paymentMethodId?: string;
  paymentStatus: PaymentStatus;
  cashierName?: string;
  receiptPrintedAt?: Date;
  receiptPrintCount: number;
  trackingNumber?: string;
  /** Lý do hủy đơn (ERD Bảng 3.3: orders.cancel_reason VARCHAR(255)) */
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const DecantOrderItemSchema = new Schema<IDecantOrderItem>(
  {
    itemId: { type: String, required: true },
    productId: { type: String, required: true },
    productName: { type: String, required: true },
    brand: { type: String, required: true },
    concentration: { type: String, required: true },
    volumeMl: { type: Number, required: true },
    isDecant: { type: Boolean, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },

    sourceFlaconId: { type: String },
    sourceBatchCode: { type: String },
    volumeToExtractPerUnitMl: { type: Number, required: true },
    totalVolumeToExtractMl: { type: Number, required: true },
    requiredVialType: { type: String, default: 'Standard' },
    isExtracted: { type: Boolean, default: false },
    extractedAt: { type: Date },
    technicianName: { type: String },
  },
  { _id: false },
);

const CustomerOrderInfoSchema = new Schema<ICustomerOrderInfo>(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String },
    shippingAddress: { type: String },
    district: { type: String },
    city: { type: String },
    customerNote: { type: String },
  },
  { _id: false },
);

const OrderSchema = new Schema<IOrder>(
  {
    id: { type: String, required: true, unique: true, index: true },
    orderCode: { type: String, index: true },
    orderChannel: {
      type: String,
      enum: ['ONLINE', 'POS'],
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        'PENDING_DECANT',
        'DECANTING',
        'DECANTED_COMPLETED',
        'SHIPPING',
        'COMPLETED',
        'CANCELLED',
      ],
      default: 'PENDING_DECANT',
      index: true,
    },
    customer: { type: CustomerOrderInfoSchema, required: true },
    items: { type: [DecantOrderItemSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    voucherId: { type: String, index: true },
    voucherCode: { type: String, trim: true, uppercase: true },
    shippingFee: { type: Number, default: 0, min: 0 },
    finalTotal: { type: Number, required: true, min: 0 },
    paymentMethodId: { type: String, index: true },
    paymentMethod: {
      type: String,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PAID', 'REFUNDED'],
      default: 'UNPAID',
      index: true,
    },
    cashierName: { type: String },
    receiptPrintedAt: { type: Date },
    receiptPrintCount: { type: Number, default: 0 },
    trackingNumber: { type: String, index: true },
    cancelReason: { type: String, trim: true, maxlength: 255 },
  },
  {
    timestamps: true,
    collection: 'orders',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const OrderModel = (mongoose.models['Order'] as Model<IOrder>) || model<IOrder>('Order', OrderSchema);
