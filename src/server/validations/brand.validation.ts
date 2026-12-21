/**
 * @file brand.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Thương hiệu Niche (ERD Bảng 2.1: brands).
 */

import { z } from 'zod';

export const CreateBrandSchema = z.object({
  body: z.object({
    id: z.string().trim().max(80).optional(),
    name: z.string().trim().min(1, 'Tên thương hiệu là bắt buộc').max(100, 'Tên thương hiệu tối đa 100 ký tự'),
    country: z.string().trim().max(100).optional(),
    foundedYear: z.coerce.number().int().min(1700).max(2100).optional(),
    description: z.string().trim().max(2000).optional(),
    logo: z.string().trim().max(3_000_000).optional(),
    banner: z.string().trim().max(3_000_000).optional(),
    story: z.string().trim().max(5000).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const UpdateBrandSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    country: z.string().trim().max(100).optional(),
    foundedYear: z.coerce.number().int().min(1700).max(2100).optional(),
    description: z.string().trim().max(2000).optional(),
    logo: z.string().trim().max(3_000_000).optional(),
    banner: z.string().trim().max(3_000_000).optional(),
    story: z.string().trim().max(5000).optional(),
    isActive: z.boolean().optional(),
  }),
});
