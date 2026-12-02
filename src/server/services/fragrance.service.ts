/**
 * @file fragrance.service.ts
 * @description Service quản lý CRUD danh mục nốt hương (ERD Bảng 2.6: fragrance) từ MongoDB.
 */

import { FragranceModel, IFragrance, FragranceLayer, PerfumeModel } from '../models';
import { AppError } from '../middlewares/error.middleware';
import {
  fragranceGroupService,
  inferFragranceGroupIdForNote,
} from './fragrance-group.service';

function slugifyId(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

export class FragranceService {
  /**
   * Lấy danh sách nốt hương chuẩn từ MongoDB.
   * Nếu collection 'fragrances' chưa có bản ghi nào, tự động trích xuất & nạp từ 'perfumes.scentNotes'.
   */
  async getFragrances(includeInactive = false): Promise<IFragrance[]> {
    await fragranceGroupService.ensureSeeded();
    const existingCount = await FragranceModel.countDocuments();
    if (existingCount === 0) {
      await this.seedFromPerfumes();
    }

    const query = includeInactive ? {} : { isActive: true };
    const items = (await FragranceModel.find(query).sort({ name: 1 }).lean()) as unknown as IFragrance[];

    // Tự động chuẩn hóa và backfill fragranceGroupId cho các bản ghi nốt hương cũ trong MongoDB (ERD 2.6)
    const missingOps: Array<{
      updateOne: { filter: { id: string }; update: { $set: { fragranceGroupId: string } } };
    }> = [];
    const normalized = items.map((item) => {
      const resolvedGroupId = item.fragranceGroupId || inferFragranceGroupIdForNote(item.name);
      if (!item.fragranceGroupId && item.id) {
        missingOps.push({
          updateOne: {
            filter: { id: item.id },
            update: { $set: { fragranceGroupId: resolvedGroupId } },
          },
        });
      }
      return {
        ...item,
        fragranceGroupId: resolvedGroupId,
      };
    });

    if (missingOps.length > 0 && typeof FragranceModel.bulkWrite === 'function') {
      try {
        await FragranceModel.bulkWrite(missingOps, { ordered: false });
      } catch {
        // Không làm gián đoạn luồng đọc nếu backfill gặp xung đột tạm thời
      }
    }

    return normalized as unknown as IFragrance[];
  }

  private async seedFromPerfumes(): Promise<void> {
    const perfumes = await PerfumeModel.find({}, { scentNotes: 1 }).lean();
    const seen = new Map<string, { name: string; defaultLayer: FragranceLayer }>();

    const collect = (list: string[] | undefined, layer: FragranceLayer) => {
      for (const raw of list || []) {
        const clean = raw.trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
          seen.set(key, { name: clean, defaultLayer: layer });
        }
      }
    };

    for (const p of perfumes) {
      collect(p.scentNotes?.topNotes, 'TOP');
      collect(p.scentNotes?.heartNotes, 'HEART');
      collect(p.scentNotes?.baseNotes, 'BASE');
    }

    if (seen.size === 0) return;

    const docs = Array.from(seen.values()).map((entry, idx) => ({
      id: `FRG-${slugifyId(entry.name) || 'NOTE'}-${String(idx + 1).padStart(2, '0')}`,
      name: entry.name,
      defaultLayer: entry.defaultLayer,
      fragranceGroupId: inferFragranceGroupIdForNote(entry.name),
      isActive: true,
    }));

    try {
      await FragranceModel.insertMany(docs, { ordered: false });
    } catch {
      // Bỏ qua lỗi trùng lặp nếu có request đồng thời
    }
  }

  async createFragrance(data: {
    name?: string;
    defaultLayer?: FragranceLayer;
    fragranceGroupId?: string;
    isActive?: boolean;
  }): Promise<IFragrance> {
    const name = (data.name || '').trim();
    if (!name) {
      throw new AppError(400, 'Tên nốt hương là bắt buộc');
    }

    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const duplicate = await FragranceModel.findOne({ name: new RegExp(`^${escaped}$`, 'i') });
    if (duplicate) {
      throw new AppError(409, `Nốt hương '${name}' đã tồn tại trong thư viện`);
    }

    const id = `FRG-${slugifyId(name) || 'NOTE'}-${Date.now().toString(36).slice(-3).toUpperCase()}`;
    const layer: FragranceLayer =
      data.defaultLayer === 'TOP' || data.defaultLayer === 'BASE' ? data.defaultLayer : 'HEART';
    const fragranceGroupId =
      (data.fragranceGroupId || '').trim() || inferFragranceGroupIdForNote(name);

    const created = await FragranceModel.create({
      id,
      name,
      defaultLayer: layer,
      fragranceGroupId,
      isActive: data.isActive !== false,
    });

    return created;
  }

  async updateFragrance(
    id: string,
    data: { name?: string; defaultLayer?: FragranceLayer; fragranceGroupId?: string; isActive?: boolean }
  ): Promise<IFragrance> {
    const fragrance = await FragranceModel.findOne({ id });
    if (!fragrance) {
      throw new AppError(404, `Không tìm thấy nốt hương với mã: ${id}`);
    }

    if (data.name !== undefined) {
      const nextName = data.name.trim();
      if (!nextName) {
        throw new AppError(400, 'Tên nốt hương không được để trống');
      }
      if (nextName.toLowerCase() !== fragrance.name.toLowerCase()) {
        const escaped = nextName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const dup = await FragranceModel.findOne({
          id: { $ne: id },
          name: new RegExp(`^${escaped}$`, 'i'),
        });
        if (dup) {
          throw new AppError(409, `Nốt hương '${nextName}' đã tồn tại trong thư viện`);
        }
      }
      fragrance.name = nextName;
    }

    if (data.defaultLayer !== undefined) {
      fragrance.defaultLayer = data.defaultLayer;
    }

    if (data.fragranceGroupId !== undefined && data.fragranceGroupId.trim()) {
      fragrance.fragranceGroupId = data.fragranceGroupId.trim();
    }

    if (data.isActive !== undefined) {
      fragrance.isActive = data.isActive;
    }

    await fragrance.save();
    return fragrance;
  }
}

export const fragranceService = new FragranceService();
