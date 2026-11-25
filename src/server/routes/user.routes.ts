/**
 * @file user.routes.ts
 * @description Định tuyến API Quản lý Người dùng (/api/v1/users) cho Admin & POS.
 */

import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { CreateStaffSchema, UpdateUserStatusSchema } from '../validations/user.validation';

const router = Router();

// Lấy danh sách người dùng / khách hàng (chỉ Admin và Cashier)
router.get('/', requireRole(['admin', 'cashier']), (req, res, next) => {
  authController.getUsers(req, res, next);
});

// Tạo tài khoản nhân viên POS (chỉ Admin — ERD Bảng 1.1: user)
router.post('/staff', requireRole(['admin']), validate(CreateStaffSchema), (req, res, next) => {
  authController.createStaff(req, res, next);
});

// Khóa / Mở khóa tài khoản người dùng (chỉ Admin — ERD Bảng 1.1: user.is_active)
router.patch('/:id/status', requireRole(['admin']), validate(UpdateUserStatusSchema), (req, res, next) => {
  authController.updateUserStatus(req, res, next);
});

export const userRouter = router;
