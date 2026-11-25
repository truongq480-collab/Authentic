/**
 * @file cart.model.ts
 * @description Định nghĩa cấu trúc giỏ hàng cho khách mua sắm Online (E-commerce).
 */

import { PerfumeVariant, Product } from './product.model';

/**
 * Một món hàng trong giỏ hàng Online
 */
export interface CartItem {
  /** Mã định danh mục trong giỏ (kết hợp productId + variantId) */
  cartItemId: string;
  /** Thông tin sản phẩm nước hoa */
  product: Product;
  /** Biến thể dung tích được chọn (2ml, 5ml, 10ml, 20ml hoặc Fullbox) */
  selectedVariant: PerfumeVariant;
  /** Số lượng khách đặt mua */
  quantity: number;
  /** Đơn giá tại thời điểm đưa vào giỏ */
  unitPrice: number;
  /** Thành tiền = quantity * unitPrice */
  subtotal: number;
  /** Ghi chú đặc biệt của khách (Ví dụ: Khắc tên lên chai, Hộp quà tặng) */
  customNote?: string;
}

/**
 * Trạng thái giỏ hàng Online tổng thể
 */
export interface CartState {
  /** Danh sách các món trong giỏ */
  items: CartItem[];
  /** Tổng số lượng sản phẩm */
  totalQuantity: number;
  /** Tổng tiền hàng tạm tính (VNĐ) */
  subtotalAmount: number;
  /** Tiền phí vận chuyển ước tính (VNĐ) */
  shippingFee: number;
  /** Số tiền giảm giá từ Voucher / Mã ưu đãi (VNĐ) */
  discountAmount: number;
  /** Mã voucher đang áp dụng */
  appliedVoucherCode?: string;
  /** Tổng số tiền thanh toán cuối cùng */
  finalAmount: number;
}

/** DTO trả về từ API /api/v1/cart (ERD Bảng 1.4) */
export interface ServerCartItemDto {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  volumeMl?: number;
  isDecant?: boolean;
  quantity: number;
  unitPrice: number;
  subtotal?: number;
  thumbnail?: string;
}
