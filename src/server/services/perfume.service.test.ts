/**
 * @file perfume.service.test.ts
 * @description Unit tests cho tính toán tồn kho biến thể dung tích (Volume Variant Stock theo ERD Bảng 2.5).
 */

import { describe, it, expect } from 'vitest';
import { PerfumeService } from './perfume.service';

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

describe('PerfumeService - Giá khuyến mãi biến thể (ERD Bảng 2.5: volume.sale_price)', () => {
  const service = new PerfumeService();

  it('chấp nhận giá khuyến mãi nằm trong khoảng 0 < sale_price < price', () => {
    expect(service.validateSalePrice(790000, 650000)).toBeNull();
  });

  it('chấp nhận null để gỡ khuyến mãi', () => {
    expect(service.validateSalePrice(790000, null)).toBeNull();
  });

  it('từ chối giá khuyến mãi bằng 0 hoặc âm', () => {
    expect(service.validateSalePrice(790000, 0)).toBe('Giá khuyến mãi phải lớn hơn 0.');
    expect(service.validateSalePrice(790000, -1000)).toBe('Giá khuyến mãi phải lớn hơn 0.');
  });

  it('từ chối giá khuyến mãi lớn hơn hoặc bằng giá niêm yết', () => {
    expect(service.validateSalePrice(790000, 790000)).toBe('Giá khuyến mãi phải nhỏ hơn giá niêm yết.');
    expect(service.validateSalePrice(790000, 900000)).toBe('Giá khuyến mãi phải nhỏ hơn giá niêm yết.');
  });
});

