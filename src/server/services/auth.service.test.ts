/**
 * @file auth.service.test.ts
 * @description Unit tests cho AuthService (Xác thực, JWT, Đăng ký, Đăng nhập).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';
import { AuthJwtPayload } from '../middlewares/auth.middleware';
import { OtpVerificationModel, UserModel } from '../models';
import { smsService } from './sms.service';

describe('AuthService', () => {
  const service = new AuthService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('phải tạo AuthService instance thành công với các phương thức cốt lõi', () => {
    expect(service).toBeDefined();
    expect(typeof service.login).toBe('function');
    expect(typeof service.register).toBe('function');
    expect(typeof service.getMe).toBe('function');
    expect(typeof service.updateProfile).toBe('function');
    expect(typeof service.getUsers).toBe('function');
    expect(typeof service.generateToken).toBe('function');
    expect(typeof service.formatUserResponse).toBe('function');
  });

  it('phải tạo JWT Token hợp lệ chứa đủ thông tin định danh người dùng', () => {
    const mockUser: any = {
      id: 'USR-ADMIN-01',
      name: 'Quản Trị Viên Authentic',
      email: 'admin@authentic.vn',
      role: 'ADMIN',
    };

    const token = service.generateToken(mockUser);
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');

    const decoded = jwt.decode(token) as AuthJwtPayload;
    expect(decoded.id).toBe('USR-ADMIN-01');
    expect(decoded.email).toBe('admin@authentic.vn');
    expect(decoded.role).toBe('admin');
    expect(decoded.fullName).toBe('Quản Trị Viên Authentic');
  });

  it('phải format user response chuẩn cấu trúc Frontend', () => {
    const mockUser: any = {
      id: 'USR-TEST-01',
      name: 'Nguyễn Văn Test',
      email: 'test@authentic.vn',
      phone: '0912345678',
      role: 'CUSTOMER',
      vipTier: 'GOLD',
      loyaltyPoints: 1500,
      createdAt: new Date('2026-01-01'),
      addresses: [],
    };

    const formatted = service.formatUserResponse(mockUser);
    expect(formatted.id).toBe('USR-TEST-01');
    expect(formatted.role).toBe('customer');
    expect(formatted.tier).toBe('GOLD');
    expect(formatted.tierLabel).toBe('VIP Gold');
    expect(formatted.points).toBe(1500);
    expect(formatted.phone).toBe('0912345678');
  });

  it('phải cập nhật được trạng thái khóa/mở khóa tài khoản khách hàng (isActive)', async () => {
    const mockCustomer: any = {
      id: 'USR-CUST-100',
      name: 'Trần Thị Khách',
      email: 'khach@authentic.vn',
      phone: '0911222333',
      role: 'CUSTOMER',
      isActive: true,
      addresses: [],
    };
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(mockCustomer);
    vi.spyOn(UserModel, 'findOneAndUpdate').mockResolvedValue({ ...mockCustomer, isActive: false });

    const updated = await service.updateUserStatus('USR-CUST-100', false);
    expect(updated.id).toBe('USR-CUST-100');
    expect((updated as unknown as Record<string, unknown>)['isActive']).toBe(false);
  });

  it('phải chặn khóa tài khoản Quản trị viên (ADMIN)', async () => {
    vi.spyOn(UserModel, 'findOne').mockResolvedValue({
      id: 'USR-ADMIN-01',
      role: 'ADMIN',
      isActive: true,
    } as any);

    await expect(service.updateUserStatus('USR-ADMIN-01', false)).rejects.toThrow(
      'Không thể khóa tài khoản Quản trị viên'
    );
  });

  it('phải tạo tài khoản Nhân viên POS (CASHIER) thành công và từ chối email trùng lặp', async () => {
    vi.spyOn(UserModel, 'findOne').mockResolvedValueOnce(null).mockResolvedValueOnce(null);
    vi.spyOn(UserModel, 'create').mockResolvedValue({
      id: 'USR-CASHIER-999999',
      name: 'Nguyễn Thu Ngân',
      email: 'cashier2@authentic.vn',
      phone: '0909888777',
      role: 'CASHIER',
      isActive: true,
      vipTier: 'STANDARD',
      loyaltyPoints: 0,
      addresses: [],
      createdAt: new Date(),
    } as any);

    const created = await service.createStaff({
      name: 'Nguyễn Thu Ngân',
      email: 'cashier2@authentic.vn',
      phone: '0909888777',
      password: 'Password@123',
    });

    expect(created.role).toBe('cashier');
    expect(created.email).toBe('cashier2@authentic.vn');

    vi.spyOn(UserModel, 'findOne').mockResolvedValueOnce({ id: 'USR-EXISTING' } as any);
    await expect(
      service.createStaff({
        name: 'Trùng Email',
        email: 'cashier2@authentic.vn',
        phone: '0909000111',
        password: 'Password@123',
      })
    ).rejects.toThrow('Email này đã tồn tại');
  });

  it('phải gửi mã OTP về đúng số điện thoại đã chuẩn hóa và chặn gửi lại trước 60 giây', async () => {
    vi.spyOn(UserModel, 'findOne').mockResolvedValue(null);
    vi.spyOn(OtpVerificationModel, 'findOne').mockResolvedValueOnce(null);
    vi.spyOn(OtpVerificationModel, 'findOneAndUpdate').mockResolvedValue({} as any);
    const smsSpy = vi.spyOn(smsService, 'sendOtp').mockResolvedValue({
      provider: 'mock',
      delivered: true,
      devOtpPreview: '123456',
    });

    const result = await service.sendRegisterOtp('+84 918 345 678', 'newuser@authentic.vn');
    expect(result.phone).toBe('0918345678');
    expect(result.maskedPhone).toBe('0918 ••• 678');
    expect(smsSpy).toHaveBeenCalledWith('0918345678', expect.stringMatching(/^\d{6}$/), 180);

    // Thử gửi lại ngay khi còn cooldown 60s
    vi.spyOn(OtpVerificationModel, 'findOne').mockResolvedValueOnce({
      resendAvailableAt: new Date(Date.now() + 45_000),
    } as any);
    await expect(service.sendRegisterOtp('0918345678')).rejects.toThrow('Vui lòng đợi');
  });

  it('phải xác thực đúng OTP 6 số, từ chối khi sai/hết hạn và chỉ cho phép đăng ký khớp SĐT', async () => {
    const validHash = await bcrypt.hash('654321', 6);

    // Sai OTP -> tăng attempts
    vi.spyOn(OtpVerificationModel, 'findOne').mockResolvedValueOnce({
      _id: 'otp-1',
      phone: '0918345678',
      otpHash: validHash,
      attempts: 0,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 120_000),
    } as any);
    const updateSpy = vi.spyOn(OtpVerificationModel, 'updateOne').mockResolvedValue({} as any);

    await expect(service.verifyRegisterOtp('0918345678', '000000')).rejects.toThrow(
      'Mã OTP không chính xác (còn 4 lần thử).'
    );
    expect(updateSpy).toHaveBeenCalled();

    // Đúng OTP -> xóa bản ghi OTP và cấp token khớp SĐT
    vi.spyOn(OtpVerificationModel, 'findOne').mockResolvedValueOnce({
      _id: 'otp-1',
      phone: '0918345678',
      otpHash: validHash,
      attempts: 1,
      maxAttempts: 5,
      expiresAt: new Date(Date.now() + 120_000),
    } as any);
    vi.spyOn(OtpVerificationModel, 'deleteOne').mockResolvedValue({} as any);

    const verified = await service.verifyRegisterOtp('0918345678', '654321');
    expect(verified.phone).toBe('0918345678');
    expect(verified.otpVerificationToken).toBeTruthy();

    // Đăng ký bằng SĐT khác với SĐT đã verify OTP -> bị chặn
    await expect(
      service.register({
        name: 'Người Dùng Test',
        email: 'khac@authentic.vn',
        phone: '0909111222',
        password: 'Password@123',
        otpVerificationToken: verified.otpVerificationToken,
      })
    ).rejects.toThrow('Số điện thoại đăng ký không khớp với số đã xác thực OTP.');
  });
});
