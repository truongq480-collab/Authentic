/**
 * @file favorite.model.ts
 * @description Mongoose Schema & Interface cho collection 'favorites' (Bảng 1.3 ERD).
 * Danh sách sản phẩm yêu thích (Wishlist) lưu trên máy chủ theo từng người dùng.
 * Ràng buộc: UQ(user_id, product_id) để một người không thêm trùng một sản phẩm.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IFavoriteItem extends Document {
  id: string;
  userId: string;
  productId: string;
  perfumeId: string;
  name: string;
  brand: string;
  notes?: string;
  tag?: string;
  decantPrice?: number;
  image?: string;
  createdAt: Date;
}

const FavoriteItemSchema = new Schema<IFavoriteItem>(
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
    productId: {
      type: String,
      required: true,
      index: true,
    },
    perfumeId: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      default: '',
    },
    tag: {
      type: String,
      default: '',
    },
    decantPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    image: {
      type: String,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'favorites',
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

// Ràng buộc duy nhất theo chuẩn ERD Bảng 1.3: UQ(user_id, product_id)
FavoriteItemSchema.index({ userId: 1, productId: 1 }, { unique: true });

export const FavoriteItemModel: Model<IFavoriteItem> =
  (mongoose.models['FavoriteItem'] as Model<IFavoriteItem>) ||
  model<IFavoriteItem>('FavoriteItem', FavoriteItemSchema);

