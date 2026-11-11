/**
 * @file shipping-address.service.ts
 * @description Service xử lý nghiệp vụ Sổ địa chỉ nhận hàng của người dùng (Bảng 1.2 ERD: shipping_address).
 * Quản lý quan hệ 1 user có nhiều địa chỉ, hỗ trợ địa chỉ mặc định duy nhất.
 */

import { ShippingAddressModel, IShippingAddress, ShippingAddressType } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface CreateShippingAddressDto {
  receiverName?: string;
  recipientName?: string;
  receiverPhone?: string;
  phone?: string;
  receiverAddress?: string;
  fullAddress?: string;
  isDefault?: boolean;
  province?: string;
  district?: string;
  ward?: string;
  streetAddress?: string;
  addressType?: ShippingAddressType;
}

export interface UpdateShippingAddressDto extends Partial<CreateShippingAddressDto> {}

export class ShippingAddressService {
  /**
   * Lấy danh sách địa chỉ nhận hàng của người dùng
   * Sắp xếp: Địa chỉ mặc định lên đầu tiên, sau đó theo thời gian tạo mới nhất
   */
  async getAddressesByUserId(userId: string): Promise<IShippingAddress[]> {
    if (!userId) {
      throw new AppError(400, 'Mã người dùng (userId) là bắt buộc');
    }

    const addresses = await ShippingAddressModel.find({ userId })
      .sort({ isDefault: -1, createdAt: -1 })
      .lean();

    return addresses as unknown as IShippingAddress[];
  }

  /**
   * Thêm một địa chỉ nhận hàng mới cho người dùng
   */
  async createAddress(userId: string, dto: CreateShippingAddressDto): Promise<IShippingAddress> {
    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập để lưu địa chỉ nhận hàng trên máy chủ');
    }

    const receiverName = (dto.receiverName || dto.recipientName || '').trim();
    const receiverPhone = (dto.receiverPhone || dto.phone || '').trim();
    const receiverAddress = (dto.receiverAddress || dto.fullAddress || '').trim();

    if (!receiverName || !receiverPhone || !receiverAddress) {
      throw new AppError(400, 'Tên, số điện thoại và địa chỉ nhận hàng là bắt buộc');
    }

    // Đếm số lượng địa chỉ hiện có của user
    const existingCount = await ShippingAddressModel.countDocuments({ userId });

    // Nếu là địa chỉ đầu tiên hoặc khách chọn làm mặc định
    let shouldBeDefault = dto.isDefault ?? false;
    if (existingCount === 0) {
      shouldBeDefault = true;
    }

    if (shouldBeDefault) {
      // Hủy cờ mặc định của tất cả các địa chỉ khác
      await ShippingAddressModel.updateMany({ userId }, { isDefault: false });
    }

    const id = `ADDR-${userId}-${Date.now()}`;

    const newAddress = await ShippingAddressModel.create({
      id,
      userId,
      receiverName,
      receiverPhone,
      receiverAddress,
      isDefault: shouldBeDefault,
      province: dto.province || '',
      district: dto.district || '',
      ward: dto.ward || '',
      streetAddress: dto.streetAddress || '',
      addressType: dto.addressType || 'home',
    });

    return newAddress;
  }

  /**
   * Cập nhật thông tin một địa chỉ nhận hàng
   */
  async updateAddress(
    userId: string,
    id: string,
    dto: UpdateShippingAddressDto
  ): Promise<IShippingAddress> {
    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập để chỉnh sửa địa chỉ');
    }

    const address = await ShippingAddressModel.findOne({ id, userId });
    if (!address) {
      throw new AppError(404, `Không tìm thấy địa chỉ với mã: ${id}`);
    }

    if (dto.receiverName || dto.recipientName) {
      address.receiverName = (dto.receiverName || dto.recipientName)!.trim();
    }
    if (dto.receiverPhone || dto.phone) {
      address.receiverPhone = (dto.receiverPhone || dto.phone)!.trim();
    }
    if (dto.receiverAddress || dto.fullAddress) {
      address.receiverAddress = (dto.receiverAddress || dto.fullAddress)!.trim();
    }
    if (dto.province !== undefined) address.province = dto.province;
    if (dto.district !== undefined) address.district = dto.district;
    if (dto.ward !== undefined) address.ward = dto.ward;
    if (dto.streetAddress !== undefined) address.streetAddress = dto.streetAddress;
    if (dto.addressType !== undefined) address.addressType = dto.addressType;

    if (dto.isDefault === true) {
      // Bỏ cờ mặc định của các địa chỉ khác
      await ShippingAddressModel.updateMany({ userId, id: { $ne: id } }, { isDefault: false });
      address.isDefault = true;
    } else if (dto.isDefault === false) {
      address.isDefault = false;
    }

    await address.save();
    return address;
  }

  /**
   * Xóa một địa chỉ nhận hàng
   */
  async deleteAddress(userId: string, id: string): Promise<boolean> {
    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập để xóa địa chỉ');
    }

    const address = await ShippingAddressModel.findOne({ id, userId });
    if (!address) {
      throw new AppError(404, `Không tìm thấy địa chỉ với mã: ${id}`);
    }

    const wasDefault = address.isDefault;
    await ShippingAddressModel.deleteOne({ id, userId });

    // Nếu vừa xóa địa chỉ mặc định, tự động đặt địa chỉ còn lại mới nhất làm mặc định
    if (wasDefault) {
      const remainingNewest = await ShippingAddressModel.findOne({ userId }).sort({ createdAt: -1 });
      if (remainingNewest) {
        remainingNewest.isDefault = true;
        await remainingNewest.save();
      }
    }

    return true;
  }

  /**
   * Đặt một địa chỉ làm địa chỉ mặc định
   */
  async setDefaultAddress(userId: string, id: string): Promise<IShippingAddress> {
    if (!userId) {
      throw new AppError(401, 'Vui lòng đăng nhập để cài đặt địa chỉ mặc định');
    }

    const address = await ShippingAddressModel.findOne({ id, userId });
    if (!address) {
      throw new AppError(404, `Không tìm thấy địa chỉ với mã: ${id}`);
    }

    // Bỏ cờ mặc định của toàn bộ địa chỉ khác
    await ShippingAddressModel.updateMany({ userId, id: { $ne: id } }, { isDefault: false });

    address.isDefault = true;
    await address.save();

    return address;
  }
}

export const shippingAddressService = new ShippingAddressService();

