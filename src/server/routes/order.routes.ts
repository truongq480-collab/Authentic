// [FLOW-03] Giỏ hàng & Thanh toán (CORE) — REST API /api/v1/orders (requireAuth + Zod validate)
/**
 * @file order.routes.ts
 * @description Định nghĩa các RESTful routes cho đơn hàng Online & POS (chuẩn bảo mật OWASP & ERD 3.3).
 */

import { Router } from 'express';
import { orderController } from '../controllers/order.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireAuth, requireRole } from '../middlewares/auth.middleware';
import { CreateOrderSchema, UpdateOrderStatusSchema, CancelOrderSchema } from '../validations/order.validation';

const router = Router();

// Lấy danh sách đơn hàng: Customer chỉ thấy đơn của mình; Admin/Cashier thấy toàn bộ
router.get('/', requireAuth, (req, res, next) => {
  orderController.getOrders(req, res, next);
});

// Lấy chi tiết 1 đơn hàng: Bắt buộc xác thực & đúng chủ sở hữu hoặc Admin/Cashier
router.get('/:id', requireAuth, (req, res, next) => {
  orderController.getOrderById(req, res, next);
});

// Tạo đơn hàng mới: Bắt buộc đăng nhập JWT (ERD 3.3: orders.user_id NOT NULL)
router.post('/', requireAuth, validate(CreateOrderSchema), (req, res, next) => {
  orderController.createOrder(req, res, next);
});

// Cập nhật trạng thái đơn hàng / thanh toán: Chỉ Admin hoặc Cashier
router.patch(
  '/:id/status',
  requireRole(['admin', 'cashier']),
  validate(UpdateOrderStatusSchema),
  (req, res, next) => {
    orderController.updateOrderStatus(req, res, next);
  }
);

// Khách hàng tự hủy đơn hàng ở trạng thái PENDING (ERD 3.3: cancel_reason)
router.patch(
  '/:id/cancel',
  requireAuth,
  validate(CancelOrderSchema),
  (req, res, next) => {
    orderController.cancelOrderByCustomer(req, res, next);
  }
);

export const orderRouter = router;
