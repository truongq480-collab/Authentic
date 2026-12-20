/**
 * @file marketing-api.service.ts
 * @description Domain API Service cho Reviews (ERD 3.5–3.6), Articles/News (ERD 4.1) và Vouchers (ERD 3.2).
 */

import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../models/api-response.model';
import { CustomerReview } from '../../models/review.model';
import { Article } from '../../models/article.model';
import { Voucher } from '../../models/voucher.model';
import type { Banner, BannerPosition, SaveBannerPayload } from '../../models/banner.model';

@Injectable({ providedIn: 'root' })
export class MarketingApiService {
  private readonly http = inject(HttpClient);

  getReviewsByProduct(productId: string): Observable<CustomerReview[]> {
    return this.http
      .get<ApiResponse<CustomerReview[]>>(`${environment.apiUrl}/reviews/product/${encodeURIComponent(productId)}`)
      .pipe(
        map((res) => res?.data || []),
        catchError(() => of([]))
      );
  }

  createReview(data: {
    userId: string;
    userName: string;
    userAvatar?: string;
    productId: string;
    orderDetailId: string;
    rating: number;
    comment: string;
    images?: string[];
    reviewImages?: Array<{ link: string; sortOrder?: number }>;
  }): Observable<{ success: boolean; data?: CustomerReview; message?: string }> {
    return this.http.post<ApiResponse<CustomerReview>>(`${environment.apiUrl}/reviews`, data).pipe(
      map((res) => ({ success: true, data: res?.data })),
      catchError((error) =>
        of({
          success: false,
          message: error?.error?.error || 'Không thể gửi đánh giá lúc này.',
        })
      )
    );
  }

  /** Khách hàng chỉnh sửa đánh giá của chính mình (ERD 3.5: reviews.updated_at & 3.6 review_image) */
  updateReview(
    id: string,
    data: { rating?: number; comment?: string; images?: string[] }
  ): Observable<{ success: boolean; data?: CustomerReview; message?: string }> {
    return this.http
      .put<ApiResponse<CustomerReview>>(`${environment.apiUrl}/reviews/${encodeURIComponent(id)}`, data)
      .pipe(
        map((res) => ({ success: true, data: res?.data })),
        catchError((error) =>
          of({
            success: false,
            message: error?.error?.error || 'Không thể cập nhật đánh giá lúc này.',
          })
        )
      );
  }

  getAllReviews(status?: string): Observable<CustomerReview[]> {
    const url =
      status && status !== 'all'
        ? `${environment.apiUrl}/reviews?status=${encodeURIComponent(status)}`
        : `${environment.apiUrl}/reviews`;
    return this.http.get<ApiResponse<CustomerReview[]>>(url).pipe(
      map((res) => res?.data || []),
      catchError(() => of([]))
    );
  }

