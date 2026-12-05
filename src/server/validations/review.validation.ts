/**
 * @file review.validation.ts
 * @description Zod Schemas xác thực tạo, chỉnh sửa và ẩn/hiện đánh giá khách hàng (Bảng 3.5 & 3.6 ERD).
 */

import { z } from 'zod';

export const CreateReviewSchema = z.object({
  body: z.object({
    userId: z.string().optional(),
    userName: z.string().min(1, 'Tên khách hàng không được để trống').optional(),
    userAvatar: z.string().optional().default(''),
    productId: z.string().min(1, 'Mã sản phẩm không được để trống'),
    orderDetailId: z.string().min(1, 'Mã chi tiết đơn hàng (orderDetailId) không được để trống'),
    rating: z.number().int().min(1, 'Đánh giá tối thiểu 1 sao').max(5, 'Đánh giá tối đa 5 sao'),
    comment: z.string().min(3, 'Nội dung đánh giá tối thiểu 3 ký tự').max(2000, 'Nội dung tối đa 2000 ký tự'),
    images: z.array(z.string()).max(5, 'Mỗi đánh giá chỉ được đính kèm tối đa 5 hình ảnh').optional().default([]),
  }),
});

export const UpdateReviewSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID đánh giá không được để trống'),
  }),
  body: z
    .object({
      rating: z.number().int().min(1, 'Đánh giá tối thiểu 1 sao').max(5, 'Đánh giá tối đa 5 sao').optional(),
      comment: z.string().min(3, 'Nội dung đánh giá tối thiểu 3 ký tự').max(2000, 'Nội dung tối đa 2000 ký tự').optional(),
      images: z.array(z.string()).max(5, 'Mỗi đánh giá chỉ được đính kèm tối đa 5 hình ảnh').optional(),
    })
    .refine(
      (data) => data.rating !== undefined || data.comment !== undefined || data.images !== undefined,
      { message: 'Cần cung cấp ít nhất một trường để cập nhật đánh giá' }
    ),
});

export const UpdateReviewStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID đánh giá không được để trống'),
  }),
  body: z
    .object({
      status: z.enum(['approved', 'hidden']).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => data.status !== undefined || data.isActive !== undefined, {
      message: 'Cần cung cấp trạng thái isActive hoặc status (approved/hidden)',
    }),
});

