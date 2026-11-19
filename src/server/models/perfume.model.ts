/**
 * @file perfume.model.ts
 * @description Mongoose Schema cho collection 'perfumes' (Nước hoa cao cấp & Biến thể chiết).
 * Tuân thủ nghiêm ngặt Tiêu chuẩn Olfactory Pyramid JSON Object:
 * { topNotes: [], heartNotes: [], baseNotes: [] }
 */

import mongoose, { Schema, model, Model, Document } from 'mongoose';

export type PerfumeConcentration = 'EDC' | 'EDT' | 'EDP' | 'Parfum' | 'Extrait';
export type PerfumeGender = 'Men' | 'Women' | 'Unisex';
export type ScentFamily =
  | 'Woody'
  | 'Citrus'
  | 'Floral'
  | 'Oriental'
  | 'Aromatic'
  | 'Gourmand'
  | 'Leather'
  | 'Aquatic';

export interface IPerfumeVariant {
  id: string;
  volumeMl: number;
  label: string;
  isDecant: boolean;
  price: number;
  /** Giá khuyến mãi do Admin cấu hình (ERD Bảng 2.5: volume.sale_price). null = không khuyến mãi */
  salePrice?: number | null;
  costPrice: number;
  barcode: string;
  multiplier: number;
  accessoryCost: number;
  isAvailable: boolean;
  stock?: number;
  sku?: string;
  isActive?: boolean;
}

export interface IOlfactoryPyramid {
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
}

export interface IPerfume extends Document {
  id: string;
  name: string;
  slug: string;
  brand: string;
  categoryId?: string;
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
  originalVolumeMl: number;
  fullboxPrice: number;
  variants: IPerfumeVariant[];
  rating: number;
  reviewCount: number;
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

const PerfumeVariantSchema = new Schema<IPerfumeVariant>(
  {
    id: { type: String, required: true },
    volumeMl: { type: Number, required: true, min: 1 },
    label: { type: String, required: true },
    isDecant: { type: Boolean, required: true },
    price: { type: Number, required: true, min: 0 },
    salePrice: { type: Number, min: 0, default: null },
    costPrice: { type: Number, required: true, min: 0 },
    barcode: { type: String, required: true, index: true },
    multiplier: { type: Number, required: true, default: 1.0 },
    accessoryCost: { type: Number, required: true, default: 0 },
    isAvailable: { type: Boolean, default: true },
    stock: { type: Number, default: 20 },
    sku: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { _id: false },
);

const PerfumeSchema = new Schema<IPerfume>(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    brand: { type: String, required: true, trim: true, index: true },
    categoryId: { type: String, index: true },
    concentration: {
      type: String,
      enum: ['EDC', 'EDT', 'EDP', 'Parfum', 'Extrait'],
      required: true,
      index: true,
    },
    gender: {
      type: String,
      enum: ['Men', 'Women', 'Unisex'],
      required: true,
      index: true,
    },
    origin: { type: String, required: true },
    releaseYear: { type: Number },
    perfumer: { type: String },
    scentFamily: {
      type: [String],
      required: true,
      index: true,
    },
    scentNotes: {
      type: OlfactoryPyramidSchema,
      required: true,
    },
    description: { type: String, required: true },
    thumbnail: { type: String, required: true },
    images: { type: [String], default: [] },
    originalVolumeMl: { type: Number, required: true, min: 10 },
    fullboxPrice: { type: Number, required: true, min: 0 },
    variants: { type: [PerfumeVariantSchema], default: [] },
    rating: { type: Number, default: 5.0, min: 1, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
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

export const PerfumeModel = (mongoose.models['Perfume'] as Model<IPerfume>) || model<IPerfume>('Perfume', PerfumeSchema);
