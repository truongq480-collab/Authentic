/**
 * @file perfume.validation.ts
 * @description Zod Schemas kiểm tra tham số lọc, tạo mới và cập nhật sản phẩm (Chuẩn ERD Bảng 2.3, 2.4, 2.5).
 */

import { z } from 'zod';

const GenderEnumSchema = z.enum(['MALE', 'FEMALE', 'UNISEX', 'Men', 'Women', 'Unisex']);

export const GetPerfumesQuerySchema = z.object({
  query: z.object({
    search: z.string().optional(),
    brand: z.string().optional(),
    brandId: z.string().optional(),
    categoryId: z.string().optional(),
    fragranceId: z.string().optional(),
    scentLayer: z.enum(['TOP', 'HEART', 'BASE']).optional(),
    concentration: z.enum(['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait']).optional(),
    gender: GenderEnumSchema.optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    isHot: z
      .string()
      .transform((val) => val === 'true')
      .optional(),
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

const ProductImageInputSchema = z.object({
  id: z.string().optional(),
  link: z.string().min(1, 'Đường dẫn ảnh không được để trống').max(3_000_000),
  isPrimary: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

const PerfumeVariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().max(50).optional(),
  barcode: z.string().optional(),
  label: z.string().optional(),
  volumeMl: z.coerce.number().int().min(1, 'Dung tích phải lớn hơn 0'),
  isDecant: z.boolean().optional(),
  price: z.coerce.number().min(0, 'Giá niêm yết không được âm'),
  costPrice: z.coerce.number().min(0).optional(),
  stock: z.coerce.number().int().min(0, 'Tồn kho không được âm').default(0),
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
    slug: z.string().max(220).optional(),
    brandId: z.string().optional(),
    brand: z.string().min(1, 'Thương hiệu không được để trống').max(120),
    categoryId: z.string().optional(),
    concentration: z.enum(['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait']).default('EDP'),
    gender: GenderEnumSchema.default('UNISEX'),
    origin: z.string().optional().default('Pháp'),
    description: z.string().optional().default(''),
    thumbnail: z.string().optional(),
    images: z.array(z.string()).optional().default([]),
    productImages: z.array(ProductImageInputSchema).optional(),
    scentFamily: z.array(z.string()).optional().default(['Oriental']),
    scentNotes: OlfactoryPyramidInputSchema.optional().default({
      topNotes: [],
      heartNotes: [],
      baseNotes: [],
    }),
    variants: z.array(PerfumeVariantInputSchema).min(1, 'Cần ít nhất 1 biến thể dung tích'),
    isHot: z.boolean().optional(),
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
    slug: z.string().max(220).optional(),
    brandId: z.string().optional(),
    brand: z.string().min(1).max(120).optional(),
    categoryId: z.string().nullable().optional(),
    concentration: z.enum(['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait']).optional(),
    gender: GenderEnumSchema.optional(),
    origin: z.string().optional(),
    description: z.string().optional(),
    thumbnail: z.string().optional(),
    images: z.array(z.string()).optional(),
    productImages: z.array(ProductImageInputSchema).optional(),
    scentFamily: z.array(z.string()).optional(),
    scentNotes: OlfactoryPyramidInputSchema.optional(),
    variants: z.array(PerfumeVariantInputSchema).min(1).optional(),
    isHot: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    isActive: z.boolean().optional(),
  }),
});

export const ReplaceProductFragrancesSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID sản phẩm không được để trống'),
  }),
  body: z.object({
    links: z.array(
      z.object({
        fragranceId: z.string().min(1, 'fragranceId không được để trống'),
        scentLayer: z.enum(['TOP', 'HEART', 'BASE']),
      })
    ),
  }),
});
