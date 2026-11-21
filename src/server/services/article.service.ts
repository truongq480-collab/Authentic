/**
 * @file article.service.ts
 * @description Service xử lý truy vấn và quản lý Tin tức & Bài viết (/api/v1/articles) theo chuẩn ERD Bảng 4.1 `news`.
 */

import { ArticleModel, IArticle } from '../models';
import { AppError } from '../middlewares/error.middleware';

export function toVietnameseSlug(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export class ArticleService {
  async getArticles(category?: string): Promise<IArticle[]> {
    const filter: Record<string, unknown> = {};
    if (category && category !== 'all') {
      filter['category'] = category;
    }
    const articles = await ArticleModel.find(filter).sort({ publishedAt: -1, createdAt: -1 }).lean();
    return articles as unknown as IArticle[];
  }

  async getArticleByIdOrSlug(idOrSlug: string): Promise<IArticle> {
    const article = await ArticleModel.findOne({
      $or: [{ id: idOrSlug }, { slug: idOrSlug }],
    }).lean();

    if (!article) {
      throw new AppError(404, `Không tìm thấy bài viết với mã hoặc slug: ${idOrSlug}`);
    }

    return article as unknown as IArticle;
  }

  async createArticle(data: Partial<IArticle>): Promise<IArticle> {
    if (!data.title || !data.title.trim()) {
      throw new AppError(400, 'Tiêu đề bài viết là bắt buộc');
    }

    const titleClean = data.title.trim();
    const rawSlug = data.slug ? data.slug.trim().toLowerCase() : toVietnameseSlug(titleClean);
    const slug = rawSlug || `bai-viet-${Date.now()}`;
    const id = data.id || `ART-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const existing = await ArticleModel.findOne({ $or: [{ id }, { slug }] });
    if (existing) {
      throw new AppError(409, `Bài viết với mã hoặc slug '${slug}' đã tồn tại`);
    }

    const created = await ArticleModel.create({
      id,
      title: titleClean,
      slug,
      category: (data.category || 'Kiến Thức Mùi Hương').trim(),
      excerpt: (data.excerpt || titleClean).trim(),
      content: (data.content || data.excerpt || titleClean).trim(),
      author: (data.author || 'Authentic Editorial').trim(),
      thumbnail:
        (data.thumbnail || '').trim() ||
        'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop',
      tags: Array.isArray(data.tags) ? data.tags : [],
      readTimeMinutes: data.readTimeMinutes || 5,
      isPublished: data.isPublished !== false,
      publishedAt: data.publishedAt || new Date(),
      views: data.views || 0,
    });

    return created;
  }

  async updateArticle(id: string, data: Partial<IArticle>): Promise<IArticle> {
    const existing = await ArticleModel.findOne({ id });
    if (!existing) {
      throw new AppError(404, `Không tìm thấy bài viết với mã: ${id}`);
    }

    if (data.slug) {
      const cleanSlug = toVietnameseSlug(data.slug);
      if (cleanSlug && cleanSlug !== existing.slug) {
        const dup = await ArticleModel.findOne({ slug: cleanSlug, id: { $ne: id } });
        if (dup) {
          throw new AppError(409, `Đường dẫn slug '${cleanSlug}' đã được sử dụng cho bài viết khác`);
        }
        existing.slug = cleanSlug;
      }
    }

    if (data.title !== undefined) existing.title = data.title.trim();
    if (data.category !== undefined) existing.category = data.category.trim();
    if (data.excerpt !== undefined) existing.excerpt = data.excerpt.trim();
    if (data.content !== undefined) existing.content = data.content.trim();
    if (data.author !== undefined) existing.author = data.author.trim();
    if (data.thumbnail !== undefined) existing.thumbnail = data.thumbnail.trim();
    if (data.tags !== undefined && Array.isArray(data.tags)) existing.tags = data.tags;
    if (data.readTimeMinutes !== undefined) existing.readTimeMinutes = data.readTimeMinutes;
    if (data.isPublished !== undefined) {
      existing.isPublished = data.isPublished;
      if (data.isPublished && !existing.publishedAt) {
        existing.publishedAt = new Date();
      }
    }

    await existing.save({ validateModifiedOnly: true });
    return existing;
  }

  async deleteArticle(id: string): Promise<void> {
    const result = await ArticleModel.deleteOne({ id });
    if (result.deletedCount === 0) {
      throw new AppError(404, `Không tìm thấy bài viết với mã: ${id}`);
    }
  }
}

export const articleService = new ArticleService();
