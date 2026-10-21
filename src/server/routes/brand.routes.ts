/**
 * @file brand.routes.ts
 * @description Định nghĩa các RESTful routes cho thương hiệu nhà hương Niche.
 */

import { Router } from 'express';
import { brandController } from '../controllers/brand.controller';

const router = Router();

router.get('/', (req, res, next) => {
  brandController.getBrands(req, res, next);
});

router.get('/:id', (req, res, next) => {
  brandController.getBrandById(req, res, next);
});

export const brandRouter = router;
