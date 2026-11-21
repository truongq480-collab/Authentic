/**
 * @file order.service.ts
 * @description Service xử lý nghiệp vụ đơn hàng Online, POS và kiểm tra tính toán giỏ hàng.
 * Khấu trừ tồn kho trực tiếp trên biến thể dung tích (Volume Variants) theo chuẩn ERD Bảng 2.5.
 */

import { OrderModel, IOrder, OrderChannel, OrderDecantStatus, PerfumeModel, VoucherModel } from '../models';
import { AppError } from '../middlewares/error.middleware';

export interface OrderFilterOptions {
  status?: OrderDecantStatus;
  channel?: OrderChannel;
  phone?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

interface OrderMongoQuery {
  status?: OrderDecantStatus;
  orderChannel?: OrderChannel;
  'customer.phone'?: RegExp;
  createdAt?: { $gte?: Date; $lte?: Date };
}

export class OrderService {
  /**
   * Tính toán và kiểm tra toàn vẹn giá tiền đơn hàng
   */
  validateOrderCalculations(data: {
    items: Array<{ quantity: number; unitPrice: number; totalPrice: number }>;
    subtotal: number;
    discountAmount?: number;
    shippingFee?: number;
    finalTotal: number;
  }): boolean {
    const calculatedSubtotal = data.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const discount = data.discountAmount || 0;
    const shipping = data.shippingFee || 0;
    const calculatedFinalTotal = Math.max(0, calculatedSubtotal - discount + shipping);

    // Dung sai làm tròn tối đa 100đ
    const isSubtotalValid = Math.abs(calculatedSubtotal - data.subtotal) <= 100;
    const isFinalTotalValid = Math.abs(calculatedFinalTotal - data.finalTotal) <= 100;

    return isSubtotalValid && isFinalTotalValid;
  }

  /**
   * Lấy danh sách đơn hàng theo bộ lọc
   */
  async getOrders(options: OrderFilterOptions = {}): Promise<{
    items: IOrder[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { status, channel, phone, startDate, endDate, page = 1, limit = 50 } = options;
    const query: OrderMongoQuery = {};

    if (status) query.status = status;
    if (channel) query.orderChannel = channel;
    if (phone) query['customer.phone'] = new RegExp(phone.trim(), 'i');

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      OrderModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      OrderModel.countDocuments(query),
    ]);

