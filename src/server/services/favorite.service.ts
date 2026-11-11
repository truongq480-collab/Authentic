/**
 * @file favorite.service.ts
 * @description Service xử lý nghiệp vụ sản phẩm yêu thích (Bảng 1.3 ERD: favorites).
 * Đảm bảo tính toàn vẹn: UQ(user_id, product_id) để một người không thêm trùng một sản phẩm.
 */

import { FavoriteItemModel, IFavoriteItem } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface AddFavoriteDto {
  productId: string;
  perfumeId?: string;
  name: string;
  brand: string;
  notes?: string;
  tag?: string;
  decantPrice?: number;
  image?: string;
}

export class FavoriteService {
  /**
   * Lấy danh sách sản phẩm yêu thích của người dùng
   */
  async getFavoritesByUserId(userId: string): Promise<IFavoriteItem[]> {
    if (!userId) {
      throw new AppError(400, 'Mã người dùng (userId) là bắt buộc');
    }
    const favorites = await FavoriteItemModel.find({ userId })
      .sort({ createdAt: -1 })
      .lean();
    return favorites as unknown as IFavoriteItem[];
  }

  /**
   * Thêm sản phẩm vào danh sách yêu thích
   */
  async addFavorite(userId: string, dto: AddFavoriteDto): Promise<IFavoriteItem> {
    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập để lưu sản phẩm yêu thích trên máy chủ');
    }

    const productId = dto.productId;
    const perfumeId = dto.perfumeId || dto.productId;

    const existing = await FavoriteItemModel.findOne({ userId, productId });
    if (existing) {
      return existing;
    }

    const id = `fav-${userId}-${productId}`;
    const newFavorite = await FavoriteItemModel.create({
      id,
      userId,
      productId,
      perfumeId,
      name: dto.name,
      brand: dto.brand,
      notes: dto.notes || '',
      tag: dto.tag || '',
      decantPrice: dto.decantPrice || 0,
      image: dto.image || '',
    });

    return newFavorite;
  }

  /**
   * Xóa sản phẩm khỏi danh sách yêu thích
   */
  async removeFavorite(userId: string, productIdOrId: string): Promise<boolean> {
    const result = await FavoriteItemModel.deleteOne({
      userId,
      $or: [{ productId: productIdOrId }, { id: productIdOrId }, { perfumeId: productIdOrId }],
    });
    return (result.deletedCount ?? 0) > 0;
  }

  /**
   * Đảo trạng thái yêu thích (Toggle)
   */
  async toggleFavorite(
    userId: string,
    dto: AddFavoriteDto
  ): Promise<{ isFavorited: boolean; item?: IFavoriteItem }> {
    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập để lưu sản phẩm yêu thích trên máy chủ');
    }

    const productId = dto.productId;
    const existing = await FavoriteItemModel.findOne({
      userId,
      $or: [{ productId }, { perfumeId: dto.perfumeId || productId }],
    });

    if (existing) {
      await FavoriteItemModel.deleteOne({ id: existing.id });
      return { isFavorited: false };
    }

    const id = `fav-${userId}-${productId}`;
    const newFavorite = await FavoriteItemModel.create({
      id,
      userId,
      productId,
      perfumeId: dto.perfumeId || productId,
      name: dto.name,
      brand: dto.brand,
      notes: dto.notes || '',
      tag: dto.tag || '',
      decantPrice: dto.decantPrice || 0,
      image: dto.image || '',
    });

    return { isFavorited: true, item: newFavorite };
  }

  /**
   * Đồng bộ danh sách yêu thích từ khách vãng lai khi vừa đăng nhập
   */
  async syncFavorites(userId: string, items: AddFavoriteDto[]): Promise<IFavoriteItem[]> {
    if (!items || items.length === 0) {
      return this.getFavoritesByUserId(userId);
    }

    for (const item of items) {
      await this.addFavorite(userId, item);
    }

    return this.getFavoritesByUserId(userId);
  }
}

export const favoriteService = new FavoriteService();
