/**
 * @file auth.middleware.test.ts
 * @description Bộ kiểm thử tự động cho Middleware Phân quyền (Role-based Authorization) theo chuẩn backend-standards.md.
 */

import { describe, it, expect } from 'vitest';
import jwt from 'jsonwebtoken';
import { requireAuth, requireRole, AuthenticatedRequest } from './auth.middleware';
import { AppError } from './error.middleware';
import { getJwtSecret } from '../config/jwt';

const TEST_SECRET = getJwtSecret();

function mockRequest(authHeader?: string): AuthenticatedRequest {
  return {
    headers: {
      authorization: authHeader,
    },
  } as unknown as AuthenticatedRequest;
}

function mockResponse() {
  return {} as any;
}

describe('Role-based Authorization Guard Middleware', () => {
  it('phải từ chối với mã lỗi 401 khi không có Authorization header (kể cả ở NODE_ENV=development)', () => {
    const prevEnv = process.env['NODE_ENV'];
    process.env['NODE_ENV'] = 'development';
    try {
      const req = mockRequest();
      const res = mockResponse();
      let errorResult: any = null;

      requireAuth(req, res, (err) => {
        errorResult = err;
      });

      expect(errorResult).toBeInstanceOf(AppError);
      expect(errorResult.statusCode).toBe(401);
      expect(errorResult.message).toContain('Yêu cầu đăng nhập');
      expect(req.user).toBeUndefined();
    } finally {
      process.env['NODE_ENV'] = prevEnv;
    }
  });

  it('phải từ chối với mã lỗi 401 khi token sai hoặc không hợp lệ', () => {
    const req = mockRequest('Bearer token_gia_mao_khong_hop_le');
    const res = mockResponse();
    let errorResult: any = null;

    requireAuth(req, res, (err) => {
      errorResult = err;
    });

    expect(errorResult).toBeInstanceOf(AppError);
    expect(errorResult.statusCode).toBe(401);
    expect(errorResult.message).toContain('Phiên đăng nhập không hợp lệ');
  });

  it('phải xác thực thành công và giải mã payload khi token hợp lệ', () => {
    const validToken = jwt.sign(
      { id: 'usr-1', email: 'admin@authentic.vn', role: 'admin' },
      TEST_SECRET
    );
    const req = mockRequest(`Bearer ${validToken}`);
    const res = mockResponse();
    let calledNext = false;

    requireAuth(req, res, (err) => {
      if (!err) calledNext = true;
    });

    expect(calledNext).toBe(true);
    expect(req.user?.role).toBe('admin');
    expect(req.user?.email).toBe('admin@authentic.vn');
  });

  it('phải chặn khách mua hàng (customer) truy cập API quản trị với mã 403', () => {
    const customerToken = jwt.sign(
      { id: 'usr-guest', email: 'guest@gmail.com', role: 'customer' },
      TEST_SECRET
    );
    const req = mockRequest(`Bearer ${customerToken}`);
    const res = mockResponse();
    let errorResult: any = null;

    const adminGuard = requireRole(['admin']);
    adminGuard(req, res, (err) => {
      errorResult = err;
    });

    expect(errorResult).toBeInstanceOf(AppError);
    expect(errorResult.statusCode).toBe(403);
    expect(errorResult.message).toContain('Quyền truy cập bị từ chối');
  });

  it('phải cho phép vai trò admin hoặc cashier truy cập khi route yêu cầu đúng quyền', () => {
    const cashierToken = jwt.sign(
      { id: 'usr-pos', email: 'cashier@authentic.vn', role: 'cashier' },
      TEST_SECRET
    );
    const req = mockRequest(`Bearer ${cashierToken}`);
    const res = mockResponse();
    let calledNext = false;

    const posGuard = requireRole(['admin', 'cashier']);
    posGuard(req, res, (err) => {
      if (!err) calledNext = true;
    });

    expect(calledNext).toBe(true);
  });
});
