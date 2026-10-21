/**
 * @file coffret.model.ts
 * @description Mongoose Schema cho collection 'coffrets' (Bộ sưu tập Hộp quà chiết Curated Coffret Sets).
 * Tuyển tập các bộ 3-5 ống nước hoa 5ml/10ml phục vụ trang xưởng chiết Decant Privé Atelier.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface ICoffretItem {
  brand: string;
  name: string;
  productId: string;
}

export interface IDiscoveryCoffretSet extends Document {
  id: string;
  name: string;
  subtitle: string;
  tag: string;
  occasion: string;
  tubesCount: number;
  tubeVolumeMl: number;
  price: number;
  image: string;
  items: ICoffretItem[];
  description: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CoffretItemSchema = new Schema<ICoffretItem>(
  {
    brand: { type: String, required: true },
    name: { type: String, required: true },
    productId: { type: String, required: true },
  },
  { _id: false },
);

const DiscoveryCoffretSetSchema = new Schema<IDiscoveryCoffretSet>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    subtitle: { type: String, required: true },
    tag: { type: String, required: true },
    occasion: { type: String, required: true },
    tubesCount: { type: Number, required: true, min: 1 },
    tubeVolumeMl: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true },
    items: { type: [CoffretItemSchema], required: true },
    description: { type: String, required: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'coffrets',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const CoffretModel =
  (mongoose.models['Coffret'] as Model<IDiscoveryCoffretSet>) ||
  model<IDiscoveryCoffretSet>('Coffret', DiscoveryCoffretSetSchema);
