/**
 * @file payment-method.controller.ts
 * @description Controller điều phối API danh mục phương thức thanh toán động (Bảng 3.1 ERD).
 */

import { Request, Response, NextFunction } from 'express';
import { paymentMethodService } from '../services/payment-method.service';

export class PaymentMethodController {
  /**
   * Lấy danh sách phương thức thanh toán
   * GET /api/v1/payment-methods
   */
  async getPaymentMethods(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const includeInactive = req.query['includeInactive'] === 'true';
      const methods = await paymentMethodService.getPaymentMethods(includeInactive);
      res.status(200).json({
        success: true,
        data: methods,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Lấy chi tiết phương thức thanh toán theo ID
   * GET /api/v1/payment-methods/:id
   */
  async getPaymentMethodById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const method = await paymentMethodService.getPaymentMethodById(id);
      res.status(200).json({
        success: true,
        data: method,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Tạo mới phương thức thanh toán (Admin)
   * POST /api/v1/payment-methods
   */
  async createPaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await paymentMethodService.createPaymentMethod(req.body);
      res.status(201).json({
        success: true,
        data: created,
        message: 'Tạo phương thức thanh toán thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật thông tin phương thức thanh toán (Admin)
   * PATCH /api/v1/payment-methods/:id
   */
  async updatePaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const updated = await paymentMethodService.updatePaymentMethod(id, req.body);
      res.status(200).json({
        success: true,
        data: updated,
        message: 'Cập nhật phương thức thanh toán thành công',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Bật / Tắt trạng thái kích hoạt (Admin)
   * PATCH /api/v1/payment-methods/:id/toggle
   */
  async togglePaymentMethod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const { isActive } = req.body;
      const updated = await paymentMethodService.togglePaymentMethod(id, isActive);
      res.status(200).json({
        success: true,
        data: updated,
        message: `Đã ${isActive ? 'kích hoạt' : 'vô hiệu hóa'} phương thức thanh toán thành công`,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const paymentMethodController = new PaymentMethodController();

