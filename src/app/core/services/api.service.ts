/**
 * @file api.service.ts
 * @description Centralized API Data Service cho Authentic Haute Parfumerie.
 * Cung cấp luồng dữ liệu phản ứng (Reactive Signals) cho Danh mục Nước hoa,
 * Nhà hương (Brands), Đơn hàng đa kênh (Online & POS), và Trạm San Chiết.
 */

import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, catchError, tap, map, fromEvent, take } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Product, normalizeProduct } from '../models/product.model';
import { Category } from '../models/category.model';
import { FragranceNote } from '../models/fragrance.model';
import { CustomerReview } from '../models/review.model';
import { Article } from '../models/article.model';
import { Voucher } from '../models/voucher.model';
import { BrandInfo, normalizeBrand } from '../models/brand.model';
import { Order, OrderDecantStatus, OrderChannel, DecantOrderItem, CustomerOrderInfo, PaymentStatus, VatInvoiceInfo, GiftPackagingSelection } from '../models/order.model';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { ApiResponse, PaginatedResponse } from '../models/api-response.model';
import { PaymentMethod, FALLBACK_PAYMENT_METHODS } from '../models/payment-method.model';

/** Bộ lọc tìm kiếm sản phẩm */
export interface ProductFilter {
  query?: string;
  brand?: string;
  concentration?: string;
  gender?: string;
  minPrice?: number;
  maxPrice?: number;
  isFeatured?: boolean;
  includeInactive?: boolean;
  sortBy?: 'price-asc' | 'price-desc' | 'rating' | 'name' | 'newest';
}