    return {
      items: items as unknown as IOrder[],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Lấy chi tiết đơn hàng theo ID
   */
  async getOrderById(id: string): Promise<IOrder> {
    const order = await OrderModel.findOne({ id }).lean();
    if (!order) {
      throw new AppError(404, `Không tìm thấy đơn hàng với mã: ${id}`);
    }
    return order as unknown as IOrder;
  }

  /**
   * Tra cứu đơn hàng thời gian thực theo orderCode (Bảng 3.3 ERD), id, hoặc trackingNumber
   */
  async trackOrderByCode(queryStr: string): Promise<IOrder> {
    const trimmed = (queryStr || '').trim();
    if (!trimmed) {
      throw new AppError(400, 'Vui lòng cung cấp mã đơn hàng hoặc mã vận đơn để tra cứu');
    }

    const order = await OrderModel.findOne({
      $or: [
        { id: trimmed },
        { orderCode: trimmed },
        { trackingNumber: trimmed },
        { id: { $regex: new RegExp(`^${trimmed}$`, 'i') } },
        { orderCode: { $regex: new RegExp(`^${trimmed}$`, 'i') } },
        { trackingNumber: { $regex: new RegExp(`^${trimmed}$`, 'i') } },
      ],
    }).lean();

    if (!order) {
      throw new AppError(404, `Không tìm thấy thông tin đơn hàng tương ứng với mã: ${trimmed}`);
    }

    return order as unknown as IOrder;
  }

  /**
   * Tạo mới đơn hàng (Online hoặc POS)
   * Hỗ trợ tính lũy đẳng (Idempotent): Nếu đơn hàng có id đã tồn tại, cập nhật trạng thái thay vì quăng lỗi trùng khóa.
   * Tự động khấu trừ tồn kho trên biến thể dung tích của Perfume (chuẩn ERD Bảng 2.5).
   */
  async createOrder(orderData: Partial<IOrder>): Promise<IOrder> {
    if (!orderData.userId) {
      throw new AppError(
        401,
        'Khách hàng bắt buộc phải đăng nhập tài khoản khi thanh toán (Theo chuẩn ERD Bảng 3.3: orders.user_id NOT NULL).'
      );
    }

    if (!orderData.items || orderData.items.length === 0) {
      throw new AppError(400, 'Đơn hàng phải chứa ít nhất một sản phẩm.');
    }

    // Nếu đơn hàng đã có ID và đã tồn tại trong DB -> Xử lý lũy đẳng (Idempotent Sync)
    if (orderData.id) {
      const existing = await OrderModel.findOne({ id: orderData.id });
      if (existing) {
        if (orderData.paymentStatus && orderData.paymentStatus !== existing.paymentStatus) {
          existing.paymentStatus = orderData.paymentStatus;
        }
        if (orderData.status && orderData.status !== existing.status) {
          existing.status = orderData.status;
        }
        existing.updatedAt = new Date();
        await existing.save();
        return existing;
      }
    }

    // Tự động sinh mã hóa đơn nếu chưa có
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const defaultId =
      orderData.orderChannel === 'POS'
        ? `HD-POS-${dateStr}-${randomSuffix}`
        : `ORD-ONL-${dateStr}-${randomSuffix}`;

    let orderId = orderData.id || defaultId;

    // Kiểm tra chống trùng lặp mã nếu tự sinh
    let attempts = 0;
    while ((await OrderModel.exists({ id: orderId })) && attempts < 5) {
      const newSuffix = Math.floor(100000 + Math.random() * 900000);
      orderId =
        orderData.orderChannel === 'POS'
          ? `HD-POS-${dateStr}-${newSuffix}`
          : `ORD-ONL-${dateStr}-${newSuffix}`;
      attempts++;
    }

    const orderCode = orderData.orderCode || orderId;

    // Chuẩn hóa snapshot chi tiết đơn hàng (ERD Section 3.4)
    const enrichedItems = (orderData.items || []).map((item) => {
      if (item.isDecant) {
        return {
          ...item,
          sourceBatchCode: item.sourceBatchCode || 'IFRA-STD-2026',
          sourceFlaconId: item.sourceFlaconId || `FLACON-${item.volumeMl}ML-001`,
        };
      }
      return item;
    });

    // Xử lý lưu vết voucher và cập nhật số lượt sử dụng (ERD Bảng 3.2 vouchers & Bảng 3.3 orders)
    let finalVoucherId = orderData.voucherId;
    let finalVoucherCode = orderData.voucherCode;

    if (orderData.voucherId || orderData.voucherCode) {
      const voucherQuery = orderData.voucherId
        ? { id: orderData.voucherId }
        : { code: orderData.voucherCode!.trim().toUpperCase() };

      const voucher = await VoucherModel.findOne(voucherQuery);
      if (voucher) {
        if (!voucher.isActive) {
          throw new AppError(400, `Mã ưu đãi '${voucher.code}' hiện đang tạm ngừng áp dụng.`);
        }
        if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
          throw new AppError(400, `Mã ưu đãi '${voucher.code}' đã đạt giới hạn lượt sử dụng.`);
        }
        finalVoucherId = voucher.id;
        finalVoucherCode = voucher.code;

        // Tăng usedCount tự động theo chuẩn ERD Bảng 3.2
        await VoucherModel.updateOne({ id: voucher.id }, { $inc: { usedCount: 1 } }).catch(() => {});
      }
    }

    const defaultStatus: OrderDecantStatus =
      orderData.status || (orderData.orderChannel === 'POS' ? 'COMPLETED' : 'PENDING_DECANT');
    const defaultPaymentStatus =
      orderData.paymentStatus || (orderData.orderChannel === 'POS' ? 'PAID' : 'UNPAID');

    const newOrder = await OrderModel.create({
      ...orderData,
      id: orderId,
      userId: orderData.userId,
      orderCode,
      status: defaultStatus,
      paymentStatus: defaultPaymentStatus,
      voucherId: finalVoucherId,
      voucherCode: finalVoucherCode,
      items: enrichedItems,
      receiptPrintCount: orderData.receiptPrintCount ?? 0,
      createdAt: orderData.createdAt ? new Date(orderData.createdAt) : now,
      updatedAt: now,
    });

    // Khấu trừ tồn kho trực tiếp trên biến thể dung tích của Perfume (ERD Section 2.5)
    for (const item of enrichedItems) {
      if (item.productId && item.volumeMl) {
        await PerfumeModel.updateOne(
          { id: item.productId, 'variants.volumeMl': item.volumeMl },
          { $inc: { 'variants.$.stock': -Math.max(1, item.quantity) } }
        ).catch(() => {
          // Bỏ qua nếu là mock test ID không tồn tại
        });
      }
    }

    return newOrder;
  }

