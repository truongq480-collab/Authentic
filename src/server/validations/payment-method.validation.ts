/**
 * @file payment-method.validation.ts
 * @description Zod Schemas xác thực tạo mới và cập nhật phương thức thanh toán (Bảng 3.1 ERD).
 */

import { z } from 'zod';

export const CreatePaymentMethodSchema = z.object({
  body: z.object({
    id: z.string().optional(),
    code: z
      .string()
      .min(2, 'Mã phương thức thanh toán tối thiểu 2 ký tự')
      .max(50, 'Mã phương thức thanh toán tối đa 50 ký tự')
      .trim()
      .toUpperCase(),
    name: z.string().min(2, 'Tên phương thức thanh toán tối thiểu 2 ký tự').trim(),
    description: z.string().min(3, 'Mô tả phương thức thanh toán tối thiểu 3 ký tự').trim(),
    icon: z.string().optional().default('payments'),
    isActive: z.boolean().optional().default(true),
    displayOrder: z.number().int().min(0).optional().default(0),
    instructions: z.string().optional().default(''),
  }),
});

export const UpdatePaymentMethodSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID phương thức thanh toán không được để trống'),
  }),
  body: z.object({
    code: z.string().min(2).max(50).trim().toUpperCase().optional(),
    name: z.string().min(2).trim().optional(),
    description: z.string().min(3).trim().optional(),
    icon: z.string().optional(),
    isActive: z.boolean().optional(),
    displayOrder: z.number().int().min(0).optional(),
    instructions: z.string().optional(),
  }),
});

export const TogglePaymentMethodSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID phương thức thanh toán không được để trống'),
  }),
  body: z.object({
    isActive: z.boolean({ message: 'Trạng thái isActive là bắt buộc' }),
  }),
});
