/**
 * @file order.service.test.ts
 * @description Unit tests cho hàm kiểm tra tính toán tiền giỏ hàng, chiết khấu và tổng thanh toán.
 */

import { describe, it, expect } from 'vitest';
import { OrderService } from './order.service';

describe('OrderService - Xác thực tính toán tiền đơn hàng (Cart Calculations)', () => {
  const service = new OrderService();

  it('phải xác nhận hợp lệ đơn hàng có phép tính chính xác', () => {
    const validOrder = {
      items: [
        { quantity: 1, unitPrice: 1720000, totalPrice: 1720000 },
        { quantity: 2, unitPrice: 380000, totalPrice: 760000 },
      ],
      subtotal: 2480000,
      discountAmount: 200000,
      shippingFee: 30000,
      finalTotal: 2310000, // 2480000 - 200000 + 30000
    };

    expect(service.validateOrderCalculations(validOrder)).toBe(true);
  });

  it('phải phát hiện lỗi khi subtotal bị sai lệch', () => {
    const invalidSubtotalOrder = {
      items: [{ quantity: 1, unitPrice: 1720000, totalPrice: 1720000 }],
      subtotal: 999999, // Sai so với 1.720.000
      discountAmount: 0,
      shippingFee: 0,
      finalTotal: 999999,
    };

    expect(service.validateOrderCalculations(invalidSubtotalOrder)).toBe(false);
  });

  it('phải phát hiện lỗi khi finalTotal bị can thiệp gian lận giá tiền', () => {
    const tamperedFinalOrder = {
      items: [{ quantity: 1, unitPrice: 1000000, totalPrice: 1000000 }],
      subtotal: 1000000,
      discountAmount: 0,
      shippingFee: 0,
      finalTotal: 10000, // Khách cố tình gửi số tiền chỉ 10.000đ
    };

    expect(service.validateOrderCalculations(tamperedFinalOrder)).toBe(false);
  });

  it('phải tính toán chính xác khi có voucher 100% Decant Offset', () => {
    const offsetOrder = {
      items: [{ quantity: 1, unitPrice: 8900000, totalPrice: 8900000 }], // Chai Fullbox
      subtotal: 8900000,
      discountAmount: 1720000, // Khấu trừ 100% tiền chai chiết trước đó
      shippingFee: 0,
      finalTotal: 7180000, // 8900000 - 1720000
    };

    expect(service.validateOrderCalculations(offsetOrder)).toBe(true);
  });

  it('phải từ chối tạo đơn hàng nếu thiếu userId (theo chuẩn ERD Bảng 3.3)', async () => {
    await expect(
      service.createOrder({
        orderChannel: 'ONLINE',
        items: [
          {
            itemId: '1',
            productId: 'p1',
            productName: 'BR540',
            brand: 'MFK',
            concentration: 'EDP',
            volumeMl: 10,
            isDecant: true,
            quantity: 1,
            unitPrice: 890000,
            totalPrice: 890000,
            volumeToExtractPerUnitMl: 10,
            totalVolumeToExtractMl: 10,
            requiredVialType: 'Std',
            isExtracted: false,
          },
        ],
        subtotal: 890000,
        finalTotal: 890000,
      })
    ).rejects.toThrow('Khách hàng bắt buộc phải đăng nhập tài khoản');
  });
});
