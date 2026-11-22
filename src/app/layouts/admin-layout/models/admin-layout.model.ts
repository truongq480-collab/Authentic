/**
 * @file admin-layout.model.ts
 * @description Các kiểu dữ liệu cho Trung Tâm Thông Báo và Tìm Kiếm Nhanh trên Topbar Quản Trị.
 */

export type AdminNotificationType = 'order' | 'stock' | 'review';

export type AdminNotificationSeverity = 'urgent' | 'warning' | 'info';

export interface AdminNotificationItem {
  id: string;
  type: AdminNotificationType;
  title: string;
  subtitle: string;
  route: string;
  badgeText: string;
  severity: AdminNotificationSeverity;
}

export type AdminSearchCategory =
  | 'Đơn hàng'
  | 'Sản phẩm'
  | 'Khách hàng'
  | 'Trang quản trị';

export interface AdminQuickSearchResult {
  id: string;
  category: AdminSearchCategory;
  title: string;
  subtitle: string;
  route: string;
}

export interface AdminQuickNavShortcut {
  id: string;
  title: string;
  subtitle: string;
  keywords: string;
  route: string;
}

export const ADMIN_NAV_SHORTCUTS: ReadonlyArray<AdminQuickNavShortcut> = [
  {
    id: 'nav-dashboard',
    title: 'Tổng quan',
    subtitle: 'Báo cáo doanh thu, KPI và đơn hàng gần nhất',
    keywords: 'tong quan dashboard bao cao doanh thu',
    route: '/admin/dashboard',
  },
  {
    id: 'nav-products',
    title: 'Quản lý sản phẩm',
    subtitle: 'Danh sách nước hoa, biến thể dung tích & tồn kho',
    keywords: 'san pham product nuoc hoa bien the ton kho sku',
    route: '/admin/products',
  },
  {
    id: 'nav-categories',
    title: 'Danh mục & Nốt hương',
    subtitle: 'Thương hiệu, danh mục và tháp hương khứu giác',
    keywords: 'danh muc not huong brand category fragrance thuong hieu',
    route: '/admin/categories-and-notes',
  },
  {
    id: 'nav-orders',
    title: 'Quản lý đơn hàng',
    subtitle: 'Xử lý đơn Online, đơn POS và trạng thái thanh toán',
    keywords: 'don hang order hoa don giao hang',
    route: '/admin/orders',
  },
  {
    id: 'nav-customers',
    title: 'Khách hàng & Nhân viên',
    subtitle: 'Tài khoản khách hàng và nhân viên thu ngân POS',
    keywords: 'khach hang nhan vien user staff cashier tai khoan',
    route: '/admin/customers',
  },
  {
    id: 'nav-vouchers',
    title: 'Mã giảm giá (Vouchers)',
    subtitle: 'Tạo và quản trị mã khuyến mãi cửa hàng',
    keywords: 'voucher ma giam gia khuyen mai coupon',
    route: '/admin/vouchers',
  },
  {
    id: 'nav-blog',
    title: 'Tin tức & Bài viết',
    subtitle: 'Soạn thảo tạp chí hương thơm và quản trị nội dung',
    keywords: 'tin tuc bai viet blog news tap chi',
    route: '/admin/blog-cms',
  },
  {
    id: 'nav-reviews',
    title: 'Đánh giá khách hàng',
    subtitle: 'Kiểm duyệt nhận xét, ảnh thực tế và phản hồi khách',
    keywords: 'danh gia review binh luan sao nhan xet',
    route: '/admin/reviews',
  },
  {
    id: 'nav-settings',
    title: 'Thanh toán & Cài đặt',
    subtitle: 'Phương thức thanh toán, thông tin cửa hàng & phí ship',
    keywords: 'thanh toan cai dat setting payment vietqr cod phi ship',
    route: '/admin/settings',
  },
  {
    id: 'nav-pos',
    title: 'Máy Thu Ngân POS',
    subtitle: 'Mở giao diện bán hàng trực tiếp tại quầy Boutique',
    keywords: 'pos thu ngan ban hang tai quay',
    route: '/pos',
  },
];
