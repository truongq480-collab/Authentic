/**
 * @file review.controller.ts
 * @description Controller điều phối API đánh giá sản phẩm và ảnh feedback.
 */

import { Response, NextFunction } from 'express';
import { reviewService } from '../services/review.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';

export class ReviewController {
  async getAllReviews(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const requestedStatus = req.query['status'] as string | undefined;
      const isAdmin = req.user?.role === 'admin';
      // Khách công khai chỉ được đọc đánh giá đã duyệt (approved)
      const effectiveStatus = isAdmin ? requestedStatus : 'approved';
      const reviews = await reviewService.getAllReviews(effectiveStatus);
      res.status(200).json({
        success: true,
        data: reviews,
      });
    } catch (error) {
      next(error);
    }
  }

  async getReviewsByProduct(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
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

  async createReview(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Vui lòng đăng nhập tài khoản để gửi đánh giá sản phẩm.'));
      }
      const review = await reviewService.createReview({
        ...req.body,
        userId: req.user.id,
        userName: req.body.userName || req.user.fullName || 'Thượng khách Authentic',
      });
      res.status(201).json({
        success: true,
        data: review,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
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

  async replyReview(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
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

  async deleteReview(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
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
