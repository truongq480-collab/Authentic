/**
 * @file validate.middleware.ts
 * @description Middleware xác thực dữ liệu đầu vào sử dụng Zod Schema (Input Guardrails).
 */

import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { AppError } from './error.middleware';

export function validate(schema: ZodSchema) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = (await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      })) as { body?: unknown; query?: unknown; params?: unknown };
      // Gán lại dữ liệu đã qua xác thực & ép kiểu
      if (parsed.body !== undefined) req.body = parsed.body;
      if (parsed.query !== undefined) req.query = parsed.query as typeof req.query;
      if (parsed.params !== undefined) req.params = parsed.params as typeof req.params;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errorMessages = error.issues
          .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
          .join(' | ');
        next(new AppError(400, `Dữ liệu không hợp lệ: ${errorMessages}`));
      } else {
        next(error);
      }
    }
  };
}
