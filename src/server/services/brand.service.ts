/**
 * @file brand.service.ts
 * @description Service xử lý truy vấn danh mục nhà hương Niche từ MongoDB.
 */

import { BrandModel, IBrand } from '../models';
import { AppError } from '../middlewares/error.middleware';

export class BrandService {
  async getBrands(): Promise<IBrand[]> {
    const brands = await BrandModel.find({ isActive: true }).sort({ name: 1 }).lean();
    return brands as unknown as IBrand[];
  }

  async getBrandById(id: string): Promise<IBrand> {
    const brand = await BrandModel.findOne({ id }).lean();
    if (!brand) {
      throw new AppError(404, `Không tìm thấy thương hiệu với mã: ${id}`);
    }
    return brand as unknown as IBrand;
  }
}

export const brandService = new BrandService();
