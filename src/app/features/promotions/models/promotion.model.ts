/**
 * Types and interfaces for Promotions & Privileges (Khuyến Mãi & Đặc Quyền Mùi Hương)
 */

export type PromoCategory = 'all' | 'decant' | 'coffret' | 'combo' | 'gifts';

export interface PromoCategoryOption {
  id: PromoCategory;
  label: string;
}

export interface PromoVoucher {
  code: string;
  categoryTag: string;
  expiryDate: string;
  discountDisplay: string;
  description: string;
  usedPercentage: number;
  remainingText: string;
  isVipOnly?: boolean;
}

export interface PromoProductDeal {
  id: string;
  productId?: string;
  productSlug?: string;
  variantId?: string;
  brand: string;
  name: string;
  spec: string;
  notes: string;
  originalPrice: number;
  salePrice: number;
  discountPercent?: number;
  badgeText: string;
  badgeType: 'bestseller' | 'limited' | 'hot' | 'giftset' | 'festive' | 'bespoke';
  giftBannerText: string;
  imageUrl: string;
  category: PromoCategory;
}

export interface RewardTier {
  step: string;
  minOrderValue: number;
  icon: string;
  benefits: string[];
  footerNote: string;
  isHighestTier?: boolean;
}

export interface PromoFaq {
  id: number;
  question: string;
  answer: string;
}

export interface CountdownTime {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}
