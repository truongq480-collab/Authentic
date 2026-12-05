/**
 * @file cart.model.ts
 * @description Mongoose Schema & Interface cho collection 'cart' (Bảng 1.4 ERD).
 * Giỏ hàng lưu trên máy chủ theo từng người dùng.
 * Ràng buộc: UQ(user_id, volume_id). Thêm cùng biến thể thì tăng số lượng.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface ICartItem extends Document {
  id: string;
  userId: string;
  /** Khóa ngoại chuẩn ERD Bảng 1.4: cart.volume_id -> volume.id */
  volumeId: string;
  productId: string;
  productName: string;
  brand: string;
  volumeMl: number;
  isDecant: boolean;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  thumbnail?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CartItemSchema = new Schema<ICartItem>(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    volumeId: {
      type: String,
      required: true,
      index: true,
    },
    productId: {
      type: String,
      required: true,
      index: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
    },
    volumeMl: {
      type: Number,
      required: true,
      min: 1,
    },
    isDecant: {
      type: Boolean,
      default: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Số lượng tối thiểu là 1'],
      default: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    thumbnail: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    collection: 'cart',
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

// Ràng buộc duy nhất theo chuẩn ERD Bảng 1.4: UQ(user_id, product_id, volume_ml, is_decant)
CartItemSchema.index(
  { userId: 1, productId: 1, volumeMl: 1, isDecant: 1 },
  { unique: true }
);

export const CartItemModel: Model<ICartItem> =
  (mongoose.models['CartItem'] as Model<ICartItem>) ||
  model<ICartItem>('CartItem', CartItemSchema);

