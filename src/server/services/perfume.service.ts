/**
 * @file perfume.service.ts
 * @description Service xử lý truy vấn danh mục nước hoa cao cấp từ MongoDB.
 */

import { PerfumeModel, IPerfume, PerfumeConcentration, PerfumeGender } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface PerfumeFilterOptions {
  search?: string;
  brand?: string;
  concentration?: string;
  gender?: string;
  minPrice?: number;
  maxPrice?: number;
  isFeatured?: boolean;
  sortBy?: 'price-asc' | 'price-desc' | 'rating' | 'name' | 'newest';
  page?: number;
  limit?: number;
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
      sortBy = 'newest',
      page = 1,
      limit = 50,
    } = options;

    const query: PerfumeMongoQuery = { isActive: true };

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
}

export const perfumeService = new PerfumeService();
