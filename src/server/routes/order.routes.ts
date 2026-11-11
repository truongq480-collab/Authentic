/**
 * @file order.routes.ts
 * @description Định nghĩa các RESTful routes cho đơn hàng Online & POS.
 */

import { Router } from 'express';
import { orderController } from '../controllers/order.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireRole } from '../middlewares/auth.middleware';
import { CreateOrderSchema, UpdateOrderStatusSchema } from '../validations/order.validation';

const router = Router();

router.get('/track/:query', (req, res, next) => {
  orderController.trackOrder(req, res, next);
});

router.get('/track', (req, res, next) => {
  orderController.trackOrder(req, res, next);
});

router.get('/', (req, res, next) => {
  orderController.getOrders(req, res, next);
});

router.get('/:id', (req, res, next) => {
  orderController.getOrderById(req, res, next);
});

router.post('/', validate(CreateOrderSchema), (req, res, next) => {
  orderController.createOrder(req, res, next);
});

router.patch('/:id/status', requireRole(['admin', 'cashier']), validate(UpdateOrderStatusSchema), (req, res, next) => {
  orderController.updateOrderStatus(req, res, next);
});

export const orderRouter = router;
