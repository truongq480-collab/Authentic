/**
 * @file pos-terminal.model.ts
 * @description Các kiểu dữ liệu chuyên biệt cho Trạm Thu Ngân POS 1 trang (/pos).
 */

import type { Product, PerfumeVariant, PerfumeConcentration } from '../../../core/models/product.model';

export type PosProductTypeFilter = 'all' | 'decant' | 'fullbox' | 'accessory';

export type PosPaymentToggle = 'cash' | 'qr' | 'card';

export interface PosVariantOption {
  variantId: string;
  volumeLabel: string;
  volumeMl: number;
  price: number;
  priceShort: string;
  stock: number;
  sku: string;
  isDecant: boolean;
  isFull: boolean;
}

export interface PosPerfumeCard {
  id: string;
  name: string;
  brand: string;
  concentration: PerfumeConcentration;
  totalStock: number;
  hasLowStock: boolean;
  scentFamilies: string[];
  notesText: string;
  categoryId: string;
  isAccessory: boolean;
  image: string;
  variants: PosVariantOption[];
  rawProduct: Product;
}

export interface PosCartLineItem {
  id: string;
  productId: string;
  variantId: string;
  perfumeName: string;
  brand: string;
  concentration: PerfumeConcentration;
  volumeMl: number;
  isDecant: boolean;
  volumeLabel: string;
  sku: string;
  image: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
  note: string;
  rawProduct: Product;
  rawVariant: PerfumeVariant;
}

export interface PosCustomerSelection {
  userId: string | null;
  name: string;
  phone: string;
  email: string;
  isGuest: boolean;
}

export interface PosAppliedVoucher {
  id: string;
  code: string;
  description: string;
  discountAmount: number;
}

export interface PosK80ReceiptSnapshot {
  orderCode: string;
  createdAtText: string;
  storeName: string;
  storeAddress: string;
  storeHotline: string;
  cashierName: string;
  customerName: string;
  customerPhone: string;
  paymentMethodLabel: string;
  paymentCode: 'CASH' | 'VIETQR' | 'CARD';
  items: Array<{
    name: string;
    volumeLabel: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    note?: string;
  }>;
  subtotal: number;
  voucherCode?: string;
  discountAmount: number;
  grandTotal: number;
  cashGiven: number;
  changeDue: number;
}
