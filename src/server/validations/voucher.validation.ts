/**
 * @file voucher.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Quản lý Mã Giảm Giá (/api/v1/vouchers) theo chuẩn ERD Bảng 3.2.
 */

import { z } from 'zod';

const VoucherCodeRegex = /^[A-Z0-9_-]+$/;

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
      title: z.string().trim().min(2, 'Tên chương trình tối thiểu 2 ký tự').max(150),
      description: z.string().trim().max(255, 'Mô tả tối đa 255 ký tự').optional().default(''),
      discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
      discountValue: z.number().positive('Giá trị giảm phải lớn hơn 0'),
      minOrderValue: z.number().min(0, 'Đơn tối thiểu không được âm').default(0),
      maxDiscount: z.number().min(0, 'Mức giảm tối đa không được âm').optional().nullable(),
      usageLimit: z.number().int().min(1, 'Giới hạn lượt dùng tối thiểu là 1').optional().nullable(),
      startDate: z.string().min(1, 'Ngày bắt đầu là bắt buộc'),
      endDate: z.string().min(1, 'Ngày hết hạn là bắt buộc'),
      isDecantOffset: z.boolean().optional().default(false),
      isActive: z.boolean().optional().default(true),
    })
    .refine(
      (data) => data.discountType !== 'PERCENTAGE' || data.discountValue <= 100,
      { message: 'Mức giảm theo phần trăm không được vượt quá 100%', path: ['discountValue'] }
    )
    .refine(
      (data) => new Date(data.endDate).getTime() > new Date(data.startDate).getTime(),
      { message: 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực', path: ['endDate'] }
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
      title: z.string().trim().min(2, 'Tên chương trình tối thiểu 2 ký tự').max(150).optional(),
      description: z.string().trim().max(255, 'Mô tả tối đa 255 ký tự').optional(),
      discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']).optional(),
      discountValue: z.number().positive('Giá trị giảm phải lớn hơn 0').optional(),
      minOrderValue: z.number().min(0, 'Đơn tối thiểu không được âm').optional(),
      maxDiscount: z.number().min(0, 'Mức giảm tối đa không được âm').optional().nullable(),
      usageLimit: z.number().int().min(1, 'Giới hạn lượt dùng tối thiểu là 1').optional().nullable(),
      startDate: z.string().optional(),
      endDate: z.string().optional(),
      isDecantOffset: z.boolean().optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) =>
        data.discountType !== 'PERCENTAGE' ||
        data.discountValue === undefined ||
        data.discountValue <= 100,
      { message: 'Mức giảm theo phần trăm không được vượt quá 100%', path: ['discountValue'] }
    )
    .refine(
      (data) =>
        !data.startDate ||
        !data.endDate ||
        new Date(data.endDate).getTime() > new Date(data.startDate).getTime(),
      { message: 'Ngày hết hạn phải sau ngày bắt đầu hiệu lực', path: ['endDate'] }
    ),
});
