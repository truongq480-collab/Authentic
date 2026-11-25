/**
 * @file fragrance.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Nốt hương (ERD Bảng 2.6: fragrance).
 */

import { z } from 'zod';

export const CreateFragranceSchema = z.object({
  body: z.object({
    id: z.string().trim().max(80).optional(),
    name: z.string().trim().min(1, 'Tên nốt hương là bắt buộc').max(100, 'Tên nốt hương tối đa 100 ký tự'),
    layer: z.enum(['TOP', 'HEART', 'BASE']).optional(),
    scentFamily: z.string().trim().max(100).optional(),
    description: z.string().trim().max(1000).optional(),
    isActive: z.boolean().optional(),
  }),
});

export const UpdateFragranceSchema = z.object({
  params: z.object({
    id: z.string().trim().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(1).max(100).optional(),
    layer: z.enum(['TOP', 'HEART', 'BASE']).optional(),
    scentFamily: z.string().trim().max(100).optional(),
    description: z.string().trim().max(1000).optional(),
    isActive: z.boolean().optional(),
  }),
});
