// [FLOW-02] Khám phá & Sản phẩm — REST API /api/v1/perfumes (CRUD sản phẩm & biến thể dung tích)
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
  CreatePerfumeSchema,
  UpdatePerfumeSchema,
  ReplaceProductFragrancesSchema,
} from '../validations/perfume.validation';

const router = Router();

router.get('/', validate(GetPerfumesQuerySchema), (req, res, next) => {
  perfumeController.getPerfumes(req, res, next);
});

router.get('/:id', validate(GetPerfumeByIdSchema), (req, res, next) => {
  perfumeController.getPerfumeById(req, res, next);
});

// Admin CRUD sản phẩm & biến thể dung tích (ERD Bảng 2.3 product, 2.4 product_image, 2.5 volume)
router.post('/', requireRole(['admin']), validate(CreatePerfumeSchema), (req, res, next) => {
  perfumeController.createPerfume(req, res, next);
});

router.put('/:id', requireRole(['admin']), validate(UpdatePerfumeSchema), (req, res, next) => {
  perfumeController.updatePerfume(req, res, next);
});

router.get('/:id/fragrances', validate(GetPerfumeByIdSchema), (req, res, next) => {
  perfumeController.getProductFragrances(req, res, next);
});

router.put(
  '/:id/fragrances',
  requireRole(['admin']),
  validate(ReplaceProductFragrancesSchema),
  (req, res, next) => {
    perfumeController.replaceProductFragrances(req, res, next);
  }
);

router.delete('/:id', requireRole(['admin']), validate(GetPerfumeByIdSchema), (req, res, next) => {
  perfumeController.deletePerfume(req, res, next);
});

export const perfumeRouter = router;
