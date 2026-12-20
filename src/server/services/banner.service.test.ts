import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BannerService } from './banner.service';
import { BannerModel } from '../models';

vi.mock('../models', () => ({
  BannerModel: {
    find: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
    create: vi.fn(),
  },
}));

describe('BannerService (ERD Bảng 4.2 banner)', () => {
  let service: BannerService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BannerService();
  });

  it('lọc đúng banner đang active trong khung giờ start_date / end_date và sắp theo sort_order', async () => {
    const mockLean = vi.fn().mockResolvedValue([
      { id: 'BNR-1', title: 'Slider 1', position: 'HOME_SLIDER', sortOrder: 1, isActive: true },
    ]);
    const mockSort = vi.fn().mockReturnValue({ lean: mockLean });
    vi.mocked(BannerModel.find).mockReturnValue({ sort: mockSort } as never);

    const now = new Date('2026-12-21T06:00:00Z');
    const result = await service.getPublicBanners('HOME_SLIDER', now);

    expect(result).toHaveLength(1);
    expect(BannerModel.find).toHaveBeenCalledWith(
      expect.objectContaining({
        isActive: true,
        position: 'HOME_SLIDER',
        $and: expect.any(Array),
      })
    );
    expect(mockSort).toHaveBeenCalledWith({ sortOrder: 1, createdAt: -1 });
  });

  it('từ chối tạo banner khi endDate nhỏ hơn startDate', async () => {
    await expect(
      service.createBanner({
        title: 'Chiến dịch lỗi ngày',
        image: '/images/localized/asset-1fee5eb35e.jpg',
        position: 'HOME_SLIDER',
        startDate: new Date('2026-12-30T00:00:00Z'),
        endDate: new Date('2026-12-20T00:00:00Z'),
      })
    ).rejects.toThrow('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
  });

  it('tạo banner thành công với giá trị mặc định chuẩn ERD', async () => {
    vi.mocked(BannerModel.create).mockResolvedValue({
      id: 'BNR-TEST-1',
      title: 'Bộ Sưu Tập Mùa Đông',
      image: '/images/localized/asset-1fee5eb35e.jpg',
      linkUrl: '/products',
      position: 'HOME_MIDDLE',
      sortOrder: 0,
      startDate: null,
      endDate: null,
      isActive: true,
    } as never);

    const created = await service.createBanner({
      title: '  Bộ Sưu Tập Mùa Đông  ',
      image: ' /images/localized/asset-1fee5eb35e.jpg ',
      linkUrl: ' /products ',
      position: 'HOME_MIDDLE',
    });

    expect(created.title).toBe('Bộ Sưu Tập Mùa Đông');
    expect(BannerModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Bộ Sưu Tập Mùa Đông',
        image: '/images/localized/asset-1fee5eb35e.jpg',
        linkUrl: '/products',
        position: 'HOME_MIDDLE',
        sortOrder: 0,
        isActive: true,
      })
    );
  });

  it('xóa mềm banner bằng cách đặt isActive = false', async () => {
    const mockLean = vi.fn().mockResolvedValue({
      id: 'BNR-1',
      title: 'Slider cũ',
      isActive: false,
    });
    vi.mocked(BannerModel.findOneAndUpdate).mockReturnValue({ lean: mockLean } as never);

    const updated = await service.softDeleteBanner('BNR-1');
    expect(updated.isActive).toBe(false);
    expect(BannerModel.findOneAndUpdate).toHaveBeenCalledWith(
      { id: 'BNR-1' },
      { isActive: false },
      { returnDocument: 'after' }
    );
  });

  it('báo lỗi 404 khi xóa mềm banner không tồn tại', async () => {
    const mockLean = vi.fn().mockResolvedValue(null);
    vi.mocked(BannerModel.findOneAndUpdate).mockReturnValue({ lean: mockLean } as never);

    await expect(service.softDeleteBanner('BNR-MISSING')).rejects.toThrow(
      'Không tìm thấy banner với mã: BNR-MISSING'
    );
  });
});
