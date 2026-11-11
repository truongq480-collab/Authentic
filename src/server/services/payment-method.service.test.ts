/**
 * @file payment-method.service.test.ts
 * @description Unit tests cho PaymentMethodService (Bảng 3.1 ERD).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PaymentMethodService, DEFAULT_PAYMENT_METHODS } from './payment-method.service';
import { PaymentMethodModel } from '../models/payment-method.model';

describe('PaymentMethodService (ERD Bảng 3.1)', () => {
  const service = new PaymentMethodService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải khởi tạo PaymentMethodService instance thành công với đầy đủ các hàm cốt lõi', () => {
    expect(service).toBeDefined();
    expect(typeof service.getPaymentMethods).toBe('function');
    expect(typeof service.getPaymentMethodById).toBe('function');
    expect(typeof service.getPaymentMethodByCode).toBe('function');
    expect(typeof service.createPaymentMethod).toBe('function');
    expect(typeof service.updatePaymentMethod).toBe('function');
    expect(typeof service.togglePaymentMethod).toBe('function');
  });

  it('phải có sẵn danh sách DEFAULT_PAYMENT_METHODS chuẩn Haute Parfumerie (ít nhất 5 phương thức)', () => {
    expect(DEFAULT_PAYMENT_METHODS.length).toBeGreaterThanOrEqual(5);

    const codes = DEFAULT_PAYMENT_METHODS.map((m) => m.code);
    expect(codes).toContain('VIETQR');
    expect(codes).toContain('COD');
    expect(codes).toContain('MOMO');
    expect(codes).toContain('VNPAY');
    expect(codes).toContain('CARD');

    // Mọi phương thức mặc định phải có id, code, name, description và icon
    for (const method of DEFAULT_PAYMENT_METHODS) {
      expect(method.id).toBeTruthy();
      expect(method.code).toBeTruthy();
      expect(method.name).toBeTruthy();
      expect(method.description).toBeTruthy();
      expect(method.icon).toBeTruthy();
      expect(typeof method.isActive).toBe('boolean');
    }
  });

  it('phải ném lỗi 409 nếu tạo mới phương thức thanh toán có mã code đã tồn tại', async () => {
    vi.spyOn(PaymentMethodModel, 'findOne').mockResolvedValueOnce({
      id: 'pm-vietqr',
      code: 'VIETQR',
    } as any);

    await expect(
      service.createPaymentMethod({
        code: 'VIETQR',
        name: 'Chuyển khoản VietQR',
        description: 'Mô tả',
      })
    ).rejects.toThrow(/đã tồn tại/);
  });

  it('phải ném lỗi 404 nếu không tìm thấy phương thức thanh toán theo ID', async () => {
    vi.spyOn(PaymentMethodModel, 'countDocuments').mockResolvedValueOnce(5);
    vi.spyOn(PaymentMethodModel, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValueOnce(null),
    } as any);

    await expect(service.getPaymentMethodById('pm-nonexistent')).rejects.toThrow(
      'Không tìm thấy phương thức thanh toán với mã: pm-nonexistent'
    );
  });

  it('phải ném lỗi 404 nếu cập nhật trạng thái toggle cho phương thức không tồn tại', async () => {
    vi.spyOn(PaymentMethodModel, 'findOne').mockResolvedValueOnce(null);

    await expect(service.togglePaymentMethod('pm-nonexistent', false)).rejects.toThrow(
      'Không tìm thấy phương thức thanh toán với mã: pm-nonexistent'
    );
  });
});

