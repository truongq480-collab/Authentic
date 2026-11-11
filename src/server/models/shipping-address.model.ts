/**
 * @file shipping-address.model.ts
 * @description Mongoose Schema & Interface cho collection 'shipping_addresses' (Bảng 1.2 ERD: shipping_address).
 * Sổ địa chỉ nhận hàng của người dùng.
 * Quan hệ: 1 user có nhiều shipping_address.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type ShippingAddressType = 'home' | 'office' | 'salon';

export interface IShippingAddress extends Document {
  id: string;
  userId: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  isDefault: boolean;
  province?: string;
  district?: string;
  ward?: string;
  streetAddress?: string;
  addressType: ShippingAddressType;
  createdAt: Date;
  updatedAt: Date;
}

const ShippingAddressSchema = new Schema<IShippingAddress>(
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
    receiverName: {
      type: String,
      required: true,
      trim: true,
    },
    receiverPhone: {
      type: String,
      required: true,
      trim: true,
    },
    receiverAddress: {
      type: String,
      required: true,
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
      index: true,
    },
    province: {
      type: String,
      trim: true,
      default: '',
    },
    district: {
      type: String,
      trim: true,
      default: '',
    },
    ward: {
      type: String,
      trim: true,
      default: '',
    },
    streetAddress: {
      type: String,
      trim: true,
      default: '',
    },
    addressType: {
      type: String,
      enum: ['home', 'office', 'salon'],
      default: 'home',
    },
  },
  {
    timestamps: true,
    collection: 'shipping_addresses',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        const record = ret as Record<string, unknown>;
        delete record['__v'];
        delete record['_id'];
        // Alias cho frontend tương thích ngược
        record['recipientName'] = record['receiverName'];
        record['phone'] = record['receiverPhone'];
        record['fullAddress'] = record['receiverAddress'];
        return record;
      },
    },
  }
);

// Index kép tăng tốc độ tìm kiếm địa chỉ theo user
ShippingAddressSchema.index({ userId: 1, isDefault: -1 });

export const ShippingAddressModel =
  (mongoose.models['ShippingAddress'] as Model<IShippingAddress>) ||
  model<IShippingAddress>('ShippingAddress', ShippingAddressSchema);
