/**
 * @file order.model.ts
 * @description Định nghĩa mô hình Đơn hàng Online, Hóa đơn quầy POS
 * và đặc biệt là luồng dữ liệu cho "Trạm San Chiết Vật Lý (Decanting Station)".
 * Trạm chiết là cầu nối giữa đơn hàng và xưởng chiết thực tế, giúp kỹ thuật viên
 * biết chính xác chai gốc cần lấy, mã Batch, số ml cần rút và loại vỏ tương ứng.
 */

import { PerfumeConcentration } from './product.model';

/** Phân loại kênh bán hàng */
export type OrderChannel = 'ONLINE' | 'POS';

/** Trạng thái tiến trình của đơn hàng và trạm chiết */
export type OrderDecantStatus =
  | 'PENDING_DECANT'       // Đơn mới - Đang chờ đưa vào trạm san chiết
  | 'DECANTING'            // Kỹ thuật viên đang tiến hành chiết tinh dầu tại xưởng
  | 'DECANTED_COMPLETED'   // Đã chiết xong, dán tem nhãn, đóng gói
  | 'SHIPPING'             // Đang giao hàng (dành cho đơn Online)
  | 'COMPLETED'            // Đơn hàng hoàn tất (Khách đã nhận hoặc đã thanh toán tại quầy)
  | 'CANCELLED';           // Đơn đã hủy

/** Trạng thái thanh toán */
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

/**
 * Chi tiết từng món chiết trong đơn hàng phục vụ Kỹ thuật viên tại Trạm San Chiết
 */
export interface DecantOrderItem {
  itemId: string;
  productId: string;
  productName: string;
  brand: string;
  concentration: PerfumeConcentration;
  /** Dung tích khách chọn: 2ml, 5ml, 10ml, 20ml hoặc Fullbox 70ml/100ml */
  volumeMl: number;
  /** Là hàng chiết hay chai nguyên seal */
  isDecant: boolean;
  quantity: number;
  unitPrice: number;
  totalPrice: number;

  // --- THÔNG SỐ VẬT LÝ DÀNH RIÊNG CHO TRẠM CHIẾT ---
  /** Mã chai Flacon vật lý đang mở nắp cần lấy (Ví dụ: 'FLACON-BR540-001 (#1)') */
  sourceFlaconId?: string;
  /** Mã Batch Code in nổi dưới đáy chai của hãng để đối soát (Ví dụ: '23241A') */
  sourceBatchCode?: string;
  /** Số ml tinh dầu cần rút bằng xi-lanh/pipette vô trùng cho mỗi chai = volumeMl */
  volumeToExtractPerUnitMl: number;
  /** Tổng số ml tinh dầu cần rút = volumeToExtractPerUnitMl * quantity */
  totalVolumeToExtractMl: number;
  /** Loại vỏ chai chiết cần lấy từ kho vật tư (Ví dụ: 'Vỏ vi hạt Gold 10ml') */
  requiredVialType: string;
  /** Trạng thái hoàn thành chiết của món này */
  isExtracted: boolean;
  /** Thời điểm hoàn thành chiết */
  extractedAt?: string;
  /** Kỹ thuật viên phụ trách thực hiện */
  technicianName?: string;
}

/**
 * Thông tin người mua hàng
 */
export interface CustomerOrderInfo {
  name: string;
  phone: string;
  email?: string;
  shippingAddress?: string;
  district?: string;
  city?: string;
  customerNote?: string;
}

/**
 * Cấu trúc Đơn hàng hoàn chỉnh trong hệ thống Authentic
 */
export interface Order {
  id: string; // Mã hóa đơn (Ví dụ: 'HD-POS-20261014-001' hoặc 'ORD-ONL-20261014-082')
  orderChannel: OrderChannel;
  status: OrderDecantStatus;
  customer: CustomerOrderInfo;
  items: DecantOrderItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  finalTotal: number;
  paymentMethod: 'CASH' | 'VIETQR' | 'CARD' | 'COD';
  paymentStatus: PaymentStatus;
  cashierName?: string;
  /** Thời điểm in hóa đơn nhiệt K80 gần nhất */
  receiptPrintedAt?: string;
  /** Số lần đã in hóa đơn */
  receiptPrintCount: number;
  createdAt: string;
  updatedAt: string;

  // --- THÔNG TIN VẬN ĐƠN & TIẾN TRÌNH HÀNH TRÌNH (WAYBILL & TRACKING) ---
  /** Mã vận đơn bưu chính (Ví dụ: 'GRAB-AUT-20261015-9921' hoặc 'GHN-AUT-20261015-4412') */
  trackingNumber?: string;
  /** Đơn vị vận chuyển (Ví dụ: 'Giao Hàng Hỏa Tốc Bảo Ôn 2H' hoặc 'GHN Express Niêm Phong Sáp Đỏ') */
  carrierName?: string;
  /** Phương thức vận chuyển */
  shippingMethod?: 'express_2h' | 'standard';
  /** Thời gian giao hàng dự kiến */
  estimatedDelivery?: string;
  /** Mốc tiến trình hiện tại (1: Chờ xác nhận, 2: Chuẩn bị hàng, 3: Đang giao hàng, 4: Giao hàng xong, 5: Hoàn tất) */
  timelineStep?: 1 | 2 | 3 | 4 | 5;
  /** Trọng lượng ước tính của kiện hàng (gam) */
  packageWeightGrams?: number;
  /** Quy cách đóng gói bảo ôn */
  packageSpec?: string;

  // --- THÔNG TIN HÓA ĐƠN ĐIỆN TỬ VAT (FT-03) ---
  /** Thông tin xuất hóa đơn VAT nếu khách hàng yêu cầu */
  vatInvoice?: VatInvoiceInfo;
}

/**
 * Thông tin xuất Hóa Đơn Điện Tử Giá Trị Gia Tăng (VAT)
 */
export interface VatInvoiceInfo {
  /** Tên công ty / Cơ quan / Tổ chức mua hàng */
  companyName: string;
  /** Mã số thuế doanh nghiệp (10 số hoặc 13 số, VD: 0316889988) */
  taxCode: string;
  /** Địa chỉ trụ sở chính đăng ký theo GPKD */
  companyAddress: string;
  /** Địa chỉ email nhận hóa đơn điện tử (.xml / .pdf) */
  invoiceEmail: string;
}
