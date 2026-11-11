/**
 * @file review.routes.ts
 * @description Định nghĩa các RESTful routes cho đánh giá sản phẩm (Verified Reviews).
 */

import { Router } from 'express';
import { reviewController } from '../controllers/review.controller';
import { validate } from '../middlewares/validate.middleware';
import {
  CreateReviewSchema,
  UpdateReviewStatusSchema,
  ReplyReviewSchema,
} from '../validations/review.validation';

const router = Router();

router.get('/', (req, res, next) => {
  reviewController.getAllReviews(req, res, next);
});

router.get('/product/:productId', (req, res, next) => {
  reviewController.getReviewsByProduct(req, res, next);
});

router.post('/', validate(CreateReviewSchema), (req, res, next) => {
  reviewController.createReview(req, res, next);
});

router.patch('/:id/status', validate(UpdateReviewStatusSchema), (req, res, next) => {
  reviewController.updateStatus(req, res, next);
});

router.patch('/:id/reply', validate(ReplyReviewSchema), (req, res, next) => {
  reviewController.replyReview(req, res, next);
});

router.delete('/:id', (req, res, next) => {
  reviewController.deleteReview(req, res, next);
});

export const reviewRouter = router;