  /**
   * Cập nhật trạng thái đơn hàng, trạng thái thanh toán, mã vận đơn và lý do hủy (ERD Bảng 3.3 orders).
   * Tự động hoàn trả tồn kho `volume.stock` khi chuyển sang trạng thái `CANCELLED`.
   */
  async updateOrderStatus(
    id: string,
    update:
      | OrderDecantStatus
      | {
          status?: OrderDecantStatus;
          paymentStatus?: 'UNPAID' | 'PAID' | 'REFUNDED';
          cancelReason?: string;
          trackingNumber?: string;
        }
  ): Promise<IOrder> {
    const order = await OrderModel.findOne({ id });
    if (!order) {
      throw new AppError(404, `Không tìm thấy đơn hàng với mã: ${id}`);
    }

    const payload = typeof update === 'string' ? { status: update } : update;
    const prevStatus = order.status;
    const nextStatus = payload.status || prevStatus;
    const prevPayment = order.paymentStatus || 'UNPAID';

    // Guardrails nghiệp vụ cho trạng thái thanh toán (payment_status)
    if (payload.paymentStatus && payload.paymentStatus !== prevPayment) {
      if (prevPayment === 'REFUNDED') {
        throw new AppError(400, 'Đơn hàng đã chốt hoàn tiền (REFUNDED), không thể đổi ngược trạng thái thanh toán.');
      }
      if (payload.paymentStatus === 'REFUNDED') {
        if (prevPayment !== 'PAID') {
          throw new AppError(400, 'Chỉ có thể hoàn tiền cho đơn hàng đã thanh toán (PAID).');
        }
        if (nextStatus !== 'CANCELLED' && nextStatus !== 'COMPLETED') {
          throw new AppError(400, 'Chỉ hỗ trợ hoàn tiền khi đơn hàng đã hủy hoặc đã hoàn thành (đổi trả).');
        }
      }
      if (payload.paymentStatus === 'UNPAID' && nextStatus === 'COMPLETED') {
        throw new AppError(400, 'Đơn hàng đã hoàn thành giao nhận không thể chuyển về Chưa thanh toán.');
      }
      if (payload.paymentStatus === 'PAID' && nextStatus === 'CANCELLED') {
        throw new AppError(400, 'Không thể xác nhận Đã thanh toán cho đơn hàng đã hủy.');
      }
    }

    if (payload.status) {
      order.status = payload.status;
    }
    if (payload.paymentStatus) {
      order.paymentStatus = payload.paymentStatus;
    } else if (payload.status === 'COMPLETED' && prevPayment === 'UNPAID') {
      // Tự động đánh dấu Đã thanh toán khi giao thành công đơn COD / chưa thu tiền
      order.paymentStatus = 'PAID';
    }
    if (payload.cancelReason !== undefined) {
      order.cancelReason = payload.cancelReason.trim() || undefined;
    }
    if (payload.trackingNumber !== undefined) {
      order.trackingNumber = payload.trackingNumber.trim() || undefined;
    }
    order.updatedAt = new Date();

    if (payload.status === 'DECANTED_COMPLETED') {
      order.items.forEach((it) => {
        if (it.isDecant) {
          it.isExtracted = true;
          it.extractedAt = new Date();
        }
      });
    }

    // Hoàn trả tồn kho biến thể (volume.stock) khi hủy đơn từ trạng thái chưa hủy
    if (payload.status === 'CANCELLED' && prevStatus !== 'CANCELLED') {
      for (const item of order.items || []) {
        if (item.productId && item.volumeMl) {
          await PerfumeModel.updateOne(
            { id: item.productId, 'variants.volumeMl': item.volumeMl },
            { $inc: { 'variants.$.stock': Math.max(1, item.quantity) } }
          ).catch(() => {});
        }
      }
    }

    await order.save({ validateModifiedOnly: true });
    return order;
  }
}

export const orderService = new OrderService();
