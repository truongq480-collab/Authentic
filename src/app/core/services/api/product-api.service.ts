/**
 * @file product-api.service.ts
 * @description Domain API Service cho Sản phẩm & Biến thể dung tích (ERD 2.3–2.5).
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, catchError, map, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../models/api-response.model';
import { Product, ProductFragranceLink, normalizeProduct } from '../../models/product.model';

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

@Injectable({ providedIn: 'root' })
export class ProductApiService {
  private readonly http = inject(HttpClient);

  readonly products = signal<Product[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly featuredProducts = computed<Product[]>(() =>
    this.products().filter((p) => p.isFeatured && p.isActive)
  );

  getFilteredProducts(filter?: ProductFilter): Product[] {
    let list = [...this.products().filter((p) => p.isActive)];
    if (!filter) return list;

    if (filter.query?.trim()) {
      const q = filter.query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.scentNotes.top.some((n) => n.toLowerCase().includes(q)) ||
          p.scentNotes.middle.some((n) => n.toLowerCase().includes(q)) ||
          p.scentNotes.base.some((n) => n.toLowerCase().includes(q))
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
    if (filter.minPrice && filter.minPrice > 0) {
      list = list.filter((p) => p.fullboxPrice >= filter.minPrice!);
    }
    if (filter.maxPrice && filter.maxPrice > 0) {
      list = list.filter((p) => p.fullboxPrice <= filter.maxPrice!);
    }
    if (filter.isFeatured) list = list.filter((p) => p.isFeatured);

    if (filter.sortBy) {
      switch (filter.sortBy) {
        case 'price-asc': list.sort((a, b) => a.fullboxPrice - b.fullboxPrice); break;
        case 'price-desc': list.sort((a, b) => b.fullboxPrice - a.fullboxPrice); break;
        case 'rating': list.sort((a, b) => b.rating - a.rating); break;
        case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break;
        case 'newest': list.sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0)); break;
      }
    }
    return list;
  }

  getProductById(id: string): Product | undefined {
    return this.products().find((p) => p.id === id || p.slug === id);
  }

  /**
   * Tải trực tiếp chi tiết 1 sản phẩm từ Backend theo ID hoặc Slug.
   * Tránh lỗi race-condition 404 khi người dùng truy cập thẳng URL /products/:id.
   */
  fetchProductById(id: string): Observable<Product | null> {
    const cached = this.getProductById(id);
    if (cached) return of(cached);

    return this.http
      .get<ApiResponse<Product>>(`${environment.apiUrl}/perfumes/${encodeURIComponent(id)}`)
      .pipe(
        map((res) => (res?.data ? normalizeProduct(res.data) : null)),
        tap((found) => {
          if (found) this.updateProduct(found);
        }),
        catchError(() => of(null))
      );
  }

  findProductByBarcode(barcode: string): { product: Product; variantIndex: number } | null {
    for (const product of this.products()) {
      const idx = product.variants.findIndex((v) => v.barcode === barcode);
      if (idx !== -1) return { product, variantIndex: idx };
    }
    return null;
  }

  updateProduct(updated: Product): void {
    this.products.update((list) => {
      const idx = list.findIndex((p) => p.id === updated.id);
      if (idx === -1) return [...list, updated];
      const copy = [...list];
      copy[idx] = updated;
      return copy;
    });
  }

  fetchProducts(filter?: ProductFilter): Observable<Product[]> {
    this.isLoading.set(true);
    let params = new HttpParams().set('limit', '100');
    if (filter) {
      if (filter.query?.trim()) params = params.set('search', filter.query.trim());
      if (filter.brand && filter.brand !== 'all') params = params.set('brand', filter.brand);
      if (filter.concentration && filter.concentration !== 'all') params = params.set('concentration', filter.concentration);
      if (filter.gender && filter.gender !== 'all') params = params.set('gender', filter.gender);
      if (filter.minPrice && filter.minPrice > 0) params = params.set('minPrice', String(filter.minPrice));
      if (filter.maxPrice && filter.maxPrice > 0) params = params.set('maxPrice', String(filter.maxPrice));
      if (filter.isFeatured) params = params.set('isFeatured', 'true');
      if (filter.includeInactive) params = params.set('includeInactive', 'true');
      if (filter.sortBy) params = params.set('sortBy', filter.sortBy);
    }

    return this.http.get<ApiResponse<Product[]>>(`${environment.apiUrl}/perfumes`, { params }).pipe(
      map((res) => {
        const raw = res?.data;
        const items = Array.isArray(raw) ? raw : (raw as unknown as { items?: Product[] })?.items || [];
        return items.map((p) => normalizeProduct(p));
      }),
      tap((data) => {
        this.products.set(data);
        this.isLoading.set(false);
      }),
      catchError(() => {
        this.products.set([]);
        this.isLoading.set(false);
        return of([]);
      })
    );
  }

  createPerfumeApi(payload: Record<string, unknown>): Observable<Product | null> {
    return this.http.post<ApiResponse<Product>>(`${environment.apiUrl}/perfumes`, payload).pipe(
      map((res) => (res?.data ? normalizeProduct(res.data) : null)),
      tap((created) => {
        if (created) this.products.update((list) => [created, ...list]);
      }),
      catchError(() => of(null))
    );
  }

  updatePerfumeApi(productId: string, payload: Record<string, unknown>): Observable<Product | null> {
    return this.http
      .put<ApiResponse<Product>>(`${environment.apiUrl}/perfumes/${encodeURIComponent(productId)}`, payload)
      .pipe(
        map((res) => (res?.data ? normalizeProduct(res.data) : null)),
        tap((updated) => {
          if (updated) this.updateProduct(updated);
        }),
        catchError(() => of(null))
      );
  }

  deletePerfumeApi(productId: string): Observable<boolean> {
    return this.http
      .delete<ApiResponse<{ id: string }>>(`${environment.apiUrl}/perfumes/${encodeURIComponent(productId)}`)
      .pipe(
        map((res) => Boolean(res?.success)),
        tap((ok) => {
          if (ok) {
            this.products.update((list) =>
              list.map((p) => (p.id === productId ? { ...p, isActive: false } : p))
            );
          }
        }),
        catchError(() => of(false))
      );
  }

  /** Lấy danh sách nhóm hương theo tầng TOP/HEART/BASE của sản phẩm (ERD Bảng 2.7 `product_fragrance`) */
  getProductFragrances(productId: string): Observable<ProductFragranceLink[]> {
    return this.http
      .get<ApiResponse<ProductFragranceLink[]>>(
        `${environment.apiUrl}/perfumes/${encodeURIComponent(productId)}/fragrances`
      )
      .pipe(
        map((res) => (Array.isArray(res?.data) ? res.data : [])),
        catchError(() => of([]))
      );
  }

  /** Thay thế toàn bộ liên kết nhóm hương theo tầng cho sản phẩm (ERD Bảng 2.7 `product_fragrance`) */
  replaceProductFragrances(
    productId: string,
    links: Array<{ fragranceId: string; scentLayer: 'TOP' | 'HEART' | 'BASE' }>
  ): Observable<ProductFragranceLink[]> {
    return this.http
      .put<ApiResponse<ProductFragranceLink[]>>(
        `${environment.apiUrl}/perfumes/${encodeURIComponent(productId)}/fragrances`,
        { links }
      )
      .pipe(
        map((res) => (Array.isArray(res?.data) ? res.data : [])),
        catchError(() => of([]))
      );
  }
}
