/**
 * @file voucher.service.ts
 * @description Service xử lý truy vấn và quản lý mã khuyến mãi & đặc quyền khấu trừ decant (Vouchers) từ MongoDB.
 */

import { VoucherModel, IVoucher } from '../models';
import { AppError } from '../middlewares/error.middleware';

export class VoucherService {
  async getVouchers(): Promise<IVoucher[]> {
    const vouchers = await VoucherModel.find().sort({ createdAt: -1 }).lean();
    return vouchers as unknown as IVoucher[];
  }

  async getVoucherByCode(code: string): Promise<IVoucher> {
    const voucher = await VoucherModel.findOne({
      code: code.trim().toUpperCase(),
      isActive: true,
    }).lean();

    if (!voucher) {
      throw new AppError(404, `Mã ưu đãi '${code}' không tồn tại hoặc đã hết hạn`);
    }

    const now = new Date();
    if (voucher.startDate && new Date(voucher.startDate) > now) {
      throw new AppError(400, `Mã ưu đãi '${code}' chưa đến thời gian áp dụng`);
    }
    if (voucher.endDate && new Date(voucher.endDate) < now) {
      throw new AppError(400, `Mã ưu đãi '${code}' đã hết hạn sử dụng`);
    }
    if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
      throw new AppError(400, `Mã ưu đãi '${code}' đã hết lượt sử dụng`);
    }

    return voucher as unknown as IVoucher;
  }

  async createVoucher(data: Partial<IVoucher>): Promise<IVoucher> {
    if (!data.code || !data.title || data.discountValue === undefined) {
      throw new AppError(400, 'Thiếu thông tin bắt buộc: code, title, discountValue');
    }

    const code = data.code.trim().toUpperCase();
    const existing = await VoucherModel.findOne({ code });
    if (existing) {
      throw new AppError(409, `Mã ưu đãi '${code}' đã tồn tại`);
    }

    const id = data.id || `VOUCHER-${Date.now()}`;
    const voucher = await VoucherModel.create({
      id,
      code,
      title: data.title,
      description: data.description || '',
      discountType: data.discountType || 'FIXED_AMOUNT',
      discountValue: data.discountValue,
      minOrderValue: data.minOrderValue || 0,
      maxDiscount: data.maxDiscount,
      startDate: data.startDate || new Date(),
      endDate: data.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      usageLimit: data.usageLimit || 100,
      usedCount: data.usedCount || 0,
      isDecantOffset: data.isDecantOffset || false,
      isActive: data.isActive !== false,
    });

    return voucher;
  }

  async deleteVoucher(id: string): Promise<void> {
    const result = await VoucherModel.deleteOne({ id });
    if (result.deletedCount === 0) {
      throw new AppError(404, `Không tìm thấy mã ưu đãi với mã: ${id}`);
    }
  }
}

export const voucherService = new VoucherService();

