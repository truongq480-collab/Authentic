/**
 * @file banner.model.ts
 * @description Model chuẩn hóa cho bảng 4.2 `banner` (ERD 19 bảng).
 */

export type BannerPosition = 'HOME_SLIDER' | 'HOME_MIDDLE' | 'SIDEBAR';

export type BannerComputedStatus = 'live' | 'scheduled' | 'expired' | 'inactive';

export interface Banner {
  id: string;
  title: string;
  image: string;
  linkUrl: string;
  position: BannerPosition;
  sortOrder: number;
  startDate?: string | null;
  endDate?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveBannerPayload {
  title: string;
  image: string;
  linkUrl?: string;
  position: BannerPosition;
  sortOrder?: number;
  startDate?: string | null;
  endDate?: string | null;
  isActive?: boolean;
}
