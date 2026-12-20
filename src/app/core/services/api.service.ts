/**
 * @file api.service.ts
 * @description Facade mỏng điều phối 5 Domain API Services (`src/app/core/services/api/`).
 * Giữ tương thích ngược 100% cho toàn bộ ứng dụng, đồng thời giảm >80% dung lượng token khi bảo trì từng domain.
 */

import { Injectable, inject, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, fromEvent, take } from 'rxjs';
import { StorageService, STORAGE_KEYS } from './storage.service';
import { ProductApiService, type ProductFilter } from './api/product-api.service';
import { CatalogApiService } from './api/catalog-api.service';
import { OrderApiService, type CreateOrderDto } from './api/order-api.service';
import { MarketingApiService } from './api/marketing-api.service';
import { PaymentMethodApiService } from './api/payment-method-api.service';
import type { Product } from '../models/product.model';
import type { BrandInfo } from '../models/brand.model';
import type { Category } from '../models/category.model';
import type { FragranceGroup } from '../models/fragrance-group.model';
import type { FragranceNote } from '../models/fragrance.model';
import type { Order, OrderDecantStatus } from '../models/order.model';
import type { PaymentMethod } from '../models/payment-method.model';
import type { CustomerReview } from '../models/review.model';
import type { Article } from '../models/article.model';
import type { Voucher } from '../models/voucher.model';
import type { Banner, BannerPosition, SaveBannerPayload } from '../models/banner.model';

