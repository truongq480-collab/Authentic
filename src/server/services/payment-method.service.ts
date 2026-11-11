/**
 * @file payment-method.service.ts
 * @description Service xử lý truy vấn và quản trị danh mục phương thức thanh toán động (Bảng 3.1 ERD).
 */

import { PaymentMethodModel, IPaymentMethod } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface CreatePaymentMethodDto {
  id?: string;
  code: string;
  name: string;
  description: string;
  icon?: string;
  isActive?: boolean;
  displayOrder?: number;
  instructions?: string;
}

export interface UpdatePaymentMethodDto {
  code?: string;
  name?: string;
  description?: string;
  icon?: string;
  isActive?: boolean;
  displayOrder?: number;
  instructions?: string;
}

export const DEFAULT_PAYMENT_METHODS: Array<{
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  isActive: boolean;
  displayOrder: number;
  instructions: string;
}> = [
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
  {
    id: 'pm-cash',
    code: 'CASH',
    name: 'Tiền mặt tại Boutique / POS',
    description: 'Thanh toán trực tiếp bằng tiền mặt tại quầy trải nghiệm hương Boutique.',
    icon: 'payments',
    isActive: true,
    displayOrder: 6,
    instructions: 'Dành riêng cho khách hàng trải nghiệm và thanh toán trực tiếp tại Boutique.',
  },
];

export class PaymentMethodService {
  /**
   * Tự động khởi tạo dữ liệu mẫu nếu collection đang trống
   */
  async seedDefaultsIfEmpty(): Promise<void> {
    const count = await PaymentMethodModel.countDocuments();
    if (count === 0) {
      await PaymentMethodModel.insertMany(DEFAULT_PAYMENT_METHODS);
    }
  }

  /**
   * Lấy danh sách phương thức thanh toán
   * @param includeInactive Nếu true, lấy cả phương thức bị Admin vô hiệu hóa (dùng cho Admin CMS)
   */
  async getPaymentMethods(includeInactive = false): Promise<IPaymentMethod[]> {
    await this.seedDefaultsIfEmpty();

    const query = includeInactive ? {} : { isActive: true };
    const methods = await PaymentMethodModel.find(query)
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return methods as unknown as IPaymentMethod[];
  }

  /**
   * Lấy chi tiết phương thức thanh toán theo ID
   */
  async getPaymentMethodById(id: string): Promise<IPaymentMethod> {
    await this.seedDefaultsIfEmpty();

    const method = await PaymentMethodModel.findOne({ id }).lean();
    if (!method) {
      throw new AppError(404, `Không tìm thấy phương thức thanh toán với mã: ${id}`);
    }
    return method as unknown as IPaymentMethod;
  }

  /**
   * Lấy chi tiết phương thức thanh toán theo Code (ví dụ: 'VIETQR', 'COD')
   */
  async getPaymentMethodByCode(code: string): Promise<IPaymentMethod> {
    await this.seedDefaultsIfEmpty();

    const method = await PaymentMethodModel.findOne({
      code: code.trim().toUpperCase(),
    }).lean();

    if (!method) {
      throw new AppError(404, `Không tìm thấy phương thức thanh toán với code: ${code}`);
    }
    return method as unknown as IPaymentMethod;
  }

  /**
   * Tạo mới phương thức thanh toán (Admin)
   */
  async createPaymentMethod(dto: CreatePaymentMethodDto): Promise<IPaymentMethod> {
    const code = dto.code.trim().toUpperCase();
    const existing = await PaymentMethodModel.findOne({ code });
    if (existing) {
      throw new AppError(409, `Phương thức thanh toán với mã code '${code}' đã tồn tại.`);
    }

    const id = dto.id || `pm-${code.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;

    const created = await PaymentMethodModel.create({
      id,
      code,
      name: dto.name.trim(),
      description: dto.description.trim(),
      icon: dto.icon || 'payments',
      isActive: dto.isActive !== undefined ? dto.isActive : true,
      displayOrder: dto.displayOrder !== undefined ? dto.displayOrder : 0,
      instructions: dto.instructions || '',
    });

    return created;
  }

  /**
   * Cập nhật thông tin phương thức thanh toán (Admin)
   */
  async updatePaymentMethod(id: string, dto: UpdatePaymentMethodDto): Promise<IPaymentMethod> {
    const method = await PaymentMethodModel.findOne({ id });
    if (!method) {
      throw new AppError(404, `Không tìm thấy phương thức thanh toán với mã: ${id}`);
    }

    if (dto.code && dto.code.trim().toUpperCase() !== method.code) {
      const newCode = dto.code.trim().toUpperCase();
      const conflict = await PaymentMethodModel.findOne({ code: newCode, id: { $ne: id } });
      if (conflict) {
        throw new AppError(409, `Phương thức thanh toán với mã code '${newCode}' đã tồn tại.`);
      }
      method.code = newCode;
    }

    if (dto.name !== undefined) method.name = dto.name.trim();
    if (dto.description !== undefined) method.description = dto.description.trim();
    if (dto.icon !== undefined) method.icon = dto.icon;
    if (dto.isActive !== undefined) method.isActive = dto.isActive;
    if (dto.displayOrder !== undefined) method.displayOrder = dto.displayOrder;
    if (dto.instructions !== undefined) method.instructions = dto.instructions;

    await method.save();
    return method;
  }

  /**
   * Bật / Tắt trạng thái kích hoạt của phương thức thanh toán (Admin)
   */
  async togglePaymentMethod(id: string, isActive: boolean): Promise<IPaymentMethod> {
    const method = await PaymentMethodModel.findOne({ id });
    if (!method) {
      throw new AppError(404, `Không tìm thấy phương thức thanh toán với mã: ${id}`);
    }

    method.isActive = isActive;
    await method.save();
    return method;
  }
}

export const paymentMethodService = new PaymentMethodService();

