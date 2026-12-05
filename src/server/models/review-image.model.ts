/**
 * @file review-image.model.ts
 * @description Mongoose Schema cho collection 'review_image' (Chuẩn ERD 18 bảng — Bảng 3.6).
 * Lưu danh sách ảnh phản hồi thực tế của khách đính kèm khi đánh giá (`review_id`, `link`, `sort_order`).
 * ON DELETE CASCADE được thực thi ở tầng ReviewService khi xóa review.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IReviewImage extends Document {
  id: string;
  /** FK → reviews.id, NN (đổi tên thống nhất review_id theo lưu ý ERD §3.6) */
  reviewId: string;
  /** Đường dẫn ảnh phản hồi (VARCHAR(255) NN) */
  link: string;
  /** Thứ tự hiển thị (INT NN default 0) */
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewImageSchema = new Schema<IReviewImage>(
  {
    id: { type: String, required: true, unique: true, index: true },
    reviewId: { type: String, required: true, index: true },
    link: { type: String, required: true, trim: true },
    sortOrder: { type: Number, required: true, default: 0, min: 0 },
  },
  {
    timestamps: true,
    collection: 'review_image',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  }
);

ReviewImageSchema.index({ reviewId: 1, sortOrder: 1 }, { name: 'idx_review_image_sort' });

export const ReviewImageModel =
  (mongoose.models['ReviewImage'] as Model<IReviewImage>) ||
  model<IReviewImage>('ReviewImage', ReviewImageSchema);
