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
      const { status, isActive } = req.body;
      const nextVal = typeof isActive === 'boolean' ? isActive : status;
      const review = await reviewService.updateReviewStatus(id, nextVal);
      res.status(200).json({
        success: true,
        data: review,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateReviewByCustomer(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Vui lòng đăng nhập để chỉnh sửa đánh giá.'));
      }
      const id = req.params['id'] as string;
      const review = await reviewService.updateReviewByCustomer(id, req.user.id, req.body);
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
