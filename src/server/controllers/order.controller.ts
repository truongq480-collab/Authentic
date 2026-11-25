/**
 * @file order.controller.ts
 * @description Controller điều phối API đơn hàng Online & POS với kiểm soát phân quyền RBAC & chống IDOR.
 */

import { Response, NextFunction } from 'express';
import { orderService } from '../services/order.service';
import { OrderChannel, OrderDecantStatus, IOrder } from '../models';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { AppError } from '../middlewares/error.middleware';

function maskPhone(phone?: string): string {
  if (!phone) return '';
  const digits = phone.trim();
  if (digits.length < 7) return '***';
  return `${digits.slice(0, 4)}***${digits.slice(-3)}`;
}

function maskOrderForPublicTracking(order: IOrder): Record<string, unknown> {
  const cloned = { ...(order as unknown as Record<string, unknown>) };
  const customer = order.customer;
  if (customer) {
    cloned['customer'] = {
      ...customer,
      phone: maskPhone(customer.phone),
      email: customer.email ? '***@***' : undefined,
      shippingAddress: customer.shippingAddress
        ? `${customer.district ? customer.district + ', ' : ''}${customer.city || 'Việt Nam'}`
        : undefined,
    };
  }
  return cloned;
}

export class OrderController {
  async getOrders(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Vui lòng đăng nhập để xem danh sách đơn hàng.'));
      }

      const { status, channel, phone, startDate, endDate, page, limit } = req.query as Record<
        string,
        string | undefined
      >;

      const isStaff = req.user.role === 'admin' || req.user.role === 'cashier';

      const result = await orderService.getOrders({
        userId: isStaff ? undefined : req.user.id,
        status: status as OrderDecantStatus | undefined,
        channel: channel as OrderChannel | undefined,
        phone: isStaff ? phone : undefined,
        startDate,
        endDate,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 50,
      });

      res.status(200).json({
        success: true,
        data: result.items,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getOrderById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Vui lòng đăng nhập để xem chi tiết đơn hàng.'));
      }

      const id = req.params['id'] as string;
      const order = await orderService.getOrderById(id);

      const isStaff = req.user.role === 'admin' || req.user.role === 'cashier';
      if (!isStaff && order.userId !== req.user.id) {
        return next(new AppError(403, 'Quý khách không có quyền xem đơn hàng của tài khoản khác.'));
      }

      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  async trackOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.params['query'] || req.query['q'] || '') as string;
      const order = await orderService.trackOrderByCode(query);
      res.status(200).json({
        success: true,
        data: maskOrderForPublicTracking(order),
      });
    } catch (error) {
      next(error);
    }
  }

  async createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        return next(new AppError(401, 'Vui lòng đăng nhập để đặt hàng (chuẩn ERD 3.3).'));
      }

      const isStaff = req.user.role === 'admin' || req.user.role === 'cashier';
      const isPosOrder = req.body.orderChannel === 'POS';

      if (isPosOrder && !isStaff) {
        return next(new AppError(403, 'Chỉ nhân viên Thu ngân hoặc Quản trị mới được tạo đơn POS.'));
      }

      const enforcedPayload = {
        ...req.body,
        // Khách mua hàng online luôn bị ép dùng req.user.id từ JWT, chống mạo danh userId
        userId: isStaff && isPosOrder ? req.body.userId || req.user.id : req.user.id,
      };

      const order = await orderService.createOrder(enforcedPayload, {
        actorRole: req.user.role,
      });
      res.status(201).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateOrderStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const { status, paymentStatus, cancelReason, trackingNumber } = req.body;
      const order = await orderService.updateOrderStatus(id, {
        status: status as OrderDecantStatus | undefined,
        paymentStatus,
        cancelReason,
        trackingNumber,
      });
      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const orderController = new OrderController();
