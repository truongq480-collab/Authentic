/**
 * @file fragrance.model.ts
 * @description Mongoose Schema cho collection 'fragrances' (ERD Bảng 2.6: fragrance).
 * Danh mục chuẩn các nốt hương (hoa hồng, gỗ tuyết tùng, hổ phách...).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type FragranceLayer = 'TOP' | 'HEART' | 'BASE';

export interface IFragrance extends Document {
  id: string;
  name: string;
  defaultLayer: FragranceLayer;
  /** Khóa ngoại liên kết tới fragrance_groups.id (ERD Bảng 2.6: fragrance.fragrance_group_id) */
  fragranceGroupId: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FragranceSchema = new Schema<IFragrance>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true, index: true },
    defaultLayer: {
      type: String,
      enum: ['TOP', 'HEART', 'BASE'],
      default: 'HEART',
      index: true,
    },
    fragranceGroupId: {
      type: String,
      default: 'GRP-WOODY',
      trim: true,
      index: true,
    },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'fragrances',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  }
);

export const FragranceModel =
  (mongoose.models['Fragrance'] as Model<IFragrance>) ||
  model<IFragrance>('Fragrance', FragranceSchema);
