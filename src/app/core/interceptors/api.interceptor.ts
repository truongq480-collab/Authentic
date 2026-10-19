/**
 * @file api.interceptor.ts
 * @description HTTP Interceptor cho toàn bộ yêu cầu mạng (REST API Suite).
 * Tự động gắn Bearer Token, App Version, xử lý lỗi kết nối và logging giám sát.
 */

import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StorageService, STORAGE_KEYS } from '../services/storage.service';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);
  const userSession = storage.getItem<{ token?: string } | null>(STORAGE_KEYS.USER_SESSION, null);

  let headers = req.headers
    .set('Accept', 'application/json')
    .set('X-App-Version', environment.appVersion);

  if (userSession?.token && !headers.has('Authorization')) {
    headers = headers.set('Authorization', `Bearer ${userSession.token}`);
  }

  const clonedReq = req.clone({ headers });

  return next(clonedReq).pipe(
    catchError((error: HttpErrorResponse) => {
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
