/**
 * @file review.service.test.ts
 * @description Unit tests cho ReviewService (Xác thực và ràng buộc đánh giá khách hàng Bảng 3.5 & 3.6 ERD).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReviewService } from './review.service';
import { ReviewModel, ReviewImageModel, OrderModel, PerfumeModel } from '../models';

describe('ReviewService', () => {
  const service = new ReviewService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải tạo review service instance thành công (chuẩn ERD 3.5 & 3.6)', () => {
    expect(service).toBeDefined();
    expect(typeof service.getReviewsByProduct).toBe('function');
    expect(typeof service.createReview).toBe('function');
    expect(typeof service.updateReviewByCustomer).toBe('function');
    expect(typeof service.getAllReviews).toBe('function');
    expect(typeof service.updateReviewStatus).toBe('function');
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

  it('phải ném lỗi 400 nếu orderDetailId không khớp bất kỳ đơn hàng nào (chống đánh giá giả mạo ERD 3.5)', async () => {
    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    } as any);

    await expect(
      service.createReview({
        userId: 'usr-1',
        userName: 'Test User',
        productId: 'prod-1',
        orderDetailId: 'fake-order-detail-999',
        rating: 5,
        comment: 'Review giả mạo',
      }),
    ).rejects.toThrow('Không tìm thấy dòng đơn hàng đã mua hợp lệ');
  });

  it('phải ném lỗi 400 nếu đơn hàng chưa COMPLETED', async () => {
    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        id: 'ord-1',
        userId: 'usr-1',
        status: 'SHIPPING',
        items: [{ itemId: 'item-1' }],
      }),
    } as any);

    await expect(
      service.createReview({
        userId: 'usr-1',
        userName: 'Test User',
        productId: 'prod-1',
        orderDetailId: 'item-1',
        rating: 5,
        comment: 'Giao hàng tốt',
      }),
    ).rejects.toThrow('Chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã hoàn tất');
  });

  it('phải ném lỗi 403 nếu khách hàng đánh giá đơn hàng của người khác', async () => {
    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        id: 'ord-1',
        userId: 'other-user',
        status: 'COMPLETED',
        items: [{ itemId: 'item-1' }],
      }),
    } as any);

    await expect(
      service.createReview({
        userId: 'usr-1',
        userName: 'Test User',
        productId: 'prod-1',
        orderDetailId: 'item-1',
        rating: 5,
        comment: 'Hương thơm xuất sắc',
      }),
    ).rejects.toThrow('Quý khách chỉ có thể đánh giá sản phẩm từ đơn hàng của chính mình');
  });

  it('phải ném lỗi 409 nếu sản phẩm đã được đánh giá trước đó (UQ orderDetailId)', async () => {
    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        id: 'ord-1',
        userId: 'usr-1',
        status: 'COMPLETED',
        items: [{ itemId: 'item-1' }],
      }),
    } as any);

    vi.spyOn(ReviewModel, 'findOne').mockResolvedValue({
      id: 'rev-existing',
      orderDetailId: 'item-1',
    } as any);

    await expect(
      service.createReview({
        userId: 'usr-1',
        userName: 'Test User',
        productId: 'prod-1',
        orderDetailId: 'item-1',
        rating: 5,
        comment: 'Đánh giá lần 2',
      }),
    ).rejects.toThrow('Mỗi sản phẩm đã mua chỉ được gửi đánh giá tối đa 1 lần');
  });

  it('phải tạo thành công đánh giá kèm đồng bộ bảng review_image (Bảng 3.5 & 3.6 ERD)', async () => {
    vi.spyOn(OrderModel, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        id: 'ord-1',
        userId: 'usr-1',
        status: 'COMPLETED',
        items: [{ itemId: 'item-1', productId: 'prod-1', volumeMl: 10 }],
      }),
    } as any);

    vi.spyOn(ReviewModel, 'findOne').mockResolvedValue(null);

    const mockCreated = {
      id: 'REV-12345',
      userId: 'usr-1',
      userName: 'Test User',
      productId: 'prod-1',
      orderDetailId: 'item-1',
      rating: 5,
      comment: 'Mùi hương rất sang trọng, lưu hương trên 10h',
      images: ['https://example.com/perfume-real.jpg'],
      isActive: true,
    };

    vi.spyOn(ReviewModel, 'create').mockResolvedValue(mockCreated as any);
    const delImgSpy = vi.spyOn(ReviewImageModel, 'deleteMany').mockResolvedValue({ deletedCount: 0 } as any);
    const insImgSpy = vi.spyOn(ReviewImageModel, 'insertMany').mockResolvedValue([] as any);
    vi.spyOn(ReviewModel, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([mockCreated]),
    } as any);
    vi.spyOn(PerfumeModel, 'updateOne').mockResolvedValue({} as any);

    const result = await service.createReview({
      userId: 'usr-1',
      userName: 'Test User',
      productId: 'prod-1',
      orderDetailId: 'item-1',
      rating: 5,
      comment: 'Mùi hương rất sang trọng, lưu hương trên 10h',
      images: ['https://example.com/perfume-real.jpg'],
    });

    expect(result.id).toBe('REV-12345');
    expect(result.rating).toBe(5);
    expect(result.images).toHaveLength(1);
    expect(delImgSpy).toHaveBeenCalledWith({ reviewId: 'REV-12345' });
    expect(insImgSpy).toHaveBeenCalledWith([
      expect.objectContaining({
        reviewId: 'REV-12345',
        link: 'https://example.com/perfume-real.jpg',
        sortOrder: 0,
      }),
    ]);
  });

  it('phải chặn đính kèm quá 5 hình ảnh cho một đánh giá (ERD §3.6)', async () => {
    await expect(
      service.createReview({
        userId: 'usr-1',
        userName: 'Test User',
        productId: 'prod-1',
        orderDetailId: 'item-1',
        rating: 5,
        comment: 'Nhiều ảnh quá',
        images: ['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg', '6.jpg'],
      })
    ).rejects.toThrow('tối đa 5 hình ảnh');
  });
});
