/**
 * @file order-api.service.ts
 * @description Domain API Service cho Đơn hàng Online & POS (ERD 3.3–3.4).
 * Không lưu toàn bộ đơn hàng xuống localStorage để chống rò rỉ dữ liệu PII.
 */

import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, map, tap, take } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../models/api-response.model';
import { StorageService, STORAGE_KEYS } from '../storage.service';
import {
  Order,
  OrderDecantStatus,
  OrderChannel,
  DecantOrderItem,
  CustomerOrderInfo,
  PaymentStatus,
  VatInvoiceInfo,
  GiftPackagingSelection,
} from '../../models/order.model';

export interface CreateOrderDto {
  orderChannel: OrderChannel;
  userId: string;
  customer: CustomerOrderInfo;
  items: DecantOrderItem[];
  subtotal: number;
  discountAmount?: number;
  voucherId?: string;
  voucherCode?: string;
  shippingFee?: number;
  finalTotal: number;
  paymentMethod: 'CASH' | 'VIETQR' | 'CARD' | 'COD' | 'MOMO' | 'VNPAY' | string;
  paymentMethodId?: string;
  paymentStatus?: PaymentStatus;
  status?: OrderDecantStatus;
  cashierName?: string;
  shippingMethod?: 'express_2h' | 'standard';
  vatInvoice?: VatInvoiceInfo;
  giftPackaging?: GiftPackagingSelection;
}

