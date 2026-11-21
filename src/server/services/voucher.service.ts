/**
 * @file voucher.service.ts
 * @description Service xử lý truy vấn và quản lý mã khuyến mãi (Vouchers) từ MongoDB theo ERD Bảng 3.2.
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
      throw new AppError(404, `Mã ưu đãi '${code}' không tồn tại hoặc đã tạm dừng`);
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

    if (data.discountValue <= 0) {
      throw new AppError(400, 'Giá trị giảm phải lớn hơn 0');
    }

    const discountType = data.discountType || 'FIXED_AMOUNT';
    if (discountType === 'PERCENTAGE' && data.discountValue > 100) {
      throw new AppError(400, 'Mức giảm theo phần trăm không được vượt quá 100%');
    }

    const startDate = data.startDate ? new Date(data.startDate) : new Date();
    const endDate = data.endDate
      ? new Date(data.endDate)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    if (endDate.getTime() <= startDate.getTime()) {
      throw new AppError(400, 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực');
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
      title: data.title.trim(),
      description: (data.description || '').trim(),
      discountType,
      discountValue: data.discountValue,
      minOrderValue: Math.max(0, data.minOrderValue || 0),
      maxDiscount: discountType === 'PERCENTAGE' ? data.maxDiscount : undefined,
      startDate,
      endDate,
      usageLimit: data.usageLimit || 100,
      usedCount: data.usedCount || 0,
      isDecantOffset: Boolean(data.isDecantOffset),
      isActive: data.isActive !== false,
    });

    return voucher;
  }

  async updateVoucher(id: string, data: Partial<IVoucher>): Promise<IVoucher> {
    const existing = await VoucherModel.findOne({ id });
    if (!existing) {
      throw new AppError(404, `Không tìm thấy mã ưu đãi với mã: ${id}`);
    }

    if (data.code) {
      const cleanCode = data.code.trim().toUpperCase();
      if (cleanCode !== existing.code) {
        const dup = await VoucherModel.findOne({ code: cleanCode, id: { $ne: id } });
        if (dup) {
          throw new AppError(409, `Mã ưu đãi '${cleanCode}' đã được sử dụng bởi chương trình khác`);
        }
        existing.code = cleanCode;
      }
    }

    const nextType = data.discountType ?? existing.discountType;
    const nextValue = data.discountValue ?? existing.discountValue;

    if (nextValue <= 0) {
      throw new AppError(400, 'Giá trị giảm phải lớn hơn 0');
    }
    if (nextType === 'PERCENTAGE' && nextValue > 100) {
      throw new AppError(400, 'Mức giảm theo phần trăm không được vượt quá 100%');
    }

    const nextStart = data.startDate ? new Date(data.startDate) : existing.startDate;
    const nextEnd = data.endDate ? new Date(data.endDate) : existing.endDate;
    if (nextStart && nextEnd && nextEnd.getTime() <= nextStart.getTime()) {
      throw new AppError(400, 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực');
    }

    if (data.title !== undefined) existing.title = data.title.trim();
    if (data.description !== undefined) existing.description = data.description.trim();
    existing.discountType = nextType;
    existing.discountValue = nextValue;
    if (data.minOrderValue !== undefined) existing.minOrderValue = Math.max(0, data.minOrderValue);
    existing.maxDiscount =
      nextType === 'PERCENTAGE'
        ? data.maxDiscount !== undefined
          ? data.maxDiscount
          : existing.maxDiscount
        : undefined;
    if (data.usageLimit !== undefined) existing.usageLimit = data.usageLimit;
    if (data.startDate !== undefined) existing.startDate = nextStart;
    if (data.endDate !== undefined) existing.endDate = nextEnd;
    if (data.isDecantOffset !== undefined) existing.isDecantOffset = data.isDecantOffset;
    if (data.isActive !== undefined) existing.isActive = data.isActive;

    await existing.save({ validateModifiedOnly: true });
    return existing;
  }

  async deleteVoucher(id: string): Promise<void> {
    const result = await VoucherModel.deleteOne({ id });
    if (result.deletedCount === 0) {
      throw new AppError(404, `Không tìm thấy mã ưu đãi với mã: ${id}`);
    }
  }
}

export const voucherService = new VoucherService();
