/**
 * @file category.service.ts
 * @description Service xử lý truy vấn danh mục định dạng sản phẩm thương mại từ MongoDB.
 */

import { CategoryModel, ICategory } from '../models';
import { AppError } from '../middlewares/error.middleware';

export class CategoryService {
  async getCategories(): Promise<ICategory[]> {
    const categories = await CategoryModel.find({ isActive: true }).sort({ name: 1 }).lean();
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
    if (!data.name) {
      throw new AppError(400, 'Tên danh mục là bắt buộc');
    }
    const slug =
      data.slug ||
      data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const id = data.id || `CAT-${slug.toUpperCase()}`;

    const existing = await CategoryModel.findOne({ $or: [{ id }, { slug }] });
    if (existing) {
      throw new AppError(409, `Danh mục với mã hoặc slug '${slug}' đã tồn tại`);
    }

    const created = await CategoryModel.create({
      id,
      name: data.name,
      slug,
      description: data.description || '',
      isActive: data.isActive !== false,
    });

    return created;
  }
}

export const categoryService = new CategoryService();
