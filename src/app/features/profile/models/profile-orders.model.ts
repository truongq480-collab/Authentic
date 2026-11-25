/**
 * @file profile-orders.model.ts
 * @description Data models cho tab Lịch Sử & Theo Dõi Đơn Hàng trong Hồ Sơ Khách Hàng (AGENTS.md).
 */

export type OrderStatusFilter = 'all' | 'pending' | 'lab' | 'shipping' | 'completed' | 'cancelled';

export interface OrderTrackingStep {
  step: number;
  titleLines: [string, string];
  badge: string;
  badgeType: 'success' | 'active' | 'default';
  time: string;
  icon: string;
  status: 'completed' | 'active' | 'pending';
}

export interface ActiveShipmentItem {
  brand: string;
  name: string;
  volume: string;
  batchCode: string;
  specs: string;
  price: number;
  quantity: number;
}

export interface CompletedArchiveOrder {
  id: string;
  completedDate: string;
  verifiedLabel: string;
  totalPrice: number;
  itemCount: number;
  bonusPoints?: number;
  items: {
    itemId: string;
    productId: string;
    brand: string;
    name: string;
    details: string;
    price: number;
    isFullbox?: boolean;
    batchCode?: string;
  }[];
}

export interface ActiveTrackingOrder {
  id: string;
  orderTime: string;
  shippingType: string;
  etaNotice: string;
  stepper: OrderTrackingStep[];
  shipper: {
    name: string;
    division: string;
    tempCelsius: string;
    tempStandard: string;
    licensePlate: string;
    phone: string;
  };
  items: ActiveShipmentItem[];
  totalPrice: number;
  paymentMethod: string;
}

export interface CertificateData {
  orderId: string;
  sealCode: string;
  inspector: string;
  location: string;
  purity: string;
  date: string;
}
