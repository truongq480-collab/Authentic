/**
 * @file perfume.service.test.ts
 * @description Unit tests cho tính toán tồn kho biến thể dung tích (Volume Variant Stock theo ERD Bảng 2.5).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PerfumeService } from './perfume.service';
import { PerfumeModel } from '../models';

describe('PerfumeService - Quản lý tồn kho biến thể dung tích (ERD Volume Stock)', () => {
  const service = new PerfumeService();

  it('phải trừ chính xác số lượng tồn kho khi phát sinh đơn hàng', () => {
    // Chai chiết 10ml ban đầu có 50 chai, khách đặt mua 2 chai
    const remaining = service.calculateRemainingStock(50, 2);
    expect(remaining).toBe(48);
  });

  it('không được để tồn kho âm khi số lượng đặt mua vượt quá tồn kho', () => {
    // Tồn kho chỉ còn 1 chai, khách yêu cầu 5 chai
    const remaining = service.calculateRemainingStock(1, 5);
    expect(remaining).toBe(0);
  });

  it('phải giữ nguyên tồn kho nếu số lượng trừ bằng 0 hoặc âm', () => {
    const remaining = service.calculateRemainingStock(20, 0);
    expect(remaining).toBe(20);

    const negativeRemaining = service.calculateRemainingStock(20, -3);
    expect(negativeRemaining).toBe(20);
  });
});

describe('PerfumeService - Admin CRUD sản phẩm & biến thể (POST / PUT / DELETE)', () => {
  const service = new PerfumeService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('tạo slug chuẩn URL từ tên nước hoa tiếng Việt và ký tự đặc biệt', () => {
    expect(service.generateSlug("Angels' Share — Phiên Bản Đặc Biệt")).toBe(
      'angels-share-phien-ban-dac-biet'
    );
  });

  it('createPerfume tạo sản phẩm hợp lệ kèm Olfactory Pyramid và gọi PerfumeModel.create', async () => {
    const createSpy = vi
      .spyOn(PerfumeModel, 'create')
      .mockImplementation((async (doc: unknown) => doc) as never);

    const created = await service.createPerfume({
      name: 'Oud Royale',
      brand: 'Creed',
      concentration: 'EDP',
      gender: 'Unisex',
      scentNotes: { topNotes: ['Cam Bergamot'], heartNotes: ['Trầm hương'], baseNotes: ['Xạ hương'] },
      variants: [
        { volumeMl: 10, price: 890000, stock: 20 },
        { volumeMl: 100, price: 6500000, stock: 5 },
      ],
    });

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(created.name).toBe('Oud Royale');
    expect(created.fullboxPrice).toBe(6500000);
    expect(created.variants).toHaveLength(2);
    expect(created.scentNotes.topNotes).toEqual(['Cam Bergamot']);
  });

  it('deletePerfume ném lỗi 404 khi không tìm thấy sản phẩm', async () => {
    vi.spyOn(PerfumeModel, 'findOneAndDelete').mockResolvedValueOnce(null as never);
    await expect(service.deletePerfume('PROD-MISSING')).rejects.toThrow('Không tìm thấy dòng nước hoa');
  });
});

