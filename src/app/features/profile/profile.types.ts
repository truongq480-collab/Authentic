/**
 * @file profile.types.ts
 * @description Định nghĩa các kiểu dữ liệu và giao diện sử dụng trong không gian Hội Viên Thượng Khách (Salon Privé).
 */

export type ProfileTab =
  | 'overview'
  | 'orders'
  | 'wishlist'
  | 'wardrobe'
  | 'addresses'
  | 'vouchers'
  | 'security';

export type ScentGroupKey = 'all' | 'woody_smoke' | 'amber_vanilla' | 'liquor_cognac' | 'white_floral';
export type VolumeFilterKey = 'all' | 'discovery_2ml' | 'decant_10ml' | 'fullbox';
export type StockStatusKey = 'all' | 'in_stock' | 'lab_aging';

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

export interface ActiveDevice {
  id: string;
  name: string;
  location: string;
  active: boolean;
  isCurrent: boolean;
}

export interface WardrobeItem {
  id: string;
  name: string;
  brand: string;
  spec: string;
  acquiredDate: string;
  volumeMl?: number;
  isDecant?: boolean;
}

export interface VoucherItem {
  code: string;
  discountLabel: string;
  typeLabel: string;
  description: string;
  isGold?: boolean;
}
