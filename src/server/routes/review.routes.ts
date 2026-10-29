/**
 * @file review.routes.ts
 * @description Định nghĩa các RESTful routes cho đánh giá sản phẩm (Verified Reviews).
 */

import { Router } from 'express';
import { reviewController } from '../controllers/review.controller';

const router = Router();

router.get('/product/:productId', (req, res, next) => {
  reviewController.getReviewsByProduct(req, res, next);
});

router.post('/', (req, res, next) => {
  reviewController.createReview(req, res, next);
});

export const reviewRouter = router;