  updateReviewStatus(id: string, status: 'approved' | 'pending' | 'hidden'): Observable<{ success: boolean }> {
    return this.http
      .patch<ApiResponse<CustomerReview>>(`${environment.apiUrl}/reviews/${encodeURIComponent(id)}/status`, { status })
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError(() => of({ success: false }))
      );
  }

  replyReview(id: string, adminReply: string): Observable<{ success: boolean }> {
    return this.http
      .patch<ApiResponse<CustomerReview>>(`${environment.apiUrl}/reviews/${encodeURIComponent(id)}/reply`, { adminReply })
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError(() => of({ success: false }))
      );
  }

  deleteReview(id: string): Observable<{ success: boolean }> {
    return this.http
      .delete<ApiResponse<unknown>>(`${environment.apiUrl}/reviews/${encodeURIComponent(id)}`)
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError(() => of({ success: false }))
      );
  }

  fetchArticles(category?: string): Observable<Article[]> {
    const url =
      category && category !== 'all'
        ? `${environment.apiUrl}/articles?category=${encodeURIComponent(category)}`
        : `${environment.apiUrl}/articles`;
    return this.http.get<ApiResponse<Article[]>>(url).pipe(
      map((res) => res?.data || []),
      catchError(() => of([]))
    );
  }

  createArticle(payload: Partial<Article>): Observable<Article | null> {
    return this.http.post<ApiResponse<Article>>(`${environment.apiUrl}/articles`, payload).pipe(
      map((res) => res?.data || null),
      catchError(() => of(null))
    );
  }

  updateArticle(id: string, payload: Partial<Article>): Observable<Article | null> {
    return this.http
      .patch<ApiResponse<Article>>(`${environment.apiUrl}/articles/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => res?.data || null),
        catchError(() => of(null))
      );
  }

  deleteArticle(id: string): Observable<{ success: boolean }> {
    return this.http
      .delete<ApiResponse<unknown>>(`${environment.apiUrl}/articles/${encodeURIComponent(id)}`)
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError(() => of({ success: false }))
      );
  }

  fetchVouchers(): Observable<Voucher[]> {
    return this.http.get<ApiResponse<Voucher[]>>(`${environment.apiUrl}/vouchers`).pipe(
      map((res) => res?.data || []),
      catchError(() => of([]))
    );
  }

  createVoucher(voucher: Partial<Voucher>): Observable<Voucher | null> {
    return this.http.post<ApiResponse<Voucher>>(`${environment.apiUrl}/vouchers`, voucher).pipe(
      map((res) => res?.data || null),
      catchError(() => of(null))
    );
  }

  updateVoucher(id: string, voucher: Partial<Voucher>): Observable<Voucher | null> {
    return this.http
      .patch<ApiResponse<Voucher>>(`${environment.apiUrl}/vouchers/${encodeURIComponent(id)}`, voucher)
      .pipe(
        map((res) => res?.data || null),
        catchError(() => of(null))
      );
  }

  deleteVoucher(id: string): Observable<{ success: boolean }> {
    return this.http
      .delete<ApiResponse<unknown>>(`${environment.apiUrl}/vouchers/${encodeURIComponent(id)}`)
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError(() => of({ success: false }))
      );
  }

  // --- Banners (ERD Bảng 4.2 `banner`) ---
  fetchBanners(options?: {
    position?: BannerPosition;
    includeInactive?: boolean;
  }): Observable<Banner[]> {
    const params = new URLSearchParams();
    if (options?.position) params.set('position', options.position);
    if (options?.includeInactive) params.set('includeInactive', 'true');
    const qs = params.toString();
    const url = `${environment.apiUrl}/banners${qs ? `?${qs}` : ''}`;
    return this.http.get<ApiResponse<Banner[]>>(url).pipe(
      map((res) => res?.data || []),
      catchError(() => of([]))
    );
  }

  createBanner(
    payload: SaveBannerPayload
  ): Observable<{ success: boolean; data?: Banner; message?: string }> {
    return this.http.post<ApiResponse<Banner>>(`${environment.apiUrl}/banners`, payload).pipe(
      map((res) => ({ success: true, data: res?.data })),
      catchError((error) =>
        of({
          success: false,
          message: error?.error?.error || 'Không thể tạo banner lúc này.',
        })
      )
    );
  }

  updateBanner(
    id: string,
    payload: Partial<SaveBannerPayload>
  ): Observable<{ success: boolean; data?: Banner; message?: string }> {
    return this.http
      .patch<ApiResponse<Banner>>(`${environment.apiUrl}/banners/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => ({ success: true, data: res?.data })),
        catchError((error) =>
          of({
            success: false,
            message: error?.error?.error || 'Không thể cập nhật banner lúc này.',
          })
        )
      );
  }

  deleteBanner(id: string): Observable<{ success: boolean; data?: Banner }> {
    return this.http
      .delete<ApiResponse<Banner>>(`${environment.apiUrl}/banners/${encodeURIComponent(id)}`)
      .pipe(
        map((res) => ({ success: res?.success ?? true, data: res?.data })),
        catchError(() => of({ success: false }))
      );
  }
}