/** Dữ liệu đầu vào để tạo mới đơn hàng */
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
  /** Thông tin xuất hóa đơn VAT điện tử */
  vatInvoice?: VatInvoiceInfo;
  /** Dịch vụ gói quà tặng Bespoke & thiệp niêm phong sáp đỏ (FT-05) */
  giftPackaging?: GiftPackagingSelection;
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly storage = inject(StorageService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    if (typeof window !== 'undefined') {
      // Xóa cache sản phẩm cũ trong localStorage để chỉ nạp trực tiếp từ MongoDB
      this.storage.removeItem(STORAGE_KEYS.PRODUCTS_CATALOG);

      fromEvent(window, 'online')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          this.syncPendingOrders();
        });
      // Tự động tải dữ liệu danh mục công khai đồng bộ từ Backend REST API (MongoDB)
      // Không nạp toàn bộ đơn hàng cho khách vãng lai (chống rò rỉ dữ liệu PII)
      this.fetchProducts().pipe(take(1)).subscribe();
      this.fetchBrands().pipe(take(1)).subscribe();
      this.fetchPaymentMethods().pipe(take(1)).subscribe();

      // Chỉ đồng bộ đơn hàng nếu phiên hiện tại đã đăng nhập
      const activeSession = this.storage.getItem<{ token?: string } | null>(STORAGE_KEYS.USER_SESSION, null);
      if (activeSession?.token) {
        this.fetchOrders().pipe(take(1)).subscribe();
        setTimeout(() => this.syncPendingOrders(), 3000);
      }
    }
  }

  /**
   * Kho sản phẩm nước hoa chính (Signal)
   * Đồng bộ thời gian thực 100% từ MongoDB qua REST API /api/v1/perfumes
   */
  readonly products = signal<Product[]>([]);

  /** Danh sách các nhà hương Niche nổi tiếng thế giới nạp từ MongoDB */
  readonly brands = signal<BrandInfo[]>([]);

  /**
   * Danh mục phương thức thanh toán động nạp từ MongoDB qua /api/v1/payment-methods (ERD Bảng 3.1)
   */
  readonly paymentMethods = signal<PaymentMethod[]>(FALLBACK_PAYMENT_METHODS);

  /**
   * Danh sách đơn hàng nạp từ MongoDB qua /api/v1/orders (chỉ lưu trong bộ nhớ phiên, không ghi localStorage)
   */
  readonly orders = signal<Order[]>([]);

  /** Cờ trạng thái đang tải dữ liệu */
  readonly isLoading = signal<boolean>(false);

  /** Danh sách sản phẩm tiêu biểu (Featured) */
  readonly featuredProducts = computed<Product[]>(() => {
    return this.products().filter((p) => p.isFeatured && p.isActive);
  });

  /** Danh sách các thương hiệu nổi bật */
  readonly featuredBrands = computed<BrandInfo[]>(() => {
    return this.brands().filter((b) => b.isFeatured);
  });

  /**
   * Lấy danh sách sản phẩm theo bộ lọc tuỳ biến
   */
  getFilteredProducts(filter?: ProductFilter): Product[] {
    let list = [...this.products().filter((p) => p.isActive)];

    if (!filter) {
      return list;
    }

    if (filter.query && filter.query.trim()) {
      const q = filter.query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.scentNotes.top.some((note) => note.toLowerCase().includes(q)) ||
          p.scentNotes.middle.some((note) => note.toLowerCase().includes(q)) ||
          p.scentNotes.base.some((note) => note.toLowerCase().includes(q))
      );
    }

    if (filter.brand && filter.brand !== 'all') {
      list = list.filter((p) => p.brand.toLowerCase() === filter.brand?.toLowerCase());
    }

    if (filter.concentration && filter.concentration !== 'all') {
      list = list.filter((p) => p.concentration.toLowerCase() === filter.concentration?.toLowerCase());
    }

    if (filter.gender && filter.gender !== 'all') {
      list = list.filter((p) => p.gender.toLowerCase() === filter.gender?.toLowerCase());
    }

    if (filter.minPrice !== undefined && filter.minPrice > 0) {
      list = list.filter((p) => p.fullboxPrice >= (filter.minPrice ?? 0));
    }

    if (filter.maxPrice !== undefined && filter.maxPrice > 0) {
      list = list.filter((p) => p.fullboxPrice <= (filter.maxPrice ?? 0));
    }

    if (filter.isFeatured) {
      list = list.filter((p) => p.isFeatured);
    }

    // Sắp xếp
    if (filter.sortBy) {
      switch (filter.sortBy) {
        case 'price-asc':
          list.sort((a, b) => a.fullboxPrice - b.fullboxPrice);
          break;
        case 'price-desc':
          list.sort((a, b) => b.fullboxPrice - a.fullboxPrice);
          break;
        case 'rating':
          list.sort((a, b) => b.rating - a.rating);
          break;
        case 'name':
          list.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case 'newest':
          list.sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));
          break;
      }
    }

    return list;
  }

  /**
   * Tìm sản phẩm theo ID
   */
  getProductById(id: string): Product | undefined {
    return this.products().find((p) => p.id === id || p.slug === id);
  }

  /**
   * Tìm sản phẩm theo Barcode (quét qua máy POS)
   */
  findProductByBarcode(barcode: string): { product: Product; variantIndex: number } | null {
    for (const product of this.products()) {
      const idx = product.variants.findIndex((v) => v.barcode === barcode);
      if (idx !== -1) {
        return { product, variantIndex: idx };
      }
    }
    return null;
  }

  /**
   * Cập nhật thông tin sản phẩm hoặc cấu hình giá
   */
  updateProduct(updated: Product): void {
    this.products.update((list) => {
      const idx = list.findIndex((p) => p.id === updated.id);
      if (idx === -1) {
        return [...list, updated];
      }
      const copy = [...list];
      copy[idx] = updated;
      return copy;
    });
  }

  /**
   * Lấy chi tiết thông tin nhà hương theo ID
   */
  getBrandById(id: string): BrandInfo | undefined {
    return this.brands().find((b) => b.id === id);
  }

  /**
   * Lấy chi tiết thông tin nhà hương theo Slug
   */
  getBrandBySlug(slug: string): BrandInfo | undefined {
    return this.brands().find((b) => b.slug === slug);
  }

  /**
   * Tìm kiếm đơn hàng theo ID
   */
  getOrderById(orderId: string): Order | undefined {
    return this.orders().find((o) => o.id === orderId);
  }

  /**
   * Tìm kiếm đơn hàng linh hoạt theo Mã Đơn (ORD-...) hoặc Mã Vận Đơn Bưu Chính (GRAB-..., GHN-...)
   */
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

  /**
   * Tra cứu đơn hàng thời gian thực từ MongoDB theo orderCode, id hoặc trackingNumber (Bảng 3.3 ERD)
   */
  trackOrder(query: string): Observable<Order | null> {
    const q = query.trim();
    if (!q) return of(null);

    return this.http
      .get<ApiResponse<Order>>(`${environment.apiUrl}/orders/track/${encodeURIComponent(q)}`)
      .pipe(
        map((res) => {
          if (res?.data) {
            const found = res.data;
            this.orders.update((list) => {
              const idx = list.findIndex((o) => o.id === found.id);
              if (idx === -1) return [found, ...list];
              const copy = [...list];
              copy[idx] = found;
              return copy;
            });
            return found;
          }
          return this.findOrder(q) || null;
        }),
        catchError((error) => {
          console.warn(`[ApiService] Không tìm thấy đơn hàng trên server (${q}):`, error?.message);
          return of(this.findOrder(q) || null);
        })
      );
  }

  /**
   * Tạo mới một đơn hàng (Online hoặc POS)
   */
  createOrder(dto: CreateOrderDto): Order {
    const timestamp = Date.now();
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = dto.orderChannel === 'POS' ? 'HD-POS' : 'ORD-ONL';
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const orderId = `${prefix}-${dateStr}-${randomSuffix}`;

    const isExpress =
      dto.shippingMethod === 'express_2h' ||
      dto.customer.customerNote?.includes('HỎA TỐC');
    const carrierCode = isExpress ? 'GRAB-AUT' : 'GHN-AUT';
    const trackingNumber = `${carrierCode}-${dateStr}-${Math.floor(1000 + Math.random() * 9000)}`;
    const carrierName = isExpress
      ? 'Giao Hàng Hỏa Tốc Bảo Ôn 2H (Thùng Giữ Lạnh 20°C)'
      : 'Giao Hàng Nhanh Toàn Quốc (Niêm Phong Sáp Đỏ)';

    const now = new Date();
    const eta = isExpress
      ? `Hôm nay trước ${new Date(now.getTime() + 2 * 60 * 60 * 1000).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
        })} (Giao hỏa tốc 120 phút)`
      : `Dự kiến giao trong 1-2 ngày làm việc (Toàn quốc)`;

    const newOrder: Order = {
      id: orderId,
      orderChannel: dto.orderChannel,
      userId: dto.userId,
      status: dto.status ?? (dto.orderChannel === 'POS' ? 'COMPLETED' : 'PENDING_DECANT'),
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
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      // Vận đơn & Hành trình
      trackingNumber,
      carrierName,
      shippingMethod: isExpress ? 'express_2h' : 'standard',
      estimatedDelivery: eta,
      timelineStep: dto.orderChannel === 'POS' ? 5 : 1, // POS hoàn tất tại quầy; Online bắt đầu bước 1
      packageWeightGrams: 350 + dto.items.length * 45,
      packageSpec:
        'Chai Borosilicate vô trùng, Hộp sơn mài lót nhung, Túi gel giữ lạnh bảo ôn & Niêm phong sáp đỏ',
      vatInvoice: dto.vatInvoice,
      giftPackaging: dto.giftPackaging,
    };

    this.orders.update((list) => [newOrder, ...list]);
    this.storage.setItem(STORAGE_KEYS.ORDERS_HISTORY, this.orders());

    // Kích hoạt đồng bộ đơn hàng lên REST API Backend (asynchronous background sync)
    this.syncOrderToApi(newOrder).pipe(take(1)).subscribe();

    return newOrder;
  }

  /**
   * Cập nhật trạng thái đơn hàng (ví dụ: Chuyển sang DECANTING, DECANTED_COMPLETED, COMPLETED)
   */
  updateOrderStatus(orderId: string, status: OrderDecantStatus): boolean {
    let success = false;
    this.orders.update((list) =>
      list.map((o) => {
        if (o.id === orderId) {
          success = true;
          return {
            ...o,
            status,
            updatedAt: new Date().toISOString(),
          };
        }
        return o;
      })
    );

    if (success) {
      this.storage.setItem(STORAGE_KEYS.ORDERS_HISTORY, this.orders());
      this.syncOrderStatusToApi(orderId, status).pipe(take(1)).subscribe();
    }
    return success;
  }

  /**
   * Đánh dấu hoàn tất san chiết cho một món chiết cụ thể trong đơn hàng
   */
  markOrderItemExtracted(
    orderId: string,
    itemId: string,
    technicianName: string = 'Kỹ thuật viên Lab'
  ): boolean {
    let success = false;
    this.orders.update((list) =>
      list.map((o) => {
        if (o.id === orderId) {
          const updatedItems = o.items.map((item) => {
            if (item.itemId === itemId) {
              success = true;
              return {
                ...item,
                isExtracted: true,
                extractedAt: new Date().toISOString(),
                technicianName,
              };
            }
            return item;
          });

          // Nếu tất cả các món đều đã chiết xong -> tự động chuyển trạng thái đơn sang DECANTED_COMPLETED
          const allExtracted = updatedItems.every((it) => it.isExtracted);
          const newStatus = allExtracted ? ('DECANTED_COMPLETED' as const) : o.status;

          return {
            ...o,
            items: updatedItems,
            status: newStatus,
            updatedAt: new Date().toISOString(),
          };
        }
        return o;
      })
    );

    if (success) {
      this.storage.setItem(STORAGE_KEYS.ORDERS_HISTORY, this.orders());
    }
    return success;
  }

  /**
   * Ghi nhận đã in hóa đơn nhiệt K80
   */
  recordReceiptPrint(orderId: string): void {
    this.orders.update((list) =>
      list.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            receiptPrintCount: o.receiptPrintCount + 1,
            receiptPrintedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
        }
        return o;
      })
    );
    this.storage.setItem(STORAGE_KEYS.ORDERS_HISTORY, this.orders());
  }

  // ==========================================
  // REST API ASYNCHRONOUS BACKEND INTEGRATION
  // ==========================================

  /**
   * Tải danh mục sản phẩm trực tiếp từ Backend REST API (MongoDB)
   */
  fetchProducts(filter?: ProductFilter): Observable<Product[]> {
    this.isLoading.set(true);

    let params = new HttpParams().set('limit', '100');
    if (filter) {
      if (filter.query && filter.query.trim()) params = params.set('search', filter.query.trim());
      if (filter.brand && filter.brand !== 'all') params = params.set('brand', filter.brand);
      if (filter.concentration && filter.concentration !== 'all') params = params.set('concentration', filter.concentration);
      if (filter.gender && filter.gender !== 'all') params = params.set('gender', filter.gender);
      if (filter.minPrice !== undefined && filter.minPrice > 0) params = params.set('minPrice', filter.minPrice.toString());
      if (filter.maxPrice !== undefined && filter.maxPrice > 0) params = params.set('maxPrice', filter.maxPrice.toString());
      if (filter.isFeatured) params = params.set('isFeatured', 'true');
      if (filter.includeInactive) params = params.set('includeInactive', 'true');
      if (filter.sortBy) params = params.set('sortBy', filter.sortBy);
    }

    return this.http
      .get<ApiResponse<Product[]>>(`${environment.apiUrl}/perfumes`, { params })
      .pipe(
        map((response) => {
          const raw = response?.data;
          const items = Array.isArray(raw)
            ? raw
            : (raw as unknown as { items?: Product[] })?.items || [];
          return items.map((p) => normalizeProduct(p));
        }),
        tap((data) => {
          this.products.set(Array.isArray(data) ? data : []);
          this.isLoading.set(false);
        }),
        catchError((error) => {
          console.warn(
            '[ApiService] Không thể kết nối API Sản phẩm (/api/v1/perfumes):',
            error?.message || error
          );
          this.products.set([]);
          this.isLoading.set(false);
          return of([]);
        })
      );
  }

  /**
   * Admin cấu hình giá khuyến mãi cho một biến thể dung tích (ERD Bảng 2.5: volume.sale_price)
   */
  updateVariantSalePrice(
    productId: string,
    variantId: string,
    salePrice: number | null
  ): Observable<Product | null> {
    return this.http
      .patch<ApiResponse<Product>>(
        `${environment.apiUrl}/perfumes/${encodeURIComponent(productId)}/variants/${encodeURIComponent(variantId)}/sale-price`,
        { salePrice }
      )
      .pipe(
        map((response) => (response?.data ? normalizeProduct(response.data) : null)),
        tap((updated) => {
          if (updated) {
            this.updateProduct(updated);
          }
        }),
        catchError((error) => {
          console.warn('[ApiService] Lỗi cập nhật salePrice cho biến thể:', error?.message || error);
          return of(null);
        })
      );
  }

  /**
   * Admin tạo mới sản phẩm nước hoa & biến thể dung tích xuống MongoDB (POST /api/v1/perfumes)
   */
  createPerfumeApi(payload: Record<string, unknown>): Observable<Product | null> {
    return this.http
      .post<ApiResponse<Product>>(`${environment.apiUrl}/perfumes`, payload)
      .pipe(
        map((response) => (response?.data ? normalizeProduct(response.data) : null)),
        tap((created) => {
          if (created) {
            this.products.update((list) => [created, ...list]);
          }
        }),
        catchError((error) => {
          console.warn('[ApiService] Lỗi tạo mới sản phẩm (/api/v1/perfumes):', error?.message || error);
          return of(null);
        })
      );
  }

  /**
   * Admin cập nhật toàn bộ sản phẩm, biến thể, tồn kho & trạng thái xuống MongoDB (PUT /api/v1/perfumes/:id)
   */
  updatePerfumeApi(productId: string, payload: Record<string, unknown>): Observable<Product | null> {
    return this.http
      .put<ApiResponse<Product>>(
        `${environment.apiUrl}/perfumes/${encodeURIComponent(productId)}`,
        payload
      )
      .pipe(
        map((response) => (response?.data ? normalizeProduct(response.data) : null)),
        tap((updated) => {
          if (updated) {
            this.updateProduct(updated);
          }
        }),
        catchError((error) => {
          console.warn('[ApiService] Lỗi cập nhật sản phẩm (/api/v1/perfumes/:id):', error?.message || error);
          return of(null);
        })
      );
  }

  /**
   * Admin xóa sản phẩm khỏi MongoDB (DELETE /api/v1/perfumes/:id)
   */
  deletePerfumeApi(productId: string): Observable<boolean> {
    return this.http
      .delete<ApiResponse<{ id: string }>>(
        `${environment.apiUrl}/perfumes/${encodeURIComponent(productId)}`
      )
      .pipe(
        map((response) => Boolean(response?.success)),
        tap((ok) => {
          if (ok) {
            this.products.update((list) => list.filter((p) => p.id !== productId));
          }
        }),
        catchError((error) => {
          console.warn('[ApiService] Lỗi xóa sản phẩm (/api/v1/perfumes/:id):', error?.message || error);
          return of(false);
        })
      );
  }

  /**
   * Tải danh sách nhà hương Niche từ Backend REST API
   */
  fetchBrands(includeInactive = false): Observable<BrandInfo[]> {
    const url = includeInactive
      ? `${environment.apiUrl}/brands?includeInactive=true`
      : `${environment.apiUrl}/brands`;
    return this.http
      .get<ApiResponse<BrandInfo[]>>(url)
      .pipe(
        map((response) => {
          const raw = response?.data || [];
          return Array.isArray(raw)
            ? raw.map((b) => normalizeBrand(b as Partial<BrandInfo> & Record<string, unknown>))
            : [];
        }),
        tap((data) => {
          this.brands.set(Array.isArray(data) ? data : []);
        }),
        catchError((error) => {
          console.warn(
            '[ApiService] Không thể kết nối API Nhà hương (/api/v1/brands):',
            error?.message || error
          );
          this.brands.set([]);
          return of([]);
        })
      );
  }

  /** Admin tạo mới thương hiệu xuống MongoDB (POST /api/v1/brands) */
  createBrandApi(payload: Record<string, unknown>): Observable<BrandInfo | null> {
    return this.http
      .post<ApiResponse<BrandInfo>>(`${environment.apiUrl}/brands`, payload)
      .pipe(
        map((res) => (res?.data ? normalizeBrand(res.data as Partial<BrandInfo> & Record<string, unknown>) : null)),
        tap((created) => {
          if (created) this.brands.update((list) => [created, ...list]);
        }),
        catchError((err) => {
          console.warn('[ApiService] Lỗi tạo thương hiệu:', err?.message || err);
          return of(null);
        })
      );
  }

  /** Admin cập nhật thương hiệu xuống MongoDB (PUT /api/v1/brands/:id) */
  updateBrandApi(id: string, payload: Record<string, unknown>): Observable<BrandInfo | null> {
    return this.http
      .put<ApiResponse<BrandInfo>>(`${environment.apiUrl}/brands/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => (res?.data ? normalizeBrand(res.data as Partial<BrandInfo> & Record<string, unknown>) : null)),
        tap((updated) => {
          if (updated) {
            this.brands.update((list) => list.map((b) => (b.id === id ? updated : b)));
          }
        }),
        catchError((err) => {
          console.warn('[ApiService] Lỗi cập nhật thương hiệu:', err?.message || err);
          return of(null);
        })
      );
  }

  /**
   * Tải danh mục phương thức thanh toán động từ Backend REST API (ERD Bảng 3.1)
   */
  fetchPaymentMethods(includeInactive = false): Observable<PaymentMethod[]> {
    const query = includeInactive ? '?includeInactive=true' : '';
    return this.http
      .get<ApiResponse<PaymentMethod[]>>(`${environment.apiUrl}/payment-methods${query}`)
      .pipe(
        map((response) => response?.data || []),
        tap((data) => {
          if (Array.isArray(data) && data.length > 0) {
            this.paymentMethods.set(
              includeInactive ? data.filter((m) => m.isActive) : data
            );
          }
        }),
        catchError((error) => {
          console.warn(
            '[ApiService] Không thể kết nối API Phương thức thanh toán (/api/v1/payment-methods), sử dụng cấu hình mặc định:',
            error?.message || error
          );
          return of(this.paymentMethods());
        })
      );
  }

  /**
   * Tạo mới phương thức thanh toán động (Admin - ERD Bảng 3.1)
   */
  createPaymentMethod(payload: Partial<PaymentMethod>): Observable<PaymentMethod> {
    return this.http
      .post<ApiResponse<PaymentMethod>>(`${environment.apiUrl}/payment-methods`, payload)
      .pipe(
        map((response) => {
          if (!response?.data) {
            throw new Error('Không nhận được dữ liệu phương thức thanh toán sau khi tạo.');
          }
          return response.data;
        }),
        tap(() => {
          this.fetchPaymentMethods(false).pipe(take(1)).subscribe();
        })
      );
  }

  /**
   * Cập nhật thông tin phương thức thanh toán (Admin - ERD Bảng 3.1)
   */
  updatePaymentMethod(id: string, payload: Partial<PaymentMethod>): Observable<PaymentMethod> {
    return this.http
      .patch<ApiResponse<PaymentMethod>>(
        `${environment.apiUrl}/payment-methods/${encodeURIComponent(id)}`,
        payload
      )
      .pipe(
        map((response) => {
          if (!response?.data) {
            throw new Error('Không nhận được dữ liệu phương thức thanh toán sau khi cập nhật.');
          }
          return response.data;
        }),
        tap(() => {
          this.fetchPaymentMethods(false).pipe(take(1)).subscribe();
        })
      );
  }

  /**
   * Bật / Tắt trạng thái hoạt động của phương thức thanh toán (Admin - ERD Bảng 3.1)
   */
  togglePaymentMethod(id: string, isActive: boolean): Observable<PaymentMethod> {
    return this.http
      .patch<ApiResponse<PaymentMethod>>(
        `${environment.apiUrl}/payment-methods/${encodeURIComponent(id)}/toggle`,
        { isActive }
      )
      .pipe(
        map((response) => {
          if (!response?.data) {
            throw new Error('Không thể cập nhật trạng thái phương thức thanh toán.');
          }
          return response.data;
        }),
        tap(() => {
          this.fetchPaymentMethods(false).pipe(take(1)).subscribe();
        })
      );
  }

  /**
   * Tải danh sách đơn hàng từ Backend REST API (với fallback cache cục bộ)
   */
  fetchOrders(): Observable<Order[]> {
    this.isLoading.set(true);
    return this.http
      .get<ApiResponse<Order[]>>(`${environment.apiUrl}/orders?limit=100`)
      .pipe(
        map((response) => {
          const raw = response?.data;
          return Array.isArray(raw)
            ? raw
            : (raw as unknown as { items?: Order[] })?.items || [];
        }),
        tap((data) => {
          if (Array.isArray(data) && data.length > 0) {
            this.orders.set(data);
            this.storage.setItem(STORAGE_KEYS.ORDERS_HISTORY, data);
          }
          this.isLoading.set(false);
        }),
        catchError((error) => {
          console.warn(
            '[ApiService] Không thể kết nối API Đơn hàng (/api/v1/orders), sử dụng dữ liệu cục bộ:',
            error?.message || error
          );
          this.isLoading.set(false);
          return of(this.orders());
        })
      );
  }

  /**
   * Gửi đồng bộ đơn hàng lên REST API Backend
   */
  syncOrderToApi(order: Order): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${environment.apiUrl}/orders`, order)
      .pipe(
        map((response) => response?.data || order),
        tap((saved) => {
          console.log(`[ApiService] Đã đồng bộ đơn hàng #${saved.id} lên máy chủ thành công.`);
        }),
        catchError((error) => {
          if (error?.status === 409) {
            console.log(`[ApiService] Đơn hàng #${order.id} đã tồn tại trên máy chủ.`);
            return of(order);
          }
          console.warn(
            `[ApiService] Không thể gửi đơn #${order.id} lên API (Lưu tạm vào hàng đợi ngoại tuyến):`,
            error?.message || error
          );
          const queue = this.storage.getItem<Order[]>(STORAGE_KEYS.PENDING_ORDERS_SYNC, []);
          if (!queue.some((o) => o.id === order.id)) {
            this.storage.setItem(STORAGE_KEYS.PENDING_ORDERS_SYNC, [...queue, order]);
          }
          return of(order);
        })
      );
  }

  /**
   * Cập nhật trạng thái đơn hàng, trạng thái thanh toán, mã vận đơn hoặc lý do hủy lên REST API (ERD Bảng 3.3)
   */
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
      .patch<ApiResponse<Order>>(`${environment.apiUrl}/orders/${orderId}/status`, payload)
      .pipe(
        map((res) => res?.data || null),
        tap((updated) => {
          if (updated) {
            this.orders.update((list) => list.map((o) => (o.id === orderId ? updated : o)));
            this.storage.setItem(STORAGE_KEYS.ORDERS_HISTORY, this.orders());
          }
        }),
        catchError((error) => {
          console.warn(`[ApiService] Không thể cập nhật đơn hàng #${orderId}:`, error?.message || error);
          return of(null);
        })
      );
  }

  /**
   * Cập nhật trạng thái đơn hàng lên REST API
   */
  syncOrderStatusToApi(orderId: string, status: OrderDecantStatus): Observable<{ success: boolean }> {
    return this.http
      .patch<ApiResponse<Order>>(`${environment.apiUrl}/orders/${orderId}/status`, { status })
      .pipe(
        map((response) => ({ success: response?.success ?? true })),
        catchError((error) => {
          console.warn(
            `[ApiService] Không thể cập nhật trạng thái đơn #${orderId} lên API:`,
            error?.message || error
          );
          return of({ success: false });
        })
      );
  }

  /**
   * Đồng bộ các đơn hàng tồn đọng trong hàng đợi ngoại tuyến lên máy chủ khi có mạng
   */
  syncPendingOrders(): void {
    const queue = this.storage.getItem<Order[]>(STORAGE_KEYS.PENDING_ORDERS_SYNC, []);
    if (!queue || queue.length === 0) return;

    console.log(`[ApiService] Đang đồng bộ ${queue.length} đơn hàng ngoại tuyến lên máy chủ...`);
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
          } else {
            console.warn(
              `[ApiService] Đồng bộ đơn #${pendingOrder.id} thất bại, sẽ thử lại sau:`,
              err.message
            );
          }
        },
      });
    }
  }

  /**
   * Lấy danh sách danh mục định dạng sản phẩm thương mại (ERD Bảng 2.2: categories)
   */
  getCategories(includeInactive = false): Observable<Category[]> {
    const url = includeInactive
      ? `${environment.apiUrl}/categories?includeInactive=true`
      : `${environment.apiUrl}/categories`;
    return this.http
      .get<ApiResponse<Category[]>>(url)
      .pipe(
        map((res) => res?.data || []),
        catchError((error) => {
          console.warn('[ApiService] Không thể lấy danh mục từ API:', error);
          return of([]);
        })
      );
  }

  /** Admin tạo mới danh mục xuống MongoDB (POST /api/v1/categories) */
  createCategoryApi(payload: Record<string, unknown>): Observable<Category | null> {
    return this.http
      .post<ApiResponse<Category>>(`${environment.apiUrl}/categories`, payload)
      .pipe(
        map((res) => res?.data || null),
        catchError((err) => {
          console.warn('[ApiService] Lỗi tạo danh mục:', err?.message || err);
          return of(null);
        })
      );
  }

  /** Admin cập nhật danh mục xuống MongoDB (PUT /api/v1/categories/:id) */
  updateCategoryApi(id: string, payload: Record<string, unknown>): Observable<Category | null> {
    return this.http
      .put<ApiResponse<Category>>(`${environment.apiUrl}/categories/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => res?.data || null),
        catchError((err) => {
          console.warn('[ApiService] Lỗi cập nhật danh mục:', err?.message || err);
          return of(null);
        })
      );
  }

  /** Lấy danh mục nốt hương chuẩn từ MongoDB (ERD Bảng 2.6: fragrance) */
  getFragrances(includeInactive = false): Observable<FragranceNote[]> {
    const url = includeInactive
      ? `${environment.apiUrl}/fragrances?includeInactive=true`
      : `${environment.apiUrl}/fragrances`;
    return this.http
      .get<ApiResponse<FragranceNote[]>>(url)
      .pipe(
        map((res) => res?.data || []),
        catchError((err) => {
          console.warn('[ApiService] Không thể lấy danh mục nốt hương (/api/v1/fragrances):', err?.message || err);
          return of([]);
        })
      );
  }

  /** Admin tạo mới nốt hương xuống MongoDB (POST /api/v1/fragrances) */
  createFragranceApi(payload: Record<string, unknown>): Observable<FragranceNote | null> {
    return this.http
      .post<ApiResponse<FragranceNote>>(`${environment.apiUrl}/fragrances`, payload)
      .pipe(
        map((res) => res?.data || null),
        catchError((err) => {
          console.warn('[ApiService] Lỗi tạo nốt hương:', err?.message || err);
          return of(null);
        })
      );
  }

  /** Admin cập nhật nốt hương xuống MongoDB (PUT /api/v1/fragrances/:id) */
  updateFragranceApi(id: string, payload: Record<string, unknown>): Observable<FragranceNote | null> {
    return this.http
      .put<ApiResponse<FragranceNote>>(
        `${environment.apiUrl}/fragrances/${encodeURIComponent(id)}`,
        payload
      )
      .pipe(
        map((res) => res?.data || null),
        catchError((err) => {
          console.warn('[ApiService] Lỗi cập nhật nốt hương:', err?.message || err);
          return of(null);
        })
      );
  }

  /**
   * Lấy danh sách đánh giá sản phẩm (Verified Reviews)
   */
  getReviewsByProduct(productId: string): Observable<CustomerReview[]> {
    return this.http
      .get<ApiResponse<CustomerReview[]>>(`${environment.apiUrl}/reviews/product/${productId}`)
      .pipe(
        map((res) => res?.data || []),
        catchError((error) => {
          console.warn(`[ApiService] Không thể lấy đánh giá cho sản phẩm #${productId}:`, error);
          return of([]);
        })
      );
  }

  /**
   * Gửi đánh giá sản phẩm từ đơn hàng hoàn tất (Bảng 3.5 & 3.6 ERD)
   */
  createReview(data: {
    userId: string;
    userName: string;
    userAvatar?: string;
    productId: string;
    orderDetailId: string;
    rating: number;
    comment: string;
    images?: string[];
  }): Observable<{ success: boolean; data?: CustomerReview; message?: string }> {
    return this.http
      .post<ApiResponse<CustomerReview>>(`${environment.apiUrl}/reviews`, data)
      .pipe(
        map((res) => ({ success: true, data: res?.data })),
        catchError((error) => {
          const msg = error?.error?.error || 'Không thể gửi đánh giá lúc này.';
          return of({ success: false, message: msg });
        })
      );
  }

  /**
   * Lấy toàn bộ danh sách đánh giá cho Quản trị viên (Admin Moderation)
   */
  getAllReviews(status?: string): Observable<CustomerReview[]> {
    const url = status && status !== 'all'
      ? `${environment.apiUrl}/reviews?status=${status}`
      : `${environment.apiUrl}/reviews`;

    return this.http.get<ApiResponse<CustomerReview[]>>(url).pipe(
      map((res) => res?.data || []),
      catchError((error) => {
        console.warn('[ApiService] Không thể kết nối API Đánh giá (/api/v1/reviews):', error);
        return of([]);
      })
    );
  }

  /**
   * Cập nhật trạng thái duyệt đánh giá (approved, pending, hidden)
   */
  updateReviewStatus(
    id: string,
    status: 'approved' | 'pending' | 'hidden'
  ): Observable<{ success: boolean }> {
    return this.http
      .patch<ApiResponse<CustomerReview>>(`${environment.apiUrl}/reviews/${id}/status`, { status })
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError((error) => {
          console.warn(`[ApiService] Lỗi cập nhật trạng thái review #${id}:`, error);
          return of({ success: false });
        })
      );
  }

  /**
   * Gửi phản hồi từ Cố vấn Sommelier cho bài đánh giá
   */
  replyReview(id: string, adminReply: string): Observable<{ success: boolean }> {
    return this.http
      .patch<ApiResponse<CustomerReview>>(`${environment.apiUrl}/reviews/${id}/reply`, {
        adminReply,
      })
      .pipe(
        map((res) => ({ success: res?.success ?? true })),
        catchError((error) => {
          console.warn(`[ApiService] Lỗi phản hồi review #${id}:`, error);
          return of({ success: false });
        })
      );
  }

  /**
   * Xóa vĩnh viễn bài đánh giá
   */
  deleteReview(id: string): Observable<{ success: boolean }> {
    return this.http.delete<ApiResponse<unknown>>(`${environment.apiUrl}/reviews/${id}`).pipe(
      map((res) => ({ success: res?.success ?? true })),
      catchError((error) => {
        console.warn(`[ApiService] Lỗi xóa review #${id}:`, error);
        return of({ success: false });
      })
    );
  }

  /**
   * Tải danh sách bài viết cẩm nang mùi hương (Atelier Journal)
   */
  fetchArticles(category?: string): Observable<Article[]> {
    const url =
      category && category !== 'all'
        ? `${environment.apiUrl}/articles?category=${category}`
        : `${environment.apiUrl}/articles`;

    return this.http.get<ApiResponse<Article[]>>(url).pipe(
      map((res) => res?.data || []),
      catchError((error) => {
        console.warn('[ApiService] Không thể tải bài viết từ API:', error);
        return of([]);
      })
    );
  }

  /**
   * Tạo mới bài viết Tin tức / Blog trên MongoDB (Admin only)
   */
  createArticle(payload: Partial<Article>): Observable<Article | null> {
    return this.http.post<ApiResponse<Article>>(`${environment.apiUrl}/articles`, payload).pipe(
      map((res) => res?.data || null),
      catchError((error) => {
        console.warn('[ApiService] Không thể tạo bài viết trên API:', error);
        return of(null);
      })
    );
  }

  /**
   * Cập nhật nội dung hoặc trạng thái ẩn/hiện bài viết trên MongoDB (Admin only)
   */
  updateArticle(id: string, payload: Partial<Article>): Observable<Article | null> {
    return this.http
      .patch<ApiResponse<Article>>(`${environment.apiUrl}/articles/${id}`, payload)
      .pipe(
        map((res) => res?.data || null),
        catchError((error) => {
          console.warn(`[ApiService] Không thể cập nhật bài viết #${id}:`, error);
          return of(null);
        })
      );
  }

  /**
   * Xóa bài viết khỏi MongoDB (Admin only)
   */
  deleteArticle(id: string): Observable<{ success: boolean }> {
    return this.http.delete<ApiResponse<unknown>>(`${environment.apiUrl}/articles/${id}`).pipe(
      map((res) => ({ success: res?.success ?? true })),
      catchError((error) => {
        console.warn(`[ApiService] Không thể xóa bài viết #${id}:`, error);
        return of({ success: false });
      })
    );
  }

  /**
   * Tải danh sách mã ưu đãi & chính sách voucher
   */
  fetchVouchers(): Observable<Voucher[]> {
    return this.http.get<ApiResponse<Voucher[]>>(`${environment.apiUrl}/vouchers`).pipe(
      map((res) => res?.data || []),
      catchError((error) => {
        console.warn('[ApiService] Không thể tải danh sách vouchers từ API:', error);
        return of([]);
      })
    );
  }

  /**
   * Tạo mã ưu đãi mới trên hệ thống
   */
  createVoucher(voucher: Partial<Voucher>): Observable<Voucher | null> {
    return this.http.post<ApiResponse<Voucher>>(`${environment.apiUrl}/vouchers`, voucher).pipe(
      map((res) => res?.data || null),
      catchError((error) => {
        console.warn('[ApiService] Không thể tạo voucher trên API:', error);
        return of(null);
      })
    );
  }

  /**
   * Cập nhật thông tin hoặc bật/tắt trạng thái voucher trên MongoDB
   */
  updateVoucher(id: string, voucher: Partial<Voucher>): Observable<Voucher | null> {
    return this.http.patch<ApiResponse<Voucher>>(`${environment.apiUrl}/vouchers/${id}`, voucher).pipe(
      map((res) => res?.data || null),
      catchError((error) => {
        console.warn(`[ApiService] Không thể cập nhật voucher #${id}:`, error);
        return of(null);
      })
    );
  }

  /**
   * Xóa mã ưu đãi
   */
  deleteVoucher(id: string): Observable<{ success: boolean }> {
    return this.http.delete<ApiResponse<unknown>>(`${environment.apiUrl}/vouchers/${id}`).pipe(
      map((res) => ({ success: res?.success ?? true })),
      catchError((error) => {
        console.warn(`[ApiService] Không thể xóa voucher #${id}:`, error);
        return of({ success: false });
      })
    );
  }
}

