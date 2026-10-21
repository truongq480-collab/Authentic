/**
 * @file decant.model.ts
 * @description Định nghĩa các interface và kiểu dữ liệu dành riêng cho
 * phân hệ Decant Privé Atelier: Curated Discovery Coffret Sets, Signature Refill Station,
 * Skin Chemistry Tester Vials và The 100% Decant Offset Protocol.
 */

import { Product } from '../../../core/models/product.model';

/**
 * Bộ Tuyển Tập Khám Phá (Curated Discovery Coffret Sets - Hộp 3 hoặc 5 ống chiết)
 */
export interface DiscoveryCoffretSet {
  id: string;
  name: string;
  subtitle: string;
  tag: string;
  occasion: string;
  tubesCount: number;
  tubeVolumeMl: number;
  price: number;
  image: string;
  items: {
    brand: string;
    name: string;
    productId?: string;
  }[];
  description?: string;
}

/**
 * Trạm Tiếp Tế Mùi Chữ Ký (Signature Refill Station)
 */
export interface RefillProduct {
  id: string;
  productId: string;
  brand: string;
  name: string;
  notesSummary: string;
  badgeTag: string;
  batchTag: string;
  image: string;
  variants: {
    '10ml': {
      price: number;
      volumeMl: number;
      label: string;
    };
    '20ml': {
      price: number;
      volumeMl: number;
      label: string;
    };
  };
}

/**
 * Dòng sản phẩm Vial / Ống dùng thử chống mua mù
 */
export interface SkinTesterOption {
  id: string;
  name: string;
  sizeLabel: string;
  sprayCountText: string;
  durationText: string;
  startingPrice: number;
  description: string;
  image: string;
}

/**
 * Mẫu thử Vial theo từng nhóm hương
 */
export interface FragranceFamilySample {
  id: string;
  productId: string;
  name: string;
  brand: string;
  family: 'citrus' | 'floral' | 'woody' | 'amber';
  familyNameVi: string;
  vialPrice: number;
  tube5mlPrice: number;
  image: string;
  keyNotes: string;
}

/**
 * Đánh giá của khách hàng và KOLs
 */
export interface DecantReview {
  id: string;
  authorName: string;
  authorTitle: string;
  avatar: string;
  rating: number;
  purchasedProduct: string;
  content: string;
}
