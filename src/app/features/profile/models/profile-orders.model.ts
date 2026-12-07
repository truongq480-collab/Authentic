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
  priceAtPurchase?: number;
  quantity: number;
  image?: string;
}

export interface ProfileOrderItemView {
  itemId: string;
  productId: string;
  brand: string;
  name: string;
  volumeMl: number;
  quantity: number;
  unitPrice: number;
  price: number;
  image?: string;
  details: string;
  isFullbox?: boolean;
  batchCode?: string;
}

export interface ProfileOrderCardView {
  id: string;
  orderCode: string;
  createdDate: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
  statusLabel: string;
  paymentStatus: 'UNPAID' | 'PAID' | 'REFUNDED';
  paymentStatusLabel: string;
  paymentMethodLabel: string;
  totalPrice: number;
  discountAmount?: number;
  itemCount: number;
  cancelReason?: string;
  canCancel: boolean;
  items: ProfileOrderItemView[];
}

export interface CompletedArchiveOrder {
  id: string;
  orderCode?: string;
  completedDate: string;
  verifiedLabel: string;
  paymentStatus?: 'UNPAID' | 'PAID' | 'REFUNDED';
  paymentStatusLabel?: string;
  totalPrice: number;
  discountAmount?: number;
  itemCount: number;
  bonusPoints?: number;
  items: {
    itemId: string;
    productId: string;
    brand: string;
    name: string;
    details: string;
    price: number;
    unitPrice?: number;
    quantity?: number;
    image?: string;
    isFullbox?: boolean;
    batchCode?: string;
  }[];
}

export interface ActiveTrackingOrder {
  id: string;
  orderId?: string;
  orderCode?: string;
  status?: 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
  paymentStatus?: 'UNPAID' | 'PAID' | 'REFUNDED';
  paymentStatusLabel?: string;
  canCancel?: boolean;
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
