/**
 * @file favorite.service.test.ts
 * @description Unit tests cho FavoriteService (Bảng 1.3 ERD: favorites).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { FavoriteService } from './favorite.service';
import { FavoriteItemModel } from '../models/favorite.model';

describe('FavoriteService (ERD Bảng 1.3: favorites)', () => {
  const service = new FavoriteService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải tạo FavoriteService instance thành công với các hàm cốt lõi', () => {
    expect(service).toBeDefined();
    expect(typeof service.getFavoritesByUserId).toBe('function');
    expect(typeof service.addFavorite).toBe('function');
    expect(typeof service.removeFavorite).toBe('function');
    expect(typeof service.toggleFavorite).toBe('function');
    expect(typeof service.syncFavorites).toBe('function');
  });

  it('phải tạo bản ghi yêu thích mới nếu sản phẩm chưa có trong danh sách', async () => {
    vi.spyOn(FavoriteItemModel, 'findOne').mockResolvedValueOnce(null);
    const createSpy = vi.spyOn(FavoriteItemModel, 'create').mockImplementationOnce(async (data: any) => ({
      ...data,
      id: data.id,
    }) as any);

    const result = await service.addFavorite('usr-001', {
      productId: 'p-santalgrau',
      perfumeId: 'p-santalgrau',
      name: 'Santal 33',
      brand: 'Le Labo',
      decantPrice: 950000,
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'usr-001',
        productId: 'p-santalgrau',
        name: 'Santal 33',
        brand: 'Le Labo',
      })
    );
    expect(result.productId).toBe('p-santalgrau');
  });

  it('không tạo bản ghi trùng lặp nếu sản phẩm đã được yêu thích (chuẩn ERD Bảng 1.3)', async () => {
    const existing = {
      id: 'fav-usr-001-p-santalgrau',
      userId: 'usr-001',
      productId: 'p-santalgrau',
      name: 'Santal 33',
    };

    vi.spyOn(FavoriteItemModel, 'findOne').mockResolvedValueOnce(existing as any);
    const createSpy = vi.spyOn(FavoriteItemModel, 'create');

    const result = await service.addFavorite('usr-001', {
      productId: 'p-santalgrau',
      name: 'Santal 33',
      brand: 'Le Labo',
    });

    expect(createSpy).not.toHaveBeenCalled();
    expect(result).toBe(existing);
  });

  it('phải toggle xóa nếu đã có và thêm mới nếu chưa có', async () => {
    // 1. Khi đã có: Toggle sẽ xóa
    vi.spyOn(FavoriteItemModel, 'findOne').mockResolvedValueOnce({ id: 'fav-1' } as any);
    const deleteSpy = vi.spyOn(FavoriteItemModel, 'deleteOne').mockResolvedValueOnce({ deletedCount: 1 } as any);

    const toggleOff = await service.toggleFavorite('usr-001', {
      productId: 'p-1',
      name: 'Santal',
      brand: 'Le Labo',
    });
    expect(deleteSpy).toHaveBeenCalledWith({ id: 'fav-1' });
    expect(toggleOff.isFavorited).toBe(false);

    // 2. Khi chưa có: Toggle sẽ thêm
    vi.spyOn(FavoriteItemModel, 'findOne').mockResolvedValueOnce(null);
    vi.spyOn(FavoriteItemModel, 'create').mockResolvedValueOnce({
      id: 'fav-new',
      userId: 'usr-001',
      productId: 'p-2',
    } as any);

    const toggleOn = await service.toggleFavorite('usr-001', {
      productId: 'p-2',
      name: 'Oud Wood',
      brand: 'Tom Ford',
    });
    expect(toggleOn.isFavorited).toBe(true);
  });
});

