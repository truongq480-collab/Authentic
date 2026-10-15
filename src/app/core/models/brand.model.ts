/**
 * @file brand.model.ts
 * @description Định nghĩa cấu trúc dữ liệu cho danh mục Nhà Hương (Maisons de Parfum)
 * Phục vụ phân hệ Brands Showcase, Spotlight, Bộ lọc Xuất xứ và Tra cứu A-Z.
 */

export type BrandOrigin = 'all' | 'france' | 'uk' | 'italy' | 'other';

export interface BrandSpotlight {
  id: string;
  name: string;
  slug: string;
  origin: BrandOrigin;
  originLabel: string;
  foundedYear: number;
  badgeTag: string;
  tierTag: string;
  tierIcon: string;
  description: string;
  iconicScents: string[];
  productCountText: string;
  image: string;
}

export interface BrandDirectoryItem {
  id: string;
  name: string;
  slug: string;
  origin: BrandOrigin;
  originLabel: string;
  foundedYear: number;
  establishedText: string;
  letter: string;
  description: string;
  fullboxCount: number;
  decantCount: number;
  topScents: string;
  actionText: string;
}

export interface BrandFilterState {
  searchQuery: string;
  selectedOrigin: BrandOrigin;
  selectedLetter: string;
}
