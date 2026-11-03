/**
 * @file user.routes.ts
 * @description Định tuyến API Quản lý Người dùng (/api/v1/users) cho Admin & POS.
 */

import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { requireRole } from '../middlewares/auth.middleware';

const router = Router();

// Lấy danh sách người dùng / khách hàng (chỉ Admin và Cashier)
router.get('/', requireRole(['admin', 'cashier']), (req, res, next) => {
  authController.getUsers(req, res, next);
});

export const userRouter = router;

