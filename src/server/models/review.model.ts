/**
 * @file review.model.ts
 * @description Mongoose Schema cho collection 'reviews' (Chuẩn ERD 18 bảng — Bảng 3.5 `reviews`).
 * Gắn liền với `order_details_id` (UQ) đảm bảo Verified Purchase (chỉ khách đã mua đơn COMPLETED mới được đánh giá 1 lần).
 * Trạng thái 2 chiều duy nhất: `is_active` (true = hiển thị, false = đã ẩn). Không có `adminReply`.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IReviewImageItem {
  id: string;
  reviewId: string;
  link: string;
  sortOrder: number;
}

export interface IReview extends Document {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  productId: string;
  orderDetailId: string;
  rating: number;
  comment: string;
  /** Mảng URL phẳng đồng bộ từ bảng `review_image` (tối đa 5 ảnh) */
  images: string[];
  /** Danh sách bản ghi từ Bảng 3.6 `review_image` đã sắp theo `sort_order` */
  reviewImages?: IReviewImageItem[];
  /** Dung tích đã mua truy vấn động từ `order_details.volume_ml` qua `order_details_id` (ERD §3.6) */
  purchasedVolumeMl?: number;
  /** Chuẩn ERD Bảng 3.5: BOOLEAN NN default true */
  isActive: boolean;
  /** Trường tương thích chuyển tiếp 2 trạng thái (approved ↔ isActive=true, hidden ↔ isActive=false) */
  status?: 'approved' | 'hidden';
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
      enum: ['approved', 'hidden'],
      default: 'approved',
      index: true,
    },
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

ReviewSchema.pre('validate', function () {
  this.status = this.isActive === false ? 'hidden' : 'approved';
});

export const ReviewModel =
  (mongoose.models['Review'] as Model<IReview>) || model<IReview>('Review', ReviewSchema);
