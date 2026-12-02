/**
 * @file fragrance-group.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Nhóm hương (ERD Bảng 2.7: fragrance_group).
 */

import { z } from 'zod';

export const CreateFragranceGroupSchema = z.object({
  body: z.object({
    id: z.string().trim().max(80).optional(),
    name: z
      .string()
      .trim()
      .min(1, 'Tên nhóm hương là bắt buộc')
      .max(100, 'Tên nhóm hương tối đa 100 ký tự'),
    slug: z
      .string()
      .trim()
      .max(120, 'Slug nhóm hương tối đa 120 ký tự')
      .optional(),
    isActive: z.boolean().optional(),
  }),
});

export const UpdateFragranceGroupSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    slug: z.string().trim().min(1).max(120).optional(),
    isActive: z.boolean().optional(),
  }),
});
