/**
 * @file category.service.test.ts
 * @description Unit tests cho CategoryService (Xử lý danh mục sản phẩm thương mại).
 */

import { describe, it, expect } from 'vitest';
import { CategoryService } from './category.service';

describe('CategoryService', () => {
  const service = new CategoryService();

  it('phải tạo service instance thành công', () => {
    expect(service).toBeDefined();
    expect(typeof service.getCategories).toBe('function');
    expect(typeof service.getCategoryById).toBe('function');
    expect(typeof service.createCategory).toBe('function');
  });

  it('phải ném lỗi 400 nếu tạo danh mục thiếu tên', async () => {
    await expect(service.createCategory({})).rejects.toThrow('Tên danh mục là bắt buộc');
  });
});
