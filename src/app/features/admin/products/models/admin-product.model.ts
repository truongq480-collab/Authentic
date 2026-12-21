/**
 * @file admin-product.model.ts
 * @description Data models & mapper dùng chung cho trang Quản Lý Sản Phẩm và Modal Chỉnh Sửa Sản Phẩm (ERD Bảng 2.3 & 2.5).
 */

import { Product } from '../../../../core/models/product.model';

export const ADMIN_LOW_STOCK_THRESHOLD = 10;

export type AdminProductTab = 'perfumes' | 'coffret' | 'accessories';

/** Biến thể dung tích theo chuẩn Bảng 2.5 `volume` */
export interface AdminProductVariant {
  id?: string;
  sku: string;
  name: string;
  volumeMl: number;
  price: number;
  stock: number;
  isActive: boolean;
}

/** Hồ sơ sản phẩm nước hoa chuẩn Bảng 2.3 `product` & quan hệ `volume`, `product_image`, `product_fragrance` */
export interface AdminProductItem {
  id: string;
  sku: string;
  name: string;
  slug: string;
  brandId: string;
  brand: string;
  categoryId: string;
  concentration: 'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait';
  concentrationKey: 'extrait' | 'edp' | 'edt' | 'cologne';
  gender: 'MALE' | 'FEMALE' | 'UNISEX';
  genderLabel: string;
  description: string;
  image: string;
  images: string[];
  isHot: boolean;
  isActive: boolean;
  stockStatus: 'active' | 'low' | 'out' | 'hidden';
  totalStock: number;
  lowStockVariantsCount: number;
  variants: AdminProductVariant[];
  scentFamily: string[];
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
}

/** Chuyển đổi Product từ API sang AdminProductItem chuẩn quản trị */
export function mapProductToAdminItem(p: Product): AdminProductItem {
  const rawConc = (p.concentration || 'EDP').trim();
  const concLower = rawConc.toLowerCase();
  const concentration: AdminProductItem['concentration'] = concLower.includes('extrait')
    ? 'Extrait'
    : concLower === 'parfum'
      ? 'Parfum'
      : concLower.includes('cologne') || concLower === 'edc'
        ? 'EDC'
        : concLower.includes('toilette') || concLower === 'edt'
          ? 'EDT'
          : 'EDP';

  const concKey: 'extrait' | 'edp' | 'edt' | 'cologne' =
    concentration === 'Extrait'
      ? 'extrait'
      : concentration === 'EDC'
        ? 'cologne'
        : concentration === 'EDT'
          ? 'edt'
          : 'edp';

  const rawGender = (p.gender || 'Unisex').toLowerCase();
  const gender: 'MALE' | 'FEMALE' | 'UNISEX' =
    rawGender === 'men' || rawGender === 'male' || rawGender === 'nam'
      ? 'MALE'
      : rawGender === 'women' || rawGender === 'female' || rawGender === 'nữ'
        ? 'FEMALE'
        : 'UNISEX';
  const genderLabel = gender === 'MALE' ? 'Nam' : gender === 'FEMALE' ? 'Nữ' : 'Unisex';

  const variants: AdminProductVariant[] = (p.variants || []).map((v) => {
    const stock = typeof v.stock === 'number' ? v.stock : 20;
    return {
      id: v.id,
      sku: v.sku || v.barcode || `${p.id.slice(-6).toUpperCase()}-${v.volumeMl}ML`,
      name: v.label || `${v.volumeMl}ml`,
      volumeMl: v.volumeMl,
      price: v.price,
      stock,
      isActive: v.isActive !== false && v.isAvailable !== false,
    };
  });

  const totalStock = variants.reduce((sum, v) => sum + v.stock, 0);
  const lowStockVariantsCount = variants.filter((v) => v.stock <= ADMIN_LOW_STOCK_THRESHOLD).length;

  const isActive = p.isActive !== false;
  const stockStatus: 'active' | 'low' | 'out' | 'hidden' = !isActive
    ? 'hidden'
    : totalStock <= 0
      ? 'out'
      : lowStockVariantsCount > 0
        ? 'low'
        : 'active';

  const images =
    p.productImages && p.productImages.length > 0
      ? [...p.productImages]
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
          .map((img) => img.link)
      : p.images && p.images.length > 0
        ? p.images
        : p.thumbnail
          ? [p.thumbnail]
          : ['assets/images/default-perfume.jpg'];

  const rawRecord = p as unknown as Record<string, unknown>;
  const categoryId = typeof rawRecord['categoryId'] === 'string' ? rawRecord['categoryId'] : '';

  return {
    id: p.id,
    sku: variants[0]?.sku || `AUT-${p.id.slice(-6).toUpperCase()}`,
    name: p.name,
    slug: p.slug || '',
    brandId: p.brandId || '',
    brand: p.brand,
    categoryId,
    concentration,
    concentrationKey: concKey,
    gender,
    genderLabel,
    description: p.description || '',
    image: images[0],
    images,
    isHot: Boolean(p.isHot ?? p.isFeatured),
    isActive,
    stockStatus,
    totalStock,
    lowStockVariantsCount,
    variants,
    scentFamily: Array.isArray(p.scentFamily) ? p.scentFamily : [],
    topNotes: p.scentNotes?.top || [],
    heartNotes: p.scentNotes?.middle || [],
    baseNotes: p.scentNotes?.base || [],
  };
}
