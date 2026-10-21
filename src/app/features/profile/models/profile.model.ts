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

export type { WishlistItem } from '../../../core/models/wishlist.model';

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

export const DEFAULT_VIP_ADDRESSES: UserAddressItem[] = [
  {
    id: 'addr-home-1',
    recipientName: 'Nguyễn Ngọc Trâm',
    phone: '0918 345 678',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Nghé',
    streetAddress: 'Căn hộ A12-08, Tòa tháp Sapphire 2, Vinhomes Golden River, Số 2 Tôn Đức Thắng',
    fullAddress: 'Căn hộ A12-08, Tòa tháp Sapphire 2, Vinhomes Golden River, Số 2 Tôn Đức Thắng, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh.',
    addressType: 'home',
    isDefault: true,
    isVerified: true,
    handlingInstructions: 'Giao tận tay lễ tân tòa nhà hoặc gọi điện trước 15 phút. Nước hoa chiết dễ vỡ cần giao xe máy thùng lạnh chuyên dụng giữ nền nhiệt 20°C.',
  },
  {
    id: 'addr-office-2',
    recipientName: 'Nguyễn Ngọc Trâm',
    phone: '0918 345 678',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Nghé',
    streetAddress: 'Tầng 26, Bitexco Financial Tower, Số 2 Hải Triều',
    fullAddress: 'Tầng 26, Bitexco Financial Tower, Số 2 Hải Triều, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh.',
    addressType: 'office',
    isDefault: false,
    officeHours: 'Giờ hành chính (08:30 - 18:00 • Thứ 2 - Thứ 6)',
    handlingInstructions: 'Quy chuẩn nhận: Giao tại quầy an ninh sảnh G Bitexco trong giờ làm việc.',
  },
  {
    id: 'addr-salon-1',
    recipientName: 'Salon Privé Flagship Boutique Quận 1',
    phone: '1800 6828',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 1',
    ward: 'Phường Bến Nghé',
    streetAddress: 'Số 72 Lê Lợi',
    fullAddress: 'Số 72 Lê Lợi, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
    addressType: 'salon',
    isDefault: false,
    isSalonPickup: true,
    salonOpenHours: 'Giờ mở cửa Private Salon: 09:30 - 21:30 hàng ngày (Có chỗ đậu xe hơi & Private Valet)',
    salonExclusiveNote: 'Chuyên gia thẩm hương L\'Élixir thực hiện chiết xuất bằng hệ thống rút chân không vô trùng trực tiếp trước mặt khách, gắn nắp seal sáp thủ công có triện gia huy vàng và chuẩn bị túi lụa cao cấp ướp hương nền hổ phách miễn phí.',
  },
];
