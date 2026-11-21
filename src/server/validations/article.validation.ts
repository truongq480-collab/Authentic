/**
 * @file article.validation.ts
 * @description Zod Schemas xác thực đầu vào cho API Tin tức & Bài viết (/api/v1/articles) theo chuẩn ERD Bảng 4.1 `news`.
 */

import { z } from 'zod';

const SlugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const CreateArticleSchema = z.object({
  body: z.object({
    id: z.string().optional(),
    title: z.string().trim().min(5, 'Tiêu đề bài viết phải có tối thiểu 5 ký tự').max(255),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(SlugRegex, 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang')
      .max(280)
      .optional()
      .or(z.literal('')),
    category: z.string().trim().min(2).max(100).optional().default('Kiến Thức Mùi Hương'),
    excerpt: z.string().trim().max(500, 'Tóm tắt tối đa 500 ký tự').optional().default(''),
    content: z.string().trim().min(10, 'Nội dung bài viết phải có tối thiểu 10 ký tự'),
    author: z.string().trim().max(100).optional().default('Authentic Editorial'),
    thumbnail: z.string().trim().max(3_000_000, 'Ảnh đại diện vượt quá dung lượng cho phép').optional().default(''),
    tags: z.array(z.string().trim().max(50)).max(15).optional().default([]),
    readTimeMinutes: z.number().int().min(1).max(60).optional().default(5),
    isPublished: z.boolean().optional().default(true),
  }),
});

export const UpdateArticleSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    title: z.string().trim().min(5, 'Tiêu đề bài viết phải có tối thiểu 5 ký tự').max(255).optional(),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(SlugRegex, 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang')
      .max(280)
      .optional(),
    category: z.string().trim().min(2).max(100).optional(),
    excerpt: z.string().trim().max(500, 'Tóm tắt tối đa 500 ký tự').optional(),
    content: z.string().trim().min(10, 'Nội dung bài viết phải có tối thiểu 10 ký tự').optional(),
    author: z.string().trim().max(100).optional(),
    thumbnail: z.string().trim().max(3_000_000, 'Ảnh đại diện vượt quá dung lượng cho phép').optional(),
    tags: z.array(z.string().trim().max(50)).max(15).optional(),
    readTimeMinutes: z.number().int().min(1).max(60).optional(),
    isPublished: z.boolean().optional(),
  }),
});
