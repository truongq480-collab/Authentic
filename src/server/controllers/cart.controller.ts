/**
 * @file cart.controller.ts
 * @description Controller điều phối API giỏ hàng trên máy chủ (Bảng 1.4 ERD).
 */

import { Response, NextFunction } from 'express';
import { cartService } from '../services/cart.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';

export class CartController {
  private getUserId(req: AuthenticatedRequest): string {
    const userId =
      req.user?.id ||
      (req.headers['x-user-id'] as string) ||
      (req.query['userId'] as string) ||
      req.body?.userId;

    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập tài khoản để quản lý giỏ hàng trên máy chủ.');
    }
    return userId;
  }

  /**
   * Lấy giỏ hàng của người dùng hiện tại
   * GET /api/v1/cart
   */
  async getCart(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const items = await cartService.getCartByUserId(userId);
      res.status(200).json({
        success: true,
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Thêm sản phẩm vào giỏ hàng
   * POST /api/v1/cart
   */
  async addToCart(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const item = await cartService.addToCart(userId, req.body);
      res.status(201).json({
        success: true,
        data: item,
        message: 'Đã thêm sản phẩm vào giỏ hàng máy chủ thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật số lượng sản phẩm trong giỏ
   * PUT /api/v1/cart/:id
   */
  async updateQuantity(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const cartItemId = req.params['id'] as string;
      const { quantity } = req.body;
      const updated = await cartService.updateQuantity(userId, cartItemId, Number(quantity));
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Đã cập nhật số lượng thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xóa một sản phẩm khỏi giỏ hàng
   * DELETE /api/v1/cart/:id
   */
  async removeItem(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const cartItemId = req.params['id'] as string;
      const success = await cartService.removeFromCart(userId, cartItemId);
      res.status(200).json({
        success,
        message: success ? 'Đã xóa sản phẩm khỏi giỏ hàng' : 'Sản phẩm không tồn tại',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Làm rỗng toàn bộ giỏ hàng
   * DELETE /api/v1/cart
   */
  async clearCart(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const deletedCount = await cartService.clearCart(userId);
      res.status(200).json({
        success: true,
        deletedCount,
        message: 'Đã làm rỗng giỏ hàng thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đồng bộ giỏ hàng từ khách vãng lai sau khi đăng nhập
   * POST /api/v1/cart/sync
   */
  async syncCart(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const { items } = req.body;
      const merged = await cartService.syncCart(userId, items || []);
      res.status(200).json({
        success: true,
        data: merged,
        message: 'Đã đồng bộ giỏ hàng thành công',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const cartController = new CartController();

