/**
 * @file brand.model.ts
 * @description Mongoose Schema cho collection 'brands' (Nhà hương / Thương hiệu Niche).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IBrand extends Document {
  id: string;
  name: string;
  country: string;
  foundedYear?: number;
  description: string;
  logo: string;
  banner?: string;
  story?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BrandSchema = new Schema<IBrand>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, trim: true, index: true },
    country: { type: String, required: true },
    foundedYear: { type: Number },
    description: { type: String, required: true },
    logo: { type: String, required: true },
    banner: { type: String },
    story: { type: String },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'brands',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const BrandModel = (mongoose.models['Brand'] as Model<IBrand>) || model<IBrand>('Brand', BrandSchema);
