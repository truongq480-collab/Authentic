/**
 * @file perfume.model.ts
 * @description Mongoose Schema cho collection 'perfumes' (Chuẩn ERD 18 bảng: Bảng 2.3 `product`, 2.4 `product_image`, 2.5 `volume`).
 * Tuân thủ nghiêm ngặt Tiêu chuẩn Olfactory Pyramid JSON Object:
 * { topNotes: [], heartNotes: [], baseNotes: [] }
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type PerfumeConcentration = 'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait';

/** Chuẩn ERD Bảng 2.3: ENUM('MALE','FEMALE','UNISEX') */
export type ProductGenderErd = 'MALE' | 'FEMALE' | 'UNISEX';

/** Chấp nhận cả enum chuẩn ERD lẫn giá trị chuyển tiếp Men/Women/Unisex */
export type PerfumeGender = ProductGenderErd | 'Men' | 'Women' | 'Unisex';

export function normalizeProductGender(gender?: string): ProductGenderErd {
  const upper = (gender || '').trim().toUpperCase();
  if (upper === 'MALE' || upper === 'MEN' || upper === 'NAM') return 'MALE';
  if (upper === 'FEMALE' || upper === 'WOMEN' || upper === 'NỮ' || upper === 'NU') return 'FEMALE';
  return 'UNISEX';
}

export type ScentFamily =
  | 'Woody'
  | 'Citrus'
  | 'Floral'
  | 'Oriental'
  | 'Aromatic'
  | 'Gourmand'
  | 'Leather'
  | 'Aquatic';

/** Chuẩn ERD Bảng 2.4 `product_image` */
export interface IProductImage {
  id: string;
  link: string;
  isPrimary: boolean;
  sortOrder: number;
}

/** Chuẩn ERD Bảng 2.5 `volume` (`id`, `volume_ml`, `price`, `stock`, `sku`, `is_active`) */
export interface IPerfumeVariant {
  id: string;
  volumeMl: number;
  label: string;
  isDecant: boolean;
  price: number;
  costPrice: number;
  barcode: string;
  multiplier: number;
  accessoryCost: number;
  isAvailable: boolean;
  stock: number;
  sku: string;
  isActive: boolean;
}

export interface IOlfactoryPyramid {
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
}

export interface IPerfume extends Document {
  id: string;
  /** FK → brands.id (ERD Bảng 2.3: product.brand_id) */
  brandId?: string;
  /** FK → categories.id (ERD Bảng 2.3: product.category_id) */
  categoryId?: string;
  name: string;
  slug: string;
  brand: string;
  concentration: PerfumeConcentration;
  gender: PerfumeGender;
  origin: string;
  releaseYear?: number;
  perfumer?: string;
  scentFamily: ScentFamily[];
  scentNotes: IOlfactoryPyramid;
  description: string;
  thumbnail: string;
  images: string[];
  /** Cấu trúc ảnh chuẩn ERD Bảng 2.4 `product_image` */
  productImages: IProductImage[];
  originalVolumeMl: number;
  fullboxPrice: number;
  variants: IPerfumeVariant[];
  rating: number;
  reviewCount: number;
  /** Cột chuẩn ERD Bảng 2.3 `is_hot` (đồng bộ cùng `isFeatured`) */
  isHot: boolean;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OlfactoryPyramidSchema = new Schema<IOlfactoryPyramid>(
  {
    topNotes: { type: [String], required: true, default: [] },
    heartNotes: { type: [String], required: true, default: [] },
    baseNotes: { type: [String], required: true, default: [] },
  },
  { _id: false },
);

const ProductImageSchema = new Schema<IProductImage>(
  {
    id: { type: String, required: true },
    link: { type: String, required: true, trim: true },
    isPrimary: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const PerfumeVariantSchema = new Schema<IPerfumeVariant>(
  {
    id: { type: String, required: true },
    volumeMl: { type: Number, required: true, min: 1 },
    label: { type: String, required: true },
    isDecant: { type: Boolean, required: true },
    price: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, default: 0, min: 0 },
    barcode: { type: String, default: '', index: true },
    multiplier: { type: Number, default: 1.0 },
    accessoryCost: { type: Number, default: 0 },
    isAvailable: { type: Boolean, default: true },
    stock: { type: Number, required: true, default: 0, min: 0 },
    sku: { type: String, required: true, trim: true, uppercase: true, index: true },
    isActive: { type: Boolean, required: true, default: true },
  },
  { _id: false },
);

const PerfumeSchema = new Schema<IPerfume>(
  {
    id: { type: String, required: true, unique: true, index: true },
    brandId: { type: String, index: true },
    categoryId: { type: String, index: true },
    name: { type: String, required: true, trim: true, maxlength: 200, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, maxlength: 220, index: true },
    brand: { type: String, required: true, trim: true, index: true },
    concentration: {
      type: String,
      enum: ['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait'],
      required: true,
      index: true,
    },
    gender: {
      type: String,
      enum: ['MALE', 'FEMALE', 'UNISEX', 'Men', 'Women', 'Unisex'],
      required: true,
      index: true,
    },
    origin: { type: String, default: 'Pháp' },
    releaseYear: { type: Number },
    perfumer: { type: String },
    scentFamily: {
      type: [String],
      default: [],
      index: true,
    },
    scentNotes: {
      type: OlfactoryPyramidSchema,
      required: true,
    },
    description: { type: String, default: '' },
    thumbnail: { type: String, required: true },
    images: { type: [String], default: [] },
    productImages: { type: [ProductImageSchema], default: [] },
    originalVolumeMl: { type: Number, required: true, min: 1 },
    fullboxPrice: { type: Number, required: true, min: 0 },
    variants: { type: [PerfumeVariantSchema], default: [] },
    rating: { type: Number, default: 5.0, min: 1, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isHot: { type: Boolean, default: false, index: true },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'perfumes',
    toJSON: {
      virtuals: true,
      transform: (_, ret) => {
        delete (ret as Record<string, unknown>)['__v'];
        return ret;
      },
    },
  },
);

PerfumeSchema.pre('validate', function () {
  // Đồng bộ isHot ↔ isFeatured (ERD Bảng 2.3: product.is_hot)
  if (this.isModified('isHot') && !this.isModified('isFeatured')) {
    this.isFeatured = this.isHot;
  } else if (this.isModified('isFeatured') && !this.isModified('isHot')) {
    this.isHot = this.isFeatured;
  }
  // Đảm bảo productImages đồng bộ khi chỉ có images/thumbnail
  if ((!this.productImages || this.productImages.length === 0) && this.images && this.images.length > 0) {
    this.productImages = this.images.map((link, idx) => ({
      id: `${this.id || 'IMG'}-img-${idx + 1}`,
      link,
      isPrimary: link === this.thumbnail || idx === 0,
      sortOrder: idx,
    }));
  }
});

export const PerfumeModel = (mongoose.models['Perfume'] as Model<IPerfume>) || model<IPerfume>('Perfume', PerfumeSchema);
