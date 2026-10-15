/**
 * @file brand.model.ts
 * @description Định nghĩa cấu trúc dữ liệu cho danh mục Nhà Hương (Maisons de Parfum)
 * Chuẩn hóa 100% theo Stitch Spec: Spotlight 4 trụ cột, Directory 12 đối tác tuyển chọn, bộ lọc địa lý và A-Z.
 */

export type BrandOrigin = 'all' | 'france' | 'uk' | 'italy' | 'other';

export interface BrandSpotlight {
  id: string;
  name: string;
  slug: string;
  origin: BrandOrigin;
  locationBadge: string;
  highlightBadge: string;
  estText: string;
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
  originType: 'france' | 'uk' | 'italy' | 'usa' | 'sweden' | 'mideast' | 'turkey';
  locationText: string;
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
