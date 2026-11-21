/**
 * @file order.controller.ts
 * @description Controller điều phối API đơn hàng Online & POS.
 */

import { Request, Response, NextFunction } from 'express';
import { orderService } from '../services/order.service';
import { OrderChannel, OrderDecantStatus } from '../models';

export class OrderController {
  async getOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, channel, phone, startDate, endDate, page, limit } = req.query as Record<
        string,
        string | undefined
      >;

      const result = await orderService.getOrders({
        status: status as OrderDecantStatus | undefined,
        channel: channel as OrderChannel | undefined,
        phone,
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

  async getOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const order = await orderService.getOrderById(id);
      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  async trackOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = (req.params['query'] || req.query['q'] || '') as string;
      const order = await orderService.trackOrderByCode(query);
      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  async createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await orderService.createOrder(req.body);
      res.status(201).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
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
