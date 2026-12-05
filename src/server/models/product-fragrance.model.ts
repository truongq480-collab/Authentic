/**
 * @file product-fragrance.model.ts
 * @description Mongoose Schema cho collection 'product_fragrance' (Chuẩn ERD 18 bảng — Bảng 2.7).
 * Bảng nối nhiều-nhiều giữa `product` và `fragrance` (nhóm hương) kèm phân tầng `scent_layer`.
 * Ràng buộc duy nhất: UQ(product_id, fragrance_id, scent_layer).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';
import type { FragranceLayer } from './fragrance.model';

export type ScentLayer = FragranceLayer;

export interface IProductFragrance extends Document {
  id: string;
  /** FK → product.id, NN */
  productId: string;
  /** FK → fragrance.id, NN */
  fragranceId: string;
  /** ENUM('TOP','HEART','BASE'), NN */
  scentLayer: ScentLayer;
  createdAt: Date;
  updatedAt: Date;
}

const ProductFragranceSchema = new Schema<IProductFragrance>(
  {
    id: { type: String, required: true, unique: true, index: true },
    productId: { type: String, required: true, index: true },
    fragranceId: { type: String, required: true, index: true },
    scentLayer: {
      type: String,
      enum: ['TOP', 'HEART', 'BASE'],
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'product_fragrance',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  }
);

// Ràng buộc duy nhất chuẩn ERD Bảng 2.7: UQ(product_id, fragrance_id, scent_layer)
ProductFragranceSchema.index(
  { productId: 1, fragranceId: 1, scentLayer: 1 },
  { unique: true, name: 'uq_product_fragrance_layer' }
);

// Index phục vụ lọc sản phẩm theo nhóm hương & tầng hương (ERD §2.6)
ProductFragranceSchema.index(
  { fragranceId: 1, scentLayer: 1 },
  { name: 'idx_fragrance_layer' }
);

export const ProductFragranceModel =
  (mongoose.models['ProductFragrance'] as Model<IProductFragrance>) ||
  model<IProductFragrance>('ProductFragrance', ProductFragranceSchema);
