/**
 * @file auth.service.ts
 * @description Service xử lý logic xác thực JWT, đăng nhập, đăng ký và hồ sơ người dùng MongoDB.
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel, IUser } from '../models/user.model';
import { AppError } from '../middlewares/error.middleware';
import { AuthJwtPayload, UserRole } from '../middlewares/auth.middleware';
import { getJwtSecret } from '../config/jwt';
import { normalizeImageForStorage } from '../utils/media.util';

const JWT_EXPIRES_IN = '7d';

export interface UserResponseDto {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'cashier' | 'customer';
  tier: 'GUEST' | 'SILVER' | 'GOLD' | 'DIAMOND';
  tierLabel: string;
  avatarUrl?: string;
  points: number;
  joinedDate: string;
  addresses: unknown[];
  isActive?: boolean;
  twoFactorEnabled?: boolean;
}

export class AuthService {
  /**
   * Tạo JWT Token cho phiên đăng nhập
   */
  generateToken(user: IUser): string {
    const rawUser = user as unknown as Record<string, unknown>;
    const roleNormalized = (String(user.role || rawUser['role'] || 'CUSTOMER')).toLowerCase() as UserRole;
    const resolvedId = user.id || String(rawUser['_id'] || 'USR-ADMIN-001');
    const resolvedName = user.name || String(rawUser['full_name'] || 'Quản Trị Viên');
    const payload: AuthJwtPayload = {
      id: resolvedId,
      email: user.email,
      role: roleNormalized,
      fullName: resolvedName,
    };
    return jwt.sign(payload, getJwtSecret(), { expiresIn: JWT_EXPIRES_IN });
  }

  /**
   * Định dạng thông tin người dùng gửi về Client
   */
  formatUserResponse(user: IUser): UserResponseDto {
    const rawUser = user as unknown as Record<string, unknown>;
    const roleNormalized = (String(user.role || rawUser['role'] || 'CUSTOMER')).toLowerCase() as
      | 'admin'
      | 'cashier'
      | 'customer';

    let tier: 'GUEST' | 'SILVER' | 'GOLD' | 'DIAMOND' = 'SILVER';
    if (user.vipTier === 'GOLD') tier = 'GOLD';
    else if (user.vipTier === 'DIAMOND' || roleNormalized === 'admin') tier = 'DIAMOND';
    else if (user.vipTier === 'PLATINUM') tier = 'DIAMOND';

    let tierLabel = 'Hội Viên Privé Silver';
    if (roleNormalized === 'admin') tierLabel = 'Quản Trị Viên';
    else if (roleNormalized === 'cashier') tierLabel = 'Thu Ngân POS';
    else if (tier === 'GOLD') tierLabel = 'VIP Gold';
    else if (tier === 'DIAMOND') tierLabel = 'VIP Diamond';

    const resolvedId = user.id || String(rawUser['_id'] || 'USR-ADMIN-001');
    const resolvedName = user.name || String(rawUser['full_name'] || 'Quản Trị Viên');

    return {
      id: resolvedId,
      name: resolvedName,
      email: user.email,
      phone: user.phone || '',
      role: roleNormalized,
      tier,
      tierLabel,
      avatarUrl: user.avatar || (rawUser['avatar_url'] as string | undefined),
      points: user.loyaltyPoints ?? 0,
      joinedDate: user.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : 'Mới tham gia',
      addresses: user.addresses || [],
      isActive: user.isActive !== false,
      twoFactorEnabled: false,
    };
  }

  /**
   * Đăng nhập với Email hoặc Số điện thoại + Mật khẩu
   */
  async login(identifier: string, passwordPlain: string): Promise<{ token: string; user: UserResponseDto }> {
    const cleanId = identifier.trim().toLowerCase();

    // Tìm kiếm bằng email hoặc số điện thoại (chỉ tài khoản đang hoạt động)
    const user = await UserModel.findOne({
      $or: [{ email: cleanId }, { phone: identifier.trim() }],
      isActive: { $ne: false },
    }).select('+password');

    if (!user) {
      throw new AppError(401, 'Thông tin đăng nhập hoặc mật khẩu không chính xác.');
    }

    const rawUser = user as unknown as Record<string, unknown>;
    const storedPassword =
      user.password ||
      (typeof rawUser['password_hash'] === 'string' ? (rawUser['password_hash'] as string) : '');

    if (!storedPassword) {
      throw new AppError(401, 'Tài khoản chưa thiết lập mật khẩu đăng nhập.');
    }

    // Đối chiếu mật khẩu chuẩn bcrypt (OWASP A07)
    const isBcryptMatch = await bcrypt.compare(passwordPlain, storedPassword).catch(() => false);

    if (!isBcryptMatch) {
      throw new AppError(401, 'Thông tin đăng nhập hoặc mật khẩu không chính xác.');
    }

    const token = this.generateToken(user);
    return {
      token,
      user: this.formatUserResponse(user),
    };
  }

  /**
   * Đăng ký tài khoản hội viên mới
   */
  async register(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    birthday?: string;
    gender?: string;
  }): Promise<{ token: string; user: UserResponseDto }> {
    const emailClean = data.email.trim().toLowerCase();
    const phoneClean = data.phone.trim();

    // Kiểm tra trùng lặp Email
    const existingEmail = await UserModel.findOne({ email: emailClean });
    if (existingEmail) {
      throw new AppError(409, 'Email này đã được đăng ký tài khoản tại Authentic.');
    }

    // Kiểm tra trùng lặp Số điện thoại nếu có
    if (phoneClean) {
      const existingPhone = await UserModel.findOne({ phone: phoneClean });
      if (existingPhone) {
        throw new AppError(409, 'Số điện thoại này đã được sử dụng cho một tài khoản khác.');
      }
    }

    // Hash mật khẩu
    const hashedPassword = await bcrypt.hash(data.password, 10);

    // Sinh mã User ID duy nhất
    const timestamp = Date.now().toString().slice(-6);
    const userId = `USR-CUST-${timestamp}`;

    const newUser = await UserModel.create({
      id: userId,
      name: data.name.trim(),
      email: emailClean,
      phone: phoneClean,
      password: hashedPassword,
      role: 'CUSTOMER',
      isActive: true,
      vipTier: 'STANDARD',
      loyaltyPoints: 200, // Tặng 200 điểm chào mừng Privé Club
      addresses: [],
      wishlist: [],
    });

    const token = this.generateToken(newUser);
    return {
      token,
      user: this.formatUserResponse(newUser),
    };
  }

  /**
   * Lấy thông tin cá nhân hiện tại theo ID
   */
  async getMe(userId: string): Promise<UserResponseDto> {
    const user = await UserModel.findOne({ id: userId, isActive: { $ne: false } });
    if (!user) {
      throw new AppError(404, 'Không tìm thấy thông tin tài khoản người dùng.');
    }
    return this.formatUserResponse(user);
  }

  /**
   * Cập nhật thông tin cá nhân & Sổ địa chỉ
   */
  async updateProfile(
    userId: string,
    data: Partial<IUser> & { avatarUrl?: string }
  ): Promise<UserResponseDto> {
    const { avatarUrl, ...rest } = data;
    const nextData: Partial<IUser> = { ...rest };
    const rawAvatar = typeof nextData.avatar === 'string' ? nextData.avatar : avatarUrl;
    if (typeof rawAvatar === 'string' && rawAvatar.trim().length > 0) {
      nextData.avatar = normalizeImageForStorage(rawAvatar, 'avatars');
    }
    const user = await UserModel.findOneAndUpdate(
      { id: userId },
      { $set: nextData },
      { new: true, runValidators: true }
    );
    if (!user) {
      throw new AppError(404, 'Không tìm thấy người dùng để cập nhật.');
    }
    return this.formatUserResponse(user);
  }

  /**
   * Đổi mật khẩu đăng nhập (xác thực mật khẩu cũ bằng bcrypt và băm mật khẩu mới)
   */
  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await UserModel.findOne({ id: userId }).select('+password');
    if (!user) {
      throw new AppError(404, 'Không tìm thấy tài khoản người dùng.');
    }

    const rawUser = user as unknown as Record<string, unknown>;
    const storedPassword =
      user.password ||
      (typeof rawUser['password_hash'] === 'string' ? (rawUser['password_hash'] as string) : '');

    const isMatch = storedPassword
      ? await bcrypt.compare(currentPassword, storedPassword).catch(() => false)
      : false;
    if (!isMatch) {
      throw new AppError(400, 'Mật khẩu hiện tại không chính xác.');
    }

    if (currentPassword === newPassword) {
      throw new AppError(400, 'Mật khẩu mới không được trùng với mật khẩu hiện tại.');
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();
  }

  /**
   * Tạo tài khoản Nhân viên Thu ngân POS (role = CASHIER) — chỉ dành cho Admin
   */
  async createStaff(data: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<UserResponseDto> {
    const nameClean = (data.name || '').trim();
    const emailClean = (data.email || '').trim().toLowerCase();
    const phoneClean = (data.phone || '').trim();
    const passwordRaw = data.password || '';

    if (nameClean.length < 2) {
      throw new AppError(400, 'Họ tên nhân viên phải có tối thiểu 2 ký tự.');
    }
    if (!emailClean || !emailClean.includes('@')) {
      throw new AppError(400, 'Email nhân viên không đúng định dạng.');
    }
    if (passwordRaw.length < 6) {
      throw new AppError(400, 'Mật khẩu nhân viên phải có tối thiểu 6 ký tự.');
    }

    const existingEmail = await UserModel.findOne({ email: emailClean });
    if (existingEmail) {
      throw new AppError(409, 'Email này đã tồn tại trong hệ thống.');
    }

    if (phoneClean) {
      const existingPhone = await UserModel.findOne({ phone: phoneClean });
      if (existingPhone) {
        throw new AppError(409, 'Số điện thoại này đã được sử dụng cho tài khoản khác.');
      }
    }

    const hashedPassword = await bcrypt.hash(passwordRaw, 10);
    const timestamp = Date.now().toString().slice(-6);
    const userId = `USR-CASHIER-${timestamp}`;

    const newStaff = await UserModel.create({
      id: userId,
      name: nameClean,
      email: emailClean,
      phone: phoneClean,
      password: hashedPassword,
      role: 'CASHIER',
      isActive: true,
      vipTier: 'STANDARD',
      loyaltyPoints: 0,
      addresses: [],
      wishlist: [],
    });

    return this.formatUserResponse(newStaff);
  }

  /**
   * Khóa / Mở khóa tài khoản người dùng (ERD Bảng 1.1: user.is_active)
   */
  async updateUserStatus(userId: string, isActive: boolean): Promise<UserResponseDto> {
    const existing = await UserModel.findOne({ id: userId });
    if (!existing) {
      throw new AppError(404, `Không tìm thấy tài khoản với mã: ${userId}`);
    }
    if (String(existing.role || '').toUpperCase() === 'ADMIN' && !isActive) {
      throw new AppError(400, 'Không thể khóa tài khoản Quản trị viên (ADMIN).');
    }

    const updated = await UserModel.findOneAndUpdate(
      { id: userId },
      { $set: { isActive } },
      { new: true }
    );
    if (!updated) {
      throw new AppError(404, `Không tìm thấy tài khoản với mã: ${userId}`);
    }
    return this.formatUserResponse(updated);
  }

  /**
   * Danh sách người dùng (dành cho Admin / POS xem danh sách khách hàng)
   */
  async getUsers(filter: { role?: string; search?: string; page?: number; limit?: number }) {
    const query: Record<string, unknown> = {};
    if (filter.role && filter.role !== 'all') {
      query['role'] = filter.role.toUpperCase();
    }
    if (filter.search) {
      const regex = new RegExp(filter.search, 'i');
      query['$or'] = [{ name: regex }, { email: regex }, { phone: regex }, { id: regex }];
    }

    const page = Math.max(1, filter.page || 1);
    const limit = Math.max(1, Math.min(100, filter.limit || 50));
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      UserModel.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }),
      UserModel.countDocuments(query),
    ]);

    return {
      items: items.map((u) => this.formatUserResponse(u)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}

export const authService = new AuthService();

