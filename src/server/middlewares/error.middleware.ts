/**
 * @file error.middleware.ts
 * @description Middleware bắt lỗi tập trung (Global Error Handler) theo chuẩn Response Envelope:
 * { success: false, error: string }
 */

import { Request, Response, NextFunction } from 'express';

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public override readonly message: string,
    public readonly isOperational = true,
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const message =
    statusCode === 500 && process.env['NODE_ENV'] === 'production'
      ? 'Đã xảy ra lỗi hệ thống, vui lòng thử lại sau.'
      : err.message || 'Lỗi không xác định.';

  console.error(`💥 [API Error] ${statusCode} - ${message}`);

  res.status(statusCode).json({
    success: false,
    error: message,
  });
}
