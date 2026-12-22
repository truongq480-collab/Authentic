// [FLOW-03] Giỏ hàng & Thanh toán (CORE) — Nghiệp vụ tạo đơn, kiểm tra Voucher, trừ kho nguyên tử & hoàn kho khi hủy
/**
 * @file order.service.ts
 * @description Service xử lý nghiệp vụ đơn hàng Online, POS, xác thực giá & voucher phía máy chủ (Server-side Pricing),
 * chống ReDoS và khấu trừ tồn kho nguyên tử (Atomic Stock Guard) theo chuẩn ERD Bảng 2.5, 3.2, 3.3, 3.4.
 */

import {
  OrderModel,
  IOrder,
  OrderChannel,
  OrderStatus,
  OrderDecantStatus,
  normalizeOrderStatus,
  PerfumeModel,
  VoucherModel,
  PaymentMethodModel,
} from '../models';
import { AppError } from '../middlewares/error.middleware';
import type { UserRole } from '../middlewares/auth.middleware';

export interface OrderFilterOptions {
  userId?: string;
  status?: OrderDecantStatus;
  channel?: OrderChannel;
  phone?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface CreateOrderContext {
  actorRole?: UserRole;
}

interface OrderMongoQuery {
  userId?: string;
  status?: OrderDecantStatus | { $in: string[] };
  orderChannel?: OrderChannel;
  'customer.phone'?: RegExp;
  createdAt?: { $gte?: Date; $lte?: Date };
}

function mapStatusFilter(status: OrderDecantStatus): { $in: string[] } | OrderStatus {
  const canonical = normalizeOrderStatus(status);
  if (canonical === 'PENDING') {
    return { $in: ['PENDING', 'PENDING_DECANT'] };
  }
  if (canonical === 'CONFIRMED') {
    return { $in: ['CONFIRMED', 'DECANTING', 'DECANTED_COMPLETED'] };
  }
  return canonical;
}

function normalizeLeanOrder<T extends { status?: string }>(order: T): T {
  return {
    ...order,
    status: normalizeOrderStatus(order.status),
  };
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
   * Lấy danh sách đơn hàng theo bộ lọc (hỗ trợ giới hạn userId cho Customer)
   */
  async getOrders(options: OrderFilterOptions = {}): Promise<{
    items: IOrder[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { userId, status, channel, phone, startDate, endDate, page = 1, limit = 50 } = options;
    const query: Record<string, unknown> = {};

    if (userId) query['userId'] = userId;
    if (status) query['status'] = mapStatusFilter(status);
    if (channel) query['orderChannel'] = channel;
    if (phone && phone.trim()) {
      query['customer.phone'] = new RegExp(escapeRegex(phone.trim()), 'i');
    }

    if (startDate || endDate) {
      const dateRange: { $gte?: Date; $lte?: Date } = {};
      if (startDate) dateRange.$gte = new Date(startDate);
      if (endDate) dateRange.$lte = new Date(endDate);
      query['createdAt'] = dateRange;
    }

    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      OrderModel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      OrderModel.countDocuments(query),
    ]);

    return {
      items: (items as unknown as IOrder[]).map((o) => normalizeLeanOrder(o)),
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
    return normalizeLeanOrder(order as unknown as IOrder);
  }

  /**
   * Tạo mới đơn hàng (Online hoặc POS):
   * - Tự động đối chiếu giá bán thật từ MongoDB (PerfumeModel) chống gian lận giá từ client.
   * - Kiểm tra đủ 5 điều kiện Voucher (isActive, startDate, expiryDate, minOrderValue, usageLimit) & tính lại discountAmount.
   * - Khóa paymentStatus='UNPAID' & status='PENDING_DECANT' cho đơn ONLINE từ khách hàng.
   * - Khấu trừ tồn kho nguyên tử (Atomic stock >= qty) chống bán âm kho.
   */
  async createOrder(orderData: Partial<IOrder>, ctx: CreateOrderContext = {}): Promise<IOrder> {
    if (!orderData.userId) {
      throw new AppError(
        401,
        'Khách hàng bắt buộc phải đăng nhập tài khoản khi thanh toán (Theo chuẩn ERD Bảng 3.3: orders.user_id NOT NULL).'
      );
    }

    if (!orderData.items || orderData.items.length === 0) {
      throw new AppError(400, 'Đơn hàng phải chứa ít nhất một sản phẩm.');
    }

    const isStaff = ctx.actorRole === 'admin' || ctx.actorRole === 'cashier';

    // Xử lý lũy đẳng (Idempotent): chỉ cho phép Staff POS đồng bộ lại đơn đã tồn tại; Customer không được ghi đè trạng thái
    if (orderData.id) {
      const existing = await OrderModel.findOne({ id: orderData.id });
      if (existing) {
        if (!isStaff) {
          return existing;
        }
        if (orderData.paymentStatus && orderData.paymentStatus !== existing.paymentStatus) {
          existing.paymentStatus = orderData.paymentStatus;
        }
        if (orderData.status) {
          const normalized = normalizeOrderStatus(orderData.status);
          if (normalized !== existing.status) {
            existing.status = normalized;
          }
        }
        existing.updatedAt = new Date();
        await existing.save();
        return existing;
      }
    }

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const defaultId =
      orderData.orderChannel === 'POS'
        ? `HD-POS-${dateStr}-${randomSuffix}`
        : `ORD-ONL-${dateStr}-${randomSuffix}`;

    let orderId = orderData.id || defaultId;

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

    // 1. Đối chiếu giá thật & kiểm tra tồn kho từng sản phẩm từ MongoDB (Server-side Pricing)
    const verifiedItems = [];
    const stockDeductions: Array<{ productId: string; volumeMl: number; quantity: number; productName: string }> = [];

    for (const item of orderData.items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      let verifiedUnitPrice = Number(item.unitPrice) || 0;
      let resolvedVolumeId = item.volumeId;
      let resolvedImage = item.image || '';

      if (item.productId && item.volumeMl) {
        const perfume = await PerfumeModel.findOne({ id: item.productId }).lean();
        if (perfume) {
          if (perfume.isActive === false) {
            throw new AppError(400, `Sản phẩm "${perfume.name}" hiện đang tạm ngừng kinh doanh.`);
          }
          const matchedVariant = (perfume.variants || []).find(
            (v) =>
              (item.volumeId && v.id === item.volumeId) ||
              Number(v.volumeMl) === Number(item.volumeMl)
          );
          if (!matchedVariant) {
            throw new AppError(
              400,
              `Không tìm thấy biến thể dung tích ${item.volumeMl}ml cho sản phẩm "${perfume.name}".`
            );
          }
          if (matchedVariant.isActive === false) {
            throw new AppError(400, `Biến thể ${item.volumeMl}ml của "${perfume.name}" hiện tạm ngừng bán.`);
          }
          if (typeof matchedVariant.stock === 'number' && matchedVariant.stock < qty) {
            throw new AppError(
              409,
              `Sản phẩm "${perfume.name}" (${item.volumeMl}ml) chỉ còn ${matchedVariant.stock} sản phẩm trong kho.`
            );
          }

          // Luôn dùng giá bán thực tế từ DB (ERD Bảng 2.5: volume.price) & lưu FK volume_id + snapshot image (ERD Bảng 3.4)
          verifiedUnitPrice = matchedVariant.price;
          resolvedVolumeId = matchedVariant.id || resolvedVolumeId;
          resolvedImage =
            resolvedImage ||
            perfume.thumbnail ||
            (Array.isArray(perfume.images) && perfume.images[0]) ||
            '';
          stockDeductions.push({
            productId: item.productId,
            volumeMl: Number(item.volumeMl),
            quantity: qty,
            productName: perfume.name,
          });
        }
      }

      const verifiedTotalPrice = verifiedUnitPrice * qty;
      verifiedItems.push({
        ...item,
        volumeId: resolvedVolumeId,
        image: resolvedImage,
        quantity: qty,
        priceAtPurchase: verifiedUnitPrice,
        unitPrice: verifiedUnitPrice,
        totalPrice: verifiedTotalPrice,
        ...(item.isDecant
          ? {
              sourceBatchCode: item.sourceBatchCode || 'IFRA-STD-2026',
              sourceFlaconId: item.sourceFlaconId || `FLACON-${item.volumeMl}ML-001`,
            }
          : {}),
      });
    }

    const calculatedSubtotal = verifiedItems.reduce((sum, it) => sum + it.totalPrice, 0);

    // 2. Xác thực & tính toán Voucher phía máy chủ (ERD Bảng 3.2)
    let finalVoucherId: string | undefined = undefined;
    let finalVoucherCode: string | undefined = undefined;
    let verifiedDiscount = 0;

    if (orderData.voucherId || orderData.voucherCode) {
      const voucherQuery = orderData.voucherId
        ? { id: orderData.voucherId }
        : { code: orderData.voucherCode!.trim().toUpperCase() };

      const voucher = await VoucherModel.findOne(voucherQuery);
      if (!voucher) {
        throw new AppError(400, `Mã ưu đãi "${orderData.voucherCode || orderData.voucherId}" không tồn tại.`);
      }
      if (!voucher.isActive) {
        throw new AppError(400, `Mã ưu đãi '${voucher.code}' hiện đang tạm ngừng áp dụng.`);
      }
      if (voucher.startDate && new Date(voucher.startDate) > now) {
        throw new AppError(400, `Mã ưu đãi '${voucher.code}' chưa đến thời gian hiệu lực.`);
      }
      const voucherExpiry = voucher.expiryDate || voucher.endDate;
      if (voucherExpiry && new Date(voucherExpiry) < now) {
        throw new AppError(400, `Mã ưu đãi '${voucher.code}' đã hết hạn sử dụng.`);
      }
      if (voucher.minOrderValue && calculatedSubtotal < voucher.minOrderValue) {
        throw new AppError(
          400,
          `Đơn hàng tối thiểu ${voucher.minOrderValue.toLocaleString('vi-VN')}đ để áp dụng mã '${voucher.code}'.`
        );
      }
      if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
        throw new AppError(400, `Mã ưu đãi '${voucher.code}' đã đạt giới hạn lượt sử dụng.`);
      }

      const isPercentVoucher =
        voucher.discountType === 'PERCENT' || (voucher.discountType as string) === 'PERCENTAGE';
      if (isPercentVoucher) {
        const pctDiscount = Math.round((calculatedSubtotal * voucher.discountValue) / 100);
        verifiedDiscount =
          voucher.maxDiscount && voucher.maxDiscount > 0
            ? Math.min(pctDiscount, voucher.maxDiscount)
            : pctDiscount;
      } else {
        verifiedDiscount = Math.min(calculatedSubtotal, voucher.discountValue || 0);
      }

      finalVoucherId = voucher.id;
      finalVoucherCode = voucher.code;

      await VoucherModel.updateOne({ id: voucher.id }, { $inc: { usedCount: 1 } }).catch(() => {});
    } else if (isStaff && typeof orderData.discountAmount === 'number' && orderData.discountAmount > 0) {
      // Cho phép Thu ngân POS áp dụng chiết khấu trực tiếp tại quầy (giới hạn <= subtotal)
      verifiedDiscount = Math.min(calculatedSubtotal, Math.max(0, orderData.discountAmount));
    }

    const shippingFee = Math.max(0, Number(orderData.shippingFee) || 0);
    const calculatedFinalTotal = Math.max(0, calculatedSubtotal - verifiedDiscount + shippingFee);

    if (
      !this.validateOrderCalculations({
        items: verifiedItems,
        subtotal: calculatedSubtotal,
        discountAmount: verifiedDiscount,
        shippingFee,
        finalTotal: calculatedFinalTotal,
      })
    ) {
      throw new AppError(400, 'Phép tính giá trị đơn hàng không hợp lệ.');
    }

    // 3. Khấu trừ tồn kho nguyên tử (Atomic Stock Guard) chống bán âm kho
    const appliedDeductions: Array<{ productId: string; volumeMl: number; quantity: number }> = [];
    for (const d of stockDeductions) {
      const updateRes = await PerfumeModel.updateOne(
        {
          id: d.productId,
          variants: { $elemMatch: { volumeMl: d.volumeMl, stock: { $gte: d.quantity } } },
        },
        { $inc: { 'variants.$.stock': -d.quantity } }
      );
      if (updateRes.modifiedCount === 0) {
        // Hoàn tác các dòng đã trừ trước đó nếu xảy ra tranh chấp đồng thời
        for (const prev of appliedDeductions) {
          await PerfumeModel.updateOne(
            { id: prev.productId, 'variants.volumeMl': prev.volumeMl },
            { $inc: { 'variants.$.stock': prev.quantity } }
          ).catch(() => {});
        }
        throw new AppError(
          409,
          `Sản phẩm "${d.productName}" (${d.volumeMl}ml) không đủ tồn kho để hoàn tất đơn hàng.`
        );
      }
      appliedDeductions.push(d);
    }

    // 4. Khóa trạng thái khởi tạo an toàn (ERD 3.3: PENDING & UNPAID) và đảm bảo FK paymentMethodId NN
    let resolvedPaymentMethodId = orderData.paymentMethodId;
    if (!resolvedPaymentMethodId && orderData.paymentMethod) {
      try {
        const pm = await PaymentMethodModel.findOne({
          $or: [
            { code: String(orderData.paymentMethod).trim().toUpperCase() },
            { name: orderData.paymentMethod },
          ],
        }).lean();
        resolvedPaymentMethodId = pm?.id || `PM-${String(orderData.paymentMethod).trim().toUpperCase()}`;
      } catch {
        resolvedPaymentMethodId = `PM-${String(orderData.paymentMethod).trim().toUpperCase()}`;
      }
    }

    const isPos = orderData.orderChannel === 'POS';
    const defaultStatus: OrderStatus =
      isPos && isStaff
        ? normalizeOrderStatus(orderData.status || 'COMPLETED')
        : 'PENDING';
    const defaultPaymentStatus: 'UNPAID' | 'PAID' | 'REFUNDED' =
      isPos && isStaff
        ? orderData.paymentStatus || 'PAID'
        : 'UNPAID';

    const newOrder = await OrderModel.create({
      ...orderData,
      id: orderId,
      userId: orderData.userId,
      orderCode,
      paymentMethodId: resolvedPaymentMethodId || 'PM-COD',
      status: defaultStatus,
      paymentStatus: defaultPaymentStatus,
      voucherId: finalVoucherId,
      voucherCode: finalVoucherCode,
      items: verifiedItems,
      subtotal: calculatedSubtotal,
      discountAmount: verifiedDiscount,
      shippingFee,
      finalTotal: calculatedFinalTotal,
      receiptPrintCount: orderData.receiptPrintCount ?? 0,
      createdAt: orderData.createdAt ? new Date(orderData.createdAt) : now,
      updatedAt: now,
    });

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
    const prevStatus = normalizeOrderStatus(order.status);
    const nextStatus = payload.status ? normalizeOrderStatus(payload.status) : prevStatus;
    const prevPayment = order.paymentStatus || 'UNPAID';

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

    const effectivePayment = payload.paymentStatus || prevPayment;
    if (nextStatus === 'COMPLETED' && prevStatus !== 'COMPLETED' && effectivePayment !== 'PAID') {
      throw new AppError(
        400,
        'Chỉ có thể hoàn thành đơn hàng khi đã nhận đủ tiền (PAID) và giao hàng thành công.'
      );
    }

    if (payload.status) {
      order.status = nextStatus;
    }
    if (payload.paymentStatus) {
      order.paymentStatus = payload.paymentStatus;
    }
    if (payload.cancelReason !== undefined) {
      order.cancelReason = payload.cancelReason.trim() || undefined;
    }
    if (payload.trackingNumber !== undefined) {
      order.trackingNumber = payload.trackingNumber.trim() || undefined;
    }
    order.updatedAt = new Date();

    if (nextStatus === 'CANCELLED' && prevStatus !== 'CANCELLED') {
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

  /**
   * Khách hàng tự hủy đơn hàng của mình khi đơn đang ở trạng thái PENDING (ERD Bảng 3.3: cancel_reason).
   * Tự động hoàn trả tồn kho `volume.stock`.
   */
  async cancelOrderByCustomer(id: string, userId: string, cancelReason: string): Promise<IOrder> {
    const order = await OrderModel.findOne({ id });
    if (!order) {
      throw new AppError(404, `Không tìm thấy đơn hàng với mã: ${id}`);
    }
    if (order.userId !== userId) {
      throw new AppError(403, 'Quý khách không có quyền hủy đơn hàng của tài khoản khác.');
    }

    const currentStatus = normalizeOrderStatus(order.status);
    if (currentStatus !== 'PENDING') {
      throw new AppError(
        400,
        'Chỉ có thể tự hủy đơn hàng đang ở trạng thái Chờ xác nhận (PENDING). Vui lòng liên hệ cửa hàng để được hỗ trợ.'
      );
    }

    return this.updateOrderStatus(id, {
      status: 'CANCELLED',
      cancelReason,
    });
  }
}

export const orderService = new OrderService();
