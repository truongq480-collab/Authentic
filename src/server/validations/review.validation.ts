/**
 * @file review.validation.ts
 * @description Zod Schemas xác thực tạo và cập nhật đánh giá khách hàng (Bảng 3.5 & 3.6 ERD).
 */

import { z } from 'zod';

export const CreateReviewSchema = z.object({
  body: z.object({
    userId: z.string().min(1, 'Mã khách hàng không được để trống'),
    userName: z.string().min(1, 'Tên khách hàng không được để trống'),
    userAvatar: z.string().optional().default(''),
    productId: z.string().min(1, 'Mã sản phẩm không được để trống'),
    orderDetailId: z.string().min(1, 'Mã chi tiết đơn hàng (orderDetailId) không được để trống'),
    rating: z.number().int().min(1, 'Đánh giá tối thiểu 1 sao').max(5, 'Đánh giá tối đa 5 sao'),
    comment: z.string().min(3, 'Nội dung đánh giá tối thiểu 3 ký tự').max(2000, 'Nội dung tối đa 2000 ký tự'),
    images: z.array(z.string()).optional().default([]),
  }),
});

export const UpdateReviewStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID đánh giá không được để trống'),
  }),
  body: z.object({
    status: z.enum(['approved', 'pending', 'hidden']),
  }),
});

export const ReplyReviewSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID đánh giá không được để trống'),
  }),
  body: z.object({
    adminReply: z.string().min(1, 'Nội dung phản hồi không được để trống'),
  }),
});

