// [FLOW-04] Tài khoản & Hậu mãi — REST API /api/v1/reviews (tạo/sửa đánh giá theo ERD 3.5 & Admin kiểm duyệt)
/**
 * @file review.routes.ts
 * @description Định nghĩa các RESTful routes cho đánh giá sản phẩm (Verified Reviews — ERD 3.5 & 3.6).
 */

import { Router } from 'express';
import { reviewController } from '../controllers/review.controller';
import { optionalAuth, requireAuth, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  CreateReviewSchema,
  UpdateReviewSchema,
  UpdateReviewStatusSchema,
} from '../validations/review.validation';

const router = Router();

router.get('/', optionalAuth, (req, res, next) => {
  reviewController.getAllReviews(req, res, next);
});

router.get('/product/:productId', (req, res, next) => {
  reviewController.getReviewsByProduct(req, res, next);
});

router.post('/', requireAuth, validate(CreateReviewSchema), (req, res, next) => {
  reviewController.createReview(req, res, next);
});

// Khách hàng chỉnh sửa đánh giá của chính mình (ERD 3.5: reviews.updated_at)
router.put('/:id', requireAuth, validate(UpdateReviewSchema), (req, res, next) => {
  reviewController.updateReviewByCustomer(req, res, next);
});

router.patch('/:id/status', requireRole(['admin']), validate(UpdateReviewStatusSchema), (req, res, next) => {
  reviewController.updateStatus(req, res, next);
});

router.delete('/:id', requireRole(['admin']), (req, res, next) => {
  reviewController.deleteReview(req, res, next);
});

export const reviewRouter = router;
