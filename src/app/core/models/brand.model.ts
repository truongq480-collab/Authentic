/**
 * @file brand.model.ts
 * @description Định nghĩa cấu trúc dữ liệu Thương hiệu Niche và Haute Parfumerie
 */

export interface BrandInfo {
  id: string;
  name: string;
  slug: string;
  country: string;
  foundedYear: number;
  description: string;
  logoText: string;
  isFeatured: boolean;
  bannerImage: string;
}

