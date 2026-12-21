/**
 * @file category.model.ts
 * @description Global Data Model cho Danh mục định dạng sản phẩm thương mại.
 * Tuân thủ nghiêm ngặt Quy chuẩn Thư mục Models trong AGENTS.md.
 */

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive: boolean;
  createdAt?: string;
}
