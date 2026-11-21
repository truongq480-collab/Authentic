/**
 * @file user.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Quản lý Người dùng & Nhân viên POS (/api/v1/users).
 */

import { z } from 'zod';

export const CreateStaffSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Họ tên nhân viên phải có tối thiểu 2 ký tự')
      .max(100, 'Họ tên tối đa 100 ký tự'),
    email: z.string().trim().email('Email nhân viên không đúng định dạng'),
    phone: z.string().trim().max(20, 'Số điện thoại tối đa 20 ký tự').optional().default(''),
    password: z
      .string()
      .min(6, 'Mật khẩu nhân viên phải có tối thiểu 6 ký tự')
      .max(100, 'Mật khẩu tối đa 100 ký tự'),
  }),
});
