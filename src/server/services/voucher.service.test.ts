/**
 * @file voucher.service.test.ts
 * @description Unit tests cho VoucherService (Quản lý mã ưu đãi chuẩn ERD Bảng 3.2).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { VoucherService } from './voucher.service';
import { VoucherModel } from '../models';

describe('VoucherService', () => {
  const service = new VoucherService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải tạo voucher service instance thành công với đủ CRUD', () => {
    expect(service).toBeDefined();
    expect(typeof service.getVouchers).toBe('function');
    expect(typeof service.getVoucherByCode).toBe('function');
    expect(typeof service.createVoucher).toBe('function');
    expect(typeof service.updateVoucher).toBe('function');
    expect(typeof service.deleteVoucher).toBe('function');
  });

  it('phải ném lỗi 400 nếu thiếu mã code hoặc giá trị giảm', async () => {
    await expect(
      service.createVoucher({
        code: '',
        title: 'Giảm giá',
        discountValue: 50000,
      })
    ).rejects.toThrow('Thiếu thông tin bắt buộc');
  });

  it('phải chặn tạo voucher giảm phần trăm vượt quá 100%', async () => {
    await expect(
      service.createVoucher({
        code: 'OVER100',
        title: 'Lỗi phần trăm',
        discountType: 'PERCENTAGE',
        discountValue: 120,
      })
    ).rejects.toThrow('không được vượt quá 100%');
  });

  it('phải chặn tạo voucher có ngày hết hạn trước hoặc bằng ngày bắt đầu', async () => {
    await expect(
      service.createVoucher({
        code: 'BADDATE',
        title: 'Lỗi ngày',
        discountType: 'FIXED_AMOUNT',
        discountValue: 100000,
        startDate: new Date('2026-12-10'),
        endDate: new Date('2026-12-01'),
      })
    ).rejects.toThrow('Ngày hết hạn phải sau ngày bắt đầu');
  });

  it('phải cập nhật trạng thái bật/tắt (isActive) thành công qua updateVoucher', async () => {
    const saveMock = vi.fn().mockResolvedValue(true);
    const mockDoc: any = {
      id: 'VOUCHER-01',
      code: 'DISCOVERY15',
      title: 'Discovery 15%',
      description: 'Ưu đãi bộ thử mùi',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderValue: 1000000,
      maxDiscount: 500000,
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      isActive: true,
      save: saveMock,
    };
    vi.spyOn(VoucherModel, 'findOne').mockResolvedValue(mockDoc);

    const updated = await service.updateVoucher('VOUCHER-01', { isActive: false });
    expect(updated.isActive).toBe(false);
    expect(updated.discountType).toBe('PERCENT');
    expect(saveMock).toHaveBeenCalledWith({ validateModifiedOnly: true });
  });

  it('phải thực hiện xóa mềm (isActive = false) khi gọi deleteVoucher (ERD §6)', async () => {
    const softSpy = vi.spyOn(VoucherModel, 'findOneAndUpdate').mockResolvedValueOnce({
      id: 'VOUCHER-01',
      isActive: false,
    } as any);

    await service.deleteVoucher('VOUCHER-01');
    expect(softSpy).toHaveBeenCalledWith(
      { id: 'VOUCHER-01' },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );
  });
});
