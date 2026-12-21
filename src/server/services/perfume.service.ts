/**
 * @file perfume.service.ts
 * @description Service xử lý truy vấn danh mục nước hoa cao cấp từ MongoDB.
 */

import {
  PerfumeModel,
  BrandModel,
  ProductFragranceModel,
  IPerfume,
  IPerfumeVariant,
  IProductImage,
  PerfumeConcentration,
  PerfumeGender,
  ScentFamily,
  ScentLayer,
  normalizeProductGender,
} from '../models';
import { OrderModel } from '../models/order.model';
import { ReviewModel } from '../models/review.model';
import { AppError } from '../middlewares/error.middleware';
import { resolveCategoryIdByGender } from './category.service';
import { normalizeImageForStorage } from '../utils/media.util';

export interface PerfumeFilterOptions {
  search?: string;
  brand?: string;
  brandId?: string;
  categoryId?: string;
  fragranceId?: string;
  scentLayer?: ScentLayer;
  concentration?: string;
  gender?: string;
  minPrice?: number;
  maxPrice?: number;
  isHot?: boolean;
  isFeatured?: boolean;
  includeInactive?: boolean;
  sortBy?: 'price-asc' | 'price-desc' | 'rating' | 'name' | 'newest';
  page?: number;
  limit?: number;
}

export interface UpsertPerfumePayload {
  name?: string;
  slug?: string;
  brandId?: string;
  brand?: string;
  categoryId?: string | null;
  concentration?: PerfumeConcentration;
  gender?: PerfumeGender;
  origin?: string;
  description?: string;
  thumbnail?: string;
  images?: string[];
  productImages?: Array<{
    id?: string;
    link: string;
    isPrimary?: boolean;
    sortOrder?: number;
  }>;
  scentFamily?: string[];
  scentNotes?: {
    topNotes: string[];
    heartNotes: string[];
    baseNotes: string[];
  };
  variants?: Array<{
    id?: string;
    sku?: string;
    barcode?: string;
    label?: string;
    volumeMl: number;
    isDecant?: boolean;
    price: number;
    costPrice?: number;
    stock?: number;
    isAvailable?: boolean;
    isActive?: boolean;
  }>;
  isHot?: boolean;
  isFeatured?: boolean;
  isActive?: boolean;
}

interface PerfumeMongoQuery {
  id?: { $in: string[] };
  isActive?: boolean;
  $or?: Array<Record<string, unknown>>;
  brand?: RegExp | string;
  brandId?: string;
  categoryId?: string;
  concentration?: PerfumeConcentration;
  gender?: PerfumeGender | { $in: PerfumeGender[] };
  fullboxPrice?: { $gte?: number; $lte?: number };
  isFeatured?: boolean;
  isHot?: boolean;
}

