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
    loadComponent: () =>
      import('./dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  // 2. Sản phẩm & Kho
  {
    path: 'products',
    loadComponent: () =>
      import('./products/products.component').then((m) => m.ProductsComponent),
  },
  {
    path: 'categories-and-notes',
    loadComponent: () =>
      import('./categories-and-notes/categories-and-notes.component').then(
        (m) => m.CategoriesAndNotesComponent
      ),
  },
  // 3. Vận hành
  {
    path: 'orders',
    loadComponent: () =>
      import('./orders/orders.component').then((m) => m.OrdersComponent),
  },
  {
    path: 'lab-station',
    title: 'Trạm San Chiết Vật Lý & Điều Phối Đơn Hàng | AUTHENTIC Admin',
    loadComponent: () =>
      import('./order-management/order-management.component').then(
        (m) => m.OrderManagementComponent
      ),
  },
  {
    path: 'inventory',
    loadComponent: () =>
      import('./inventory-management/inventory-management.component').then(
        (m) => m.InventoryManagementComponent
      ),
  },
  // 4. Khách hàng & Marketing
  {
    path: 'customers',
    loadComponent: () =>
      import('./customers/customers.component').then((m) => m.CustomersComponent),
  },
  {
    path: 'vouchers',
    loadComponent: () =>
      import('./vouchers/vouchers.component').then((m) => m.VouchersComponent),
  },
  {
    path: 'blog-cms',
    loadComponent: () =>
      import('./blog-cms/blog-cms.component').then((m) => m.BlogCmsComponent),
  },
  // 5. Hệ thống
  {
    path: 'settings',
    loadComponent: () =>
      import('./settings/settings.component').then((m) => m.SettingsComponent),
  },
];
