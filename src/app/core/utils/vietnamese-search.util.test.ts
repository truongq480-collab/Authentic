/**
 * @file vietnamese-search.util.test.ts
 * @description Unit tests cho bộ công cụ tìm kiếm tiếng Việt thông minh (vietnamese-search.util.ts)
 */

import { describe, it, expect } from 'vitest';
import {
  removeVietnameseTones,
  matchVietnamese,
  buildVietnameseRegex,
  isProductMatchSearch,
} from './vietnamese-search.util';
import { Product } from '../models/product.model';

describe('vietnamese-search.util', () => {
  describe('removeVietnameseTones', () => {
    it('khử dấu tiếng Việt chính xác', () => {
      expect(removeVietnameseTones('Gỗ đàn hương Úc')).toBe('go dan huong uc');
      expect(removeVietnameseTones('Nước hoa Nữ Cao Cấp')).toBe('nuoc hoa nu cao cap');
      expect(removeVietnameseTones('Đà Nẵng & Huế')).toBe('da nang & hue');
    });

    it('xử lý chuỗi rỗng an toàn', () => {
      expect(removeVietnameseTones('')).toBe('');
    });
  });

  describe('matchVietnamese', () => {
    it('khớp chính xác cả có dấu và không dấu', () => {
      expect(matchVietnamese('Gỗ đàn hương', 'dan huong')).toBe(true);
      expect(matchVietnamese('Gỗ đàn hương', 'GỖ ĐÀN HƯƠNG')).toBe(true);
      expect(matchVietnamese('Hoa hồng Bulgaria', 'hoa hong')).toBe(true);
      expect(matchVietnamese('Trầm hương', 'tram')).toBe(true);
      expect(matchVietnamese('Santal 33', 'santal')).toBe(true);
    });

    it('trả về false khi không khớp', () => {
      expect(matchVietnamese('Hoa hồng', 'hoa lan')).toBe(false);
    });
  });

  describe('buildVietnameseRegex', () => {
    it('tạo regex khớp cả tiếng Việt có dấu và không dấu', () => {
      const regex = buildVietnameseRegex('dan huong');
      expect(regex.test('Gỗ đàn hương Úc')).toBe(true);
      expect(regex.test('dan huong')).toBe(true);
      expect(regex.test('Đàn Hương')).toBe(true);
    });
  });

  describe('isProductMatchSearch', () => {
    const mockProduct: Product = {
      id: 'prod-santal-33',
      name: 'Santal 33 Eau de Parfum',
      slug: 'santal-33-eau-de-parfum',
      brand: 'Le Labo',
      categoryId: 'perfumes',
      concentration: 'EDP',
      gender: 'Unisex',
      origin: 'Mỹ (USA)',
      fullboxPrice: 7500000,
      originalVolumeMl: 100,
      rating: 4.9,
      reviewCount: 120,
      isActive: true,
      isFeatured: true,
      thumbnail: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3',
      images: [],
      variants: [
        {
          id: 'v1',
          label: '10ml Chiết',
          volumeMl: 10,
          price: 650000,
          costPrice: 400000,
          isDecant: true,
          stock: 50,
          barcode: 'BC1',
          multiplier: 1.3,
          accessoryCost: 35000,
          isAvailable: true,
        },
        {
          id: 'v2',
          label: '100ml Full',
          volumeMl: 100,
          price: 7500000,
          costPrice: 5000000,
          isDecant: false,
          stock: 10,
          barcode: 'BC2',
          multiplier: 1.0,
          accessoryCost: 0,
          isAvailable: true,
        },
      ],
      scentFamily: ['Woody', 'Aromatic'],
      scentNotes: {
        top: ['Bạch đậu khấu (Cardamom)', 'Hoa violet', 'Giấy cói (Papyrus)'],
        middle: ['Hoa diên vĩ (Iris)', 'Hổ phách (Amber)'],
        base: ['Gỗ đàn hương Úc (Sandalwood)', 'Gỗ tuyết tùng (Cedarwood)', 'Da thuộc (Leather)'],
      },
      description: 'Biểu tượng văn hóa đại chúng của New York với làn hương gỗ đàn hương khói quyến rũ.',
    };

    it('khớp theo tên nước hoa tiếng Anh và tiếng Pháp', () => {
      expect(isProductMatchSearch(mockProduct, 'santal')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'Santal 33')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'le labo')).toBe(true);
    });

    it('khớp theo nốt hương tiếng Việt KHÔNG DẤU', () => {
      expect(isProductMatchSearch(mockProduct, 'dan huong')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'go dan huong')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'tuyet tung')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'da thuoc')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'bach dau khau')).toBe(true);
    });

    it('khớp theo nốt hương tiếng Việt CÓ DẤU', () => {
      expect(isProductMatchSearch(mockProduct, 'Gỗ đàn hương')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'Bạch đậu khấu')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'Hổ phách')).toBe(true);
    });

    it('khớp theo nốt hương tiếng Anh tương ứng', () => {
      expect(isProductMatchSearch(mockProduct, 'sandalwood')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'cardamom')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'leather')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'amber')).toBe(true);
    });

    it('khớp theo phân loại giới tính tiếng Việt', () => {
      // Vì là Unisex nên cả nam và nữ đều khớp
      expect(isProductMatchSearch(mockProduct, 'nam')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'nước hoa nam')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'nữ')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'nước hoa nữ')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'unisex')).toBe(true);
    });

    it('khớp từ khóa chung "nước hoa" hoặc "nuoc hoa"', () => {
      expect(isProductMatchSearch(mockProduct, 'nước hoa')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'nuoc hoa')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'nước hoa le labo')).toBe(true);
    });

    it('khớp từ khóa "chiết" khi sản phẩm có dung tích chiết', () => {
      expect(isProductMatchSearch(mockProduct, 'chiết')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'chiet')).toBe(true);
    });

    it('khớp từ khóa nhiều từ (multi-token)', () => {
      expect(isProductMatchSearch(mockProduct, 'le labo dan huong')).toBe(true);
      expect(isProductMatchSearch(mockProduct, 'santal go')).toBe(true);
    });
  });
});
