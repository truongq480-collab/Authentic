/**
 * @file favorite.controller.ts
 * @description Controller điều phối API sản phẩm yêu thích (Bảng 1.3 ERD: favorites).
 */

import { Response, NextFunction } from 'express';
import { favoriteService } from '../services/favorite.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';

export class FavoriteController {
  private getUserId(req: AuthenticatedRequest): string {
    const userId =
      req.user?.id ||
      (req.headers['x-user-id'] as string) ||
      (req.query['userId'] as string) ||
      req.body?.userId;

    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập tài khoản để quản lý danh sách yêu thích.');
    }
    return userId;
  }

  /**
   * Lấy danh sách sản phẩm yêu thích của người dùng
   * GET /api/v1/favorites
   */
  async getFavorites(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const items = await favoriteService.getFavoritesByUserId(userId);
      res.status(200).json({
        success: true,
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Thêm sản phẩm vào danh sách yêu thích
   * POST /api/v1/favorites
   */
  async addFavorite(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const item = await favoriteService.addFavorite(userId, req.body);
      res.status(201).json({
        success: true,
        data: item,
        message: 'Đã thêm vào danh sách yêu thích',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xóa sản phẩm khỏi danh sách yêu thích
   * DELETE /api/v1/favorites/:productId
   */
  async removeFavorite(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const productId = req.params['productId'] as string;
      const success = await favoriteService.removeFavorite(userId, productId);
      res.status(200).json({
        success,
        message: success ? 'Đã xóa khỏi danh sách yêu thích' : 'Sản phẩm không có trong danh sách',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đảo trạng thái yêu thích (Toggle 1-chạm)
   * POST /api/v1/favorites/toggle
   */
  async toggleFavorite(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const result = await favoriteService.toggleFavorite(userId, req.body);
      res.status(200).json({
        success: true,
        data: result,
        message: result.isFavorited ? 'Đã thêm vào yêu thích' : 'Đã xóa khỏi yêu thích',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đồng bộ danh sách yêu thích từ khách vãng lai khi đăng nhập
   * POST /api/v1/favorites/sync
   */
  async syncFavorites(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const { items } = req.body;
      const synced = await favoriteService.syncFavorites(userId, items || []);
      res.status(200).json({
        success: true,
        data: synced,
        message: 'Đã đồng bộ danh sách yêu thích thành công',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const favoriteController = new FavoriteController();

