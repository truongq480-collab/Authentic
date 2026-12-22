// [FLOW-03] Giỏ hàng & Thanh toán (CORE) — REST API /api/v1/cart (đồng bộ giỏ hàng theo user)
/**
 * @file cart.routes.ts
 * @description Định nghĩa các RESTful routes cho giỏ hàng trên máy chủ (Bảng 1.4 ERD: cart).
 */

import { Router } from 'express';
import { cartController } from '../controllers/cart.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { AddToCartSchema, UpdateCartItemSchema, SyncCartSchema } from '../validations/cart.validation';

const router = Router();
router.use(requireAuth);

// GET /api/v1/cart - Lấy giỏ hàng
router.get('/', (req, res, next) => {
  cartController.getCart(req, res, next);
});

// POST /api/v1/cart - Thêm sản phẩm vào giỏ
router.post('/', validate(AddToCartSchema), (req, res, next) => {
  cartController.addToCart(req, res, next);
});

// PUT /api/v1/cart/:id - Cập nhật số lượng
router.put('/:id', validate(UpdateCartItemSchema), (req, res, next) => {
  cartController.updateQuantity(req, res, next);
});

// DELETE /api/v1/cart/:id - Xóa 1 sản phẩm
router.delete('/:id', (req, res, next) => {
  cartController.removeItem(req, res, next);
});

// DELETE /api/v1/cart - Làm trống giỏ hàng
router.delete('/', (req, res, next) => {
  cartController.clearCart(req, res, next);
});

// POST /api/v1/cart/sync - Đồng bộ giỏ hàng khi đăng nhập
router.post('/sync', validate(SyncCartSchema), (req, res, next) => {
  cartController.syncCart(req, res, next);
});

export const cartRouter = router;

