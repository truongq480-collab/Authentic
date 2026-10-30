/**
 * @file review.service.test.ts
 * @description Unit tests cho ReviewService (Xác thực và ràng buộc đánh giá khách hàng).
 */

import { describe, it, expect } from 'vitest';
import { ReviewService } from './review.service';

describe('ReviewService', () => {
  const service = new ReviewService();

  it('phải tạo review service instance thành công', () => {
    expect(service).toBeDefined();
    expect(typeof service.getReviewsByProduct).toBe('function');
    expect(typeof service.createReview).toBe('function');
    expect(typeof service.getAllReviews).toBe('function');
    expect(typeof service.updateReviewStatus).toBe('function');
    expect(typeof service.replyReview).toBe('function');
    expect(typeof service.deleteReview).toBe('function');
  });

  it('phải ném lỗi 400 nếu rating không nằm trong khoảng 1 đến 5 sao', async () => {
    await expect(
      service.createReview({
        userId: 'usr-1',
        userName: 'Test User',
        productId: 'prod-1',
        orderDetailId: 'item-1',
        rating: 6,
        comment: 'Tuyệt vời',
      }),
    ).rejects.toThrow('Đánh giá rating phải từ 1 đến 5 sao');

    await expect(
      service.createReview({
        userId: 'usr-1',
        userName: 'Test User',
        productId: 'prod-1',
        orderDetailId: 'item-1',
        rating: 0,
        comment: 'Tệ',
      }),
    ).rejects.toThrow('Đánh giá rating phải từ 1 đến 5 sao');
  });

  it('phải ném lỗi 400 nếu thiếu thông tin bắt buộc', async () => {
    await expect(
      service.createReview({
        userId: '',
        userName: 'Test',
        productId: '',
        orderDetailId: '',
        rating: 5,
        comment: 'Tốt',
      }),
    ).rejects.toThrow('Thiếu thông tin bắt buộc');
  });
});
