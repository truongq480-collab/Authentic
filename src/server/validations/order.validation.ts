/**
 * @file order.validation.ts
 * @description Zod Schemas xác thực tạo mới, cập nhật và hủy đơn hàng (Chuẩn OWASP Top 10 & ERD Bảng 3.3, 3.4).
 */

import { z } from 'zod';
import { normalizeOrderStatus } from '../models/order.model';

const OrderStatusInputSchema = z
  .enum([
    'PENDING',
    'CONFIRMED',
    'SHIPPING',
    'COMPLETED',
    'CANCELLED',
    'PENDING_DECANT',
    'DECANTING',
    'DECANTED_COMPLETED',
  ])
  .transform((val) => normalizeOrderStatus(val));

const DecantOrderItemSchema = z.object({
  itemId: z.string().min(1),
  productId: z.string().min(1),
  volumeId: z.string().optional(),
  productName: z.string().min(1),
  image: z.string().optional(),
  brand: z.string().min(1),
  concentration: z.string().optional().default('EDP'),
  volumeMl: z.number().positive(),
  isDecant: z.boolean().optional().default(false),
  quantity: z.number().int().positive().max(100),
  priceAtPurchase: z.number().min(0).optional(),
  unitPrice: z.number().min(0),
  totalPrice: z.number().min(0),
  sourceFlaconId: z.string().optional(),
  sourceBatchCode: z.string().optional(),
  volumeToExtractPerUnitMl: z.number().min(0).optional().default(0),
  totalVolumeToExtractMl: z.number().min(0).optional().default(0),
  requiredVialType: z.string().optional().default('Standard'),
  isExtracted: z.boolean().optional().default(false),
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
    orderChannel: z.enum(['ONLINE', 'POS']).default('ONLINE'),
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
    status: OrderStatusInputSchema.optional(),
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
      status: OrderStatusInputSchema.optional(),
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

export const CancelOrderSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    cancelReason: z
      .string()
      .trim()
      .min(3, 'Vui lòng nhập lý do hủy đơn tối thiểu 3 ký tự')
      .max(255, 'Lý do hủy tối đa 255 ký tự'),
  }),
});
