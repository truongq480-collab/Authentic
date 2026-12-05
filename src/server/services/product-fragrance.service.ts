/**
 * @file product-fragrance.service.ts
 * @description Service quản lý bảng nối nhiều-nhiều `product_fragrance` (ERD 18 bảng — Bảng 2.7).
 * Hỗ trợ gán nhóm hương theo từng tầng TOP/HEART/BASE và truy vấn lọc sản phẩm theo `fragrance_id`.
 */

import { ProductFragranceModel, IProductFragrance, ScentLayer } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface ProductFragranceInput {
  fragranceId: string;
  scentLayer: ScentLayer;
}

const VALID_LAYERS = new Set<ScentLayer>(['TOP', 'HEART', 'BASE']);

export class ProductFragranceService {
  /**
   * Lấy toàn bộ liên kết nhóm hương theo tầng của một sản phẩm
   */
  async getByProductId(productId: string): Promise<IProductFragrance[]> {
    if (!productId) return [];
    const rows = await ProductFragranceModel.find({ productId }).lean();
    return rows as unknown as IProductFragrance[];
  }

  /**
   * Trả về danh sách `productId` duy nhất thuộc một hoặc nhiều nhóm hương `fragrance_id`
   * (tùy chọn giới hạn theo `scent_layer` TOP | HEART | BASE theo chuẩn truy vấn ERD §2.6).
   */
  async getProductIdsByFragrances(
    fragranceIds: string[],
    scentLayer?: ScentLayer
  ): Promise<string[]> {
    const cleanIds = fragranceIds.map((id) => id.trim()).filter(Boolean);
    if (cleanIds.length === 0) return [];

    const query: Record<string, unknown> = {
      fragranceId: cleanIds.length === 1 ? cleanIds[0] : { $in: cleanIds },
    };
    if (scentLayer && VALID_LAYERS.has(scentLayer)) {
      query['scentLayer'] = scentLayer;
    }

    const ids = await ProductFragranceModel.distinct('productId', query);
    return ids as string[];
  }

  /**
   * Thay thế danh sách nhóm hương của sản phẩm, tự động khử trùng theo UQ(product_id, fragrance_id, scent_layer).
   */
  async replaceProductFragrances(
    productId: string,
    links: ProductFragranceInput[]
  ): Promise<IProductFragrance[]> {
    if (!productId || !productId.trim()) {
      throw new AppError(400, 'Mã sản phẩm (productId) không được để trống.');
    }

    const deduped = new Map<string, ProductFragranceInput>();
    for (const item of links || []) {
      const fragranceId = (item.fragranceId || '').trim();
      const scentLayer = (item.scentLayer || '').toUpperCase() as ScentLayer;
      if (!fragranceId) continue;
      if (!VALID_LAYERS.has(scentLayer)) {
        throw new AppError(400, `Tầng hương không hợp lệ: "${item.scentLayer}". Chỉ chấp nhận TOP, HEART hoặc BASE.`);
      }
      deduped.set(`${fragranceId}::${scentLayer}`, { fragranceId, scentLayer });
    }

    await ProductFragranceModel.deleteMany({ productId });

    const docs = Array.from(deduped.values()).map((entry, idx) => ({
      id: `PF-${productId}-${entry.fragranceId}-${entry.scentLayer}-${idx + 1}`,
      productId,
      fragranceId: entry.fragranceId,
      scentLayer: entry.scentLayer,
    }));

    if (docs.length === 0) {
      return [];
    }

    const inserted = await ProductFragranceModel.insertMany(docs);
    return inserted as unknown as IProductFragrance[];
  }
}

export const productFragranceService = new ProductFragranceService();
