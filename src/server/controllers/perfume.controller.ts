/**
 * @file perfume.controller.ts
 * @description Controller điều phối API danh mục nước hoa.
 */

import { Request, Response, NextFunction } from 'express';
import { perfumeService } from '../services/perfume.service';
import { productFragranceService } from '../services/product-fragrance.service';
import type { ScentLayer } from '../models';

export class PerfumeController {
  async getPerfumes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseBool = (val: unknown): boolean => val === true || val === 'true';
      const {
        search,
        brand,
        brandId,
        categoryId,
        fragranceId,
        scentLayer,
        concentration,
        gender,
        minPrice,
        maxPrice,
        isHot,
        isFeatured,
        includeInactive,
        sortBy,
        page,
        limit,
      } = req.query as Record<string, unknown>;

      const result = await perfumeService.getPerfumes({
        search: typeof search === 'string' ? search : undefined,
        brand: typeof brand === 'string' ? brand : undefined,
        brandId: typeof brandId === 'string' ? brandId : undefined,
        categoryId: typeof categoryId === 'string' ? categoryId : undefined,
        fragranceId: typeof fragranceId === 'string' ? fragranceId : undefined,
        scentLayer: typeof scentLayer === 'string' ? (scentLayer as ScentLayer) : undefined,
        concentration: typeof concentration === 'string' ? concentration : undefined,
        gender: typeof gender === 'string' ? gender : undefined,
        minPrice: minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined,
        isHot: isHot !== undefined ? parseBool(isHot) : undefined,
        isFeatured: isFeatured !== undefined ? parseBool(isFeatured) : undefined,
        includeInactive: parseBool(includeInactive),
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

  async getProductFragrances(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const rows = await productFragranceService.getByProductId(id);
      res.status(200).json({
        success: true,
        data: rows,
      });
    } catch (error) {
      next(error);
    }
  }

  async replaceProductFragrances(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const rows = await productFragranceService.replaceProductFragrances(id, req.body.links || []);
      res.status(200).json({
        success: true,
        data: rows,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const perfumeController = new PerfumeController();
