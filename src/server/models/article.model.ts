/**
 * @file article.model.ts
 * @description Mongoose Schema cho Tin tức & Bài viết (Chuẩn ERD 18 bảng — Bảng 4.1 `news`).
 * Cột chuẩn: `id`, `title`, `summary`, `content`, `image`, `slug`, `is_active`, `created_at`, `updated_at`.
 * Giữ đồng bộ các alias chuyển tiếp (`excerpt`, `thumbnail`, `isPublished`) để không gãy dữ liệu cũ trong collection `articles`.
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IArticle extends Document {
  id: string;
  title: string;
  slug: string;
  /** Cột chuẩn ERD 4.1: `summary VARCHAR(500)` */
  summary: string;
  /** Alias chuyển tiếp cho `summary` */
  excerpt: string;
  content: string;
  /** Cột chuẩn ERD 4.1: `image VARCHAR(255)` */
  image: string;
  /** Alias chuyển tiếp cho `image` */
  thumbnail: string;
  /** Cột chuẩn ERD 4.1: `is_active BOOLEAN NN default true` */
  isActive: boolean;
  /** Alias chuyển tiếp cho `isActive` */
  isPublished: boolean;
  category?: string;
  author?: string;
  tags?: string[];
  readTimeMinutes?: number;
  publishedAt?: Date;
  views?: number;
  createdAt: Date;
  updatedAt: Date;
}

const ArticleSchema = new Schema<IArticle>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 255 },
    slug: { type: String, required: true, unique: true, lowercase: true, maxlength: 280, index: true },
    summary: { type: String, default: '', trim: true, maxlength: 500 },
    excerpt: { type: String, default: '', trim: true },
    content: { type: String, required: true },
    image: { type: String, default: '', trim: true },
    thumbnail: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true, index: true },
    isPublished: { type: Boolean, default: true, index: true },
    category: { type: String, default: 'Kiến Thức Mùi Hương', index: true },
    author: { type: String, default: 'Authentic Editorial' },
    tags: { type: [String], default: [] },
    readTimeMinutes: { type: Number, default: 5 },
    publishedAt: { type: Date, default: Date.now },
    views: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    collection: 'articles',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

ArticleSchema.pre('validate', function () {
  // Đồng bộ cặp cột chuẩn ERD 4.1 (`summary`, `image`, `isActive`) ↔ alias cũ
  if (this.summary && !this.excerpt) this.excerpt = this.summary;
  else if (this.excerpt && !this.summary) this.summary = this.excerpt.slice(0, 500);

  if (this.image && !this.thumbnail) this.thumbnail = this.image;
  else if (this.thumbnail && !this.image) this.image = this.thumbnail;

  if (this.isModified('isActive') && !this.isModified('isPublished')) {
    this.isPublished = this.isActive;
  } else if (this.isModified('isPublished') && !this.isModified('isActive')) {
    this.isActive = this.isPublished;
  }
});

export const ArticleModel = (mongoose.models['Article'] as Model<IArticle>) || model<IArticle>('Article', ArticleSchema);
