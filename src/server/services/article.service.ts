/**
 * @file article.service.ts
 * @description Service xử lý truy vấn và quản lý bài viết Blog CMS / Cẩm nang mùi hương từ MongoDB.
 */

import { ArticleModel, IArticle } from '../models';
import { AppError } from '../middlewares/error.middleware';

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
    if (!data.title) {
      throw new AppError(400, 'Tiêu đề bài viết là bắt buộc');
    }

    const slug =
      data.slug ||
      data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    const id = data.id || `ART-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const existing = await ArticleModel.findOne({ $or: [{ id }, { slug }] });
    if (existing) {
      throw new AppError(409, `Bài viết với mã hoặc slug '${slug}' đã tồn tại`);
    }

    const created = await ArticleModel.create({
      id,
      title: data.title,
      slug,
      category: data.category || 'Kiến Thức Mùi Hương',
      excerpt: data.excerpt || data.title,
      content: data.content || data.excerpt || data.title,
      author: data.author || 'Authentic Sommelier',
      thumbnail: data.thumbnail || 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop',
      tags: Array.isArray(data.tags) ? data.tags : [],
      readTimeMinutes: data.readTimeMinutes || 5,
      isPublished: data.isPublished !== false,
      publishedAt: data.publishedAt || new Date(),
      views: data.views || 0,
    });

    return created;
  }

  async updateArticle(id: string, data: Partial<IArticle>): Promise<IArticle> {
    const updated = await ArticleModel.findOneAndUpdate(
      { id },
      { ...data },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) {
      throw new AppError(404, `Không tìm thấy bài viết với mã: ${id}`);
    }

    return updated as unknown as IArticle;
  }

  async deleteArticle(id: string): Promise<void> {
    const result = await ArticleModel.deleteOne({ id });
    if (result.deletedCount === 0) {
      throw new AppError(404, `Không tìm thấy bài viết với mã: ${id}`);
    }
  }
}

export const articleService = new ArticleService();