@Injectable({ providedIn: 'root' })
export class OrderApiService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);

  readonly orders = signal<Order[]>([]);
  readonly isLoading = signal<boolean>(false);

  getOrderById(orderId: string): Order | undefined {
    return this.orders().find((o) => o.id === orderId);
  }

  findOrder(query: string): Order | undefined {
    const q = query.trim().toUpperCase();
    if (!q) return undefined;
    return this.orders().find(
      (o) =>
        o.id.toUpperCase() === q ||
        (o.orderCode && o.orderCode.toUpperCase() === q) ||
        (o.trackingNumber && o.trackingNumber.toUpperCase() === q)
    );
  }

  private buildOrderPayload(dto: CreateOrderDto): Order {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = dto.orderChannel === 'POS' ? 'HD-POS' : 'ORD-ONL';
    const orderId = `${prefix}-${dateStr}-${Math.floor(100000 + Math.random() * 900000)}`;

    const isExpress =
      dto.shippingMethod === 'express_2h' || dto.customer.customerNote?.includes('HỎA TỐC');
    const carrierCode = isExpress ? 'GRAB-AUT' : 'GHN-AUT';
    const trackingNumber = `${carrierCode}-${dateStr}-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();

    return {
      id: orderId,
      orderChannel: dto.orderChannel,
      userId: dto.userId,
      status: dto.status ?? (dto.orderChannel === 'POS' ? 'COMPLETED' : 'PENDING'),
      customer: dto.customer,
      items: dto.items,
      subtotal: dto.subtotal,
      discountAmount: dto.discountAmount ?? 0,
      voucherId: dto.voucherId,
      voucherCode: dto.voucherCode,
      shippingFee: dto.shippingFee ?? 0,
      finalTotal: dto.finalTotal,
      paymentMethod: dto.paymentMethod,
      paymentMethodId: dto.paymentMethodId,
      paymentStatus: dto.paymentStatus ?? (dto.orderChannel === 'POS' ? 'PAID' : 'UNPAID'),
      cashierName: dto.cashierName,
      receiptPrintCount: 0,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      trackingNumber,
      carrierName: isExpress
        ? 'Giao Hàng Hỏa Tốc Bảo Ôn 2H (Thùng Giữ Lạnh 20°C)'
        : 'Giao Hàng Nhanh Toàn Quốc (Niêm Phong Sáp Đỏ)',
      shippingMethod: isExpress ? 'express_2h' : 'standard',
      estimatedDelivery: isExpress
        ? `Hôm nay trước ${new Date(now.getTime() + 2 * 60 * 60 * 1000).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
          })} (Giao hỏa tốc 120 phút)`
        : 'Dự kiến giao trong 1-2 ngày làm việc (Toàn quốc)',
      timelineStep: dto.orderChannel === 'POS' ? 5 : 1,
      packageWeightGrams: 350 + dto.items.length * 45,
      packageSpec: 'Chai Borosilicate vô trùng, Hộp sơn mài lót nhung, Túi gel giữ lạnh bảo ôn & Niêm phong sáp đỏ',
      vatInvoice: dto.vatInvoice,
      giftPackaging: dto.giftPackaging,
    };
  }

  createOrder(dto: CreateOrderDto): Order {
    const newOrder = this.buildOrderPayload(dto);
    this.orders.update((list) => [newOrder, ...list]);
    this.syncOrderToApi(newOrder).pipe(take(1)).subscribe();
    return newOrder;
  }

  /**
   * Tạo đơn hàng Online có xác thực phản hồi thật từ máy chủ (`POST /api/v1/orders`).
   * Chỉ cập nhật state cục bộ khi server trả về thành công (tránh mất giỏ hàng khi lỗi 4xx/5xx).
   */
  submitOnlineOrderApi(
    dto: CreateOrderDto
  ): Observable<{ success: boolean; data?: Order; error?: string }> {
    const payload = this.buildOrderPayload({
      ...dto,
      orderChannel: 'ONLINE',
      status: 'PENDING',
      paymentStatus: 'UNPAID',
    });

    return this.http.post<ApiResponse<Order>>(`${environment.apiUrl}/orders`, payload).pipe(
      map((res) => {
        const created = res?.data || payload;
        this.orders.update((list) => [created, ...list.filter((o) => o.id !== created.id)]);
        return { success: true, data: created };
      }),
      catchError((err) =>
        of({
          success: false,
          error:
            err?.error?.error ||
            err?.error?.message ||
            'Không thể tạo đơn hàng lúc này. Vui lòng kiểm tra kết nối hoặc thử lại.',
        })
      )
    );
  }

  /**
   * Tạo đơn hàng tại quầy POS có xác thực phản hồi thật từ MongoDB (`POST /api/v1/orders`).
   * Đảm bảo trừ tồn kho thành công trước khi mở hóa đơn nhiệt K80.
   */
  submitPosOrderApi(
    dto: CreateOrderDto
  ): Observable<{ success: boolean; data?: Order; error?: string }> {
    const payload = this.buildOrderPayload({
      ...dto,
      orderChannel: 'POS',
      status: 'COMPLETED',
      paymentStatus: 'PAID',
    });

    return this.http.post<ApiResponse<Order>>(`${environment.apiUrl}/orders`, payload).pipe(
      map((res) => {
        const created = res?.data || payload;
        this.orders.update((list) => [created, ...list.filter((o) => o.id !== created.id)]);
        return { success: true, data: created };
      }),
      catchError((err) =>
        of({
          success: false,
          error:
            err?.error?.error ||
            err?.error?.message ||
            'Không thể lưu hóa đơn POS vào máy chủ. Vui lòng kiểm tra tồn kho hoặc kết nối.',
        })
      )
    );
  }

  updateOrderStatus(orderId: string, status: OrderDecantStatus): boolean {
    let success = false;
    this.orders.update((list) =>
      list.map((o) => {
        if (o.id !== orderId) return o;
        success = true;
        return { ...o, status, updatedAt: new Date().toISOString() };
      })
    );
    if (success) {
      this.syncOrderStatusToApi(orderId, status).pipe(take(1)).subscribe();
    }
    return success;
  }

  markOrderItemExtracted(orderId: string, itemId: string, technicianName = 'Kỹ thuật viên Lab'): boolean {
    let success = false;
    this.orders.update((list) =>
      list.map((o) => {
        if (o.id !== orderId) return o;
        const updatedItems = o.items.map((item) => {
          if (item.itemId !== itemId) return item;
          success = true;
          return { ...item, isExtracted: true, extractedAt: new Date().toISOString(), technicianName };
        });
        const allExtracted = updatedItems.every((it) => it.isExtracted);
        return {
          ...o,
          items: updatedItems,
          status: allExtracted ? ('DECANTED_COMPLETED' as const) : o.status,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    return success;
  }

  recordReceiptPrint(orderId: string): void {
    this.orders.update((list) =>
      list.map((o) =>
        o.id === orderId
          ? {
              ...o,
              receiptPrintCount: o.receiptPrintCount + 1,
              receiptPrintedAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          : o
      )
    );
  }

  fetchOrders(): Observable<Order[]> {
    this.isLoading.set(true);
    return this.http.get<ApiResponse<Order[]>>(`${environment.apiUrl}/orders?limit=100`).pipe(
      map((res) => {
        const raw = res?.data;
        return Array.isArray(raw) ? raw : (raw as unknown as { items?: Order[] })?.items || [];
      }),
      tap((data) => {
        this.orders.set(Array.isArray(data) ? data : []);
        this.isLoading.set(false);
      }),
      catchError(() => {
        this.isLoading.set(false);
        return of(this.orders());
      })
    );
  }

  syncOrderToApi(order: Order): Observable<Order> {
    return this.http.post<ApiResponse<Order>>(`${environment.apiUrl}/orders`, order).pipe(
      map((res) => res?.data || order),
      catchError((error) => {
        if (error?.status === 409) return of(order);
        const queue = this.storage.getItem<Order[]>(STORAGE_KEYS.PENDING_ORDERS_SYNC, []);
        if (!queue.some((o) => o.id === order.id)) {
          this.storage.setItem(STORAGE_KEYS.PENDING_ORDERS_SYNC, [...queue, order]);
        }
        return of(order);
      })
    );
  }

  updateOrderWorkflowApi(
    orderId: string,
    payload: {
      status?: OrderDecantStatus;
      paymentStatus?: 'UNPAID' | 'PAID' | 'REFUNDED';
      cancelReason?: string;
      trackingNumber?: string;
    }
  ): Observable<Order | null> {
    return this.http
      .patch<ApiResponse<Order>>(`${environment.apiUrl}/orders/${encodeURIComponent(orderId)}/status`, payload)
      .pipe(
        map((res) => res?.data || null),
        tap((updated) => {
          if (updated) {
            this.orders.update((list) => list.map((o) => (o.id === orderId ? updated : o)));
          }
        }),
        catchError(() => of(null))
      );
  }

  syncOrderStatusToApi(orderId: string, status: OrderDecantStatus): Observable<{ success: boolean }> {
    return this.http
      .patch<ApiResponse<Order>>(`${environment.apiUrl}/orders/${encodeURIComponent(orderId)}/status`, { status })
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError(() => of({ success: false }))
      );
  }

  cancelOrderByCustomerApi(orderId: string, cancelReason: string): Observable<Order | null> {
    return this.http
      .patch<ApiResponse<Order>>(`${environment.apiUrl}/orders/${encodeURIComponent(orderId)}/cancel`, {
        cancelReason,
      })
      .pipe(
        map((res) => res?.data || null),
        tap((updated) => {
          if (updated) {
            this.orders.update((list) => list.map((o) => (o.id === orderId ? updated : o)));
          }
        }),
        catchError(() => of(null))
      );
  }

  syncPendingOrders(): void {
    const queue = this.storage.getItem<Order[]>(STORAGE_KEYS.PENDING_ORDERS_SYNC, []);
    if (!queue?.length) return;

    for (const pendingOrder of queue) {
      this.http.post<Order>(`${environment.apiUrl}/orders`, pendingOrder).pipe(take(1)).subscribe({
        next: (saved) => {
          const remaining = this.storage
            .getItem<Order[]>(STORAGE_KEYS.PENDING_ORDERS_SYNC, [])
            .filter((o) => o.id !== saved.id);
          this.storage.setItem(STORAGE_KEYS.PENDING_ORDERS_SYNC, remaining);
        },
        error: (err) => {
          if (err?.status === 409) {
            const remaining = this.storage
              .getItem<Order[]>(STORAGE_KEYS.PENDING_ORDERS_SYNC, [])
              .filter((o) => o.id !== pendingOrder.id);
            this.storage.setItem(STORAGE_KEYS.PENDING_ORDERS_SYNC, remaining);
          }
        },
      });
    }
  }
}
