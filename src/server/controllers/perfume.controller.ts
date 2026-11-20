/**
 * @file perfume.controller.ts
 * @description Controller điều phối API danh mục nước hoa.
 */

import { Request, Response, NextFunction } from 'express';
import { perfumeService } from '../services/perfume.service';

export class PerfumeController {
  async getPerfumes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        search,
        brand,
        concentration,
        gender,
        minPrice,
        maxPrice,
        isFeatured,
        includeInactive,
        sortBy,
        page,
        limit,
      } = req.query as Record<string, string | undefined>;

      const result = await perfumeService.getPerfumes({
        search,
        brand,
        concentration,
        gender,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        isFeatured: isFeatured !== undefined ? isFeatured === 'true' : undefined,
        includeInactive: includeInactive === 'true',
        sortBy: sortBy as 'price-asc' | 'price-desc' | 'rating' | 'name' | 'newest',
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 50,
      });

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getPerfumeById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const perfume = await perfumeService.getPerfumeById(id);
      res.status(200).json({
        success: true,
        data: perfume,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateVariantSalePrice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const variantId = req.params['variantId'] as string;
      const { salePrice } = req.body as { salePrice: number | null };
      const perfume = await perfumeService.updateVariantSalePrice(id, variantId, salePrice);
      res.status(200).json({
        success: true,
        data: perfume,
      });
    } catch (error) {
      next(error);
    }
  }

  async createPerfume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const perfume = await perfumeService.createPerfume(req.body);
      res.status(201).json({
        success: true,
        data: perfume,
      });
    } catch (error) {
      next(error);
    }
  }

  async updatePerfume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const perfume = await perfumeService.updatePerfume(id, req.body);
      res.status(200).json({
        success: true,
        data: perfume,
      });
    } catch (error) {
      next(error);
    }
  }

  async deletePerfume(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const result = await perfumeService.deletePerfume(id);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const perfumeController = new PerfumeController();