function buildVietnameseRegex(term: string): RegExp {
  const charMap: Record<string, string> = {
    a: '[aàáảãạăằắẳẵặâầấẩẫậ]',
    d: '[dđ]',
    e: '[eèéẻẽẹêềếểễệ]',
    i: '[iìíỉĩị]',
    o: '[oòóỏõọôồốổỗộơờớởỡợ]',
    u: '[uùúủũụưừứửữự]',
    y: '[yỳýỷỹỵ]',
  };

  const unaccented = term
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();

  let pattern = '';
  for (const ch of unaccented) {
    if (charMap[ch]) {
      pattern += charMap[ch];
    } else {
      pattern += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
  }

  return new RegExp(pattern, 'i');
}

export class PerfumeService {
  async getPerfumes(options: PerfumeFilterOptions = {}): Promise<{
    items: IPerfume[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const {
      search,
      brand,
      brandId,
      categoryId,
      fragranceId,
      scentLayer,
      concentration,
      gender,
      minPrice,
      maxPrice,
      isHot,
      isFeatured,
      includeInactive = false,
      sortBy = 'newest',
      page = 1,
      limit = 50,
    } = options;

    const query: PerfumeMongoQuery = includeInactive ? {} : { isActive: true };

    // Lọc theo bảng nối product_fragrance (ERD §2.6 & 2.7)
    if (fragranceId && fragranceId.trim() && fragranceId !== 'all') {
      const fIds = fragranceId
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const pfQuery: Record<string, unknown> = {
        fragranceId: fIds.length === 1 ? fIds[0] : { $in: fIds },
      };
      if (scentLayer) {
        pfQuery['scentLayer'] = scentLayer;
      }
      const matchedIds = (await ProductFragranceModel.distinct('productId', pfQuery)) as string[];
      query.id = { $in: matchedIds };
    }

    if (search && search.trim()) {
      const regex = buildVietnameseRegex(search.trim());
      query.$or = [
        { name: regex },
        { brand: regex },
        { description: regex },
        { 'scentNotes.topNotes': regex },
        { 'scentNotes.heartNotes': regex },
        { 'scentNotes.baseNotes': regex },
      ];
    }

    if (brandId && brandId !== 'all') {
      query.brandId = brandId.trim();
    } else if (brand && brand !== 'all') {
      query.brand = new RegExp(`^${brand.trim()}$`, 'i');
    }

    if (categoryId && categoryId !== 'all') {
      query.categoryId = categoryId.trim();
    }

    if (concentration && concentration !== 'all') {
      query.concentration = concentration as PerfumeConcentration;
    }

    if (gender && gender !== 'all') {
      const normalized = normalizeProductGender(gender);
      if (normalized === 'MALE') {
        query.gender = { $in: ['MALE', 'Men'] };
      } else if (normalized === 'FEMALE') {
        query.gender = { $in: ['FEMALE', 'Women'] };
      } else {
        query.gender = { $in: ['UNISEX', 'Unisex'] };
      }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.fullboxPrice = {};
      if (minPrice !== undefined) query.fullboxPrice.$gte = minPrice;
      if (maxPrice !== undefined) query.fullboxPrice.$lte = maxPrice;
    }

    const hotFilter = isHot !== undefined ? isHot : isFeatured;
    if (hotFilter !== undefined) {
      query.$or = [
        ...(query.$or || []),
        { isHot: hotFilter },
        { isFeatured: hotFilter },
      ];
    }

    // Sort mapping
    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortBy === 'price-asc') sortOption = { fullboxPrice: 1 };
    else if (sortBy === 'price-desc') sortOption = { fullboxPrice: -1 };
    else if (sortBy === 'rating') sortOption = { rating: -1 };
    else if (sortBy === 'name') sortOption = { name: 1 };
    else if (sortBy === 'newest') sortOption = { createdAt: -1, releaseYear: -1 };

    const skip = (page - 1) * limit;

    const [items, total, soldAgg, reviewAgg] = await Promise.all([
      PerfumeModel.find(query).sort(sortOption).skip(skip).limit(limit).lean(),
      PerfumeModel.countDocuments(query),
      OrderModel.aggregate<{ _id: string; soldCount: number }>([
        { $match: { status: { $ne: 'CANCELLED' } } },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.productId',
            soldCount: { $sum: { $ifNull: ['$items.quantity', 1] } },
          },
        },
      ]).catch(() => []),
      ReviewModel.aggregate<{ _id: string; reviewCount: number; avgRating: number }>([
        { $match: { isActive: { $ne: false } } },
        {
          $group: {
            _id: '$productId',
            reviewCount: { $sum: 1 },
            avgRating: { $avg: '$rating' },
          },
        },
      ]).catch(() => []),
    ]);

    const soldMap = new Map<string, number>();
    for (const row of soldAgg) {
      if (row._id) {
        soldMap.set(String(row._id), Number(row.soldCount) || 0);
      }
    }

    const reviewMap = new Map<string, { reviewCount: number; rating: number }>();
    for (const row of reviewAgg) {
      if (row._id) {
        reviewMap.set(String(row._id), {
          reviewCount: Number(row.reviewCount) || 0,
          rating: Number((Number(row.avgRating) || 0).toFixed(1)),
        });
      }
    }

    const enrichedItems = items.map((item) => {
      const idKey = String(item.id);
      const rev = reviewMap.get(idKey);
      return {
        ...item,
        soldCount: soldMap.get(idKey) ?? 0,
        reviewCount: rev ? rev.reviewCount : 0,
        rating: rev ? rev.rating : 0,
      };
    });

    return {
      items: enrichedItems as unknown as IPerfume[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getPerfumeById(id: string): Promise<IPerfume> {
    const perfume = await PerfumeModel.findOne({ id }).lean();
    if (!perfume) {
      throw new AppError(404, `Không tìm thấy dòng nước hoa với mã: ${id}`);
    }

    const [soldAgg, reviewAgg] = await Promise.all([
      OrderModel.aggregate<{ _id: string; soldCount: number }>([
        { $match: { status: { $ne: 'CANCELLED' } } },
        { $unwind: '$items' },
        { $match: { 'items.productId': perfume.id } },
        {
          $group: {
            _id: '$items.productId',
            soldCount: { $sum: { $ifNull: ['$items.quantity', 1] } },
          },
        },
      ]).catch(() => []),
      ReviewModel.aggregate<{ _id: string; reviewCount: number; avgRating: number }>([
        { $match: { productId: perfume.id, isActive: { $ne: false } } },
        {
          $group: {
            _id: '$productId',
            reviewCount: { $sum: 1 },
            avgRating: { $avg: '$rating' },
          },
        },
      ]).catch(() => []),
    ]);

    const soldCount = Number(soldAgg[0]?.soldCount) || 0;
    const reviewCount = Number(reviewAgg[0]?.reviewCount) || 0;
    const rating = reviewCount > 0 ? Number((Number(reviewAgg[0]?.avgRating) || 0).toFixed(1)) : 0;

    return {
      ...perfume,
      soldCount,
      reviewCount,
      rating,
    } as unknown as IPerfume;
  }

  /**
   * Tính toán tồn kho biến thể sau khi trừ đơn hàng (ERD Bảng 2.5: volume)
   */
  calculateRemainingStock(currentStock: number, deductQuantity: number): number {
    return Math.max(0, currentStock - Math.max(0, deductQuantity));
  }

  /** Tạo slug chuẩn URL từ tên sản phẩm tiếng Việt / Latin */
  generateSlug(name: string): string {
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /** Chuẩn hóa & kiểm tra ràng buộc mảng biến thể dung tích (ERD Bảng 2.5: UQ(product_id, volume_ml), sku UQ, stock >= 0) */
  private normalizeVariants(
    productId: string,
    rawVariants: NonNullable<UpsertPerfumePayload['variants']>
  ): IPerfumeVariant[] {
    const seenVolumes = new Set<number>();
    const seenSkus = new Set<string>();

    return rawVariants.map((v, idx) => {
      const volumeMl = Number(v.volumeMl);
      if (seenVolumes.has(volumeMl)) {
        throw new AppError(
          400,
          `Trùng lặp dung tích ${volumeMl}ml trong cùng sản phẩm (vi phạm ràng buộc UQ(product_id, volume_ml) ERD Bảng 2.5).`
        );
      }
      seenVolumes.add(volumeMl);

      const isDecant = v.isDecant !== undefined ? v.isDecant : volumeMl < 50;
      const sku = (v.sku || v.barcode || `${productId}-${volumeMl}ML`).trim().toUpperCase();
      if (seenSkus.has(sku)) {
        throw new AppError(400, `Trùng lặp mã SKU "${sku}" trong danh sách biến thể.`);
      }
      seenSkus.add(sku);

      const stock = Math.max(0, Math.floor(Number(v.stock ?? 0)));
      const isActive = v.isActive !== undefined ? v.isActive : v.isAvailable !== false;

      return {
        id: v.id || `${productId}-v${volumeMl}-${idx + 1}`,
        volumeMl,
        label: v.label || `${volumeMl}ml ${isDecant ? 'Chiết' : 'Fullbox'}`,
        isDecant,
        price: Math.max(0, Number(v.price)),
        costPrice: v.costPrice ?? Math.round(Number(v.price) * 0.6),
        barcode: v.barcode || sku,
        sku,
        multiplier: 1.0,
        accessoryCost: 0,
        stock,
        isAvailable: isActive,
        isActive,
      };
    }).sort((a, b) => a.volumeMl - b.volumeMl);
  }

  /** Chuẩn hóa mảng ảnh sản phẩm chuẩn ERD Bảng 2.4 `product_image` */
  private normalizeProductImages(
    productId: string,
    payload: Pick<UpsertPerfumePayload, 'productImages' | 'images' | 'thumbnail'>
  ): { productImages: IProductImage[]; images: string[]; thumbnail: string } {
    if (Array.isArray(payload.productImages) && payload.productImages.length > 0) {
      const sorted = [...payload.productImages]
        .filter((img) => img.link && img.link.trim().length > 0)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
        .map((img, idx) => ({
          id: img.id || `${productId}-img-${idx + 1}`,
          link: normalizeImageForStorage(img.link, 'perfumes'),
          isPrimary: Boolean(img.isPrimary),
          sortOrder: img.sortOrder ?? idx,
        }));

      if (sorted.length > 0 && !sorted.some((i) => i.isPrimary)) {
        sorted[0].isPrimary = true;
      }
      const primary = sorted.find((i) => i.isPrimary) || sorted[0];
      return {
        productImages: sorted,
        images: sorted.map((i) => i.link),
        thumbnail: primary?.link || 'assets/images/default-perfume.jpg',
      };
    }

    const cleanImages = (payload.images || [])
      .map((u) => normalizeImageForStorage(u, 'perfumes'))
      .filter(Boolean);
    const thumbnail =
      normalizeImageForStorage(payload.thumbnail || '', 'perfumes') ||
      cleanImages[0] ||
      '/images/hero-main-authentic.jpg';
    const finalImages = cleanImages.length > 0 ? cleanImages : [thumbnail];
    return {
      productImages: finalImages.map((link, idx) => ({
        id: `${productId}-img-${idx + 1}`,
        link,
        isPrimary: link === thumbnail || idx === 0,
        sortOrder: idx,
      })),
      images: finalImages,
      thumbnail,
    };
  }

  /** Đối chiếu FK brand_id từ bảng brands (ERD Bảng 2.1 & 2.3) */
  private async resolveBrandRef(brandId?: string, brandName?: string): Promise<{ brandId?: string; brandName: string }> {
    try {
      if (brandId) {
        const b = await BrandModel.findOne({ id: brandId }).lean();
        if (b) {
          return { brandId: b.id, brandName: b.name };
        }
      }
      if (brandName && brandName.trim()) {
        const escaped = brandName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const b = await BrandModel.findOne({ name: new RegExp(`^${escaped}$`, 'i') }).lean();
        if (b) {
          return { brandId: b.id, brandName: b.name };
        }
      }
    } catch {
      // Bỏ qua trong môi trường unit test không mock BrandModel
    }
    return { brandId, brandName: (brandName || '').trim() };
  }

  /**
   * Admin tạo mới sản phẩm nước hoa & các biến thể dung tích (POST /api/v1/perfumes)
   */
  async createPerfume(payload: UpsertPerfumePayload): Promise<IPerfume> {
    const name = (payload.name || '').trim();
    const resolvedBrand = await this.resolveBrandRef(payload.brandId, payload.brand);
    const brand = resolvedBrand.brandName;
    if (!name || !brand) {
      throw new AppError(400, 'Tên sản phẩm và thương hiệu không được để trống.');
    }

    const baseSlug = this.generateSlug(payload.slug?.trim() || name) || `perfume-${Date.now()}`;
    const suffix = Date.now().toString(36).slice(-4);
    const id = `PROD-${baseSlug.slice(0, 18).toUpperCase()}-${suffix.toUpperCase()}`;
    const slug = payload.slug?.trim() ? baseSlug : `${baseSlug}-${suffix}`;

    const variants = this.normalizeVariants(id, payload.variants || []);
    if (variants.length === 0) {
      throw new AppError(400, 'Cần ít nhất 1 biến thể dung tích cho sản phẩm.');
    }

    const largestVariant = variants.reduce((max, v) => (v.volumeMl > max.volumeMl ? v : max), variants[0]);
    const imgBundle = this.normalizeProductImages(id, payload);
    const isHot = Boolean(payload.isHot ?? payload.isFeatured);

    const created = await PerfumeModel.create({
      id,
      name,
      slug,
      brandId: resolvedBrand.brandId,
      brand,
      categoryId: payload.categoryId || resolveCategoryIdByGender(payload.gender),
      concentration: payload.concentration || 'EDP',
      gender: payload.gender || 'Unisex',
      origin: payload.origin || 'Pháp',
      scentFamily: (payload.scentFamily?.length ? payload.scentFamily : ['Oriental']) as ScentFamily[],
      scentNotes: {
        topNotes: payload.scentNotes?.topNotes || [],
        heartNotes: payload.scentNotes?.heartNotes || [],
        baseNotes: payload.scentNotes?.baseNotes || [],
      },
      description: payload.description?.trim() || 'Hương thơm chế tác cao cấp.',
      thumbnail: imgBundle.thumbnail,
      images: imgBundle.images,
      productImages: imgBundle.productImages,
      originalVolumeMl: Math.max(1, largestVariant.volumeMl),
      fullboxPrice: largestVariant.price,
      variants,
      rating: 5.0,
      reviewCount: 0,
      isHot,
      isFeatured: isHot,
      isActive: payload.isActive !== false,
    });

    return created;
  }

  /**
   * Admin cập nhật toàn bộ thông tin sản phẩm, biến thể, tồn kho và trạng thái hiển thị (PUT /api/v1/perfumes/:id)
   */
  async updatePerfume(id: string, payload: UpsertPerfumePayload): Promise<IPerfume> {
    const perfume = await PerfumeModel.findOne({ id });
    if (!perfume) {
      throw new AppError(404, `Không tìm thấy dòng nước hoa với mã: ${id}`);
    }

    if (payload.name !== undefined) perfume.name = payload.name.trim();
    if (payload.slug !== undefined && payload.slug.trim()) {
      perfume.slug = this.generateSlug(payload.slug.trim());
    }
    if (payload.brandId !== undefined || payload.brand !== undefined) {
      const resolved = await this.resolveBrandRef(payload.brandId ?? perfume.brandId, payload.brand ?? perfume.brand);
      if (resolved.brandId) perfume.brandId = resolved.brandId;
      if (resolved.brandName) perfume.brand = resolved.brandName;
    }
    if (payload.categoryId !== undefined) {
      perfume.categoryId = payload.categoryId || resolveCategoryIdByGender(payload.gender ?? perfume.gender);
    } else if (payload.gender !== undefined) {
      perfume.categoryId = resolveCategoryIdByGender(payload.gender);
    }
    if (payload.concentration !== undefined) perfume.concentration = payload.concentration;
    if (payload.gender !== undefined) perfume.gender = payload.gender;
    if (payload.origin !== undefined) perfume.origin = payload.origin;
    if (payload.description !== undefined) perfume.description = payload.description.trim();
    if (payload.isHot !== undefined || payload.isFeatured !== undefined) {
      const nextHot = Boolean(payload.isHot ?? payload.isFeatured);
      perfume.isHot = nextHot;
      perfume.isFeatured = nextHot;
    }
    if (payload.isActive !== undefined) perfume.isActive = payload.isActive;

    if (payload.scentNotes !== undefined) {
      perfume.scentNotes = {
        topNotes: payload.scentNotes.topNotes || [],
        heartNotes: payload.scentNotes.heartNotes || [],
        baseNotes: payload.scentNotes.baseNotes || [],
      };
      perfume.markModified('scentNotes');
    }

    if (payload.productImages !== undefined || payload.images !== undefined || payload.thumbnail !== undefined) {
      const imgBundle = this.normalizeProductImages(perfume.id, {
        productImages: payload.productImages,
        images: payload.images ?? perfume.images,
        thumbnail: payload.thumbnail ?? perfume.thumbnail,
      });
      perfume.productImages = imgBundle.productImages;
      perfume.images = imgBundle.images;
      perfume.thumbnail = imgBundle.thumbnail;
      perfume.markModified('productImages');
      perfume.markModified('images');
    }

    if (payload.variants !== undefined) {
      const normalized = this.normalizeVariants(perfume.id, payload.variants);
      perfume.variants = normalized;
      const largest = normalized.reduce((max, v) => (v.volumeMl > max.volumeMl ? v : max), normalized[0]);
      if (largest) {
        perfume.originalVolumeMl = Math.max(1, largest.volumeMl);
        perfume.fullboxPrice = largest.price;
      }
      perfume.markModified('variants');
    }

    await perfume.save();
    return perfume;
  }

  /**
   * Admin xóa mềm sản phẩm (Soft Delete: đặt is_active = false) để bảo toàn lịch sử đơn hàng cũ (ERD §6).
   */
  async deletePerfume(id: string): Promise<{ id: string }> {
    const updated = await PerfumeModel.findOneAndUpdate(
      { id },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );
    if (!updated) {
      throw new AppError(404, `Không tìm thấy dòng nước hoa với mã: ${id}`);
    }
    return { id: updated.id };
  }
}

export const perfumeService = new PerfumeService();
