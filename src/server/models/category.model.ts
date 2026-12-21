/**
 * @file category.model.ts
 * @description Mongoose Schema cho collection 'categories' (ERD Bảng 2.2: categories).
 * Quản lý danh mục nước hoa theo giới tính: Nước Hoa Nam, Nước Hoa Nữ, Nước Hoa Unisex.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface ICategory extends Document {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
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
    image: { type: String, default: '' },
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
