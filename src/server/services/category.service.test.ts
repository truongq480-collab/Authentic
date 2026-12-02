/**
 * @file category.service.test.ts
 * @description Unit tests cho CategoryService (ERD Bảng 2.2: categories — Danh mục giới tính).
 */

import { describe, it, expect } from 'vitest';
import {
  CategoryService,
  DEFAULT_GENDER_CATEGORIES,
  resolveCategoryIdByGender,
} from './category.service';

describe('CategoryService', () => {
  const service = new CategoryService();

  it('phải tạo service instance thành công', () => {
    expect(service).toBeDefined();
    expect(typeof service.getCategories).toBe('function');
    expect(typeof service.getCategoryById).toBe('function');
    expect(typeof service.createCategory).toBe('function');
  });

  it('phải cung cấp đủ 3 danh mục giới tính chuẩn ERD (Nam, Nữ, Unisex)', () => {
    expect(DEFAULT_GENDER_CATEGORIES).toHaveLength(3);
    expect(DEFAULT_GENDER_CATEGORIES.map((c) => c.slug)).toEqual([
      'nuoc-hoa-nam',
      'nuoc-hoa-nu',
      'nuoc-hoa-unisex',
    ]);
  });

  it('phải ánh xạ đúng giới tính sang categoryId chuẩn', () => {
    expect(resolveCategoryIdByGender('Men')).toBe('CAT-MEN');
    expect(resolveCategoryIdByGender('Nam')).toBe('CAT-MEN');
    expect(resolveCategoryIdByGender('Women')).toBe('CAT-WOMEN');
    expect(resolveCategoryIdByGender('Nữ')).toBe('CAT-WOMEN');
    expect(resolveCategoryIdByGender('Unisex')).toBe('CAT-UNISEX');
    expect(resolveCategoryIdByGender(undefined)).toBe('CAT-UNISEX');
  });

  it('phải ném lỗi 400 nếu tạo danh mục thiếu tên', async () => {
    await expect(service.createCategory({})).rejects.toThrow('Tên danh mục là bắt buộc');
  });
});
