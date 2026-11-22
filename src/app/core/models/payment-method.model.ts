/**
 * @file payment-method.model.ts
 * @description Model phương thức thanh toán động (Bảng 3.1 ERD: payment_methods).
 * Quản lý danh mục cổng thanh toán động cấu hình từ máy chủ (COD, VietQR, MoMo, VNPay, Card...).
 */

export interface PaymentMethod {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  isActive: boolean;
  displayOrder: number;
  instructions?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Danh sách phương thức thanh toán dự phòng khi ngoại tuyến */
export const FALLBACK_PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'pm-vietqr',
    code: 'VIETQR',
    name: 'Chuyển khoản VietQR 24/7',
    description: 'Quét mã VietQR tự động khớp đơn hàng qua ứng dụng ngân hàng di động hoặc ví điện tử.',
    icon: 'qr_code_2',
    isActive: true,
    displayOrder: 1,
    instructions: 'Mở ứng dụng ngân hàng để quét mã QR. Hệ thống tự động kích hoạt bảo ôn và điều phối san chiết.',
  },
  {
    id: 'pm-cod',
    code: 'COD',
    name: 'Thanh toán khi nhận hàng (COD)',
    description: 'Thanh toán tiền mặt cho chuyên viên giao vận sau khi kiểm tra tem niêm phong và hộp bảo ôn.',
    icon: 'local_shipping',
    isActive: true,
    displayOrder: 2,
    instructions: 'Quý khách vui lòng chuẩn bị đúng số tiền khi nhận hàng từ nhân viên giao vận chuyên dụng.',
  },
  {
    id: 'pm-card',
    code: 'CARD',
    name: 'Thẻ Quốc tế (Visa / Master / JCB)',
    description: 'Thanh toán thẻ tín dụng và ghi nợ quốc tế bảo mật chuẩn 3D-Secure.',
    icon: 'credit_card',
    isActive: true,
    displayOrder: 3,
    instructions: 'Xác thực mã OTP từ ngân hàng phát hành thẻ.',
  },
  {
    id: 'pm-cash',
    code: 'CASH',
    name: 'Tiền mặt tại Boutique / POS',
    description: 'Thanh toán trực tiếp bằng tiền mặt tại quầy trải nghiệm hương Boutique.',
    icon: 'payments',
    isActive: true,
    displayOrder: 4,
    instructions: 'Dành riêng cho khách hàng trải nghiệm và thanh toán trực tiếp tại Boutique.',
  },
];

