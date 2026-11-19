/**
 * @file perfume.routes.ts
 * @description Định nghĩa các RESTful routes cho danh mục nước hoa.
 */

import { Router } from 'express';
import { perfumeController } from '../controllers/perfume.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireRole } from '../middlewares/auth.middleware';
import {
  GetPerfumesQuerySchema,
  GetPerfumeByIdSchema,
  UpdateVariantSalePriceSchema,
} from '../validations/perfume.validation';

const router = Router();

router.get('/', validate(GetPerfumesQuerySchema), (req, res, next) => {
  perfumeController.getPerfumes(req, res, next);
});

router.get('/:id', validate(GetPerfumeByIdSchema), (req, res, next) => {
  perfumeController.getPerfumeById(req, res, next);
});

// Admin cấu hình giá khuyến mãi biến thể (ERD Bảng 2.5: volume.sale_price)
router.patch(
  '/:id/variants/:variantId/sale-price',
  requireRole(['admin']),
  validate(UpdateVariantSalePriceSchema),
  (req, res, next) => {
    perfumeController.updateVariantSalePrice(req, res, next);
  }
);

export const perfumeRouter = router;
