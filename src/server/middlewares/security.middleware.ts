/**
 * @file security.middleware.ts
 * @description Middleware tăng cường bảo mật HTTP Headers (OWASP A05) và Rate Limiting cho nhóm API Auth (OWASP A07).
 * Thiết kế gọn nhẹ không phụ thuộc thư viện ngoài.
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Gắn các HTTP Security Headers chuẩn OWASP
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.removeHeader('X-Powered-By');
  next();
}

interface RateBucket {
  count: number;
  resetAt: number;
}

/**
 * Tạo middleware giới hạn tần suất request theo IP trong cửa sổ thời gian (chống brute-force đăng nhập)
 */
export function createRateLimiter(options: { windowMs: number; maxRequests: number }) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const clientIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    const existing = buckets.get(clientIp);
    if (!existing || now >= existing.resetAt) {
      buckets.set(clientIp, { count: 1, resetAt: now + options.windowMs });
      // Dọn dẹp định kỳ tránh phình RAM
      if (buckets.size > 2000) {
        for (const [k, v] of buckets.entries()) {
          if (now >= v.resetAt) buckets.delete(k);
        }
      }
      return next();
    }

    existing.count += 1;
    if (existing.count > options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        success: false,
        error: `Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau ${retryAfterSec} giây.`,
      });
      return;
    }

    next();
  };
}

/** Giới hạn 20 lượt đăng nhập/đăng ký mỗi 15 phút theo IP */
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
});
