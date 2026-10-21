/**
 * @file vial.model.ts
 * @description Mongoose Schema cho collection 'vials' (Quản lý kho vỏ chai chiết rỗng).
 * Quản lý các quy cách vỏ chai: 2ml (Sample), 5ml (Travel), 10ml (Signature Gold/Silver), 20ml (Long-term).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IEmptyVial extends Document {
  id: string;
  vialSizeMl: number;
  label: string;
  quantity: number;
  minThreshold: number;
  costPrice: number;
  isLowStockAlert: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EmptyVialSchema = new Schema<IEmptyVial>(
  {
    id: { type: String, required: true, unique: true, index: true },
    vialSizeMl: { type: Number, required: true, unique: true, index: true },
    label: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    minThreshold: { type: Number, required: true, default: 20 },
    costPrice: { type: Number, required: true, min: 0 },
    isLowStockAlert: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
    collection: 'vials',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const VialModel = (mongoose.models['Vial'] as Model<IEmptyVial>) || model<IEmptyVial>('Vial', EmptyVialSchema);
