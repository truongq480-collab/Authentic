/**
 * @file voucher.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Quản lý Mã Giảm Giá (/api/v1/vouchers) theo chuẩn ERD Bảng 3.2.
 */

import { z } from 'zod';
import { normalizeVoucherDiscountType } from '../models/voucher.model';

const VoucherCodeRegex = /^[A-Z0-9_-]+$/;

const VoucherDiscountTypeSchema = z
  .enum(['PERCENT', 'FIXED', 'PERCENTAGE', 'FIXED_AMOUNT'])
  .transform((val) => normalizeVoucherDiscountType(val));

export const CreateVoucherSchema = z.object({
  body: z
    .object({
      id: z.string().optional(),
      code: z
        .string()
        .trim()
        .toUpperCase()
        .min(3, 'Mã voucher phải có tối thiểu 3 ký tự')
        .max(50, 'Mã voucher tối đa 50 ký tự')
        .regex(VoucherCodeRegex, 'Mã voucher chỉ gồm chữ in hoa không dấu, số, dấu gạch ngang hoặc gạch dưới'),
      title: z.string().trim().max(150).optional(),
      description: z.string().trim().max(255, 'Mô tả tối đa 255 ký tự').optional().default(''),
      discountType: VoucherDiscountTypeSchema,
      discountValue: z.number().positive('Giá trị giảm phải lớn hơn 0'),
      minOrderValue: z.number().min(0, 'Đơn tối thiểu không được âm').default(0),
      maxDiscount: z.number().min(0, 'Mức giảm tối đa không được âm').optional().nullable(),
      usageLimit: z.number().int().min(1, 'Giới hạn lượt dùng tối thiểu là 1').optional().nullable(),
      startDate: z.string().min(1, 'Ngày bắt đầu là bắt buộc'),
      expiryDate: z.string().optional(),
      endDate: z.string().optional(),
      isActive: z.boolean().optional().default(true),
    })
    .refine((data) => Boolean(data.expiryDate || data.endDate), {
      message: 'Ngày hết hạn (expiryDate) là bắt buộc',
      path: ['expiryDate'],
    })
    .refine(
      (data) => data.discountType !== 'PERCENT' || data.discountValue <= 100,
      { message: 'Mức giảm theo phần trăm không được vượt quá 100%', path: ['discountValue'] }
    )
    .refine(
      (data) => {
        const exp = data.expiryDate || data.endDate;
        return !exp || new Date(exp).getTime() > new Date(data.startDate).getTime();
      },
      { message: 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực', path: ['expiryDate'] }
    ),
});

export const UpdateVoucherSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z
    .object({
      code: z
        .string()
        .trim()
        .toUpperCase()
        .min(3, 'Mã voucher phải có tối thiểu 3 ký tự')
        .max(50, 'Mã voucher tối đa 50 ký tự')
        .regex(VoucherCodeRegex, 'Mã voucher chỉ gồm chữ in hoa không dấu, số, dấu gạch ngang hoặc gạch dưới')
        .optional(),
      title: z.string().trim().max(150).optional(),
      description: z.string().trim().max(255, 'Mô tả tối đa 255 ký tự').optional(),
      discountType: VoucherDiscountTypeSchema.optional(),
      discountValue: z.number().positive('Giá trị giảm phải lớn hơn 0').optional(),
      minOrderValue: z.number().min(0, 'Đơn tối thiểu không được âm').optional(),
      maxDiscount: z.number().min(0, 'Mức giảm tối đa không được âm').optional().nullable(),
      usageLimit: z.number().int().min(1, 'Giới hạn lượt dùng tối thiểu là 1').optional().nullable(),
      startDate: z.string().optional(),
      expiryDate: z.string().optional(),
      endDate: z.string().optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) =>
        data.discountType !== 'PERCENT' ||
        data.discountValue === undefined ||
        data.discountValue <= 100,
      { message: 'Mức giảm theo phần trăm không được vượt quá 100%', path: ['discountValue'] }
    )
    .refine(
      (data) => {
        const exp = data.expiryDate || data.endDate;
        return (
          !data.startDate ||
          !exp ||
          new Date(exp).getTime() > new Date(data.startDate).getTime()
        );
      },
      { message: 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực', path: ['expiryDate'] }
    ),
});
