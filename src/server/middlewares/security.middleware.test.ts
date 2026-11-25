/**
 * @file security.middleware.test.ts
 * @description Unit tests cho securityHeaders và createRateLimiter (OWASP A05 & A07).
 */

import { describe, it, expect, vi } from 'vitest';
import { securityHeaders, createRateLimiter } from './security.middleware';

describe('Security Middleware (OWASP Headers & Rate Limiter)', () => {
  it('phải gắn đủ HTTP Security Headers và gỡ X-Powered-By', () => {
    const headers: Record<string, string> = {};
    const removed: string[] = [];
    const res: any = {
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
      removeHeader: (k: string) => {
        removed.push(k);
      },
    };
    const next = vi.fn();

    securityHeaders({} as any, res, next);

    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(removed).toContain('X-Powered-By');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('phải trả về 429 khi vượt quá số lượt request cho phép trong cửa sổ thời gian', () => {
    const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2 });
    const req: any = { headers: {}, ip: '127.0.0.99' };

    const makeRes = () => {
      const state: { status?: number; body?: unknown; headers: Record<string, string> } = { headers: {} };
      return {
        state,
        setHeader: (k: string, v: string) => {
          state.headers[k] = v;
        },
        status: (code: number) => {
          state.status = code;
          return {
            json: (payload: unknown) => {
              state.body = payload;
            },
          };
        },
      };
    };

    const next1 = vi.fn();
    const next2 = vi.fn();
    const next3 = vi.fn();

    limiter(req, makeRes() as any, next1);
    limiter(req, makeRes() as any, next2);
    const res3 = makeRes();
    limiter(req, res3 as any, next3);

    expect(next1).toHaveBeenCalledTimes(1);
    expect(next2).toHaveBeenCalledTimes(1);
    expect(next3).not.toHaveBeenCalled();
    expect(res3.state.status).toBe(429);
    expect((res3.state.body as { success: boolean }).success).toBe(false);
  });
});
