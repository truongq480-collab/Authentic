/**
 * @file shipping-address.controller.ts
 * @description Controller điều phối API Sổ địa chỉ nhận hàng của người dùng (Bảng 1.2 ERD).
 */

import { Response, NextFunction } from 'express';
import { shippingAddressService } from '../services/shipping-address.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';

export class ShippingAddressController {
  private getUserId(req: AuthenticatedRequest): string {
    const userId =
      req.user?.id ||
      (req.headers['x-user-id'] as string) ||
      (req.query['userId'] as string) ||
      req.body?.userId;

    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập tài khoản để quản lý sổ địa chỉ nhận hàng.');
    }
    return userId;
  }

  /**
   * Lấy danh sách địa chỉ nhận hàng của người dùng
   * GET /api/v1/shipping-addresses
   */
  async getAddresses(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const addresses = await shippingAddressService.getAddressesByUserId(userId);
      res.status(200).json({
        success: true,
        data: addresses,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Tạo địa chỉ nhận hàng mới
   * POST /api/v1/shipping-addresses
   */
  async createAddress(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const address = await shippingAddressService.createAddress(userId, req.body);
      res.status(201).json({
        success: true,
        data: address,
        message: 'Đã thêm địa chỉ nhận hàng thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật địa chỉ nhận hàng
   * PUT /api/v1/shipping-addresses/:id
   */
  async updateAddress(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const id = req.params['id'] as string;
      const updated = await shippingAddressService.updateAddress(userId, id, req.body);
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Đã cập nhật địa chỉ nhận hàng thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Xóa địa chỉ nhận hàng
   * DELETE /api/v1/shipping-addresses/:id
   */
  async deleteAddress(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const id = req.params['id'] as string;
      await shippingAddressService.deleteAddress(userId, id);
      res.status(200).json({
        success: true,
        message: 'Đã xóa địa chỉ nhận hàng thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đặt làm địa chỉ mặc định
   * PATCH /api/v1/shipping-addresses/:id/default
   */
  async setDefault(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = this.getUserId(req);
      const id = req.params['id'] as string;
      const updated = await shippingAddressService.setDefaultAddress(userId, id);
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Đã đặt làm địa chỉ mặc định thành công',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const shippingAddressController = new ShippingAddressController();

