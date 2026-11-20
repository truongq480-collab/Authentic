/**
 * @file fragrance.model.ts
 * @description Global Data Model cho Danh mục Nốt Hương (ERD Bảng 2.6: fragrance).
 */

export type FragranceLayer = 'TOP' | 'HEART' | 'BASE';

export interface FragranceNote {
  id: string;
  name: string;
  defaultLayer: FragranceLayer;
  isActive: boolean;
  createdAt?: string;
}
