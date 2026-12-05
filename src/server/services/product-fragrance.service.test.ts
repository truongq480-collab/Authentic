/**
 * @file product-fragrance.service.test.ts
 * @description Unit tests cho ProductFragranceService (ERD 18 bảng — Bảng 2.7 `product_fragrance`).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductFragranceService } from './product-fragrance.service';
import { ProductFragranceModel } from '../models';

describe('ProductFragranceService (ERD Bảng 2.7)', () => {
  const service = new ProductFragranceService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải khử trùng theo UQ(product_id, fragrance_id, scent_layer) khi thay thế nhóm hương', async () => {
    const deleteSpy = vi.spyOn(ProductFragranceModel, 'deleteMany').mockResolvedValue({ deletedCount: 2 } as any);
    const insertSpy = vi
      .spyOn(ProductFragranceModel, 'insertMany')
      .mockImplementation(async (docs: any) => docs);

    const result = await service.replaceProductFragrances('PROD-01', [
      { fragranceId: 'FRG-WOODY', scentLayer: 'BASE' },
      { fragranceId: 'FRG-WOODY', scentLayer: 'BASE' }, // trùng lặp cùng tầng -> phải khử trùng
      { fragranceId: 'FRG-WOODY', scentLayer: 'HEART' }, // khác tầng -> hợp lệ
      { fragranceId: 'FRG-CITRUS', scentLayer: 'TOP' },
    ]);

    expect(deleteSpy).toHaveBeenCalledWith({ productId: 'PROD-01' });
    expect(insertSpy).toHaveBeenCalledTimes(1);
    expect(result).toHaveLength(3);
  });

  it('phải từ chối 400 nếu scentLayer không thuộc TOP|HEART|BASE', async () => {
    await expect(
      service.replaceProductFragrances('PROD-01', [
        { fragranceId: 'FRG-01', scentLayer: 'INVALID' as any },
      ])
    ).rejects.toThrow('Tầng hương không hợp lệ');
  });

  it('phải lọc danh sách productId theo nhiều fragranceId và scentLayer', async () => {
    const distinctSpy = vi
      .spyOn(ProductFragranceModel, 'distinct')
      .mockResolvedValue(['PROD-01', 'PROD-02'] as any);

    const ids = await service.getProductIdsByFragrances(['FRG-WOODY', 'FRG-AMBER'], 'BASE');

    expect(distinctSpy).toHaveBeenCalledWith('productId', {
      fragranceId: { $in: ['FRG-WOODY', 'FRG-AMBER'] },
      scentLayer: 'BASE',
    });
    expect(ids).toEqual(['PROD-01', 'PROD-02']);
  });
});
