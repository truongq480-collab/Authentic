/**
 * @file review.controller.ts
 * @description Controller điều phối API đánh giá sản phẩm và ảnh feedback.
 */

import { Request, Response, NextFunction } from 'express';
import { reviewService } from '../services/review.service';

export class ReviewController {
  async getAllReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = req.query['status'] as string | undefined;
      const reviews = await reviewService.getAllReviews(status);
      res.status(200).json({
        success: true,
        data: reviews,
      });
    } catch (error) {
      next(error);
    }
  }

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

  async updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const { status } = req.body;
      const review = await reviewService.updateReviewStatus(id, status);
      res.status(200).json({
        success: true,
        data: review,
      });
    } catch (error) {
      next(error);
    }
  }

  async replyReview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const { adminReply } = req.body;
      const review = await reviewService.replyReview(id, adminReply || '');
      res.status(200).json({
        success: true,
        data: review,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteReview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      await reviewService.deleteReview(id);
      res.status(200).json({
        success: true,
        message: 'Đã xóa đánh giá thành công',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const reviewController = new ReviewController();
