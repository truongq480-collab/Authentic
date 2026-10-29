/**
 * @file category.model.ts
 * @description Mongoose Schema cho collection 'categories' (Danh mục định dạng sản phẩm thương mại).
 * Quản lý các nhóm: Nước hoa chiết (Decant Privé), Fullbox nguyên seal, Discovery Sets, Phụ kiện.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface ICategory extends Document {
  id: string;
  name: string;
  slug: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CategorySchema = new Schema<ICategory>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: { type: String },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'categories',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const CategoryModel =
  (mongoose.models['Category'] as Model<ICategory>) || model<ICategory>('Category', CategorySchema);
