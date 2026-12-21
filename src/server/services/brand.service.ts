/**
 * @file brand.service.ts
 * @description Service xử lý CRUD danh mục nhà hương Niche (ERD Bảng 2.1: brands) từ MongoDB.
 */

import { BrandModel, IBrand } from '../models';
import { AppError } from '../middlewares/error.middleware';
import { normalizeImageForStorage } from '../utils/media.util';

function slugifyVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export class BrandService {
  async getBrands(includeInactive = false): Promise<IBrand[]> {
    const query = includeInactive ? {} : { isActive: true };
    const brands = await BrandModel.find(query).sort({ name: 1 }).lean();
    return brands as unknown as IBrand[];
  }

  async getBrandById(id: string): Promise<IBrand> {
    const brand = await BrandModel.findOne({ id }).lean();
    if (!brand) {
      throw new AppError(404, `Không tìm thấy thương hiệu với mã: ${id}`);
    }
    return brand as unknown as IBrand;
  }

  async createBrand(data: Partial<IBrand>): Promise<IBrand> {
    const name = (data.name || '').trim();
    if (!name) {
      throw new AppError(400, 'Tên thương hiệu là bắt buộc');
    }

    const existing = await BrandModel.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    if (existing) {
      throw new AppError(409, `Thương hiệu '${name}' đã tồn tại trong hệ thống`);
    }

    const slug = slugifyVietnamese(name) || `brand-${Date.now()}`;
    const id = data.id || `BR-${slug.toUpperCase().slice(0, 16)}-${Date.now().toString(36).slice(-3).toUpperCase()}`;

    const created = await BrandModel.create({
      id,
      name,
      country: (data.country || 'Pháp').trim(),
      foundedYear: data.foundedYear,
      description: (data.description || `Nhà hương Niche ${name}`).trim(),
      logo: normalizeImageForStorage(data.logo || '', 'brands') || 'assets/images/default-brand.png',
      banner: data.banner ? normalizeImageForStorage(data.banner, 'brands') : undefined,
      story: data.story,
      isActive: data.isActive !== false,
    });

    return created;
  }

  async updateBrand(id: string, data: Partial<IBrand>): Promise<IBrand> {
    const brand = await BrandModel.findOne({ id });
    if (!brand) {
      throw new AppError(404, `Không tìm thấy thương hiệu với mã: ${id}`);
    }

    if (data.name !== undefined && data.name.trim()) brand.name = data.name.trim();
    if (data.country !== undefined) brand.country = data.country.trim() || 'Quốc tế';
    if (data.foundedYear !== undefined) brand.foundedYear = data.foundedYear;
    if (data.description !== undefined) brand.description = data.description.trim();
    if (data.logo !== undefined) brand.logo = normalizeImageForStorage(data.logo, 'brands');
    if (data.banner !== undefined) brand.banner = normalizeImageForStorage(data.banner, 'brands');
    if (data.isActive !== undefined) brand.isActive = data.isActive;

    await brand.save();
    return brand;
  }

  /** Xóa mềm thương hiệu (Soft Delete: is_active = false) để bảo toàn FK product.brand_id (ERD §6). */
  async deleteBrand(id: string): Promise<{ id: string }> {
    const updated = await BrandModel.findOneAndUpdate(
      { id },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );
    if (!updated) {
      throw new AppError(404, `Không tìm thấy thương hiệu với mã: ${id}`);
    }
    return { id: updated.id };
  }
}

export const brandService = new BrandService();
