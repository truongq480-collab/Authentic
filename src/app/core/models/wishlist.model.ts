/**
 * @file wishlist.model.ts
 * @description Global Data Model cho Danh sách mùi hương yêu thích (Wishlist / Olfactory Archive).
 * Định nghĩa cấu trúc dữ liệu dùng chung toàn cục cho Header, Product Cards, PDP và Profile.
 */

export interface WishlistItem {
  id: string;
  brand: string;
  name: string;
  subtitle?: string;
  notes: string;
  tag: string;
  collectionBadge?: string;
  decantPrice: number;
  originalPrice?: number;
  fullboxVolume?: string;
  fullboxPrice?: number;
  image: string;
  imageAlt?: string;
  decantLabel?: string;
  perfumeId: string;
  stockStatus?: 'in_stock' | 'lab_aging';
  stockNote?: string;
  performanceNote?: string;
  performanceIcon?: string;
  scentGroup?: 'woody_smoke' | 'amber_vanilla' | 'liquor_cognac' | 'white_floral';
  volumeTypes?: ('discovery_2ml' | 'decant_10ml' | 'fullbox')[];
}

/** DTO trả về từ API /api/v1/favorites (ERD Bảng 1.3) */
export interface ServerFavoriteDto {
  id: string;
  productId?: string;
  perfumeId?: string;
  name: string;
  brand: string;
  notes?: string;
  tag?: string;
  decantPrice?: number;
  image?: string;
}
