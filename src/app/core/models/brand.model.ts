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
  logo?: string;
  isFeatured: boolean;
  bannerImage: string;
  banner?: string;
  story?: string;
  isActive?: boolean;
}

/**
 * Chuẩn hóa dữ liệu Nhà hương (Brand) từ MongoDB REST API (ERD Bảng 2.3) sang BrandInfo chuẩn của Client
 */
export function normalizeBrand(raw: Partial<BrandInfo> & Record<string, unknown>): BrandInfo {
  const name = (raw.name as string) || '';
  const slug =
    (raw.slug as string) ||
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  const logoText = (raw.logoText as string) || (raw['logo'] as string) || name;
  const bannerImage =
    (raw.bannerImage as string) ||
    (raw['banner'] as string) ||
    'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=1200&auto=format&fit=crop';

  return {
    id: (raw.id as string) || '',
    name,
    slug,
    country: (raw.country as string) || 'Pháp (Paris)',
    foundedYear: Number(raw.foundedYear) || 2000,
    description: (raw.description as string) || '',
    logoText,
    logo: (raw['logo'] as string) || logoText,
    isFeatured: raw.isFeatured !== undefined ? Boolean(raw.isFeatured) : true,
    bannerImage,
    banner: (raw['banner'] as string) || bannerImage,
    story: (raw['story'] as string) || '',
    isActive: raw['isActive'] !== false,
  };
}

