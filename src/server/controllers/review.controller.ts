/**
 * @file review.controller.ts
 * @description Controller điều phối API đánh giá sản phẩm và ảnh feedback.
 */

import { Request, Response, NextFunction } from 'express';
import { reviewService } from '../services/review.service';

export class ReviewController {
  async getReviewsByProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const productId = req.params['productId'] as string;
      const reviews = await reviewService.getReviewsByProduct(productId);
      res.status(200).json({
        success: true,
        data: reviews,
      });
    } catch (error) {
      next(error);
    }
  }

  async createReview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const review = await reviewService.createReview(req.body);
      res.status(201).json({
        success: true,
        data: review,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const reviewController = new ReviewController();
