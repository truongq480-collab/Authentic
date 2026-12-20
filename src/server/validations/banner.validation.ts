/**
 * @file banner.validation.ts
 * @description Zod Schemas xác thực CRUD cho bảng 4.2 `banner` (ERD 19 bảng).
 */

import { z } from 'zod';

export const BannerPositionEnum = z.enum(['HOME_SLIDER', 'HOME_MIDDLE', 'SIDEBAR']);

const OptionalDateSchema = z
  .union([z.string().trim(), z.null(), z.undefined()])
  .transform((val) => {
    if (!val) return null;
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? 'INVALID_DATE' : parsed;
  })
  .refine((val) => val !== 'INVALID_DATE', {
    message: 'Định dạng ngày giờ không hợp lệ',
  });

export const GetBannersQuerySchema = z.object({
  query: z.object({
    position: BannerPositionEnum.optional(),
    includeInactive: z
      .string()
      .transform((val) => val === 'true')
      .optional(),
  }),
});

export const CreateBannerSchema = z.object({
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(1, 'Tên banner không được để trống')
        .max(150, 'Tên banner tối đa 150 ký tự'),
      image: z
        .string()
        .trim()
        .min(1, 'Đường dẫn ảnh banner không được để trống')
        .max(3_000_000, 'Dữ liệu ảnh vượt quá giới hạn cho phép'),
      linkUrl: z.string().trim().max(255, 'Đường dẫn đích tối đa 255 ký tự').optional().default(''),
      position: BannerPositionEnum,
      sortOrder: z.coerce.number().int().min(0, 'Thứ tự hiển thị phải ≥ 0').optional().default(0),
      startDate: OptionalDateSchema.optional(),
      endDate: OptionalDateSchema.optional(),
      isActive: z.boolean().optional().default(true),
    })
    .refine(
      (data) => {
        if (data.startDate instanceof Date && data.endDate instanceof Date) {
          return data.endDate.getTime() >= data.startDate.getTime();
        }
        return true;
      },
      { message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu', path: ['endDate'] }
    ),
});

export const UpdateBannerSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'ID banner không được để trống'),
  }),
  body: z
    .object({
      title: z.string().trim().min(1).max(150).optional(),
      image: z.string().trim().min(1).max(3_000_000).optional(),
      linkUrl: z.string().trim().max(255).optional(),
      position: BannerPositionEnum.optional(),
      sortOrder: z.coerce.number().int().min(0).optional(),
      startDate: OptionalDateSchema.optional(),
      endDate: OptionalDateSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) => {
        if (data.startDate instanceof Date && data.endDate instanceof Date) {
          return data.endDate.getTime() >= data.startDate.getTime();
        }
        return true;
      },
      { message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu', path: ['endDate'] }
    ),
});
