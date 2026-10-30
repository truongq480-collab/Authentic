/**
 * @file voucher.service.test.ts
 * @description Unit tests cho VoucherService (Quản lý mã ưu đãi).
 */

import { describe, it, expect } from 'vitest';
import { VoucherService } from './voucher.service';

describe('VoucherService', () => {
  const service = new VoucherService();

  it('phải tạo voucher service instance thành công', () => {
    expect(service).toBeDefined();
    expect(typeof service.getVouchers).toBe('function');
    expect(typeof service.getVoucherByCode).toBe('function');
    expect(typeof service.createVoucher).toBe('function');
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
});

