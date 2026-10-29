/**
 * @file category.routes.ts
 * @description Định nghĩa các RESTful routes cho danh mục sản phẩm thương mại.
 */

import { Router } from 'express';
import { categoryController } from '../controllers/category.controller';

const router = Router();

router.get('/', (req, res, next) => {
  categoryController.getCategories(req, res, next);
});

router.get('/:id', (req, res, next) => {
  categoryController.getCategoryById(req, res, next);
});

router.post('/', (req, res, next) => {
  categoryController.createCategory(req, res, next);
});

export const categoryRouter = router;
