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
    includeInactive: z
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

const PerfumeVariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  label: z.string().optional(),
  volumeMl: z.coerce.number().int().min(1, 'Dung tích phải lớn hơn 0'),
  isDecant: z.boolean().optional(),
  price: z.coerce.number().min(0, 'Giá niêm yết không được âm'),
  salePrice: z.coerce.number().positive('Giá khuyến mãi phải lớn hơn 0').nullable().optional(),
  costPrice: z.coerce.number().min(0).optional(),
  stock: z.coerce.number().int().min(0, 'Tồn kho không được âm').default(20),
  isAvailable: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
});

const OlfactoryPyramidInputSchema = z.object({
  topNotes: z.array(z.string()).default([]),
  heartNotes: z.array(z.string()).default([]),
  baseNotes: z.array(z.string()).default([]),
});

export const CreatePerfumeSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Tên sản phẩm không được để trống').max(200),
    brand: z.string().min(1, 'Thương hiệu không được để trống').max(120),
    categoryId: z.string().optional(),
    concentration: z.enum(['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait']).default('EDP'),
    gender: z.enum(['Men', 'Women', 'Unisex']).default('Unisex'),
    origin: z.string().optional().default('Pháp'),
    description: z.string().optional().default(''),
    thumbnail: z.string().optional(),
    images: z.array(z.string()).optional().default([]),
    scentFamily: z.array(z.string()).optional().default(['Oriental']),
    scentNotes: OlfactoryPyramidInputSchema.optional().default({
      topNotes: [],
      heartNotes: [],
      baseNotes: [],
    }),
    variants: z.array(PerfumeVariantInputSchema).min(1, 'Cần ít nhất 1 biến thể dung tích'),
    isFeatured: z.boolean().optional().default(false),
    isActive: z.boolean().optional().default(true),
  }),
});

export const UpdatePerfumeSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID sản phẩm không được để trống'),
  }),
  body: z.object({
    name: z.string().min(1).max(200).optional(),
    brand: z.string().min(1).max(120).optional(),
    categoryId: z.string().nullable().optional(),
    concentration: z.enum(['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait']).optional(),
    gender: z.enum(['Men', 'Women', 'Unisex']).optional(),
    origin: z.string().optional(),
    description: z.string().optional(),
    thumbnail: z.string().optional(),
    images: z.array(z.string()).optional(),
    scentFamily: z.array(z.string()).optional(),
    scentNotes: OlfactoryPyramidInputSchema.optional(),
    variants: z.array(PerfumeVariantInputSchema).min(1).optional(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
});

/**
 * Admin cấu hình giá khuyến mãi cho biến thể (ERD Bảng 2.5: volume.sale_price).
 * Gửi `salePrice: null` để gỡ khuyến mãi.
 */
export const UpdateVariantSalePriceSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID sản phẩm không được để trống'),
    variantId: z.string().min(1, 'ID biến thể không được để trống'),
  }),
  body: z.object({
    salePrice: z.number().positive('Giá khuyến mãi phải lớn hơn 0').nullable(),
  }),
});
