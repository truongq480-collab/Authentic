/**
 * @file article.service.test.ts
 * @description Unit tests cho ArticleService (Quản lý bài viết Blog CMS).
 */

import { describe, it, expect } from 'vitest';
import { ArticleService } from './article.service';

describe('ArticleService', () => {
  const service = new ArticleService();

  it('phải tạo article service instance thành công', () => {
    expect(service).toBeDefined();
    expect(typeof service.getArticles).toBe('function');
    expect(typeof service.getArticleByIdOrSlug).toBe('function');
    expect(typeof service.createArticle).toBe('function');
    expect(typeof service.updateArticle).toBe('function');
    expect(typeof service.deleteArticle).toBe('function');
  });

  it('phải ném lỗi 400 nếu thiếu tiêu đề bài viết', async () => {
    await expect(service.createArticle({ title: '' })).rejects.toThrow(
      'Tiêu đề bài viết là bắt buộc'
    );
  });
});

