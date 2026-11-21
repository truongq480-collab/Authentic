/**
 * @file voucher.controller.ts
 * @description Controller điều phối API mã ưu đãi & khấu trừ voucher.
 */

import { Request, Response, NextFunction } from 'express';
import { voucherService } from '../services/voucher.service';

export class VoucherController {
  async getVouchers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const vouchers = await voucherService.getVouchers();
      res.status(200).json({
        success: true,
        data: vouchers,
      });
    } catch (error) {
      next(error);
    }
  }

  async getVoucherByCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const code = req.params['code'] as string;
      const voucher = await voucherService.getVoucherByCode(code);
      res.status(200).json({
        success: true,
        data: voucher,
      });
    } catch (error) {
      next(error);
    }
  }

  async createVoucher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const voucher = await voucherService.createVoucher(req.body);
      res.status(201).json({
        success: true,
        data: voucher,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateVoucher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const voucher = await voucherService.updateVoucher(id, req.body);
      res.status(200).json({
        success: true,
        data: voucher,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteVoucher(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      await voucherService.deleteVoucher(id);
      res.status(200).json({
        success: true,
        message: 'Đã xóa mã ưu đãi thành công',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const voucherController = new VoucherController();

