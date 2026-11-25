/**
 * @file brand.routes.ts
 * @description Định nghĩa các RESTful routes cho thương hiệu nhà hương Niche (ERD Bảng 2.1: brands).
 */

import { Router } from 'express';
import { brandController } from '../controllers/brand.controller';
import { requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { CreateBrandSchema, UpdateBrandSchema } from '../validations/brand.validation';

const router = Router();

router.get('/', (req, res, next) => {
  brandController.getBrands(req, res, next);
});

router.get('/:id', (req, res, next) => {
  brandController.getBrandById(req, res, next);
});

router.post('/', requireRole(['admin']), validate(CreateBrandSchema), (req, res, next) => {
  brandController.createBrand(req, res, next);
});

router.put('/:id', requireRole(['admin']), validate(UpdateBrandSchema), (req, res, next) => {
  brandController.updateBrand(req, res, next);
});

export const brandRouter = router;
