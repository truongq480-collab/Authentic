/**
 * @file api.interceptor.ts
 * @description HTTP Interceptor cho toàn bộ yêu cầu mạng (REST API Suite).
 * Tự động gắn Bearer Token, App Version, xử lý lỗi kết nối và logging giám sát.
 */

import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService, STORAGE_KEYS } from '../services/storage.service';
import { AuthService } from '../services/auth.service';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);
  const router = inject(Router);
  const injector = inject(Injector);
  const userSession = storage.getItem<{ token?: string } | null>(STORAGE_KEYS.USER_SESSION, null);

  let headers = req.headers
    .set('Accept', 'application/json')
    .set('X-App-Version', environment.appVersion);

  const attachedToken = Boolean(userSession?.token && !headers.has('Authorization'));
  if (attachedToken && userSession?.token) {
    headers = headers.set('Authorization', `Bearer ${userSession.token}`);
  }

  const clonedReq = req.clone({ headers });

  return next(clonedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthCredentialEndpoint =
        req.url.includes('/auth/login') || req.url.includes('/auth/register');

      // Tự động xóa phiên quá hạn & điều hướng đăng nhập lại nếu máy chủ trả về 401
      if (error.status === 401 && attachedToken && !isAuthCredentialEndpoint) {
        storage.removeItem(STORAGE_KEYS.USER_SESSION);
        try {
          injector.get(AuthService).handleUnauthorized(router.url);
        } catch {
          // Bỏ qua trong trường hợp bootstrap SSR chưa khởi tạo xong AuthService
        }
      }

      // Ghi log lỗi kết nối mạng an toàn (không lộ credential)
      if (error.status === 0) {
        console.warn(
          `[ApiInterceptor] Máy chủ Backend (${req.url}) đang ngoại tuyến. Hệ thống tự động chuyển sang chế độ Local Resilient Cache.`
        );
      } else {
        console.warn(`[ApiInterceptor] Yêu cầu HTTP thất bại [${error.status}]: ${req.url}`);
      }
      return throwError(() => error);
    })
  );
};
