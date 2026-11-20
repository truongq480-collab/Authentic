/**
 * @file fragrance.controller.ts
 * @description Controller điều phối API danh mục nốt hương (ERD Bảng 2.6: fragrance).
 */

import { Request, Response, NextFunction } from 'express';
import { fragranceService } from '../services/fragrance.service';

export class FragranceController {
  async getFragrances(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const includeInactive = req.query['includeInactive'] === 'true';
      const items = await fragranceService.getFragrances(includeInactive);
      res.status(200).json({
        success: true,
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async createFragrance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await fragranceService.createFragrance(req.body);
      res.status(201).json({
        success: true,
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateFragrance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const updated = await fragranceService.updateFragrance(id, req.body);
      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const fragranceController = new FragranceController();
