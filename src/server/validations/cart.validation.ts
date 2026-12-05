/**
 * @file cart.validation.ts
 * @description Zod Schemas xác thực thao tác giỏ hàng trên máy chủ (Bảng 1.4 ERD).
 */

import { z } from 'zod';

export const AddToCartSchema = z.object({
  body: z.object({
    userId: z.string().optional(),
    volumeId: z.string().optional(),
    productId: z.string().min(1, 'Mã sản phẩm không được để trống'),
    productName: z.string().min(1, 'Tên sản phẩm không được để trống'),
    brand: z.string().min(1, 'Tên thương hiệu không được để trống'),
    volumeMl: z.number().positive('Dung tích phải lớn hơn 0'),
    isDecant: z.boolean().default(true),
    quantity: z.number().int().min(1, 'Số lượng tối thiểu là 1'),
    unitPrice: z.number().min(0, 'Đơn giá không được âm'),
    thumbnail: z.string().optional().default(''),
  }),
});

export const UpdateCartItemSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID dòng giỏ hàng không được để trống'),
  }),
  body: z.object({
    userId: z.string().optional(),
    quantity: z.number().int().min(1, 'Số lượng tối thiểu là 1'),
  }),
});

export const SyncCartSchema = z.object({
  body: z.object({
    userId: z.string().optional(),
    items: z.array(
      z.object({
        cartItemId: z.string().optional(),
        volumeId: z.string().optional(),
        productId: z.string().min(1),
        productName: z.string().min(1),
        brand: z.string().min(1),
        volumeMl: z.number().positive(),
        isDecant: z.boolean().default(true),
        quantity: z.number().int().min(1),
        unitPrice: z.number().min(0),
        thumbnail: z.string().optional().default(''),
      })
    ),
  }),
});

