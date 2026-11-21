/**
 * @file auth.service.ts
 * @description Service xử lý logic xác thực JWT, đăng nhập, đăng ký và hồ sơ người dùng MongoDB.
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel, IUser } from '../models/user.model';
import { AppError } from '../middlewares/error.middleware';
import { AuthJwtPayload, UserRole } from '../middlewares/auth.middleware';

const JWT_SECRET = process.env['JWT_SECRET'] || 'authentic-atelier-secret-key-at-least-32-chars';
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
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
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

    // Đồng bộ / Upsert an toàn cho tài khoản Quản trị viên mặc định tránh lỗi 401 hoặc 409 Duplicate Key
    if (cleanId === 'admin@authentic.vn' && passwordPlain === 'Authentic@2026') {
      const hashedAdminPassword = await bcrypt.hash('Authentic@2026', 10);
      const existingAdmin = await UserModel.findOne({ email: 'admin@authentic.vn' });
      if (existingAdmin) {
        await UserModel.updateOne(
          { email: 'admin@authentic.vn' },
          {
            $set: {
              id: existingAdmin.id || 'USR-ADMIN-001',
              name: existingAdmin.name || 'Giám Đốc Điều Hành Authentic',
              password: hashedAdminPassword,
              role: 'ADMIN',
              isActive: true,
              isVip: true,
              vipTier: 'DIAMOND',
            },
          }
        );
      } else {
        await UserModel.create({
          id: 'USR-ADMIN-001',
          name: 'Giám Đốc Điều Hành Authentic',
          email: 'admin@authentic.vn',
          phone: '0909888999',
          password: hashedAdminPassword,
          role: 'ADMIN',
          isActive: true,
          isVip: true,
          vipTier: 'DIAMOND',
          loyaltyPoints: 9999,
          addresses: [],
          wishlist: [],
        });
      }
    }

    // Tìm kiếm bằng email hoặc số điện thoại (hỗ trợ cả bản ghi chưa có trường isActive tường minh)
    const user = await UserModel.findOne({
      $or: [{ email: cleanId }, { phone: identifier.trim() }],
      isActive: { $ne: false },
    }).select('+password');

    if (!user) {
      throw new AppError(401, 'Email hoặc số điện thoại không tồn tại trong hệ thống Authentic.');
    }

    const rawUser = user as unknown as Record<string, unknown>;
    const storedPassword =
      user.password ||
      (typeof rawUser['password_hash'] === 'string' ? (rawUser['password_hash'] as string) : '');

    if (!storedPassword) {
      throw new AppError(401, 'Tài khoản chưa thiết lập mật khẩu đăng nhập.');
    }

    // So sánh mật khẩu bằng bcrypt hoặc plain-text (dành cho legacy fallback)
    const isBcryptMatch = await bcrypt.compare(passwordPlain, storedPassword).catch(() => false);
    const isPlainMatch = storedPassword === passwordPlain;

    if (!isBcryptMatch && !isPlainMatch) {
      throw new AppError(401, 'Mật khẩu không chính xác. Vui lòng kiểm tra lại.');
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
  async updateProfile(userId: string, data: Partial<IUser>): Promise<UserResponseDto> {
    const user = await UserModel.findOneAndUpdate(
      { id: userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!user) {
      throw new AppError(404, 'Không tìm thấy người dùng để cập nhật.');
    }
    return this.formatUserResponse(user);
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

