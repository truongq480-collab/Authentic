/**
 * @file category.routes.ts
 * @description Định nghĩa các RESTful routes cho danh mục sản phẩm thương mại (ERD Bảng 2.2: categories).
 */

import { Router } from 'express';
import { categoryController } from '../controllers/category.controller';
import { requireRole } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', (req, res, next) => {
  categoryController.getCategories(req, res, next);
});

router.get('/:id', (req, res, next) => {
  categoryController.getCategoryById(req, res, next);
});

router.post('/', requireRole(['admin']), (req, res, next) => {
  categoryController.createCategory(req, res, next);
});

router.put('/:id', requireRole(['admin']), (req, res, next) => {
  categoryController.updateCategory(req, res, next);
});

export const categoryRouter = router;
