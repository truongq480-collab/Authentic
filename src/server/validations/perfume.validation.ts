/**
 * @file perfume.validation.ts
 * @description Zod Schemas kiểm tra tham số lọc và truy vấn nước hoa.
 */

import { z } from 'zod';

export const GetPerfumesQuerySchema = z.object({
  query: z.object({
    search: z.string().optional(),
    brand: z.string().optional(),
    concentration: z.enum(['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait']).optional(),
    gender: z.enum(['Men', 'Women', 'Unisex']).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    isFeatured: z
      .string()
      .transform((val) => val === 'true')
      .optional(),
    sortBy: z.enum(['price-asc', 'price-desc', 'rating', 'name', 'newest']).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
});

export const GetPerfumeByIdSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID sản phẩm không được để trống'),
  }),
});
