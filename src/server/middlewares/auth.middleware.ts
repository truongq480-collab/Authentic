/**
 * @file auth.middleware.ts
 * @description Middleware xác thực JWT và phân quyền (Role-based Guard) theo chuẩn bảo mật OWASP Top 10.
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';
import { getJwtSecret } from '../config/jwt';

export type UserRole = 'admin' | 'cashier' | 'customer';

export interface AuthJwtPayload {
  id: string;
  email: string;
  role: UserRole;
  fullName?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthJwtPayload;
}

/**
 * Middleware bắt buộc phải có JWT Token hợp lệ trong Header Authorization: Bearer <token>
 */
export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Yêu cầu đăng nhập để truy cập tài nguyên này.'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, getJwtSecret()) as AuthJwtPayload;
    req.user = decoded;
    return next();
  } catch {
    return next(new AppError(401, 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn.'));
  }
}

/**
 * Middleware giải mã JWT tùy chọn: nếu có Bearer Token hợp lệ thì gắn req.user,
 * nếu không có hoặc token hết hạn thì tiếp tục để controller tự kiểm tra.
 */
export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, getJwtSecret()) as AuthJwtPayload;
      req.user = decoded;
    } catch {
      // Bỏ qua token không hợp lệ ở chế độ optionalAuth
    }
  }
  next();
}

/**
 * Middleware phân quyền theo vai trò (Role-based Guard)
 * @param allowedRoles Mảng các vai trò được phép truy cập
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    // 1. Kiểm tra xác thực token trước
    requireAuth(req, _res, (err) => {
      if (err) return next(err);

      // 2. Kiểm tra vai trò
      if (!req.user || !allowedRoles.includes(req.user.role)) {
        return next(
          new AppError(
            403,
            `Quyền truy cập bị từ chối. Chỉ các vai trò [${allowedRoles.join(', ')}] mới có quyền thao tác.`
          )
        );
      }

      return next();
    });
  };
}
