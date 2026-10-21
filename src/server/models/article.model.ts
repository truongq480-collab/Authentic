/**
 * @file article.model.ts
 * @description Mongoose Schema cho collection 'articles' (Bài viết cẩm nang mùi hương Niche & CMS Blog).
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export interface IArticle extends Document {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content: string;
  author: string;
  thumbnail: string;
  tags: string[];
  readTimeMinutes: number;
  isPublished: boolean;
  publishedAt?: Date;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const ArticleSchema = new Schema<IArticle>(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    category: { type: String, required: true, index: true },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    author: { type: String, required: true, default: 'Authentic Sommelier' },
    thumbnail: { type: String, required: true },
    tags: { type: [String], default: [] },
    readTimeMinutes: { type: Number, default: 5 },
    isPublished: { type: Boolean, default: true, index: true },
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

export const ArticleModel = (mongoose.models['Article'] as Model<IArticle>) || model<IArticle>('Article', ArticleSchema);
