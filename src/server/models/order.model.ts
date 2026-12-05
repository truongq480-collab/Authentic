/**
 * @file order.model.ts
 * @description Mongoose Schema cho collection 'orders' & 'order_details' (Chuẩn ERD 18 bảng: Bảng 3.3 & 3.4).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';
import { PerfumeConcentration } from './perfume.model';

export type OrderChannel = 'ONLINE' | 'POS';

/** 5 trạng thái đơn hàng chuẩn ERD Bảng 3.3 `orders.status` */
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';

/** Tương thích chuyển tiếp cho các caller cũ trong quá trình nâng cấp UI */
export type OrderDecantStatus =
  | OrderStatus
  | 'PENDING_DECANT'
  | 'DECANTING'
  | 'DECANTED_COMPLETED';

export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';
export type PaymentMethod = 'CASH' | 'VIETQR' | 'CARD' | 'COD' | 'MOMO' | 'VNPAY' | string;

/** Chuẩn hóa trạng thái đơn hàng cũ/mới về đúng 5 giá trị ENUM của ERD Bảng 3.3 */
export function normalizeOrderStatus(status?: string): OrderStatus {
  switch ((status || '').trim().toUpperCase()) {
    case 'CONFIRMED':
    case 'DECANTING':
    case 'DECANTED_COMPLETED':
      return 'CONFIRMED';
    case 'SHIPPING':
      return 'SHIPPING';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'CANCELLED':
      return 'CANCELLED';
    case 'PENDING':
    case 'PENDING_DECANT':
    default:
      return 'PENDING';
  }
}

export interface IDecantOrderItem {
  itemId: string;
  productId: string;
  /** Khóa ngoại chuẩn ERD Bảng 3.4: order_details.volume_id -> volume.id */
  volumeId?: string;
  productName: string;
  /** Snapshot ảnh sản phẩm tại thời điểm mua (ERD Bảng 3.4: order_details.image) */
  image?: string;
  brand: string;
  concentration: PerfumeConcentration;
  volumeMl: number;
  isDecant: boolean;
  quantity: number;
  /** Snapshot đơn giá tại thời điểm mua (ERD Bảng 3.4: order_details.price_at_purchase) */
  priceAtPurchase?: number;
  unitPrice: number;
  totalPrice: number;

  // Thuộc tính tùy chọn cho POS / san chiết
  sourceFlaconId?: string;
  sourceBatchCode?: string;
  volumeToExtractPerUnitMl?: number;
  totalVolumeToExtractMl?: number;
  requiredVialType?: string;
  isExtracted?: boolean;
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
  /** Mã đơn hiển thị cho khách (ERD Bảng 3.3: orders.order_code VARCHAR(30) NN UQ) */
  orderCode: string;
  orderChannel: OrderChannel;
  /** Khóa ngoại bắt buộc: user_id BIGINT FK -> user.id, NN (ERD Bảng 3.3) */
  userId: string;
  status: OrderStatus;
  customer: ICustomerOrderInfo;
  items: IDecantOrderItem[];
  subtotal: number;
  discountAmount: number;
  /** Khóa ngoại: voucher_id BIGINT FK -> vouchers.id (ERD Bảng 3.3) */
  voucherId?: string;
  voucherCode?: string;
  shippingFee: number;
  finalTotal: number;
  /** Khóa ngoại bắt buộc: payment_method_id FK -> payment_methods.id, NN (ERD Bảng 3.3) */
  paymentMethodId: string;
  paymentMethod: PaymentMethod;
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
    volumeId: { type: String, index: true },
    productName: { type: String, required: true },
    image: { type: String, default: '' },
    brand: { type: String, required: true },
    concentration: { type: String, default: 'EDP' },
    volumeMl: { type: Number, required: true, min: 1 },
    isDecant: { type: Boolean, default: false },
    quantity: { type: Number, required: true, min: 1 },
    priceAtPurchase: { type: Number, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },

    sourceFlaconId: { type: String },
    sourceBatchCode: { type: String },
    volumeToExtractPerUnitMl: { type: Number, default: 0 },
    totalVolumeToExtractMl: { type: Number, default: 0 },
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
    orderCode: { type: String, required: true, unique: true, index: true },
    orderChannel: {
      type: String,
      enum: ['ONLINE', 'POS'],
      default: 'ONLINE',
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
      enum: ['PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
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
    paymentMethodId: { type: String, required: true, index: true },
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

OrderSchema.pre('validate', function () {
  if (this.status) {
    this.status = normalizeOrderStatus(this.status);
  }
  if (!this.orderCode && this.id) {
    this.orderCode = this.id;
  }
  if (!this.paymentMethodId && this.paymentMethod) {
    this.paymentMethodId = `PM-${String(this.paymentMethod).trim().toUpperCase()}`;
  }
});

export const OrderModel = (mongoose.models['Order'] as Model<IOrder>) || model<IOrder>('Order', OrderSchema);
