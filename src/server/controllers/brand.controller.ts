/**
 * @file brand.controller.ts
 * @description Controller điều phối API thương hiệu nhà hương Niche (ERD Bảng 2.1: brands).
 */

import { Request, Response, NextFunction } from 'express';
import { brandService } from '../services/brand.service';

export class BrandController {
  async getBrands(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const includeInactive = req.query['includeInactive'] === 'true';
      const brands = await brandService.getBrands(includeInactive);
      res.status(200).json({
        success: true,
        data: brands,
      });
    } catch (error) {
      next(error);
    }
  }

  async getBrandById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const brand = await brandService.getBrandById(id);
      res.status(200).json({
        success: true,
        data: brand,
      });
    } catch (error) {
      next(error);
    }
  }

  async createBrand(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await brandService.createBrand(req.body);
      res.status(201).json({
        success: true,
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateBrand(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const updated = await brandService.updateBrand(id, req.body);
      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const brandController = new BrandController();
