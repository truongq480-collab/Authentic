// [FLOW-10] Báo cáo & Cài đặt (Admin) — REST API /api/v1/payment-methods (quản lý cổng thanh toán động)
/**
 * @file payment-method.routes.ts
 * @description Định nghĩa các RESTful routes cho phương thức thanh toán động (Bảng 3.1 ERD).
 */

import { Router } from 'express';
import { paymentMethodController } from '../controllers/payment-method.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireRole } from '../middlewares/auth.middleware';
import {
  CreatePaymentMethodSchema,
  UpdatePaymentMethodSchema,
  TogglePaymentMethodSchema,
} from '../validations/payment-method.validation';

const router = Router();

// GET /api/v1/payment-methods (Công khai: Checkout nạp danh sách phương thức thanh toán đang hoạt động)
router.get('/', (req, res, next) => {
  paymentMethodController.getPaymentMethods(req, res, next);
});

// GET /api/v1/payment-methods/:id
router.get('/:id', (req, res, next) => {
  paymentMethodController.getPaymentMethodById(req, res, next);
});

// POST /api/v1/payment-methods (Admin cấu hình thêm phương thức thanh toán mới)
router.post('/', requireRole(['admin']), validate(CreatePaymentMethodSchema), (req, res, next) => {
  paymentMethodController.createPaymentMethod(req, res, next);
});

// PATCH /api/v1/payment-methods/:id (Admin cập nhật phương thức thanh toán)
router.patch('/:id', requireRole(['admin']), validate(UpdatePaymentMethodSchema), (req, res, next) => {
  paymentMethodController.updatePaymentMethod(req, res, next);
});

// PATCH /api/v1/payment-methods/:id/toggle (Admin bật / tắt cổng thanh toán)
router.patch('/:id/toggle', requireRole(['admin']), validate(TogglePaymentMethodSchema), (req, res, next) => {
  paymentMethodController.togglePaymentMethod(req, res, next);
});

export const paymentMethodRouter = router;

