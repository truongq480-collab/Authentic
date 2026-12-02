/**
 * @file fragrance-group.controller.ts
 * @description Controller điều phối RESTful API cho Nhóm hương (ERD Bảng 2.7: fragrance_group).
 */

import { Request, Response, NextFunction } from 'express';
import { fragranceGroupService } from '../services/fragrance-group.service';

export class FragranceGroupController {
  async getFragranceGroups(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const includeInactive = req.query['includeInactive'] === 'true';
      const items = await fragranceGroupService.getFragranceGroups(includeInactive);
      res.status(200).json({
        success: true,
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async createFragranceGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await fragranceGroupService.createFragranceGroup(req.body);
      res.status(201).json({
        success: true,
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateFragranceGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const updated = await fragranceGroupService.updateFragranceGroup(id, req.body);
      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteFragranceGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const deactivated = await fragranceGroupService.deleteFragranceGroup(id);
      res.status(200).json({
        success: true,
        data: deactivated,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const fragranceGroupController = new FragranceGroupController();
