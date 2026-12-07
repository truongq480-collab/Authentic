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

/** 5 trạng thái đơn hàng chuẩn ERD Bảng 3.3 `orders.status` */
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';

/** Trạng thái tiến trình đơn hàng (hỗ trợ cả 5 giá trị ERD mới và giá trị cũ chuyển tiếp) */
export type OrderDecantStatus =
  | OrderStatus
  | 'PENDING_DECANT'
  | 'DECANTING'
  | 'DECANTED_COMPLETED';

export function normalizeOrderStatus(status?: string): OrderStatus {
  switch ((status || '').trim().toUpperCase()) {
    case 'CONFIRMED':
    case 'DECANTING':
    case 'DECANTED_COMPLETED':
      return 'CONFIRMED';
    case 'SHIPPING':
      return 'SHIPPING';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'CANCELLED':
      return 'CANCELLED';
    case 'PENDING':
    case 'PENDING_DECANT':
    default:
      return 'PENDING';
  }
}

/** Trạng thái thanh toán */
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';

/**
 * Chi tiết từng món chiết trong đơn hàng phục vụ Kỹ thuật viên tại Trạm San Chiết
 */
export interface DecantOrderItem {
  itemId: string;
  productId: string;
  /** Khóa ngoại chuẩn ERD Bảng 3.4: order_details.volume_id -> volume.id */
  volumeId?: string;
  productName: string;
  /** Snapshot ảnh sản phẩm tại thời điểm mua (ERD Bảng 3.4: order_details.image) */
  image?: string;
  brand: string;
  concentration: PerfumeConcentration;
  /** Dung tích khách chọn: 2ml, 5ml, 10ml, 20ml hoặc Fullbox 70ml/100ml */
  volumeMl: number;
  /** Là hàng chiết hay chai nguyên seal */
  isDecant: boolean;
  quantity: number;
  /** Snapshot đơn giá tại thời điểm mua (ERD Bảng 3.4: order_details.price_at_purchase) */
  priceAtPurchase?: number;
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
  city?: string;
  customerNote?: string;
}

/**
 * Cấu trúc Đơn hàng hoàn chỉnh trong hệ thống Authentic
 */
export interface Order {
  id: string; // Mã hóa đơn kỹ thuật (Ví dụ: 'HD-POS-20261014-001' hoặc 'ORD-ONL-20261014-082')
  /** Mã đơn hiển thị cho khách và in bill (Ví dụ: 'AUT-20261029-001') */
  orderCode?: string;
  orderChannel: OrderChannel;
  /** Khóa ngoại người đặt hàng - Bắt buộc theo chuẩn ERD Bảng 3.3 (orders.user_id NOT NULL) */
  userId: string;
  status: OrderDecantStatus;
  customer: CustomerOrderInfo;
  items: DecantOrderItem[];
  subtotal: number;
  discountAmount: number;
  voucherId?: string; // Khóa ngoại: voucher_id BIGINT FK -> vouchers.id (ERD Bảng 3.3)
  voucherCode?: string; // Mã voucher khách đã áp dụng
  shippingFee: number;
  finalTotal: number;
  paymentMethod: 'CASH' | 'VIETQR' | 'CARD' | 'COD' | 'MOMO' | 'VNPAY' | string;
  paymentMethodId?: string;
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
  /** Lý do hủy đơn hàng (ERD Bảng 3.3: orders.cancel_reason) */
  cancelReason?: string;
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

  // --- DỊCH VỤ GÓI QUÀ BESPOKE & THIỆP NIÊM PHONG SÁP ĐỎ (FT-05) ---
  /** Lựa chọn dịch vụ đóng gói quà tặng cao cấp & thiệp viết tay */
  giftPackaging?: GiftPackagingSelection;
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

/** Loại hộp quà tặng */
export type GiftBoxType = 'standard_velvet' | 'bespoke_lacquer';

/** Phong cách nét chữ thiệp chúc mừng */
export type CalligraphyStyle = 'royal_gold' | 'classic_sepia';

/**
 * Dịch vụ Đóng Gói Quà Tặng Bespoke & Thiệp Viết Tay Niêm Phong Sáp Đỏ (FT-05)
 */
export interface GiftPackagingSelection {
  /** Phân loại hộp quà: Tiêu chuẩn nhung đen hoặc Hộp sơn mài thủ công khắc laser */
  boxType: GiftBoxType;
  /** Tên hiển thị của hộp quà */
  boxName: string;
  /** Phụ phí gói quà (VNĐ) */
  boxFee: number;
  /** Có đóng dấu sáp đỏ thủ công Authentic hay không */
  hasWaxSeal: boolean;
  /** Có gửi kèm thiệp chúc mừng viết tay hay không */
  hasHandwrittenCard: boolean;
  /** Dịp chúc mừng (Sinh nhật, Kỷ niệm, Tri ân, Valentine, ...) */
  cardOccasion?: string;
  /** Tên người nhận trên thiệp */
  cardRecipientName?: string;
  /** Tên người gửi / người tặng */
  cardSenderName?: string;
  /** Nội dung lời chúc viết tay nghệ thuật */
  cardMessage?: string;
  /** Phong cách mực viết: Nhũ vàng hoàng gia hoặc Mực nâu cổ điển */
  cardCalligraphyStyle?: CalligraphyStyle;
}


/**
 * Quy tắc nghiệp vụ bắt buộc (QR & COD):
 * Chỉ tính đơn hàng đã HOÀN TẤT khi đồng thời đã giao hàng thành công (COMPLETED) VÀ đã nhận đủ tiền (PAID).
 */
export function isOrderFullyCompleted(order?: { status?: string; paymentStatus?: string } | null): boolean {
  if (!order) return false;
  return normalizeOrderStatus(order.status) === 'COMPLETED' && order.paymentStatus === 'PAID';
}
