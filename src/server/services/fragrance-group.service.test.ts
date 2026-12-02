/**
 * @file fragrance-group.service.test.ts
 * @description Unit tests cho FragranceGroupService (ERD Bảng 2.7: fragrance_group).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  FragranceGroupService,
  DEFAULT_FRAGRANCE_GROUPS,
  slugifyGroup,
  inferFragranceGroupIdForNote,
} from './fragrance-group.service';
import { FragranceGroupModel } from '../models';

vi.mock('../models', () => ({
  FragranceGroupModel: {
    countDocuments: vi.fn(),
    insertMany: vi.fn(),
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

describe('FragranceGroupService (ERD 2.7 fragrance_group)', () => {
  let service: FragranceGroupService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new FragranceGroupService();
  });

  it('tự động seed 8 nhóm hương mặc định khi collection trống', async () => {
    vi.mocked(FragranceGroupModel.countDocuments).mockResolvedValue(0);
    vi.mocked(FragranceGroupModel.insertMany).mockResolvedValue([] as never);
    const mockLean = vi.fn().mockResolvedValue(DEFAULT_FRAGRANCE_GROUPS);
    const mockSort = vi.fn().mockReturnValue({ lean: mockLean });
    vi.mocked(FragranceGroupModel.find).mockReturnValue({ sort: mockSort } as never);

    const groups = await service.getFragranceGroups(false);

    expect(FragranceGroupModel.insertMany).toHaveBeenCalledWith(DEFAULT_FRAGRANCE_GROUPS, { ordered: false });
    expect(FragranceGroupModel.find).toHaveBeenCalledWith({ isActive: true });
    expect(groups).toHaveLength(8);
  });

  it('tạo nhóm hương mới và tự sinh slug chuẩn tiếng Việt không dấu', async () => {
    vi.mocked(FragranceGroupModel.findOne).mockResolvedValue(null);
    vi.mocked(FragranceGroupModel.create).mockImplementation(async (doc: unknown) => doc as never);

    const created = await service.createFragranceGroup({ name: 'Hương Phấn Cổ Điển' });

    expect(created.name).toBe('Hương Phấn Cổ Điển');
    expect(created.slug).toBe('huong-phan-co-dien');
    expect(created.isActive).toBe(true);
  });

  it('chặn tạo trùng tên hoặc slug với lỗi 409', async () => {
    vi.mocked(FragranceGroupModel.findOne).mockResolvedValue({ id: 'GRP-WOODY', name: 'Gỗ quý', slug: 'woody' } as never);

    await expect(service.createFragranceGroup({ name: 'Gỗ quý', slug: 'woody' })).rejects.toMatchObject({
      statusCode: 409,
    });
  });

  it('cập nhật nhóm hương thành công và báo 404 nếu mã không tồn tại', async () => {
    vi.mocked(FragranceGroupModel.findOne).mockResolvedValueOnce(null);
    await expect(service.updateFragranceGroup('GRP-UNKNOWN', { name: 'Mới' })).rejects.toMatchObject({
      statusCode: 404,
    });

    const saveMock = vi.fn().mockResolvedValue(undefined);
    const mockDoc = {
      id: 'GRP-WOODY',
      name: 'Gỗ quý',
      slug: 'woody',
      isActive: true,
      save: saveMock,
    };
    vi.mocked(FragranceGroupModel.findOne)
      .mockResolvedValueOnce(mockDoc as never)
      .mockResolvedValueOnce(null);

    const updated = await service.updateFragranceGroup('GRP-WOODY', {
      name: 'Gỗ & Trầm',
      isActive: false,
    });

    expect(updated.name).toBe('Gỗ & Trầm');
    expect(updated.isActive).toBe(false);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it('xóa mềm (isActive = false) khi gọi deleteFragranceGroup', async () => {
    const saveMock = vi.fn().mockResolvedValue(undefined);
    const mockDoc = { id: 'GRP-AQUATIC', name: 'Hương biển', slug: 'aquatic', isActive: true, save: saveMock };
    vi.mocked(FragranceGroupModel.findOne).mockResolvedValue(mockDoc as never);

    const result = await service.deleteFragranceGroup('GRP-AQUATIC');
    expect(result.isActive).toBe(false);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it('suy luận đúng nhóm hương từ tên nốt hương & chuẩn hóa slug', () => {
    expect(slugifyGroup('Đàn Hương & Gỗ')).toBe('dan-huong-go');
    expect(inferFragranceGroupIdForNote('Cam Bergamot Calabria')).toBe('GRP-CITRUS');
    expect(inferFragranceGroupIdForNote('Hoa hồng Thổ Nhĩ Kỳ')).toBe('GRP-FLORAL');
    expect(inferFragranceGroupIdForNote('Vani Bourbon & Mật ong')).toBe('GRP-GOURMAND');
    expect(inferFragranceGroupIdForNote('Hổ phách & Long diên hương')).toBe('GRP-ORIENTAL');
    expect(inferFragranceGroupIdForNote('Gỗ bạch dương')).toBe('GRP-WOODY');
  });
});
