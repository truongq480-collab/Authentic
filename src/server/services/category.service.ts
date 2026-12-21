/**
 * @file category.service.ts
 * @description Service xử lý CRUD danh mục sản phẩm theo giới tính (ERD Bảng 2.2: categories) từ MongoDB.
 */

import { CategoryModel, ICategory } from '../models';
import { AppError } from '../middlewares/error.middleware';
import { normalizeImageForStorage } from '../utils/media.util';

export interface SeedCategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  isActive: boolean;
}

/** 3 Danh mục giới tính chuẩn ERD Bảng 2.2 (categories) */
export const DEFAULT_GENDER_CATEGORIES: SeedCategoryItem[] = [
  {
    id: 'CAT-MEN',
    name: 'Nước Hoa Nam',
    slug: 'nuoc-hoa-nam',
    description: 'Tuyển chọn nước hoa nam chính hãng và bản chiết chuẩn phòng lab',
    isActive: true,
  },
  {
    id: 'CAT-WOMEN',
    name: 'Nước Hoa Nữ',
    slug: 'nuoc-hoa-nu',
    description: 'Tuyển chọn nước hoa nữ chính hãng và bản chiết tinh tế',
    isActive: true,
  },
  {
    id: 'CAT-UNISEX',
    name: 'Nước Hoa Unisex',
    slug: 'nuoc-hoa-unisex',
    description: 'Những mùi hương phi giới tính phóng khoáng, đậm cá tính riêng',
    isActive: true,
  },
];

/** Ánh xạ giá trị giới tính sản phẩm sang mã danh mục chuẩn (CAT-MEN / CAT-WOMEN / CAT-UNISEX) */
export function resolveCategoryIdByGender(gender?: string): string {
  const normalized = (gender || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
  if (normalized === 'men' || normalized === 'male' || normalized === 'nam') {
    return 'CAT-MEN';
  }
  if (normalized === 'women' || normalized === 'female' || normalized === 'nu') {
    return 'CAT-WOMEN';
  }
  return 'CAT-UNISEX';
}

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
  async ensureSeeded(): Promise<void> {
    if (typeof CategoryModel.countDocuments !== 'function') return;
    const count = await CategoryModel.countDocuments();
    if (count > 0) return;
    try {
      await CategoryModel.insertMany(DEFAULT_GENDER_CATEGORIES, { ordered: false });
    } catch {
      // Bỏ qua lỗi trùng khóa khi nhiều request đồng thời khởi tạo seed
    }
  }

  async getCategories(includeInactive = false): Promise<ICategory[]> {
    await this.ensureSeeded();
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
      image: normalizeImageForStorage(data.image || '', 'categories'),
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
    if (data.image !== undefined) category.image = normalizeImageForStorage(data.image, 'categories');
    if (data.isActive !== undefined) category.isActive = data.isActive;

    await category.save();
    return category;
  }
}

export const categoryService = new CategoryService();
