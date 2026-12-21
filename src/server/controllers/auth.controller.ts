/**
 * @file auth.controller.ts
 * @description Controller điều phối API xác thực, đăng ký, đăng nhập và hồ sơ người dùng.
 */

import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

export class AuthController {
  /**
   * Đăng nhập người dùng
   * POST /api/v1/auth/login
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { identifier, password } = req.body;
      const result = await authService.login(identifier, password);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đăng ký hội viên mới
   * POST /api/v1/auth/register
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.register(req.body);

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Lấy thông tin tài khoản hiện tại
   * GET /api/v1/auth/me
   */
  async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, error: 'Chưa đăng nhập' });
        return;
      }
      const user = await authService.getMe(userId);

      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật thông tin tài khoản
   * PUT /api/v1/auth/me
   */
  async updateMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, error: 'Chưa đăng nhập' });
        return;
      }
      const updated = await authService.updateProfile(userId, req.body);

      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đổi mật khẩu tài khoản
   * PUT /api/v1/auth/password
   */
  async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, error: 'Chưa đăng nhập' });
        return;
      }
      const { currentPassword, newPassword } = req.body as {
        currentPassword: string;
        newPassword: string;
      };
      await authService.changePassword(userId, currentPassword, newPassword);

      res.status(200).json({
        success: true,
        data: { message: 'Đổi mật khẩu thành công.' },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Danh sách người dùng (Admin / POS)
   * GET /api/v1/users
   */
  async getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { role, search, page, limit } = req.query as Record<string, string | undefined>;
      const result = await authService.getUsers({
        role,
        search,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 50,
      });

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Tạo tài khoản Nhân viên Thu ngân POS (Admin only — ERD Bảng 1.1: user)
   * POST /api/v1/users/staff
   */
  async createStaff(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const staff = await authService.createStaff({
        name: req.body?.name,
        email: req.body?.email,
        phone: req.body?.phone || '',
        password: req.body?.password,
      });
      res.status(201).json({
        success: true,
        data: staff,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Khóa / Mở khóa tài khoản khách hàng (ERD Bảng 1.1: user.is_active)
   * PATCH /api/v1/users/:id/status
   */
  async updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const isActive = Boolean(req.body?.isActive);
      const updated = await authService.updateUserStatus(id, isActive);
      res.status(200).json({
        success: true,
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();

