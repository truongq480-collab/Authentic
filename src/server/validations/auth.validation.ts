/**
 * @file auth.validation.ts
 * @description Zod Schemas xác thực dữ liệu đầu vào cho phân hệ Auth & User Profile.
 */

import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    identifier: z.string().min(1, 'Vui lòng nhập Email hoặc Số điện thoại đăng nhập'),
    password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
    rememberMe: z.boolean().optional(),
  }),
});

export const sendRegisterOtpSchema = z.object({
  body: z.object({
    phone: z.string().min(9, 'Số điện thoại phải từ 9 chữ số trở lên'),
    email: z.string().email('Địa chỉ email không hợp lệ').optional(),
  }),
});

export const verifyRegisterOtpSchema = z.object({
  body: z.object({
    phone: z.string().min(9, 'Số điện thoại không hợp lệ'),
    otpCode: z.string().regex(/^\d{6}$/, 'Mã OTP phải gồm đúng 6 chữ số'),
  }),
});

export const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Họ và tên phải có tối thiểu 2 ký tự'),
    email: z.string().email('Địa chỉ email không hợp lệ'),
    phone: z.string().min(9, 'Số điện thoại phải từ 9 chữ số trở lên'),
    password: z.string().min(6, 'Mật khẩu bảo mật phải từ 6 ký tự trở lên'),
    otpVerificationToken: z.string().min(10, 'Vui lòng xác thực mã OTP số điện thoại trước khi đăng ký'),
    birthday: z.string().optional(),
    gender: z.enum(['female', 'male', 'other']).optional(),
    agreedToTerms: z.boolean().optional(),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    phone: z.string().optional(),
    avatar: z.string().optional(),
    birthday: z.string().optional(),
    gender: z.enum(['female', 'male', 'other']).optional(),
    primaryAddress: z.string().optional(),
    addresses: z.array(z.any()).optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string().min(8, 'Mật khẩu mới phải có tối thiểu 8 ký tự'),
  }),
});