export type { ProductFilter, CreateOrderDto };

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly storage = inject(StorageService);
  private readonly destroyRef = inject(DestroyRef);
  readonly productApi = inject(ProductApiService);
  readonly catalogApi = inject(CatalogApiService);
  readonly orderApi = inject(OrderApiService);
  readonly marketingApi = inject(MarketingApiService);
  readonly paymentMethodApi = inject(PaymentMethodApiService);

  // Shared Reactive Signals (ủy quyền trực tiếp từ Domain Services)
  readonly products = this.productApi.products;
  readonly featuredProducts = this.productApi.featuredProducts;
  readonly brands = this.catalogApi.brands;
  readonly featuredBrands = this.catalogApi.featuredBrands;
  readonly fragranceGroups = this.catalogApi.fragranceGroups;
  readonly paymentMethods = this.paymentMethodApi.paymentMethods;
  readonly orders = this.orderApi.orders;
  readonly isLoading = this.productApi.isLoading;

  constructor() {
    if (typeof window !== 'undefined') {
      this.storage.removeItem(STORAGE_KEYS.PRODUCTS_CATALOG);
      this.storage.removeItem(STORAGE_KEYS.ORDERS_HISTORY);

      fromEvent(window, 'online')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => this.orderApi.syncPendingOrders());

      this.productApi.fetchProducts().pipe(take(1)).subscribe();
      this.catalogApi.fetchBrands().pipe(take(1)).subscribe();
      this.paymentMethodApi.fetchPaymentMethods().pipe(take(1)).subscribe();

      const activeSession = this.storage.getItem<{ token?: string } | null>(STORAGE_KEYS.USER_SESSION, null);
      if (activeSession?.token) {
        this.orderApi.fetchOrders().pipe(take(1)).subscribe();
        setTimeout(() => this.orderApi.syncPendingOrders(), 3000);
      }
    }
  }

  // --- Products Domain ---
  getFilteredProducts = (filter?: ProductFilter): Product[] => this.productApi.getFilteredProducts(filter);
  getProductById = (id: string): Product | undefined => this.productApi.getProductById(id);
  fetchProductById = (id: string): Observable<Product | null> => this.productApi.fetchProductById(id);
  findProductByBarcode = (barcode: string) => this.productApi.findProductByBarcode(barcode);
  updateProduct = (updated: Product): void => this.productApi.updateProduct(updated);
  fetchProducts = (filter?: ProductFilter): Observable<Product[]> => this.productApi.fetchProducts(filter);
  createPerfumeApi = (payload: Record<string, unknown>) => this.productApi.createPerfumeApi(payload);
  updatePerfumeApi = (productId: string, payload: Record<string, unknown>) =>
    this.productApi.updatePerfumeApi(productId, payload);
  deletePerfumeApi = (productId: string) => this.productApi.deletePerfumeApi(productId);
  getProductFragrances = (productId: string) => this.productApi.getProductFragrances(productId);
  replaceProductFragrances = (
    productId: string,
    links: Array<{ fragranceId: string; scentLayer: 'TOP' | 'HEART' | 'BASE' }>
  ) => this.productApi.replaceProductFragrances(productId, links);

  // --- Catalog Domain (Brands, Categories, Fragrances) ---
  getBrandById = (id: string): BrandInfo | undefined => this.catalogApi.getBrandById(id);
  getBrandBySlug = (slug: string): BrandInfo | undefined => this.catalogApi.getBrandBySlug(slug);
  fetchBrands = (includeInactive = false): Observable<BrandInfo[]> => this.catalogApi.fetchBrands(includeInactive);
  createBrandApi = (payload: Record<string, unknown>) => this.catalogApi.createBrandApi(payload);
  updateBrandApi = (id: string, payload: Record<string, unknown>) => this.catalogApi.updateBrandApi(id, payload);
  getCategories = (includeInactive = false): Observable<Category[]> => this.catalogApi.getCategories(includeInactive);
  createCategoryApi = (payload: Record<string, unknown>) => this.catalogApi.createCategoryApi(payload);
  updateCategoryApi = (id: string, payload: Record<string, unknown>) => this.catalogApi.updateCategoryApi(id, payload);
  getFragrances = (includeInactive = false): Observable<FragranceNote[]> => this.catalogApi.getFragrances(includeInactive);
  createFragranceApi = (payload: Record<string, unknown>) => this.catalogApi.createFragranceApi(payload);
  updateFragranceApi = (id: string, payload: Record<string, unknown>) => this.catalogApi.updateFragranceApi(id, payload);
  getFragranceGroups = (includeInactive = false): Observable<FragranceGroup[]> =>
    this.catalogApi.getFragranceGroups(includeInactive);
  createFragranceGroupApi = (payload: Record<string, unknown>) => this.catalogApi.createFragranceGroupApi(payload);
  updateFragranceGroupApi = (id: string, payload: Record<string, unknown>) =>
    this.catalogApi.updateFragranceGroupApi(id, payload);
  deleteFragranceGroupApi = (id: string) => this.catalogApi.deleteFragranceGroupApi(id);

  // --- Payment Methods Domain ---
  fetchPaymentMethods = (includeInactive = false): Observable<PaymentMethod[]> =>
    this.paymentMethodApi.fetchPaymentMethods(includeInactive);
  createPaymentMethod = (payload: Partial<PaymentMethod>) => this.paymentMethodApi.createPaymentMethod(payload);
  updatePaymentMethod = (id: string, payload: Partial<PaymentMethod>) =>
    this.paymentMethodApi.updatePaymentMethod(id, payload);
  togglePaymentMethod = (id: string, isActive: boolean) => this.paymentMethodApi.togglePaymentMethod(id, isActive);

  // --- Orders Domain ---
  getOrderById = (orderId: string): Order | undefined => this.orderApi.getOrderById(orderId);
  findOrder = (query: string): Order | undefined => this.orderApi.findOrder(query);
  createOrder = (dto: CreateOrderDto): Order => this.orderApi.createOrder(dto);
  submitOnlineOrderApi = (dto: CreateOrderDto) => this.orderApi.submitOnlineOrderApi(dto);
  submitPosOrderApi = (dto: CreateOrderDto) => this.orderApi.submitPosOrderApi(dto);
  updateOrderStatus = (orderId: string, status: OrderDecantStatus): boolean =>
    this.orderApi.updateOrderStatus(orderId, status);
  markOrderItemExtracted = (orderId: string, itemId: string, technicianName?: string): boolean =>
    this.orderApi.markOrderItemExtracted(orderId, itemId, technicianName);
  recordReceiptPrint = (orderId: string): void => this.orderApi.recordReceiptPrint(orderId);
  fetchOrders = (): Observable<Order[]> => this.orderApi.fetchOrders();
  syncOrderToApi = (order: Order): Observable<Order> => this.orderApi.syncOrderToApi(order);
  updateOrderWorkflowApi = (
    orderId: string,
    payload: {
      status?: OrderDecantStatus;
      paymentStatus?: 'UNPAID' | 'PAID' | 'REFUNDED';
      cancelReason?: string;
      trackingNumber?: string;
    }
  ) => this.orderApi.updateOrderWorkflowApi(orderId, payload);
  syncOrderStatusToApi = (orderId: string, status: OrderDecantStatus) =>
    this.orderApi.syncOrderStatusToApi(orderId, status);
  cancelOrderByCustomerApi = (orderId: string, cancelReason: string) =>
    this.orderApi.cancelOrderByCustomerApi(orderId, cancelReason);
  syncPendingOrders = (): void => this.orderApi.syncPendingOrders();

  // --- Marketing Domain (Reviews, Articles, Vouchers) ---
  getReviewsByProduct = (productId: string): Observable<CustomerReview[]> =>
    this.marketingApi.getReviewsByProduct(productId);
  createReview = (data: Parameters<MarketingApiService['createReview']>[0]) => this.marketingApi.createReview(data);
  updateReview = (id: string, data: Parameters<MarketingApiService['updateReview']>[1]) =>
    this.marketingApi.updateReview(id, data);
  getAllReviews = (status?: string): Observable<CustomerReview[]> => this.marketingApi.getAllReviews(status);
  updateReviewStatus = (id: string, status: 'approved' | 'pending' | 'hidden') =>
    this.marketingApi.updateReviewStatus(id, status);
  replyReview = (id: string, adminReply: string) => this.marketingApi.replyReview(id, adminReply);
  deleteReview = (id: string) => this.marketingApi.deleteReview(id);
  fetchArticles = (category?: string): Observable<Article[]> => this.marketingApi.fetchArticles(category);
  createArticle = (payload: Partial<Article>) => this.marketingApi.createArticle(payload);
  updateArticle = (id: string, payload: Partial<Article>) => this.marketingApi.updateArticle(id, payload);
  deleteArticle = (id: string) => this.marketingApi.deleteArticle(id);
  fetchVouchers = (): Observable<Voucher[]> => this.marketingApi.fetchVouchers();
  createVoucher = (voucher: Partial<Voucher>) => this.marketingApi.createVoucher(voucher);
  updateVoucher = (id: string, voucher: Partial<Voucher>) => this.marketingApi.updateVoucher(id, voucher);
  deleteVoucher = (id: string) => this.marketingApi.deleteVoucher(id);
  fetchBanners = (options?: { position?: BannerPosition; includeInactive?: boolean }): Observable<Banner[]> =>
    this.marketingApi.fetchBanners(options);
  createBanner = (payload: SaveBannerPayload) => this.marketingApi.createBanner(payload);
  updateBanner = (id: string, payload: Partial<SaveBannerPayload>) =>
    this.marketingApi.updateBanner(id, payload);
  deleteBanner = (id: string) => this.marketingApi.deleteBanner(id);
}
