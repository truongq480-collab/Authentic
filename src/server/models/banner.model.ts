/**
 * @file banner.model.ts
 * @description Mongoose Schema cho bảng 4.2 `banner` (ERD 19 bảng).
 * Quản lý banner quảng cáo tại 3 vị trí: HOME_SLIDER, HOME_MIDDLE, SIDEBAR.
 */

import mongoose, { Schema, Document } from 'mongoose';

export type BannerPosition = 'HOME_SLIDER' | 'HOME_MIDDLE' | 'SIDEBAR';

export interface IBanner extends Document {
  id: string;
  title: string;
  image: string;
  linkUrl: string;
  position: BannerPosition;
  sortOrder: number;
  startDate: Date | null;
  endDate: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BannerSchema = new Schema<IBanner>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    image: { type: String, required: true, trim: true },
    linkUrl: { type: String, default: '', trim: true, maxlength: 255 },
    position: {
      type: String,
      enum: ['HOME_SLIDER', 'HOME_MIDDLE', 'SIDEBAR'],
      required: true,
    },
    sortOrder: { type: Number, required: true, default: 0, min: 0 },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isActive: { type: Boolean, required: true, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Index chuẩn ERD Bảng 4.2: (position, is_active, sort_order)
BannerSchema.index({ position: 1, isActive: 1, sortOrder: 1 });

export const BannerModel =
  (mongoose.models['Banner'] as mongoose.Model<IBanner>) ||
  mongoose.model<IBanner>('Banner', BannerSchema);
