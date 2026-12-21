/**
 * @file banner.service.ts
 * @description Business Logic cho quản trị và truy vấn Banner quảng cáo (ERD Bảng 4.2 `banner`).
 */

import { BannerModel, type IBanner, type BannerPosition } from '../models';
import { AppError } from '../middlewares/error.middleware';
import { normalizeImageForStorage } from '../utils/media.util';

export interface CreateBannerDto {
  title: string;
  image: string;
  linkUrl?: string;
  position: BannerPosition;
  sortOrder?: number;
  startDate?: Date | null;
  endDate?: Date | null;
  isActive?: boolean;
}

export interface UpdateBannerDto {
  title?: string;
  image?: string;
  linkUrl?: string;
  position?: BannerPosition;
  sortOrder?: number;
  startDate?: Date | null;
  endDate?: Date | null;
  isActive?: boolean;
}

export class BannerService {
  /**
   * Truy vấn các banner đang hiển thị trên Website theo đúng câu truy vấn ERD Bảng 4.2:
   * is_active = 1 AND (start_date IS NULL OR start_date <= NOW())
   * AND (end_date IS NULL OR end_date >= NOW()) ORDER BY sort_order ASC.
   */
  async getPublicBanners(position?: BannerPosition, now: Date = new Date()): Promise<IBanner[]> {
    const filter: Record<string, unknown> = {
      isActive: true,
      $and: [
        { $or: [{ startDate: null }, { startDate: { $exists: false } }, { startDate: { $lte: now } }] },
        { $or: [{ endDate: null }, { endDate: { $exists: false } }, { endDate: { $gte: now } }] },
      ],
    };

    if (position) {
      filter['position'] = position;
    }

    const banners = await BannerModel.find(filter)
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
    return banners as unknown as IBanner[];
  }

  /** Truy vấn toàn bộ banner cho trang quản trị Admin (kể cả đang tắt, sắp chạy, hết hạn) */
  async getAllBanners(position?: BannerPosition): Promise<IBanner[]> {
    const filter: Record<string, unknown> = {};
    if (position) {
      filter['position'] = position;
    }
    const banners = await BannerModel.find(filter)
      .sort({ position: 1, sortOrder: 1, createdAt: -1 })
      .lean();
    return banners as unknown as IBanner[];
  }

  async createBanner(data: CreateBannerDto): Promise<IBanner> {
    if (data.startDate && data.endDate && data.endDate.getTime() < data.startDate.getTime()) {
      throw new AppError(400, 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    }

    const id = `BNR-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const created = await BannerModel.create({
      id,
      title: data.title.trim(),
      image: normalizeImageForStorage(data.image, 'banners'),
      linkUrl: (data.linkUrl || '').trim(),
      position: data.position,
      sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
      startDate: data.startDate ?? null,
      endDate: data.endDate ?? null,
      isActive: data.isActive !== false,
    });

    return created;
  }

  async updateBanner(id: string, payload: UpdateBannerDto): Promise<IBanner> {
    const existing = await BannerModel.findOne({ id });
    if (!existing) {
      throw new AppError(404, `Không tìm thấy banner với mã: ${id}`);
    }

    const nextStart = payload.startDate !== undefined ? payload.startDate : existing.startDate;
    const nextEnd = payload.endDate !== undefined ? payload.endDate : existing.endDate;
    if (nextStart && nextEnd && nextEnd.getTime() < nextStart.getTime()) {
      throw new AppError(400, 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    }

    if (payload.title !== undefined) existing.title = payload.title.trim();
    if (payload.image !== undefined) existing.image = normalizeImageForStorage(payload.image, 'banners');
    if (payload.linkUrl !== undefined) existing.linkUrl = payload.linkUrl.trim();
    if (payload.position !== undefined) existing.position = payload.position;
    if (payload.sortOrder !== undefined) existing.sortOrder = payload.sortOrder;
    if (payload.startDate !== undefined) existing.startDate = payload.startDate;
    if (payload.endDate !== undefined) existing.endDate = payload.endDate;
    if (payload.isActive !== undefined) existing.isActive = payload.isActive;

    await existing.save({ validateModifiedOnly: true });
    return existing;
  }

  /**
   * Xóa mềm theo chuẩn ERD Bảng 4.2: đặt `is_active = false` để giữ lại lịch sử chiến dịch.
   */
  async softDeleteBanner(id: string): Promise<IBanner> {
    const updated = await BannerModel.findOneAndUpdate(
      { id },
      { isActive: false },
      { returnDocument: 'after' }
    ).lean();

    if (!updated) {
      throw new AppError(404, `Không tìm thấy banner với mã: ${id}`);
    }

    return updated as unknown as IBanner;
  }
}

export const bannerService = new BannerService();
