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
    title: 'Quản Lý Kho Flacon & Danh Mục Nước Hoa • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./products/products.component').then((m) => m.ProductsComponent),
  },
  {
    path: 'categories-and-notes',
    title: 'Kim Tự Tháp 3 Tầng Hương & Nốt Hương Niche • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./categories-and-notes/categories-and-notes.component').then(
        (m) => m.CategoriesAndNotesComponent
      ),
  },
  // 3. Vận hành
  {
    path: 'orders',
    title: 'Điều Phối & Giám Sát Đơn Hàng Xe Lạnh • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./orders/orders.component').then((m) => m.OrdersComponent),
  },
  {
    path: 'lab-station',
    title: 'Trạm San Chiết Vật Lý & Điều Phối Đơn Hàng | AUTHENTIC Admin',
    loadComponent: () =>
      import('./lab-station/lab-station.component').then(
        (m) => m.LabStationComponent
      ),
  },
  {
    path: 'inventory',
    title: 'Kiểm Soát Dung Tích & Tồn Kho Tinh Dầu • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./inventory-management/inventory-management.component').then(
        (m) => m.InventoryManagementComponent
      ),
  },
  // 4. Khách hàng & Marketing
  {
    path: 'customers',
    title: 'Quản Lý Thượng Khách & Hạng VIP Privé • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./customers/customers.component').then((m) => m.CustomersComponent),
  },
  {
    path: 'vouchers',
    title: 'Hệ Thống Voucher & Mã Giảm Giá Độc Quyền • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./vouchers/vouchers.component').then((m) => m.VouchersComponent),
  },
  {
    path: 'blog-cms',
    title: 'Biên Tập Tạp Chí Khứu Giác • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./blog-cms/blog-cms.component').then((m) => m.BlogCmsComponent),
  },
  {
    path: 'reviews',
    title: 'Kiểm Duyệt & Phản Hồi Đánh Giá Khách Hàng • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./reviews/reviews.component').then((m) => m.ReviewsComponent),
  },
  // 5. Hệ thống
  {
    path: 'settings',
    title: 'Cấu Hình Hệ Thống & Phân Quyền Vận Hành • Admin | AUTHENTIC',
    loadComponent: () =>
      import('./settings/settings.component').then((m) => m.SettingsComponent),
  },
];
