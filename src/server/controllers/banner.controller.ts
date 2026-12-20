/**
 * @file banner.controller.ts
 * @description Controller RESTful cho Banner quảng cáo (ERD Bảng 4.2 `banner`).
 */

import { Response, NextFunction } from 'express';
import { bannerService } from '../services/banner.service';
import type { BannerPosition } from '../models';
import type { AuthenticatedRequest } from '../middlewares/auth.middleware';

export class BannerController {
  async getBanners(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const position = req.query['position'] as BannerPosition | undefined;
      const includeInactive =
        req.query['includeInactive'] === 'true' ||
        (req.query['includeInactive'] as unknown) === true;
      const isAdmin = req.user?.role === 'admin';

      const banners =
        isAdmin && includeInactive
          ? await bannerService.getAllBanners(position)
          : await bannerService.getPublicBanners(position);

      res.status(200).json({
        success: true,
        data: banners,
      });
    } catch (error) {
      next(error);
    }
  }

  async createBanner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const banner = await bannerService.createBanner(req.body);
      res.status(201).json({
        success: true,
        data: banner,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateBanner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const banner = await bannerService.updateBanner(id, req.body);
      res.status(200).json({
        success: true,
        data: banner,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteBanner(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const banner = await bannerService.softDeleteBanner(id);
      res.status(200).json({
        success: true,
        data: banner,
        message: 'Đã tạm ngừng hiển thị banner thành công',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const bannerController = new BannerController();
