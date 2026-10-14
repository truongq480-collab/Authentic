/**
 * @file pos.model.ts
 * @description Định nghĩa mô hình bán hàng tại quầy (POS Terminal),
 * ca thu ngân, đơn hàng tạm treo (Hold Orders), chiết khấu nhanh và thanh toán VietQR.
 */

import { PerfumeVariant, Product } from './product.model';

/** Phương thức thanh toán được chấp nhận tại quầy POS */
export type PosPaymentMethod = 'CASH' | 'VIETQR' | 'CARD';

/** Loại hình chiết khấu nhanh tại quầy */
export type PosDiscountType = 'PERCENT' | 'FIXED_AMOUNT';

/**
 * Một món hàng trong phiên tính tiền quầy POS
 */
export interface PosCartItem {
  cartItemId: string;
  product: Product;
  selectedVariant: PerfumeVariant;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  /** Mã vạch được quét để đưa sản phẩm vào giỏ */
  scannedBarcode?: string;
  /** Ghi chú chiết tại chỗ hay lấy chai chiết sẵn */
  decantNote?: string;
}

/**
 * Cấu trúc thông tin mã VietQR động tự sinh để khách quét tại quầy
 */
export interface VietQrData {
  bankId: string;        // Ví dụ: 'MB', 'VCB', 'ACB'
  accountNumber: string; // Số tài khoản ngân hàng của shop
  accountName: string;   // Tên chủ tài khoản: 'AUTHENTIC HAUTE PARFUMERIE'
  amount: number;        // Số tiền chính xác của hóa đơn
  orderDescription: string; // Nội dung chuyển khoản: 'HD POS 001'
  qrDataUrl?: string;    // Chuỗi hình ảnh QR code
}

/**
 * Hóa đơn tạm treo (Hold Order) khi khách đi lấy thêm đồ hoặc quên ví
 */
export interface HoldOrder {
  id: string;
  customerLabel: string; // Tên gợi nhớ: "Khách áo xanh", "Khách bàn thử hương số 2"
  items: PosCartItem[];
  subtotal: number;
  savedAt: string;
  note?: string;
}

/**
 * Trạng thái phiên tính tiền hiện tại của màn hình POS
 */
export interface PosCurrentCart {
  items: PosCartItem[];
  subtotal: number;
  discountType: PosDiscountType;
  discountValue: number; // Ví dụ: 10 (nghĩa là 10%) hoặc 50000 (nghĩa là giảm 50.000 đ)
  discountAmount: number; // Số tiền giảm thực tế (VNĐ)
  finalTotal: number;
  customerPaid: number;   // Số tiền mặt khách đưa
  changeReturn: number;   // Tiền thừa cần thối lại khách
  paymentMethod: PosPaymentMethod;
  vietQrData?: VietQrData;
}

/**
 * Phiên làm việc (Ca thu ngân) tại quầy POS
 */
export interface PosShiftSession {
  sessionId: string;
  cashierId: string;
  cashierName: string;
  registerId: string; // Máy POS 01, Máy POS 02
  startTime: string;
  endTime?: string;
  startingCash: number; // Tiền lẻ ban đầu trong ngăn kéo (ví dụ: 1.000.000 đ)
  totalCashSales: number;
  totalQrSales: number;
  totalOrdersCount: number;
  status: 'OPEN' | 'CLOSED';
}
