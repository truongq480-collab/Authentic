/**
 * @file voucher.service.ts
 * @description Service xử lý truy vấn và quản lý mã khuyến mãi (Vouchers) từ MongoDB theo ERD 18 bảng (Bảng 3.2 & §6 Soft Delete).
 */

import { VoucherModel, IVoucher, normalizeVoucherDiscountType } from '../models';
import { AppError } from '../middlewares/error.middleware';

function normalizeLeanVoucher<T extends { discountType?: string; expiryDate?: Date; endDate?: Date }>(v: T): T {
  const expiry = v.expiryDate || v.endDate;
  return {
    ...v,
    discountType: normalizeVoucherDiscountType(v.discountType),
    expiryDate: expiry,
    endDate: expiry,
  };
}

export class VoucherService {
  async getVouchers(): Promise<IVoucher[]> {
    const vouchers = await VoucherModel.find().sort({ createdAt: -1 }).lean();
    return (vouchers as unknown as IVoucher[]).map((v) => normalizeLeanVoucher(v));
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
    const expiry = voucher.expiryDate || voucher.endDate;
    if (voucher.startDate && new Date(voucher.startDate) > now) {
      throw new AppError(400, `Mã ưu đãi '${code}' chưa đến thời gian áp dụng`);
    }
    if (expiry && new Date(expiry) < now) {
      throw new AppError(400, `Mã ưu đãi '${code}' đã hết hạn sử dụng`);
    }
    if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
      throw new AppError(400, `Mã ưu đãi '${code}' đã hết lượt sử dụng`);
    }

    return normalizeLeanVoucher(voucher as unknown as IVoucher);
  }

  async createVoucher(data: Partial<IVoucher>): Promise<IVoucher> {
    if (!data.code || data.discountValue === undefined) {
      throw new AppError(400, 'Thiếu thông tin bắt buộc: code, discountValue');
    }

    if (data.discountValue <= 0) {
      throw new AppError(400, 'Giá trị giảm phải lớn hơn 0');
    }

    const discountType = normalizeVoucherDiscountType(data.discountType || 'FIXED');
    if (discountType === 'PERCENT' && data.discountValue > 100) {
      throw new AppError(400, 'Mức giảm theo phần trăm không được vượt quá 100%');
    }

    const startDate = data.startDate ? new Date(data.startDate) : new Date();
    const rawExpiry = data.expiryDate || data.endDate;
    const expiryDate = rawExpiry
      ? new Date(rawExpiry)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    if (expiryDate.getTime() <= startDate.getTime()) {
      throw new AppError(400, 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực');
    }

    const code = data.code.trim().toUpperCase();
    const existing = await VoucherModel.findOne({ code });
    if (existing) {
      throw new AppError(409, `Mã ưu đãi '${code}' đã tồn tại`);
    }

    const id = data.id || `VOUCHER-${Date.now()}`;
    const desc = (data.description || '').trim();
    const voucher = await VoucherModel.create({
      id,
      code,
      title: (data.title || desc.slice(0, 100) || code).trim(),
      description: desc,
      discountType,
      discountValue: data.discountValue,
      minOrderValue: Math.max(0, data.minOrderValue || 0),
      maxDiscount: discountType === 'PERCENT' ? data.maxDiscount : undefined,
      startDate,
      expiryDate,
      endDate: expiryDate,
      usageLimit: data.usageLimit ?? null,
      usedCount: data.usedCount || 0,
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

    const nextType = data.discountType
      ? normalizeVoucherDiscountType(data.discountType)
      : normalizeVoucherDiscountType(existing.discountType);
    const nextValue = data.discountValue ?? existing.discountValue;

    if (nextValue <= 0) {
      throw new AppError(400, 'Giá trị giảm phải lớn hơn 0');
    }
    if (nextType === 'PERCENT' && nextValue > 100) {
      throw new AppError(400, 'Mức giảm theo phần trăm không được vượt quá 100%');
    }

    const nextStart = data.startDate ? new Date(data.startDate) : existing.startDate;
    const rawNextExpiry = data.expiryDate || data.endDate;
    const nextExpiry = rawNextExpiry ? new Date(rawNextExpiry) : existing.expiryDate || existing.endDate;
    if (nextStart && nextExpiry && nextExpiry.getTime() <= nextStart.getTime()) {
      throw new AppError(400, 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực');
    }

    if (data.title !== undefined) existing.title = data.title.trim();
    if (data.description !== undefined) existing.description = data.description.trim();
    existing.discountType = nextType;
    existing.discountValue = nextValue;
    if (data.minOrderValue !== undefined) existing.minOrderValue = Math.max(0, data.minOrderValue);
    existing.maxDiscount =
      nextType === 'PERCENT'
        ? data.maxDiscount !== undefined
          ? data.maxDiscount
          : existing.maxDiscount
        : undefined;
    if (data.usageLimit !== undefined) existing.usageLimit = data.usageLimit;
    if (data.startDate !== undefined) existing.startDate = nextStart;
    if (rawNextExpiry !== undefined) {
      existing.expiryDate = nextExpiry;
      existing.endDate = nextExpiry;
    }
    if (data.isActive !== undefined) existing.isActive = data.isActive;

    await existing.save({ validateModifiedOnly: true });
    return existing;
  }

  /**
   * Xóa mềm (Soft Delete: đặt is_active = false) thay vì xóa cứng để không phá vỡ FK orders.voucher_id (ERD §6).
   */
  async deleteVoucher(id: string): Promise<void> {
    const updated = await VoucherModel.findOneAndUpdate(
      { id },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );
    if (!updated) {
      throw new AppError(404, `Không tìm thấy mã ưu đãi với mã: ${id}`);
    }
  }
}

export const voucherService = new VoucherService();
