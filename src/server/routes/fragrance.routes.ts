/**
 * @file fragrance.routes.ts
 * @description Định nghĩa các RESTful routes cho danh mục nốt hương (ERD Bảng 2.6: fragrance).
 */

import { Router } from 'express';
import { fragranceController } from '../controllers/fragrance.controller';
import { requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { CreateFragranceSchema, UpdateFragranceSchema } from '../validations/fragrance.validation';

const router = Router();

router.get('/', (req, res, next) => {
  fragranceController.getFragrances(req, res, next);
});

router.post('/', requireRole(['admin']), validate(CreateFragranceSchema), (req, res, next) => {
  fragranceController.createFragrance(req, res, next);
});

router.put('/:id', requireRole(['admin']), validate(UpdateFragranceSchema), (req, res, next) => {
  fragranceController.updateFragrance(req, res, next);
});

export const fragranceRouter = router;
