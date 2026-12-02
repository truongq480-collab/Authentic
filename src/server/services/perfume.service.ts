/**
 * @file perfume.service.ts
 * @description Service xử lý truy vấn danh mục nước hoa cao cấp từ MongoDB.
 */

import { PerfumeModel, IPerfume, IPerfumeVariant, PerfumeConcentration, PerfumeGender, ScentFamily } from '../models';
import { AppError } from '../middlewares/error.middleware';
import { resolveCategoryIdByGender } from './category.service';

export interface PerfumeFilterOptions {
  search?: string;
  brand?: string;
  concentration?: string;
  gender?: string;
  minPrice?: number;
  maxPrice?: number;
  isFeatured?: boolean;
  includeInactive?: boolean;
  sortBy?: 'price-asc' | 'price-desc' | 'rating' | 'name' | 'newest';
  page?: number;
  limit?: number;
}

export interface UpsertPerfumePayload {
  name?: string;
  brand?: string;
  categoryId?: string | null;
  concentration?: PerfumeConcentration;
  gender?: PerfumeGender;
  origin?: string;
  description?: string;
  thumbnail?: string;
  images?: string[];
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
    salePrice?: number | null;
    costPrice?: number;
    stock?: number;
    isAvailable?: boolean;
    isActive?: boolean;
  }>;
  isFeatured?: boolean;
  isActive?: boolean;
}

