/**
 * @file banner.routes.ts
 * @description RESTful routes cho bảng 4.2 `banner` (/api/v1/banners).
 */

import { Router } from 'express';
import { bannerController } from '../controllers/banner.controller';
import { optionalAuth, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  CreateBannerSchema,
  GetBannersQuerySchema,
  UpdateBannerSchema,
} from '../validations/banner.validation';

const router = Router();

router.get('/', optionalAuth, validate(GetBannersQuerySchema), (req, res, next) => {
  bannerController.getBanners(req, res, next);
});

router.post('/', requireRole(['admin']), validate(CreateBannerSchema), (req, res, next) => {
  bannerController.createBanner(req, res, next);
});

router.patch('/:id', requireRole(['admin']), validate(UpdateBannerSchema), (req, res, next) => {
  bannerController.updateBanner(req, res, next);
});

router.delete('/:id', requireRole(['admin']), (req, res, next) => {
  bannerController.deleteBanner(req, res, next);
});

export const bannerRouter = router;
