/**
 * @file shipping-address.validation.ts
 * @description Zod Schemas xác thực tạo mới và cập nhật sổ địa chỉ nhận hàng (Bảng 1.2 ERD: shipping_address).
 */

import { z } from 'zod';

export const CreateShippingAddressSchema = z.object({
  body: z.object({
    userId: z.string().optional(),
    receiverName: z.string().min(2, 'Tên người nhận phải từ 2 ký tự').trim().optional(),
    recipientName: z.string().min(2, 'Tên người nhận phải từ 2 ký tự').trim().optional(),
    receiverPhone: z.string().min(8, 'Số điện thoại không hợp lệ').trim().optional(),
    phone: z.string().min(8, 'Số điện thoại không hợp lệ').trim().optional(),
    receiverAddress: z.string().min(5, 'Địa chỉ nhận hàng chi tiết tối thiểu 5 ký tự').trim().optional(),
    fullAddress: z.string().min(5, 'Địa chỉ nhận hàng chi tiết tối thiểu 5 ký tự').trim().optional(),
    isDefault: z.boolean().optional().default(false),
    province: z.string().optional().default(''),
    district: z.string().optional().default(''),
    ward: z.string().optional().default(''),
    streetAddress: z.string().optional().default(''),
    addressType: z.enum(['home', 'office', 'salon']).optional().default('home'),
  }).refine((data) => data.receiverName || data.recipientName, {
    message: 'Tên người nhận (receiverName) là bắt buộc',
    path: ['receiverName'],
  }).refine((data) => data.receiverPhone || data.phone, {
    message: 'Số điện thoại người nhận (receiverPhone) là bắt buộc',
    path: ['receiverPhone'],
  }).refine((data) => data.receiverAddress || data.fullAddress, {
    message: 'Địa chỉ nhận hàng (receiverAddress) là bắt buộc',
    path: ['receiverAddress'],
  }),
});

export const UpdateShippingAddressSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Mã địa chỉ là bắt buộc'),
  }),
  body: z.object({
    userId: z.string().optional(),
    receiverName: z.string().min(2).trim().optional(),
    recipientName: z.string().min(2).trim().optional(),
    receiverPhone: z.string().min(8).trim().optional(),
    phone: z.string().min(8).trim().optional(),
    receiverAddress: z.string().min(5).trim().optional(),
    fullAddress: z.string().min(5).trim().optional(),
    isDefault: z.boolean().optional(),
    province: z.string().optional(),
    district: z.string().optional(),
    ward: z.string().optional(),
    streetAddress: z.string().optional(),
    addressType: z.enum(['home', 'office', 'salon']).optional(),
  }),
});

