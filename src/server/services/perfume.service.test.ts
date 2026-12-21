/**
 * @file perfume.service.test.ts
 * @description Unit tests cho tính toán tồn kho biến thể dung tích (Volume Variant Stock theo ERD Bảng 2.5).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PerfumeService } from './perfume.service';
import { PerfumeModel, BrandModel } from '../models';
import { OrderModel } from '../models/order.model';
import { ReviewModel } from '../models/review.model';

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

  it('createPerfume tạo sản phẩm hợp lệ kèm brandId FK, productImages và Olfactory Pyramid', async () => {
    vi.spyOn(BrandModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({ id: 'BR-CREED', name: 'Creed' }),
    } as any);
    const createSpy = vi
      .spyOn(PerfumeModel, 'create')
      .mockImplementation((async (doc: unknown) => doc) as never);

    const created = await service.createPerfume({
      name: 'Oud Royale',
      brand: 'Creed',
      concentration: 'EDP',
      gender: 'UNISEX',
      scentNotes: { topNotes: ['Cam Bergamot'], heartNotes: ['Trầm hương'], baseNotes: ['Xạ hương'] },
      variants: [
        { volumeMl: 10, price: 890000, stock: 20 },
        { volumeMl: 100, price: 6500000, stock: 5 },
      ],
    });

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(created.name).toBe('Oud Royale');
    expect(created.brandId).toBe('BR-CREED');
    expect(created.fullboxPrice).toBe(6500000);
    expect(created.variants).toHaveLength(2);
    expect(created.productImages).toHaveLength(1);
    expect(created.scentNotes.topNotes).toEqual(['Cam Bergamot']);
  });

  it('createPerfume từ chối 400 nếu trùng volumeMl trong cùng sản phẩm (UQ(product_id, volume_ml) ERD 2.5)', async () => {
    vi.spyOn(BrandModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({ id: 'BR-CREED', name: 'Creed' }),
    } as any);

    await expect(
      service.createPerfume({
        name: 'Duplicate Vol',
        brand: 'Creed',
        variants: [
          { volumeMl: 10, price: 500000, stock: 10 },
          { volumeMl: 10, price: 550000, stock: 5 },
        ],
      })
    ).rejects.toThrow('Trùng lặp dung tích 10ml');
  });

  it('deletePerfume thực hiện xóa mềm (isActive = false) và ném 404 nếu không tìm thấy (ERD §6)', async () => {
    vi.spyOn(PerfumeModel, 'findOneAndUpdate').mockResolvedValueOnce(null as never);
    await expect(service.deletePerfume('PROD-MISSING')).rejects.toThrow('Không tìm thấy dòng nước hoa');
  });

  it('getPerfumes tổng hợp soldCount, reviewCount và rating thực tế từ OrderModel & ReviewModel', async () => {
    const leanMock = vi.fn().mockResolvedValue([
      { id: 'PROD-A', name: 'Aventus', isActive: true, rating: 5, reviewCount: 99 },
      { id: 'PROD-B', name: 'Santal 33', isActive: true, rating: 5, reviewCount: 50 },
    ]);
    const limitMock = vi.fn().mockReturnValue({ lean: leanMock });
    const skipMock = vi.fn().mockReturnValue({ limit: limitMock });
    const sortMock = vi.fn().mockReturnValue({ skip: skipMock });
    vi.spyOn(PerfumeModel, 'find').mockReturnValueOnce({ sort: sortMock } as never);
    vi.spyOn(PerfumeModel, 'countDocuments').mockResolvedValueOnce(2 as never);
    vi.spyOn(OrderModel, 'aggregate').mockResolvedValueOnce([
      { _id: 'PROD-B', soldCount: 12 },
    ] as never);
    vi.spyOn(ReviewModel, 'aggregate').mockResolvedValueOnce([
      { _id: 'PROD-B', reviewCount: 3, avgRating: 4.6667 },
    ] as never);

    const result = await service.getPerfumes({ limit: 10 });
    const prodA = result.items.find((i) => i.id === 'PROD-A') as unknown as {
      soldCount?: number;
      reviewCount?: number;
      rating?: number;
    };
    const prodB = result.items.find((i) => i.id === 'PROD-B') as unknown as {
      soldCount?: number;
      reviewCount?: number;
      rating?: number;
    };

    expect(prodA?.soldCount).toBe(0);
    expect(prodA?.reviewCount).toBe(0);
    expect(prodA?.rating).toBe(0);

    expect(prodB?.soldCount).toBe(12);
    expect(prodB?.reviewCount).toBe(3);
    expect(prodB?.rating).toBe(4.7);
  });

  it('getPerfumeById trả về soldCount, reviewCount và rating đồng bộ 100% với MongoDB', async () => {
    vi.spyOn(PerfumeModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({ id: 'PROD-X', name: 'Baccarat 540', rating: 5, reviewCount: 120 }),
    } as never);
    vi.spyOn(OrderModel, 'aggregate').mockResolvedValueOnce([
      { _id: 'PROD-X', soldCount: 7 },
    ] as never);
    vi.spyOn(ReviewModel, 'aggregate').mockResolvedValueOnce([
      { _id: 'PROD-X', reviewCount: 2, avgRating: 4.5 },
    ] as never);

    const detail = (await service.getPerfumeById('PROD-X')) as unknown as {
      soldCount?: number;
      reviewCount?: number;
      rating?: number;
    };
    expect(detail.soldCount).toBe(7);
    expect(detail.reviewCount).toBe(2);
    expect(detail.rating).toBe(4.5);
  });
});

