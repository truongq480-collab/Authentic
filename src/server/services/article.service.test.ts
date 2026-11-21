/**
 * @file article.service.test.ts
 * @description Unit tests cho ArticleService (Quản lý Tin tức & Bài viết chuẩn ERD Bảng 4.1 `news`).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ArticleService, toVietnameseSlug } from './article.service';
import { ArticleModel } from '../models';

describe('ArticleService', () => {
  const service = new ArticleService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải tạo article service instance thành công', () => {
    expect(service).toBeDefined();
    expect(typeof service.getArticles).toBe('function');
    expect(typeof service.getArticleByIdOrSlug).toBe('function');
    expect(typeof service.createArticle).toBe('function');
    expect(typeof service.updateArticle).toBe('function');
    expect(typeof service.deleteArticle).toBe('function');
  });

  it('phải chuyển tiêu đề tiếng Việt có dấu sang slug chuẩn URL', () => {
    expect(toVietnameseSlug('Bí Quyết Xịt Nước Hoa Lưu Hương Đỉnh Cao')).toBe(
      'bi-quyet-xit-nuoc-hoa-luu-huong-dinh-cao'
    );
  });

  it('phải ném lỗi 400 nếu thiếu tiêu đề bài viết', async () => {
    await expect(service.createArticle({ title: '' })).rejects.toThrow(
      'Tiêu đề bài viết là bắt buộc'
    );
  });

  it('phải chặn tạo bài viết trùng slug (409)', async () => {
    vi.spyOn(ArticleModel, 'findOne').mockResolvedValue({ id: 'ART-1', slug: 'trung-slug' } as any);
    await expect(
      service.createArticle({ title: 'Trùng Slug', slug: 'trung-slug' })
    ).rejects.toThrow('đã tồn tại');
  });

  it('phải cập nhật trạng thái ẩn/hiện bài viết (isPublished) qua updateArticle', async () => {
    const saveMock = vi.fn().mockResolvedValue(true);
    const mockDoc: any = {
      id: 'ART-01',
      title: 'Bài viết thử nghiệm',
      slug: 'bai-viet-thu-nghiem',
      isPublished: true,
      save: saveMock,
    };
    vi.spyOn(ArticleModel, 'findOne').mockResolvedValue(mockDoc);

    const updated = await service.updateArticle('ART-01', { isPublished: false });
    expect(updated.isPublished).toBe(false);
    expect(saveMock).toHaveBeenCalledWith({ validateModifiedOnly: true });
  });
});
