/**
 * @file category.service.ts
 * @description Service xử lý CRUD danh mục sản phẩm thương mại (ERD Bảng 2.2: categories) từ MongoDB.
 */

import { CategoryModel, ICategory } from '../models';
import { AppError } from '../middlewares/error.middleware';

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

export class CategoryService {
  async getCategories(includeInactive = false): Promise<ICategory[]> {
    const query = includeInactive ? {} : { isActive: true };
    const categories = await CategoryModel.find(query).sort({ name: 1 }).lean();
    return categories as unknown as ICategory[];
  }

  async getCategoryById(idOrSlug: string): Promise<ICategory> {
    const category = await CategoryModel.findOne({
      $or: [{ id: idOrSlug }, { slug: idOrSlug }],
    }).lean();
    if (!category) {
      throw new AppError(404, `Không tìm thấy danh mục với mã hoặc slug: ${idOrSlug}`);
    }
    return category as unknown as ICategory;
  }

  async createCategory(data: Partial<ICategory>): Promise<ICategory> {
    const name = (data.name || '').trim();
    if (!name) {
      throw new AppError(400, 'Tên danh mục là bắt buộc');
    }
    const slug = (data.slug || '').trim() || slugifyVietnamese(name) || `cat-${Date.now()}`;
    const id = data.id || `CAT-${slug.toUpperCase()}`;

    const existing = await CategoryModel.findOne({ $or: [{ id }, { slug }] });
    if (existing) {
      throw new AppError(409, `Danh mục với mã hoặc slug '${slug}' đã tồn tại`);
    }

    const created = await CategoryModel.create({
      id,
      name,
      slug,
      description: (data.description || '').trim(),
      isActive: data.isActive !== false,
    });

    return created;
  }

  async updateCategory(id: string, data: Partial<ICategory>): Promise<ICategory> {
    const category = await CategoryModel.findOne({ id });
    if (!category) {
      throw new AppError(404, `Không tìm thấy danh mục với mã: ${id}`);
    }

    if (data.name !== undefined && data.name.trim()) category.name = data.name.trim();
    if (data.slug !== undefined && data.slug.trim()) category.slug = slugifyVietnamese(data.slug.trim());
    if (data.description !== undefined) category.description = data.description.trim();
    if (data.isActive !== undefined) category.isActive = data.isActive;

    await category.save();
    return category;
  }
}

export const categoryService = new CategoryService();
