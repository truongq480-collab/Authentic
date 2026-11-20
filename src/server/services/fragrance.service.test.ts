/**
 * @file fragrance.service.test.ts
 * @description Unit tests cho FragranceService (ERD Bảng 2.6: fragrance).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FragranceService } from './fragrance.service';
import { FragranceModel } from '../models';

describe('FragranceService - Quản lý danh mục nốt hương (ERD Bảng 2.6)', () => {
  const service = new FragranceService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('từ chối tạo nốt hương nếu tên bị bỏ trống', async () => {
    await expect(service.createFragrance({ name: '   ' })).rejects.toThrow('Tên nốt hương là bắt buộc');
  });

  it('từ chối tạo nốt hương trùng tên (409)', async () => {
    vi.spyOn(FragranceModel, 'findOne').mockResolvedValueOnce({ id: 'FRG-1', name: 'Cam Bergamot' } as never);
    await expect(service.createFragrance({ name: 'Cam Bergamot', defaultLayer: 'TOP' })).rejects.toThrow(
      'đã tồn tại trong thư viện'
    );
  });

  it('tạo mới nốt hương hợp lệ và gọi FragranceModel.create', async () => {
    vi.spyOn(FragranceModel, 'findOne').mockResolvedValueOnce(null as never);
    const createSpy = vi
      .spyOn(FragranceModel, 'create')
      .mockImplementation((async (doc: unknown) => doc) as never);

    const created = await service.createFragrance({ name: 'Hổ phách xám', defaultLayer: 'BASE' });
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(created.name).toBe('Hổ phách xám');
    expect(created.defaultLayer).toBe('BASE');
    expect(created.isActive).toBe(true);
  });

  it('updateFragrance ném lỗi 404 khi không tìm thấy mã nốt hương', async () => {
    vi.spyOn(FragranceModel, 'findOne').mockResolvedValueOnce(null as never);
    await expect(service.updateFragrance('FRG-MISSING', { isActive: false })).rejects.toThrow(
      'Không tìm thấy nốt hương'
    );
  });
});
