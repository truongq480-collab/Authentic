/**
 * @file cart.service.test.ts
 * @description Unit tests cho CartService (Bảng 1.4 ERD: cart).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CartService } from './cart.service';
import { CartItemModel } from '../models/cart.model';
import { PerfumeModel } from '../models/perfume.model';

describe('CartService (ERD Bảng 1.4: cart)', () => {
  const service = new CartService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải tạo CartService instance thành công với các hàm cốt lõi', () => {
    expect(service).toBeDefined();
    expect(typeof service.getCartByUserId).toBe('function');
    expect(typeof service.addToCart).toBe('function');
    expect(typeof service.updateQuantity).toBe('function');
    expect(typeof service.removeFromCart).toBe('function');
    expect(typeof service.clearCart).toBe('function');
    expect(typeof service.syncCart).toBe('function');
  });

  it('phải tạo dòng giỏ hàng mới kèm khóa ngoại volumeId nếu biến thể chưa có trong giỏ', async () => {
    vi.spyOn(PerfumeModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({
        id: 'p-aventus',
        variants: [{ id: 'vol-aventus-10', volumeMl: 10, price: 850000 }],
      }),
    } as any);
    vi.spyOn(CartItemModel, 'findOne').mockResolvedValueOnce(null);
    const createSpy = vi.spyOn(CartItemModel, 'create').mockImplementationOnce(async (data: any) => ({
      ...data,
      id: data.id,
    }) as any);

    const result = await service.addToCart('usr-001', {
      productId: 'p-aventus',
      productName: 'Aventus',
      brand: 'Creed',
      volumeMl: 10,
      isDecant: true,
      quantity: 2,
      unitPrice: 850000,
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'usr-001',
        volumeId: 'vol-aventus-10',
        productId: 'p-aventus',
        volumeMl: 10,
        isDecant: true,
        quantity: 2,
        unitPrice: 850000,
        subtotal: 1700000,
      })
    );
    expect(result.subtotal).toBe(1700000);
  });

  it('phải tăng quantity và cập nhật subtotal nếu cùng biến thể đã có trong giỏ (chuẩn ERD Bảng 1.4)', async () => {
    const existingDoc: any = {
      id: 'cart-item-1',
      userId: 'usr-001',
      volumeId: 'vol-aventus-10',
      productId: 'p-aventus',
      volumeMl: 10,
      isDecant: true,
      quantity: 1,
      unitPrice: 850000,
      subtotal: 850000,
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(CartItemModel, 'findOne').mockResolvedValueOnce(existingDoc);
    const createSpy = vi.spyOn(CartItemModel, 'create');

    const result = await service.addToCart('usr-001', {
      volumeId: 'vol-aventus-10',
      productId: 'p-aventus',
      productName: 'Aventus',
      brand: 'Creed',
      volumeMl: 10,
      isDecant: true,
      quantity: 2,
      unitPrice: 850000,
    });

    expect(createSpy).not.toHaveBeenCalled();
    expect(existingDoc.quantity).toBe(3);
    expect(existingDoc.subtotal).toBe(2550000);
    expect(existingDoc.save).toHaveBeenCalled();
    expect(result.quantity).toBe(3);
  });

  it('phải xóa sản phẩm nếu cập nhật số lượng <= 0', async () => {
    const deleteSpy = vi.spyOn(CartItemModel, 'deleteOne').mockResolvedValueOnce({ deletedCount: 1 } as any);

    const result = await service.updateQuantity('usr-001', 'cart-item-1', 0);
    expect(deleteSpy).toHaveBeenCalledWith({
      userId: 'usr-001',
      $or: [{ id: 'cart-item-1' }, { id: 'cart-usr-001-cart-item-1' }],
    });
    expect(result).toBeNull();
  });
});
