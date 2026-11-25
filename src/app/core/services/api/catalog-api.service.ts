/**
 * @file catalog-api.service.ts
 * @description Domain API Service cho Brands (ERD 2.1), Categories (ERD 2.2) và Fragrances (ERD 2.6).
 */

import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError, map, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../models/api-response.model';
import { BrandInfo, normalizeBrand } from '../../models/brand.model';
import { Category } from '../../models/category.model';
import { FragranceNote } from '../../models/fragrance.model';

@Injectable({ providedIn: 'root' })
export class CatalogApiService {
  private readonly http = inject(HttpClient);

  readonly brands = signal<BrandInfo[]>([]);
  readonly featuredBrands = computed<BrandInfo[]>(() => this.brands().filter((b) => b.isFeatured));

  getBrandById(id: string): BrandInfo | undefined {
    return this.brands().find((b) => b.id === id);
  }

  getBrandBySlug(slug: string): BrandInfo | undefined {
    return this.brands().find((b) => b.slug === slug);
  }

  fetchBrands(includeInactive = false): Observable<BrandInfo[]> {
    const url = includeInactive
      ? `${environment.apiUrl}/brands?includeInactive=true`
      : `${environment.apiUrl}/brands`;
    return this.http.get<ApiResponse<BrandInfo[]>>(url).pipe(
      map((res) =>
        Array.isArray(res?.data)
          ? res.data.map((b) => normalizeBrand(b as Partial<BrandInfo> & Record<string, unknown>))
          : []
      ),
      tap((data) => this.brands.set(data)),
      catchError(() => {
        this.brands.set([]);
        return of([]);
      })
    );
  }

  createBrandApi(payload: Record<string, unknown>): Observable<BrandInfo | null> {
    return this.http.post<ApiResponse<BrandInfo>>(`${environment.apiUrl}/brands`, payload).pipe(
      map((res) => (res?.data ? normalizeBrand(res.data as Partial<BrandInfo> & Record<string, unknown>) : null)),
      tap((created) => {
        if (created) this.brands.update((list) => [created, ...list]);
      }),
      catchError(() => of(null))
    );
  }

  updateBrandApi(id: string, payload: Record<string, unknown>): Observable<BrandInfo | null> {
    return this.http
      .put<ApiResponse<BrandInfo>>(`${environment.apiUrl}/brands/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => (res?.data ? normalizeBrand(res.data as Partial<BrandInfo> & Record<string, unknown>) : null)),
        tap((updated) => {
          if (updated) this.brands.update((list) => list.map((b) => (b.id === id ? updated : b)));
        }),
        catchError(() => of(null))
      );
  }

  getCategories(includeInactive = false): Observable<Category[]> {
    const url = includeInactive
      ? `${environment.apiUrl}/categories?includeInactive=true`
      : `${environment.apiUrl}/categories`;
    return this.http.get<ApiResponse<Category[]>>(url).pipe(
      map((res) => res?.data || []),
      catchError(() => of([]))
    );
  }

  createCategoryApi(payload: Record<string, unknown>): Observable<Category | null> {
    return this.http.post<ApiResponse<Category>>(`${environment.apiUrl}/categories`, payload).pipe(
      map((res) => res?.data || null),
      catchError(() => of(null))
    );
  }

  updateCategoryApi(id: string, payload: Record<string, unknown>): Observable<Category | null> {
    return this.http
      .put<ApiResponse<Category>>(`${environment.apiUrl}/categories/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => res?.data || null),
        catchError(() => of(null))
      );
  }

  getFragrances(includeInactive = false): Observable<FragranceNote[]> {
    const url = includeInactive
      ? `${environment.apiUrl}/fragrances?includeInactive=true`
      : `${environment.apiUrl}/fragrances`;
    return this.http.get<ApiResponse<FragranceNote[]>>(url).pipe(
      map((res) => res?.data || []),
      catchError(() => of([]))
    );
  }

  createFragranceApi(payload: Record<string, unknown>): Observable<FragranceNote | null> {
    return this.http.post<ApiResponse<FragranceNote>>(`${environment.apiUrl}/fragrances`, payload).pipe(
      map((res) => res?.data || null),
      catchError(() => of(null))
    );
  }

  updateFragranceApi(id: string, payload: Record<string, unknown>): Observable<FragranceNote | null> {
    return this.http
      .put<ApiResponse<FragranceNote>>(`${environment.apiUrl}/fragrances/${encodeURIComponent(id)}`, payload)
      .pipe(
        map((res) => res?.data || null),
        catchError(() => of(null))
      );
  }
}
