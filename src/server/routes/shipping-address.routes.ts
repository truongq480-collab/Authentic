/**
 * @file shipping-address.routes.ts
 * @description Định nghĩa các RESTful routes cho Sổ địa chỉ nhận hàng (Bảng 1.2 ERD: shipping_address).
 */

import { Router } from 'express';
import { shippingAddressController } from '../controllers/shipping-address.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  CreateShippingAddressSchema,
  UpdateShippingAddressSchema,
} from '../validations/shipping-address.validation';

const router = Router();
router.use(requireAuth);

// GET /api/v1/shipping-addresses - Lấy danh sách địa chỉ nhận hàng của user
router.get('/', (req, res, next) => {
  shippingAddressController.getAddresses(req, res, next);
});

// POST /api/v1/shipping-addresses - Tạo mới địa chỉ nhận hàng
router.post('/', validate(CreateShippingAddressSchema), (req, res, next) => {
  shippingAddressController.createAddress(req, res, next);
});

// PUT /api/v1/shipping-addresses/:id - Cập nhật địa chỉ nhận hàng
router.put('/:id', validate(UpdateShippingAddressSchema), (req, res, next) => {
  shippingAddressController.updateAddress(req, res, next);
});

// DELETE /api/v1/shipping-addresses/:id - Xóa địa chỉ nhận hàng
router.delete('/:id', (req, res, next) => {
  shippingAddressController.deleteAddress(req, res, next);
});

// PATCH /api/v1/shipping-addresses/:id/default - Đặt làm địa chỉ mặc định
router.patch('/:id/default', (req, res, next) => {
  shippingAddressController.setDefault(req, res, next);
});

export const shippingAddressRouter = router;

