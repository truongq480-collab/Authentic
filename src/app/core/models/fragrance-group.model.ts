/**
 * @file fragrance-group.model.ts
 * @description Global Data Model cho Danh mục Nhóm Hương (ERD Bảng 2.7: fragrance_group).
 */

export interface FragranceGroup {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt?: string;
}
