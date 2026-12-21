/**
 * @file category.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Danh mục sản phẩm (ERD Bảng 2.2: categories).
 */

import { z } from 'zod';

export const CreateCategorySchema = z.object({
  body: z.object({
    id: z.string().trim().max(80).optional(),
    name: z.string().trim().min(1, 'Tên danh mục là bắt buộc').max(100, 'Tên danh mục tối đa 100 ký tự'),
    slug: z.string().trim().max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    image: z.string().trim().max(3_000_000).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const UpdateCategorySchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    slug: z.string().trim().max(120).optional(),
    description: z.string().trim().max(1000).optional(),
    image: z.string().trim().max(3_000_000).optional(),
    isActive: z.boolean().optional(),
  }),
});
