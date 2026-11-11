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
    id: 'pm-momo',
    code: 'MOMO',
    name: 'Ví điện tử MoMo',
    description: 'Thanh toán nhanh chóng, an toàn và bảo mật qua ứng dụng ví điện tử MoMo.',
    icon: 'account_balance_wallet',
    isActive: true,
    displayOrder: 3,
    instructions: 'Chuyển hướng an toàn tới cổng MoMo để xác nhận giao dịch.',
  },
  {
    id: 'pm-vnpay',
    code: 'VNPAY',
    name: 'Cổng thanh toán VNPAY-QR',
    description: 'Hỗ trợ hơn 30 ứng dụng ngân hàng và ví điện tử liên kết quốc gia.',
    icon: 'credit_score',
    isActive: true,
    displayOrder: 4,
    instructions: 'Quét mã VNPAY-QR qua ứng dụng ngân hàng của quý khách.',
  },
  {
    id: 'pm-card',
    code: 'CARD',
    name: 'Thẻ Quốc tế (Visa / Master / JCB)',
    description: 'Thanh toán thẻ tín dụng và ghi nợ quốc tế bảo mật chuẩn 3D-Secure.',
    icon: 'credit_card',
    isActive: true,
    displayOrder: 5,
    instructions: 'Xác thực mã OTP từ ngân hàng phát hành thẻ.',
  },
];

