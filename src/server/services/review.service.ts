/**
 * @file review.service.ts
 * @description Service xử lý truy vấn và tạo đánh giá khách hàng (Verified Reviews) từ MongoDB.
 */

import { ReviewModel, IReview, OrderModel, PerfumeModel } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface CreateReviewDto {
  userId: string;
  userName: string;
  userAvatar?: string;
  productId: string;
  orderDetailId: string;
  rating: number;
  comment: string;
  images?: string[];
}

export class ReviewService {
  async getReviewsByProduct(productId: string): Promise<IReview[]> {
    const reviews = await ReviewModel.find({ productId, isActive: true })
      .sort({ createdAt: -1 })
      .lean();
    return reviews as unknown as IReview[];
  }

  async createReview(data: CreateReviewDto): Promise<IReview> {
    if (!data.productId || !data.orderDetailId || !data.userId) {
      throw new AppError(400, 'Thiếu thông tin bắt buộc: productId, orderDetailId hoặc userId');
    }

    if (data.rating < 1 || data.rating > 5) {
      throw new AppError(400, 'Đánh giá rating phải từ 1 đến 5 sao');
    }

    // 1. Kiểm tra đơn hàng PHẢI tồn tại và đã COMPLETED (Chuẩn ERD Bảng 3.5 Verified Purchase)
    const order = await OrderModel.findOne({
      'items.itemId': data.orderDetailId,
    }).lean();

    if (!order) {
      throw new AppError(400, 'Không tìm thấy dòng đơn hàng đã mua hợp lệ để gửi đánh giá (Verified Purchase).');
    }

    if (order.status !== 'COMPLETED') {
      throw new AppError(400, 'Chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã hoàn tất giao hàng (COMPLETED)');
    }

    if (order.userId && order.userId !== data.userId) {
      throw new AppError(403, 'Quý khách chỉ có thể đánh giá sản phẩm từ đơn hàng của chính mình');
    }

    // 2. Kiểm tra dòng sản phẩm này đã được review chưa (Ràng buộc UQ của ERD)
    const existing = await ReviewModel.findOne({ orderDetailId: data.orderDetailId });
    if (existing) {
      throw new AppError(409, 'Mỗi sản phẩm đã mua chỉ được gửi đánh giá tối đa 1 lần');
    }

    // 3. Tạo bản ghi Review
    const id = `REV-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const review = await ReviewModel.create({
      id,
      userId: data.userId,
      userName: data.userName,
      userAvatar: data.userAvatar || '',
      productId: data.productId,
      orderDetailId: data.orderDetailId,
      rating: Math.round(data.rating),
      comment: data.comment,
      images: Array.isArray(data.images) ? data.images : [],
      isActive: true,
    });

    // 4. Tự động tính toán lại điểm rating trung bình và reviewCount trên Perfume
    await this.recalculateProductRating(data.productId);

    return review;
  }

  private async recalculateProductRating(productId: string): Promise<void> {
    if (!productId) return;
    try {
      const allProductReviews = await ReviewModel.find({ productId, isActive: true }).lean();
      const count = allProductReviews.length;
      const avg =
        count > 0
          ? Number(
              (allProductReviews.reduce((sum, r) => sum + (r.rating || 0), 0) / count).toFixed(1)
            )
          : 0;
      await PerfumeModel.updateOne({ id: productId }, { rating: avg, reviewCount: count });
    } catch {
      // Ignore background rating recalculation error
    }
  }

  async getAllReviews(status?: string): Promise<IReview[]> {
    const filter: Record<string, unknown> = {};
    if (status && status !== 'all') {
      filter['status'] = status;
    }
    const reviews = await ReviewModel.find(filter).sort({ createdAt: -1 }).lean();
    return reviews as unknown as IReview[];
  }

  async updateReviewStatus(
    id: string,
    status: 'approved' | 'pending' | 'hidden'
  ): Promise<IReview> {
    const isActive = status === 'approved';
    const review = await ReviewModel.findOneAndUpdate(
      { id },
      { status, isActive },
      { returnDocument: 'after' }
    ).lean();

    if (!review) {
      throw new AppError(404, `Không tìm thấy đánh giá với mã: ${id}`);
    }

    await this.recalculateProductRating(review.productId);
    return review as unknown as IReview;
  }

  async replyReview(id: string, adminReply: string): Promise<IReview> {
    const review = await ReviewModel.findOneAndUpdate(
      { id },
      { adminReply },
      { returnDocument: 'after' }
    ).lean();

    if (!review) {
      throw new AppError(404, `Không tìm thấy đánh giá với mã: ${id}`);
    }

    return review as unknown as IReview;
  }

  async deleteReview(id: string): Promise<void> {
    const existing = await ReviewModel.findOne({ id }).lean();
    if (!existing) {
      throw new AppError(404, `Không tìm thấy đánh giá với mã: ${id}`);
    }
    await ReviewModel.deleteOne({ id });
    await this.recalculateProductRating(existing.productId);
  }
}

export const reviewService = new ReviewService();
