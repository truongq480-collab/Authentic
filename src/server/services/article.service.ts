/**
 * @file article.service.ts
 * @description Service xử lý truy vấn và quản lý Tin tức & Bài viết (/api/v1/news & /api/v1/articles) theo chuẩn ERD Bảng 4.1 `news`.
 */

import { ArticleModel, IArticle } from '../models';
import { AppError } from '../middlewares/error.middleware';
import { normalizeImageForStorage } from '../utils/media.util';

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

function normalizeLeanNews<T extends Record<string, unknown>>(doc: T): T {
  const summary = String(doc['summary'] || doc['excerpt'] || '');
  const image = String(doc['image'] || doc['thumbnail'] || '');
  const isActive =
    doc['isActive'] !== undefined
      ? Boolean(doc['isActive'])
      : doc['isPublished'] !== false;

  return {
    ...doc,
    summary,
    excerpt: summary,
    image,
    thumbnail: image,
    isActive,
    isPublished: isActive,
  };
}

export class ArticleService {
  /**
   * Lấy danh sách bài viết: khách công khai chỉ nhận bài `is_active = true`; Admin có thể truyền `includeInactive = true`.
   */
  async getArticles(category?: string, includeInactive = false): Promise<IArticle[]> {
    const filter: Record<string, unknown> = {};
    if (category && category !== 'all') {
      filter['category'] = category;
    }
    if (!includeInactive) {
      filter['$or'] = [
        { isActive: true },
        { isActive: { $exists: false }, isPublished: { $ne: false } },
      ];
    }
    const articles = await ArticleModel.find(filter).sort({ createdAt: -1 }).lean();
    return (articles as unknown as Array<Record<string, unknown>>).map((a) =>
      normalizeLeanNews(a)
    ) as unknown as IArticle[];
  }

  async getArticleByIdOrSlug(idOrSlug: string, includeInactive = false): Promise<IArticle> {
    const article = await ArticleModel.findOne({
      $or: [{ id: idOrSlug }, { slug: idOrSlug }],
    }).lean();

    if (!article) {
      throw new AppError(404, `Không tìm thấy bài viết với mã hoặc slug: ${idOrSlug}`);
    }

    const isActive =
      article.isActive !== undefined ? Boolean(article.isActive) : article.isPublished !== false;
    if (!includeInactive && !isActive) {
      throw new AppError(404, `Bài viết "${idOrSlug}" hiện đang tạm ẩn.`);
    }

    return normalizeLeanNews(article as unknown as Record<string, unknown>) as unknown as IArticle;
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

    const summary = (data.summary ?? data.excerpt ?? titleClean).trim().slice(0, 500);
    const image =
      normalizeImageForStorage(data.image ?? data.thumbnail ?? '', 'articles') ||
      '/images/hero-main-authentic.jpg';
    const isActive =
      data.isActive !== undefined ? data.isActive : data.isPublished !== false;

    const created = await ArticleModel.create({
      id,
      title: titleClean,
      slug,
      summary,
      excerpt: summary,
      content: (data.content || summary || titleClean).trim(),
      image,
      thumbnail: image,
      isActive,
      isPublished: isActive,
      category: (data.category || 'Kiến Thức Mùi Hương').trim(),
      author: (data.author || 'Authentic Editorial').trim(),
      tags: Array.isArray(data.tags) ? data.tags : [],
      readTimeMinutes: data.readTimeMinutes || 5,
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
    if (data.summary !== undefined || data.excerpt !== undefined) {
      const nextSummary = (data.summary ?? data.excerpt ?? '').trim().slice(0, 500);
      existing.summary = nextSummary;
      existing.excerpt = nextSummary;
    }
    if (data.content !== undefined) existing.content = data.content.trim();
    if (data.image !== undefined || data.thumbnail !== undefined) {
      const nextImg = normalizeImageForStorage(data.image ?? data.thumbnail ?? '', 'articles');
      existing.image = nextImg;
      existing.thumbnail = nextImg;
    }
    if (data.isActive !== undefined || data.isPublished !== undefined) {
      const nextActive = data.isActive !== undefined ? data.isActive : Boolean(data.isPublished);
      existing.isActive = nextActive;
      existing.isPublished = nextActive;
      if (nextActive && !existing.publishedAt) {
        existing.publishedAt = new Date();
      }
    }
    if (data.category !== undefined) existing.category = data.category.trim();
    if (data.author !== undefined) existing.author = data.author.trim();
    if (data.tags !== undefined && Array.isArray(data.tags)) existing.tags = data.tags;
    if (data.readTimeMinutes !== undefined) existing.readTimeMinutes = data.readTimeMinutes;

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
