/**
 * @file dashboard.model.ts
 * @description Data models cho Bảng Điều Khiển Tổng Quan Admin (chuẩn cấu trúc thư mục AGENTS.md).
 */

export type TimeRangeFilter = 'today' | '7days' | 'month' | 'custom';
export type RevenueChartMode = 'weekly' | 'yearly' | 'monthly';
export type ProductLeaderboardTab = 'bestsellers' | 'toprated';

export interface MonthlyRevenueData {
  month: string;
  monthNum: number;
  decantRevenue: number;
  fullboxRevenue: number;
  totalRevenue: number;
  ordersCount: number;
  decantHeightPercent: number;
  fullboxHeightPercent: number;
}

export interface DailyRevenueData {
  day: string;
  revenue: number;
  orders: number;
  aov: number;
}

export interface VolumeStockAlert {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  volumeMl: number;
  sku: string;
  price: number;
  salePrice?: number | null;
  stock: number;
  urgency: 'critical' | 'warning' | 'normal';
  urgencyLabel: string;
}

export interface ProductLeaderboardItem {
  id: string;
  name: string;
  brand: string;
  concentration: string;
  image: string;
  imageAlt: string;
  isHot: boolean;
  variantsCount: number;
  onSaleCount: number;
  unitsSold: number;
  volumeMlSold: number;
  ordersCount: number;
  revenue: number;
  revenueSharePercent: number;
  rating: number;
  reviewCount: number;
  totalStock: number;
  stockStatus: string;
  stockStatusTone: 'error' | 'warning' | 'normal';
}

export interface WeeklyRevenuePoint {
  weekLabel: string;
  decantRevenue: number;
  fullboxRevenue: number;
  totalRevenue: number;
  ordersCount: number;
  decantHeightPercent: number;
  fullboxHeightPercent: number;
  isCurrent?: boolean;
}
