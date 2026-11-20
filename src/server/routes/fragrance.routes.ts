/**
 * @file fragrance.routes.ts
 * @description Định nghĩa RESTful routes cho danh mục nốt hương (ERD Bảng 2.6: fragrance).
 */

import { Router } from 'express';
import { fragranceController } from '../controllers/fragrance.controller';
import { requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', (req, res, next) => {
  fragranceController.getFragrances(req, res, next);
});

router.post('/', requireRole(['admin']), (req, res, next) => {
  fragranceController.createFragrance(req, res, next);
});

router.put('/:id', requireRole(['admin']), (req, res, next) => {
  fragranceController.updateFragrance(req, res, next);
});

export const fragranceRouter = router;
