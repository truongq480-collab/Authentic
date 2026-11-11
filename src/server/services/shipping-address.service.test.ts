/**
 * @file shipping-address.service.test.ts
 * @description Unit tests cho ShippingAddressService (Bảng 1.2 ERD: shipping_address).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ShippingAddressService } from './shipping-address.service';
import { ShippingAddressModel } from '../models';

describe('ShippingAddressService (Bảng 1.2 ERD: shipping_address)', () => {
  let service: ShippingAddressService;

  beforeEach(() => {
    service = new ShippingAddressService();
    vi.clearAllMocks();
    vi.spyOn(ShippingAddressModel, 'updateMany').mockResolvedValue({} as any);
  });

  it('phải tạo instance thành công với các hàm cốt lõi', () => {
    expect(service).toBeDefined();
    expect(typeof service.getAddressesByUserId).toBe('function');
    expect(typeof service.createAddress).toBe('function');
    expect(typeof service.updateAddress).toBe('function');
    expect(typeof service.deleteAddress).toBe('function');
    expect(typeof service.setDefaultAddress).toBe('function');
  });

  it('phải tự động gán isDefault = true nếu là địa chỉ đầu tiên của người dùng', async () => {
    vi.spyOn(ShippingAddressModel, 'countDocuments').mockResolvedValueOnce(0);
    const createSpy = vi.spyOn(ShippingAddressModel, 'create').mockResolvedValueOnce({
      id: 'ADDR-usr-1-123',
      userId: 'usr-1',
      receiverName: 'Nguyễn Văn A',
      receiverPhone: '0901234567',
      receiverAddress: '123 Đồng Khởi, Q.1, TP.HCM',
      isDefault: true,
    } as any);

    const result = await service.createAddress('usr-1', {
      receiverName: 'Nguyễn Văn A',
      receiverPhone: '0901234567',
      receiverAddress: '123 Đồng Khởi, Q.1, TP.HCM',
      isDefault: false,
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'usr-1',
        isDefault: true, // Vì countDocuments = 0 nên tự động thành default
      })
    );
    expect(result.isDefault).toBe(true);
  });

  it('phải hủy cờ mặc định của các địa chỉ khác khi tạo địa chỉ có isDefault = true', async () => {
    vi.spyOn(ShippingAddressModel, 'countDocuments').mockResolvedValueOnce(2);
    const updateManySpy = vi.spyOn(ShippingAddressModel, 'updateMany').mockResolvedValueOnce({} as any);
    vi.spyOn(ShippingAddressModel, 'create').mockResolvedValueOnce({
      id: 'ADDR-usr-1-456',
      userId: 'usr-1',
      receiverName: 'Trần Thị B',
      receiverPhone: '0987654321',
      receiverAddress: '456 Lê Duẩn, Hoàn Kiếm, Hà Nội',
      isDefault: true,
    } as any);

    await service.createAddress('usr-1', {
      receiverName: 'Trần Thị B',
      receiverPhone: '0987654321',
      receiverAddress: '456 Lê Duẩn, Hoàn Kiếm, Hà Nội',
      isDefault: true,
    });

    expect(updateManySpy).toHaveBeenCalledWith({ userId: 'usr-1' }, { isDefault: false });
  });

  it('phải đặt làm địa chỉ mặc định thành công và hủy cờ các địa chỉ khác', async () => {
    const mockAddress = {
      id: 'ADDR-1',
      userId: 'usr-1',
      isDefault: false,
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(ShippingAddressModel, 'findOne').mockResolvedValueOnce(mockAddress as any);
    const updateManySpy = vi.spyOn(ShippingAddressModel, 'updateMany').mockResolvedValueOnce({} as any);

    const result = await service.setDefaultAddress('usr-1', 'ADDR-1');

    expect(updateManySpy).toHaveBeenCalledWith(
      { userId: 'usr-1', id: { $ne: 'ADDR-1' } },
      { isDefault: false }
    );
    expect(mockAddress.isDefault).toBe(true);
    expect(mockAddress.save).toHaveBeenCalled();
    expect(result.isDefault).toBe(true);
  });

  it('phải tự động gán địa chỉ còn lại làm mặc định nếu xóa địa chỉ đang là mặc định', async () => {
    const mockDeletedAddress = {
      id: 'ADDR-1',
      userId: 'usr-1',
      isDefault: true,
    };

    const mockRemainingAddress = {
      id: 'ADDR-2',
      userId: 'usr-1',
      isDefault: false,
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(ShippingAddressModel, 'findOne').mockImplementationOnce(
      () => mockDeletedAddress as any
    );
    vi.spyOn(ShippingAddressModel, 'deleteOne').mockResolvedValueOnce({ deletedCount: 1 } as any);

    const sortMock = {
      sort: vi.fn().mockResolvedValueOnce(mockRemainingAddress as any),
    };
    vi.spyOn(ShippingAddressModel, 'findOne').mockReturnValueOnce(sortMock as any);

    const success = await service.deleteAddress('usr-1', 'ADDR-1');

    expect(success).toBe(true);
    expect(mockRemainingAddress.isDefault).toBe(true);
    expect(mockRemainingAddress.save).toHaveBeenCalled();
  });
});
