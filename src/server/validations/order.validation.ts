/**
 * @file order.validation.ts
 * @description Zod Schemas xác thực tạo mới và cập nhật trạng thái đơn hàng (OWASP Top 10 Guardrails).
 */

import { z } from 'zod';

const DecantOrderItemSchema = z.object({
  itemId: z.string().min(1),
  productId: z.string().min(1),
  productName: z.string().min(1),
  brand: z.string().min(1),
  concentration: z.string().min(1),
  volumeMl: z.number().positive(),
  isDecant: z.boolean(),
  quantity: z.number().int().positive().max(100),
  unitPrice: z.number().min(0),
  totalPrice: z.number().min(0),
  sourceFlaconId: z.string().optional(),
  sourceBatchCode: z.string().optional(),
  volumeToExtractPerUnitMl: z.number().min(0),
  totalVolumeToExtractMl: z.number().min(0),
  requiredVialType: z.string().optional().default('Standard'),
  isExtracted: z.boolean().default(false),
  technicianName: z.string().optional(),
});

const CustomerInfoSchema = z.object({
  name: z.string().min(2, 'Tên khách hàng tối thiểu 2 ký tự').trim(),
  phone: z.string().min(8, 'Số điện thoại không hợp lệ').trim(),
  email: z.string().email('Email không đúng định dạng').optional().or(z.literal('')),
  shippingAddress: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  customerNote: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});

export const CreateOrderSchema = z.object({
  body: z.object({
    id: z.string().optional(),
    userId: z.string().min(1, 'Tài khoản người đặt (userId) là bắt buộc theo chuẩn ERD Bảng 3.3'),
    orderChannel: z.enum(['ONLINE', 'POS']),
    customer: CustomerInfoSchema,
    items: z.array(DecantOrderItemSchema).min(1, 'Đơn hàng phải có ít nhất 1 món'),
    subtotal: z.number().min(0),
    discountAmount: z.number().min(0).default(0),
    voucherId: z.string().optional(),
    voucherCode: z.string().optional(),
    shippingFee: z.number().min(0).default(0),
    finalTotal: z.number().min(0),
    paymentMethod: z.string().min(1, 'Phương thức thanh toán là bắt buộc (Bảng 3.1 & 3.3 ERD)'),
    paymentMethodId: z.string().optional(),
    paymentStatus: z.enum(['UNPAID', 'PAID', 'REFUNDED']).default('UNPAID'),
    status: z
      .enum([
        'PENDING_DECANT',
        'DECANTING',
        'DECANTED_COMPLETED',
        'SHIPPING',
        'COMPLETED',
        'CANCELLED',
      ])
      .optional(),
    cashierName: z.string().optional(),
    trackingNumber: z.string().optional(),
  }),
});

export const UpdateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z
    .object({
      status: z
        .enum([
          'PENDING_DECANT',
          'DECANTING',
          'DECANTED_COMPLETED',
          'SHIPPING',
          'COMPLETED',
          'CANCELLED',
        ])
        .optional(),
      paymentStatus: z.enum(['UNPAID', 'PAID', 'REFUNDED']).optional(),
      cancelReason: z.string().trim().max(255, 'Lý do hủy tối đa 255 ký tự').optional(),
      trackingNumber: z.string().trim().max(100, 'Mã vận đơn tối đa 100 ký tự').optional(),
    })
    .refine(
      (data) =>
        data.status !== undefined ||
        data.paymentStatus !== undefined ||
        data.cancelReason !== undefined ||
        data.trackingNumber !== undefined,
      { message: 'Cần cung cấp ít nhất một trường để cập nhật đơn hàng' }
    ),
});
