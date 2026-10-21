/**
 * @file brand.controller.ts
 * @description Controller điều phối API thương hiệu nhà hương Niche.
 */

import { Request, Response, NextFunction } from 'express';
import { brandService } from '../services/brand.service';

export class BrandController {
  async getBrands(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const brands = await brandService.getBrands();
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
}

export const brandController = new BrandController();
