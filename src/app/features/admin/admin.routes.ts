/**
 * @file admin.routes.ts
 * @description Định tuyến cho toàn bộ Không Gian Quản Trị & Phòng Lab San Chiết (Admin Portal Routes).
 * Bao gồm 8 phân hệ theo kiến trúc Sidebar Haute Parfumerie.
 */

import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  // 1. Tổng quan
  {
    path: 'dashboard',
    title: 'Bảng Điều Khiển Tổng Quan • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  // 2. Sản phẩm & Kho
  {
    path: 'products',
    title: 'Quản Lý Sản Phẩm & Biến Thể • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./products/products.component').then((m) => m.ProductsComponent),
  },
  {
    path: 'categories-and-notes',
    title: 'Thương Hiệu, Danh Mục & Nhóm Hương • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./categories-and-notes/categories-and-notes.component').then(
        (m) => m.CategoriesAndNotesComponent
      ),
  },
  // 3. Đơn hàng & Giao dịch
  {
    path: 'orders',
    title: 'Quản Lý Đơn Hàng • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./orders/orders.component').then((m) => m.OrdersComponent),
  },
  // 4. Khách hàng & Marketing
  {
    path: 'customers',
    title: 'Khách Hàng & Nhân Viên POS • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./customers/customers.component').then((m) => m.CustomersComponent),
  },
  {
    path: 'vouchers',
    title: 'Quản Lý Mã Giảm Giá • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./vouchers/vouchers.component').then((m) => m.VouchersComponent),
  },
  {
    path: 'blog-cms',
    title: 'Tin Tức & Bài Viết • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./blog-cms/blog-cms.component').then((m) => m.BlogCmsComponent),
  },
  {
    path: 'banners',
    title: 'Quản Lý Banner Quảng Cáo • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./banners/banners.component').then((m) => m.BannersComponent),
  },
  {
    path: 'reviews',
    title: 'Đánh Giá Khách Hàng • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./reviews/reviews.component').then((m) => m.ReviewsComponent),
  },
  // 5. Hệ thống
  {
    path: 'settings',
    title: 'Thanh Toán & Cài Đặt Cửa Hàng • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./settings/settings.component').then((m) => m.SettingsComponent),
  },
];
