/**
 * @file user.model.ts
 * @description Định nghĩa tài khoản người dùng và vai trò phân quyền
 * (Khách hàng, Thu ngân POS, Quản trị viên Admin).
 */

export type UserRole = 'CUSTOMER' | 'CASHIER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  isActive?: boolean;
  avatar?: string;
  isVip?: boolean;
  vipTier?: 'STANDARD' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  createdAt: string;
}

export interface AuthState {
  currentUser: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

/** DTO trả về từ API /api/v1/shipping-addresses (ERD Bảng 1.2) */
export interface ServerShippingAddressDto {
  id: string;
  receiverName?: string;
  recipientName?: string;
  receiverPhone?: string;
  phone?: string;
  receiverAddress?: string;
  fullAddress?: string;
  province?: string;
  district?: string;
  ward?: string;
  streetAddress?: string;
  addressType?: 'home' | 'office' | 'boutique' | string;
  isDefault?: boolean;
}
