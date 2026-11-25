/**
 * @file payment-method-api.service.ts
 * @description Domain API Service cho Phương thức thanh toán động (ERD Bảng 3.1: payment_methods).
 */

import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, map, tap, take } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../models/api-response.model';
import { PaymentMethod, FALLBACK_PAYMENT_METHODS } from '../../models/payment-method.model';

@Injectable({ providedIn: 'root' })
export class PaymentMethodApiService {
  private readonly http = inject(HttpClient);

  readonly paymentMethods = signal<PaymentMethod[]>(FALLBACK_PAYMENT_METHODS);

  fetchPaymentMethods(includeInactive = false): Observable<PaymentMethod[]> {
    const query = includeInactive ? '?includeInactive=true' : '';
    return this.http.get<ApiResponse<PaymentMethod[]>>(`${environment.apiUrl}/payment-methods${query}`).pipe(
      map((res) => res?.data || []),
      tap((data) => {
        if (Array.isArray(data) && data.length > 0) {
          this.paymentMethods.set(includeInactive ? data.filter((m) => m.isActive) : data);
        }
      }),
      catchError(() => of(this.paymentMethods()))
    );
  }

  createPaymentMethod(payload: Partial<PaymentMethod>): Observable<PaymentMethod> {
    return this.http.post<ApiResponse<PaymentMethod>>(`${environment.apiUrl}/payment-methods`, payload).pipe(
      map((res) => {
        if (!res?.data) throw new Error('Không nhận được dữ liệu phương thức thanh toán sau khi tạo.');
        return res.data;
      }),
      tap(() => this.fetchPaymentMethods(false).pipe(take(1)).subscribe())
    );
  }

  updatePaymentMethod(id: string, payload: Partial<PaymentMethod>): Observable<PaymentMethod> {
    return this.http
      .patch<ApiResponse<PaymentMethod>>(`${environment.apiUrl}/payment-methods/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => {
          if (!res?.data) throw new Error('Không nhận được dữ liệu phương thức thanh toán sau khi cập nhật.');
          return res.data;
        }),
        tap(() => this.fetchPaymentMethods(false).pipe(take(1)).subscribe())
      );
  }

  togglePaymentMethod(id: string, isActive: boolean): Observable<PaymentMethod> {
    return this.http
      .patch<ApiResponse<PaymentMethod>>(
        `${environment.apiUrl}/payment-methods/${encodeURIComponent(id)}/toggle`,
        { isActive }
      )
      .pipe(
        map((res) => {
          if (!res?.data) throw new Error('Không thể cập nhật trạng thái phương thức thanh toán.');
          return res.data;
        }),
        tap(() => this.fetchPaymentMethods(false).pipe(take(1)).subscribe())
      );
  }
}
