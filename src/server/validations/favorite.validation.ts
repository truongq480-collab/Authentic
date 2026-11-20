/**
 * @file favorite.validation.ts
 * @description Zod Schemas xác thực thao tác sản phẩm yêu thích (Bảng 1.3 ERD).
 */

import { z } from 'zod';

export const AddFavoriteSchema = z.object({
  body: z.object({
    userId: z.string().optional(),
    productId: z.string().min(1, 'Mã sản phẩm không được để trống'),
    perfumeId: z.string().optional(),
    name: z.string().min(1, 'Tên sản phẩm không được để trống'),
    brand: z.string().min(1, 'Thương hiệu không được để trống'),
    notes: z.string().optional().default(''),
    tag: z.string().optional().default(''),
    decantPrice: z.number().min(0).optional().default(0),
    image: z.string().optional().default(''),
  }),
});

export const SyncFavoritesSchema = z.object({
  body: z.object({
    userId: z.string().optional(),
    items: z.array(
      z.object({
        productId: z.string().min(1),
        perfumeId: z.string().optional(),
        name: z.string().min(1),
        brand: z.string().min(1),
        notes: z.string().optional(),
        tag: z.string().optional(),
        decantPrice: z.number().optional(),
        image: z.string().optional(),
      })
    ),
  }),
});