interface PerfumeMongoQuery {
  isActive?: boolean;
  $or?: Array<Record<string, unknown>>;
  brand?: RegExp | string;
  concentration?: PerfumeConcentration;
  gender?: PerfumeGender;
  fullboxPrice?: { $gte?: number; $lte?: number };
  isFeatured?: boolean;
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
      concentration,
      gender,
      minPrice,
      maxPrice,
      isFeatured,
      includeInactive = false,
      sortBy = 'newest',
      page = 1,
      limit = 50,
    } = options;

    const query: PerfumeMongoQuery = includeInactive ? {} : { isActive: true };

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

    if (brand && brand !== 'all') {
      query.brand = new RegExp(`^${brand.trim()}$`, 'i');
    }

    if (concentration && concentration !== 'all') {
      query.concentration = concentration as PerfumeConcentration;
    }

    if (gender && gender !== 'all') {
      query.gender = gender as PerfumeGender;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.fullboxPrice = {};
      if (minPrice !== undefined) query.fullboxPrice.$gte = minPrice;
      if (maxPrice !== undefined) query.fullboxPrice.$lte = maxPrice;
    }

    if (isFeatured !== undefined) {
      query.isFeatured = isFeatured;
    }

    // Sort mapping
    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortBy === 'price-asc') sortOption = { fullboxPrice: 1 };
    else if (sortBy === 'price-desc') sortOption = { fullboxPrice: -1 };
    else if (sortBy === 'rating') sortOption = { rating: -1 };
    else if (sortBy === 'name') sortOption = { name: 1 };
    else if (sortBy === 'newest') sortOption = { releaseYear: -1, createdAt: -1 };

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      PerfumeModel.find(query).sort(sortOption).skip(skip).limit(limit).lean(),
      PerfumeModel.countDocuments(query),
    ]);

    return {
      items: items as unknown as IPerfume[],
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
    return perfume as unknown as IPerfume;
  }

  /**
   * Tính toán tồn kho biến thể sau khi trừ đơn hàng (ERD Bảng 2.5: volume)
   */
  calculateRemainingStock(currentStock: number, deductQuantity: number): number {
    return Math.max(0, currentStock - Math.max(0, deductQuantity));
  }

  /**
   * Kiểm tra giá khuyến mãi theo ràng buộc ERD Bảng 2.5: 0 < sale_price < price.
   * Trả về null nếu hợp lệ, hoặc thông báo lỗi nếu vi phạm.
   * `salePrice = null` nghĩa là gỡ khuyến mãi và luôn hợp lệ.
   */
  validateSalePrice(price: number, salePrice: number | null): string | null {
    if (salePrice === null) return null;
    if (!Number.isFinite(salePrice) || salePrice <= 0) {
      return 'Giá khuyến mãi phải lớn hơn 0.';
    }
    if (salePrice >= price) {
      return 'Giá khuyến mãi phải nhỏ hơn giá niêm yết.';
    }
    return null;
  }

  /**
   * Admin cấu hình (hoặc gỡ) giá khuyến mãi cho một biến thể dung tích.
   * @param productId Mã sản phẩm
   * @param variantId Mã biến thể dung tích
   * @param salePrice Giá khuyến mãi mới, hoặc null để gỡ khuyến mãi
   */
  async updateVariantSalePrice(
    productId: string,
    variantId: string,
    salePrice: number | null
  ): Promise<IPerfume> {
    const perfume = await PerfumeModel.findOne({ id: productId });
    if (!perfume) {
      throw new AppError(404, `Không tìm thấy dòng nước hoa với mã: ${productId}`);
    }

    const variant = perfume.variants.find((v) => v.id === variantId);
    if (!variant) {
      throw new AppError(404, `Không tìm thấy biến thể dung tích với mã: ${variantId}`);
    }

    const error = this.validateSalePrice(variant.price, salePrice);
    if (error) {
      throw new AppError(400, error);
    }

    variant.salePrice = salePrice;
    perfume.markModified('variants');
    await perfume.save();
    return perfume;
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

  /** Chuẩn hóa & kiểm tra hợp lệ mảng biến thể dung tích (ERD Bảng 2.5: volume) */
  private normalizeVariants(
    productId: string,
    rawVariants: NonNullable<UpsertPerfumePayload['variants']>
  ): IPerfumeVariant[] {
    return rawVariants.map((v, idx) => {
      const salePrice = v.salePrice === undefined ? null : v.salePrice;
      const saleErr = this.validateSalePrice(v.price, salePrice);
      if (saleErr) {
        throw new AppError(400, `Biến thể ${v.volumeMl}ml: ${saleErr}`);
      }
      const isDecant = v.isDecant !== undefined ? v.isDecant : v.volumeMl < 50;
      const sku = (v.sku || v.barcode || `${productId}-${v.volumeMl}ML`).toUpperCase();
      return {
        id: v.id || `${productId}-v${v.volumeMl}-${idx + 1}`,
        volumeMl: v.volumeMl,
        label: v.label || `${v.volumeMl}ml ${isDecant ? 'Chiết' : 'Fullbox'}`,
        isDecant,
        price: v.price,
        salePrice,
        costPrice: v.costPrice ?? Math.round(v.price * 0.6),
        barcode: v.barcode || sku,
        sku,
        multiplier: 1.0,
        accessoryCost: 0,
        stock: v.stock ?? 20,
        isAvailable: v.isActive !== undefined ? v.isActive : v.isAvailable !== false,
        isActive: v.isActive !== undefined ? v.isActive : v.isAvailable !== false,
      };
    });
  }

  /**
   * Admin tạo mới sản phẩm nước hoa & các biến thể dung tích (POST /api/v1/perfumes)
   */
  async createPerfume(payload: UpsertPerfumePayload): Promise<IPerfume> {
    const name = (payload.name || '').trim();
    const brand = (payload.brand || '').trim();
    if (!name || !brand) {
      throw new AppError(400, 'Tên sản phẩm và thương hiệu không được để trống.');
    }

    const baseSlug = this.generateSlug(name) || `perfume-${Date.now()}`;
    const suffix = Date.now().toString(36).slice(-4);
    const id = `PROD-${baseSlug.slice(0, 18).toUpperCase()}-${suffix.toUpperCase()}`;
    const slug = `${baseSlug}-${suffix}`;

    const variants = this.normalizeVariants(id, payload.variants || []);
    if (variants.length === 0) {
      throw new AppError(400, 'Cần ít nhất 1 biến thể dung tích cho sản phẩm.');
    }

    const largestVariant = variants.reduce((max, v) => (v.volumeMl > max.volumeMl ? v : max), variants[0]);
    const images = (payload.images || []).filter((url) => url.trim().length > 0);
    const thumbnail = payload.thumbnail?.trim() || images[0] || 'assets/images/default-perfume.jpg';

    const created = await PerfumeModel.create({
      id,
      name,
      slug,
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
      thumbnail,
      images: images.length > 0 ? images : [thumbnail],
      originalVolumeMl: Math.max(10, largestVariant.volumeMl),
      fullboxPrice: largestVariant.price,
      variants,
      rating: 5.0,
      reviewCount: 0,
      isFeatured: Boolean(payload.isFeatured),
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
    if (payload.brand !== undefined) perfume.brand = payload.brand.trim();
    if (payload.categoryId !== undefined) {
      perfume.categoryId = payload.categoryId || resolveCategoryIdByGender(payload.gender ?? perfume.gender);
    } else if (payload.gender !== undefined) {
      perfume.categoryId = resolveCategoryIdByGender(payload.gender);
    }
    if (payload.concentration !== undefined) perfume.concentration = payload.concentration;
    if (payload.gender !== undefined) perfume.gender = payload.gender;
    if (payload.origin !== undefined) perfume.origin = payload.origin;
    if (payload.description !== undefined) perfume.description = payload.description.trim();
    if (payload.isFeatured !== undefined) perfume.isFeatured = payload.isFeatured;
    if (payload.isActive !== undefined) perfume.isActive = payload.isActive;

    if (payload.scentNotes !== undefined) {
      perfume.scentNotes = {
        topNotes: payload.scentNotes.topNotes || [],
        heartNotes: payload.scentNotes.heartNotes || [],
        baseNotes: payload.scentNotes.baseNotes || [],
      };
      perfume.markModified('scentNotes');
    }

    if (payload.images !== undefined) {
      const cleanImages = payload.images.filter((url) => url.trim().length > 0);
      perfume.images = cleanImages;
      if (cleanImages.length > 0) {
        perfume.thumbnail = payload.thumbnail?.trim() || cleanImages[0];
      }
      perfume.markModified('images');
    } else if (payload.thumbnail !== undefined) {
      perfume.thumbnail = payload.thumbnail.trim();
    }

    if (payload.variants !== undefined) {
      const normalized = this.normalizeVariants(perfume.id, payload.variants);
      perfume.variants = normalized;
      const largest = normalized.reduce((max, v) => (v.volumeMl > max.volumeMl ? v : max), normalized[0]);
      if (largest) {
        perfume.originalVolumeMl = Math.max(10, largest.volumeMl);
        perfume.fullboxPrice = largest.price;
      }
      perfume.markModified('variants');
    }

    await perfume.save();
    return perfume;
  }

  /**
   * Admin xóa sản phẩm khỏi cơ sở dữ liệu (DELETE /api/v1/perfumes/:id)
   */
  async deletePerfume(id: string): Promise<{ id: string }> {
    const deleted = await PerfumeModel.findOneAndDelete({ id });
    if (!deleted) {
      throw new AppError(404, `Không tìm thấy dòng nước hoa với mã: ${id}`);
    }
    return { id: deleted.id };
  }
}

export const perfumeService = new PerfumeService();
