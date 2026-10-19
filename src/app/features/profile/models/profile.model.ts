/**
 * @file profile.model.ts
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

export type WardrobeCategoryKey = 'all' | 'day_office' | 'evening_dating' | 'summer_fresh';

export interface WardrobeItem {
  id: string;
  name: string;
  brand: string;
  notes?: string;
  badge?: string;
  tag?: string;
  category?: WardrobeCategoryKey;
  rating?: number;
  volumeMl: number;
  remainingMl: number;
  percentRemaining: number;
  liquidColor?: 'primary' | 'secondary' | 'error' | 'tertiary';
  personalNote?: string;
  acquiredDate: string;
  batchCode?: string;
  isDecant: boolean;
  actionLabel?: string;
}

export interface VoucherItem {
  code: string;
  discountLabel: string;
  typeLabel: string;
  description: string;
  isGold?: boolean;
}

export type AddressType = 'home' | 'office' | 'salon';

export interface UserAddressItem {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  fullAddress: string;
  addressType: AddressType;
  isDefault: boolean;
  isVerified?: boolean;
  officeHours?: string;
  handlingInstructions?: string;
  isSalonPickup?: boolean;
  salonOpenHours?: string;
  salonExclusiveNote?: string;
}
