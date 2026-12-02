/**
 * @file fragrance-group.model.ts
 * @description Mongoose Schema cho collection 'fragrance_groups' (ERD Bảng 2.7: fragrance_group).
 * Quản lý các nhóm hương tổng quát (Gỗ quý, Hoa cỏ, Cam chanh, Phương Đông...) dùng cho bộ lọc website.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IFragranceGroup extends Document {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FragranceGroupSchema = new Schema<IFragranceGroup>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'fragrance_groups',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  }
);

export const FragranceGroupModel =
  (mongoose.models['FragranceGroup'] as Model<IFragranceGroup>) ||
  model<IFragranceGroup>('FragranceGroup', FragranceGroupSchema);
