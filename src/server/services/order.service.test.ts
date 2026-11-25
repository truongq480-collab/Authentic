/**
 * @file order.service.test.ts
 * @description Unit tests cho hàm kiểm tra tính toán tiền giỏ hàng, chiết khấu và tổng thanh toán.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { OrderService } from './order.service';
import { OrderModel, VoucherModel, PerfumeModel } from '../models';

describe('OrderService - Xác thực tính toán tiền đơn hàng (Cart Calculations)', () => {
  const service = new OrderService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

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

  it('phải lưu voucherId và cập nhật usedCount khi đơn hàng có mã ưu đãi (theo chuẩn ERD Bảng 3.2 & 3.3)', async () => {
    vi.spyOn(PerfumeModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({
        id: 'p1',
        name: 'Baccarat Rouge 540',
        isActive: true,
        variants: [{ volumeMl: 10, price: 1200000, stock: 10, isActive: true }],
      }),
    } as any);
    vi.spyOn(VoucherModel, 'findOne').mockResolvedValueOnce({
      id: 'VOUCHER-PRIVE200K',
      code: 'PRIVE200K',
      discountType: 'FIXED_AMOUNT',
      discountValue: 200000,
      minOrderValue: 1000000,
      isActive: true,
      usageLimit: 100,
      usedCount: 5,
    } as any);

    vi.spyOn(OrderModel, 'exists').mockResolvedValue(null as any);
    vi.spyOn(PerfumeModel, 'updateOne').mockResolvedValue({ modifiedCount: 1 } as any);
    const updateSpy = vi.spyOn(VoucherModel, 'updateOne').mockResolvedValueOnce({} as any);
    const createSpy = vi.spyOn(OrderModel, 'create').mockImplementationOnce(async (data: any) => ({
      ...data,
      id: data.id || 'ORD-ONL-123',
    }) as any);

    await service.createOrder({
      userId: 'usr-vip-001',
      orderChannel: 'ONLINE',
      voucherCode: 'PRIVE200K',
      items: [
        {
          itemId: '1',
          productId: 'p1',
          productName: 'Baccarat Rouge 540',
          brand: 'Maison Francis Kurkdjian',
          concentration: 'Extrait',
          volumeMl: 10,
          isDecant: true,
          quantity: 1,
          unitPrice: 1200000,
          totalPrice: 1200000,
          volumeToExtractPerUnitMl: 10,
          totalVolumeToExtractMl: 10,
          requiredVialType: 'Borosilicate',
          isExtracted: false,
        },
      ],
      subtotal: 1200000,
      discountAmount: 200000,
      shippingFee: 0,
      finalTotal: 1000000,
      paymentMethod: 'VIETQR',
    });

    expect(updateSpy).toHaveBeenCalledWith(
      { id: 'VOUCHER-PRIVE200K' },
      { $inc: { usedCount: 1 } }
    );
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        voucherId: 'VOUCHER-PRIVE200K',
        voucherCode: 'PRIVE200K',
        discountAmount: 200000,
        finalTotal: 1000000,
        paymentStatus: 'UNPAID',
        status: 'PENDING_DECANT',
      })
    );
  });

  it('phải tự tính lại giá từ DB và khóa UNPAID khi khách cố tình gian lận giá 1đ + PAID', async () => {
    vi.spyOn(PerfumeModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({
        id: 'PROD-ROJA-ELYSIUM',
        name: 'Roja Elysium',
        isActive: true,
        variants: [{ volumeMl: 100, price: 8900000, stock: 5, isActive: true }],
      }),
    } as any);
    vi.spyOn(OrderModel, 'exists').mockResolvedValue(null as any);
    vi.spyOn(PerfumeModel, 'updateOne').mockResolvedValue({ modifiedCount: 1 } as any);
    const createSpy = vi.spyOn(OrderModel, 'create').mockImplementationOnce(async (data: any) => data as any);

    await service.createOrder(
      {
        userId: 'usr-hacker',
        orderChannel: 'ONLINE',
        items: [
          {
            itemId: '1',
            productId: 'PROD-ROJA-ELYSIUM',
            productName: 'Roja Elysium',
            brand: 'Roja Parfums',
            concentration: 'EDP',
            volumeMl: 100,
            isDecant: false,
            quantity: 1,
            unitPrice: 1,
            totalPrice: 1,
            volumeToExtractPerUnitMl: 0,
            totalVolumeToExtractMl: 0,
            requiredVialType: 'Fullbox',
            isExtracted: false,
          },
        ],
        subtotal: 1,
        finalTotal: 1,
        paymentMethod: 'VIETQR',
        paymentStatus: 'PAID',
        status: 'COMPLETED',
      },
      { actorRole: 'customer' }
    );

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        subtotal: 8900000,
        finalTotal: 8900000,
        paymentStatus: 'UNPAID',
        status: 'PENDING_DECANT',
      })
    );
  });

  it('phải từ chối 409 khi đặt vượt quá tồn kho thực tế của biến thể', async () => {
    vi.spyOn(PerfumeModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({
        id: 'p-low',
        name: 'Santal 33',
        isActive: true,
        variants: [{ volumeMl: 50, price: 5200000, stock: 1, isActive: true }],
      }),
    } as any);
    vi.spyOn(OrderModel, 'exists').mockResolvedValue(null as any);

    await expect(
      service.createOrder({
        userId: 'usr-1',
        orderChannel: 'ONLINE',
        items: [
          {
            itemId: '1',
            productId: 'p-low',
            productName: 'Santal 33',
            brand: 'Le Labo',
            concentration: 'EDP',
            volumeMl: 50,
            isDecant: false,
            quantity: 3,
            unitPrice: 5200000,
            totalPrice: 15600000,
            volumeToExtractPerUnitMl: 0,
            totalVolumeToExtractMl: 0,
            requiredVialType: 'Fullbox',
            isExtracted: false,
          },
        ],
        subtotal: 15600000,
        finalTotal: 15600000,
        paymentMethod: 'COD',
      })
    ).rejects.toThrow('chỉ còn 1 sản phẩm trong kho');
  });

  it('phải xử lý an toàn ký tự đặc biệt Regex khi tra cứu mã đơn (chống ReDoS)', async () => {
    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    } as any);

    await expect(service.trackOrderByCode('([a-z+*?')).rejects.toThrow(
      'Không tìm thấy thông tin đơn hàng'
    );
  });

  it('phải tra cứu thành công đơn hàng theo orderCode (Bảng 3.3 ERD)', async () => {
    const mockOrder = {
      id: 'ORD-ONL-20250322-839201',
      orderCode: 'ORD-ONL-20250322-839201',
      status: 'SHIPPING',
      finalTotal: 1500000,
    };

    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(mockOrder),
    } as any);

    const result = await service.trackOrderByCode('ORD-ONL-20250322-839201');
    expect(result.id).toBe('ORD-ONL-20250322-839201');
    expect(result.orderCode).toBe('ORD-ONL-20250322-839201');
    expect(result.status).toBe('SHIPPING');
  });

  it('phải ném lỗi 404 nếu không tìm thấy đơn hàng khi tra cứu', async () => {
    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    } as any);

    await expect(service.trackOrderByCode('NON-EXISTENT')).rejects.toThrow(
      'Không tìm thấy thông tin đơn hàng'
    );
  });

  it('phải ném lỗi 400 nếu mã tra cứu rỗng', async () => {
    await expect(service.trackOrderByCode('   ')).rejects.toThrow(
      'Vui lòng cung cấp mã đơn hàng'
    );
  });

  it('phải cập nhật được trạng thái thanh toán (paymentStatus) và mã vận đơn', async () => {
    const mockSave = vi.fn().mockResolvedValue(true);
    const mockOrder: any = {
      id: 'ORD-ONL-20261122-001',
      status: 'PENDING_DECANT',
      paymentStatus: 'UNPAID',
      items: [],
      save: mockSave,
    };
    vi.spyOn(OrderModel, 'findOne').mockResolvedValue(mockOrder);

    const updated = await service.updateOrderStatus('ORD-ONL-20261122-001', {
      status: 'SHIPPING',
      paymentStatus: 'PAID',
      trackingNumber: 'GHN-AUT-9988',
    });

    expect(updated.status).toBe('SHIPPING');
    expect(updated.paymentStatus).toBe('PAID');
    expect(updated.trackingNumber).toBe('GHN-AUT-9988');
    expect(mockSave).toHaveBeenCalledTimes(1);
  });

  it('phải lưu cancelReason và tự động hoàn trả tồn kho volume.stock khi hủy đơn', async () => {
    const mockSave = vi.fn().mockResolvedValue(true);
    const mockOrder: any = {
      id: 'ORD-ONL-20261122-002',
      status: 'PENDING_DECANT',
      paymentStatus: 'UNPAID',
      items: [{ productId: 'PROD-CREED-AVENTUS', volumeMl: 10, quantity: 2, isDecant: true }],
      save: mockSave,
    };
    vi.spyOn(OrderModel, 'findOne').mockResolvedValue(mockOrder);
    const perfumeUpdateSpy = vi.spyOn(PerfumeModel, 'updateOne').mockResolvedValue({ modifiedCount: 1 } as any);

    const updated = await service.updateOrderStatus('ORD-ONL-20261122-002', {
      status: 'CANCELLED',
      cancelReason: 'Khách yêu cầu đổi sang chai 50ml',
    });

    expect(updated.status).toBe('CANCELLED');
    expect(updated.cancelReason).toBe('Khách yêu cầu đổi sang chai 50ml');
    expect(perfumeUpdateSpy).toHaveBeenCalledWith(
      { id: 'PROD-CREED-AVENTUS', 'variants.volumeMl': 10 },
      { $inc: { 'variants.$.stock': 2 } }
    );
    expect(mockSave).toHaveBeenCalledTimes(1);
  });

  it('phải chặn chuyển sang REFUNDED nếu đơn chưa từng thanh toán (UNPAID)', async () => {
    const mockOrder: any = {
      id: 'ORD-ONL-20261122-003',
      status: 'CANCELLED',
      paymentStatus: 'UNPAID',
      items: [],
      save: vi.fn(),
    };
    vi.spyOn(OrderModel, 'findOne').mockResolvedValue(mockOrder);

    await expect(
      service.updateOrderStatus('ORD-ONL-20261122-003', { paymentStatus: 'REFUNDED' })
    ).rejects.toThrow('Chỉ có thể hoàn tiền cho đơn hàng đã thanh toán');
  });

  it('phải tự động chuyển paymentStatus sang PAID khi xác nhận giao thành công (COMPLETED) đơn UNPAID', async () => {
    const mockSave = vi.fn().mockResolvedValue(true);
    const mockOrder: any = {
      id: 'ORD-ONL-20261122-004',
      status: 'SHIPPING',
      paymentStatus: 'UNPAID',
      items: [],
      save: mockSave,
    };
    vi.spyOn(OrderModel, 'findOne').mockResolvedValue(mockOrder);

    const updated = await service.updateOrderStatus('ORD-ONL-20261122-004', { status: 'COMPLETED' });
    expect(updated.status).toBe('COMPLETED');
    expect(updated.paymentStatus).toBe('PAID');
    expect(mockSave).toHaveBeenCalledTimes(1);
  });
});
