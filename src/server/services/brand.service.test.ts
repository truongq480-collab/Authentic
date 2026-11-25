/**
 * @file brand.service.test.ts
 * @description Unit tests cho BrandService (ERD Bảng 2.1: brands).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrandService } from './brand.service';
import { BrandModel } from '../models';

describe('BrandService', () => {
  const service = new BrandService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải lấy danh sách thương hiệu đang hoạt động', async () => {
    const mockBrands = [{ id: 'BR-CREED', name: 'Creed', country: 'Pháp / Anh', isActive: true }];
    vi.spyOn(BrandModel, 'find').mockReturnValue({
      sort: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(mockBrands),
      }),
    } as any);

    const result = await service.getBrands(false);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Creed');
  });

  it('phải từ chối tạo thương hiệu trùng tên với lỗi 409', async () => {
    vi.spyOn(BrandModel, 'findOne').mockResolvedValue({ id: 'BR-CREED', name: 'Creed' } as any);

    await expect(service.createBrand({ name: 'Creed' })).rejects.toThrow("Thương hiệu 'Creed' đã tồn tại");
  });

  it('phải tạo mới thương hiệu hợp lệ', async () => {
    vi.spyOn(BrandModel, 'findOne').mockResolvedValue(null);
    vi.spyOn(BrandModel, 'create').mockImplementation(async (doc: any) => doc as any);

    const created = await service.createBrand({ name: 'Amouage', country: 'Oman' });
    expect(created.name).toBe('Amouage');
    expect(created.country).toBe('Oman');
    expect(created.isActive).toBe(true);
  });
});
