/**
 * @file review.model.ts
 * @description Mongoose Schema cho collection 'reviews' (Đánh giá & Ảnh feedback khách hàng).
 * Gắn liền với orderDetailId đảm bảo Verified Purchase (chỉ khách đã mua đơn completed mới được đánh giá 1 lần).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IReview extends Document {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  productId: string;
  orderDetailId: string;
  rating: number;
  comment: string;
  images: string[];
  isActive: boolean;
  status?: 'approved' | 'pending' | 'hidden';
  adminReply?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true, trim: true },
    userAvatar: { type: String },
    productId: { type: String, required: true, index: true },
    orderDetailId: { type: String, required: true, unique: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    status: {
      type: String,
      enum: ['approved', 'pending', 'hidden'],
      default: 'approved',
      index: true,
    },
    adminReply: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'reviews',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

export const ReviewModel =
  (mongoose.models['Review'] as Model<IReview>) || model<IReview>('Review', ReviewSchema);
