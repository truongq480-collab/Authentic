/**
 * @file fragrance-group.service.ts
 * @description Service quản lý CRUD danh mục Nhóm hương tổng quát (ERD Bảng 2.7: fragrance_group).
 */

import { FragranceGroupModel, IFragranceGroup } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface SeedFragranceGroup {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

/**
 * 8 Nhóm hương chuẩn Haute Parfumerie (slug khớp bộ lọc URL ?group=woody)
 */
export const DEFAULT_FRAGRANCE_GROUPS: SeedFragranceGroup[] = [
  { id: 'GRP-WOODY', name: 'Gỗ quý', slug: 'woody', isActive: true },
  { id: 'GRP-FLORAL', name: 'Hoa cỏ', slug: 'floral', isActive: true },
  { id: 'GRP-CITRUS', name: 'Cam chanh', slug: 'citrus', isActive: true },
  { id: 'GRP-ORIENTAL', name: 'Phương Đông', slug: 'oriental', isActive: true },
  { id: 'GRP-LEATHER', name: 'Da thuộc & Gia vị', slug: 'leather', isActive: true },
  { id: 'GRP-GOURMAND', name: 'Ngọt ngào & Vani', slug: 'gourmand', isActive: true },
  { id: 'GRP-AROMATIC', name: 'Thảo mộc', slug: 'aromatic', isActive: true },
  { id: 'GRP-AQUATIC', name: 'Hương biển', slug: 'aquatic', isActive: true },
];

export function slugifyGroup(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

/**
 * Suy luận nhóm hương phù hợp nhất cho một tên nốt hương khi tự động nạp dữ liệu.
 */
export function inferFragranceGroupIdForNote(noteName: string): string {
  const n = (noteName || '').toLowerCase();
  if (/cam|chanh|bergamot|bưởi|quýt|yuzu|dứa|pineapple|táo|lê|nho|quả/.test(n)) return 'GRP-CITRUS';
  if (/hoa|rose|nhài|jasmine|iris|diên vĩ|violet|oải hương|lavender|huệ|mẫu đơn|nghệ tây|saffron/.test(n)) return 'GRP-FLORAL';
  if (/vani|vanilla|mật ong|honey|cognac|rượu|đậu tonka|tonka|hạnh nhân|quế|cinnamon|praline|sô cô la|caramel|đường/.test(n)) return 'GRP-GOURMAND';
  if (/hổ phách|amber|long diên hương|ambergris|nhựa thơm|xạ hương|musk|trầm|oud|hương trầm|incense/.test(n)) return 'GRP-ORIENTAL';
  if (/da thuộc|leather|tiêu|pepper|bạch đậu khấu|cardamom|thuốc lá|tobacco|gừng|gia vị|khói/.test(n)) return 'GRP-LEATHER';
  if (/biển|muối|nước|aquatic|marine|ozonic|khoáng/.test(n)) return 'GRP-AQUATIC';
  if (/trà|bách xù|cỏ|rêu|oakmoss|hoắc hương|patchouli|bạc hà|xô thơm|thảo mộc|lá|giấy cói|papyrus/.test(n)) return 'GRP-AROMATIC';
  return 'GRP-WOODY';
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class FragranceGroupService {
  async ensureSeeded(): Promise<void> {
    const existingCount = await FragranceGroupModel.countDocuments();
    if (existingCount > 0) return;

    try {
      await FragranceGroupModel.insertMany(DEFAULT_FRAGRANCE_GROUPS, { ordered: false });
    } catch {
      // Bỏ qua nếu có request seed đồng thời
    }
  }

  async getFragranceGroups(includeInactive = false): Promise<IFragranceGroup[]> {
    await this.ensureSeeded();
    const query = includeInactive ? {} : { isActive: true };
    const items = await FragranceGroupModel.find(query).sort({ name: 1 }).lean();
    return items as unknown as IFragranceGroup[];
  }

  async createFragranceGroup(data: {
    id?: string;
    name?: string;
    slug?: string;
    isActive?: boolean;
  }): Promise<IFragranceGroup> {
    const name = (data.name || '').trim();
    if (!name) {
      throw new AppError(400, 'Tên nhóm hương là bắt buộc');
    }

    const slug = slugifyGroup(data.slug?.trim() || name);
    if (!slug) {
      throw new AppError(400, 'Slug nhóm hương không hợp lệ');
    }

    const duplicate = await FragranceGroupModel.findOne({
      $or: [
        { name: new RegExp(`^${escapeRegex(name)}$`, 'i') },
        { slug },
      ],
    });
    if (duplicate) {
      throw new AppError(409, `Nhóm hương '${name}' hoặc slug '${slug}' đã tồn tại`);
    }

    const id =
      data.id?.trim() ||
      `GRP-${slug.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 20)}-${Date.now().toString(36).slice(-3).toUpperCase()}`;

    return FragranceGroupModel.create({
      id,
      name,
      slug,
      isActive: data.isActive !== false,
    });
  }

  async updateFragranceGroup(
    id: string,
    data: { name?: string; slug?: string; isActive?: boolean }
  ): Promise<IFragranceGroup> {
    const group = await FragranceGroupModel.findOne({ id });
    if (!group) {
      throw new AppError(404, `Không tìm thấy nhóm hương với mã: ${id}`);
    }

    if (data.name !== undefined) {
      const nextName = data.name.trim();
      if (!nextName) {
        throw new AppError(400, 'Tên nhóm hương không được để trống');
      }
      if (nextName.toLowerCase() !== group.name.toLowerCase()) {
        const dup = await FragranceGroupModel.findOne({
          name: new RegExp(`^${escapeRegex(nextName)}$`, 'i'),
          id: { $ne: id },
        });
        if (dup) {
          throw new AppError(409, `Nhóm hương '${nextName}' đã tồn tại`);
        }
        group.name = nextName;
      }
    }

    if (data.slug !== undefined) {
      const nextSlug = slugifyGroup(data.slug);
      if (!nextSlug) {
        throw new AppError(400, 'Slug nhóm hương không hợp lệ');
      }
      if (nextSlug !== group.slug) {
        const dupSlug = await FragranceGroupModel.findOne({
          slug: nextSlug,
          id: { $ne: id },
        });
        if (dupSlug) {
          throw new AppError(409, `Slug '${nextSlug}' đã được sử dụng`);
        }
        group.slug = nextSlug;
      }
    }

    if (data.isActive !== undefined) {
      group.isActive = Boolean(data.isActive);
    }

    await group.save();
    return group;
  }

  async deleteFragranceGroup(id: string): Promise<IFragranceGroup> {
    const group = await FragranceGroupModel.findOne({ id });
    if (!group) {
      throw new AppError(404, `Không tìm thấy nhóm hương với mã: ${id}`);
    }
    group.isActive = false;
    await group.save();
    return group;
  }
}

export const fragranceGroupService = new FragranceGroupService();
