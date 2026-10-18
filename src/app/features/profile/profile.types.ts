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

export interface WishlistItem {
  id: string;
  brand: string;
  name: string;
  notes: string;
  tag: string;
  decantPrice: number;
  image: string;
  perfumeId: string;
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
