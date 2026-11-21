/**
 * @file voucher.routes.ts
 * @description Định nghĩa các RESTful routes cho mã ưu đãi (/api/v1/vouchers) kèm RBAC Admin & Zod Validation.
 */

import { Router } from 'express';
import { voucherController } from '../controllers/voucher.controller';
import { requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { CreateVoucherSchema, UpdateVoucherSchema } from '../validations/voucher.validation';

const router = Router();

router.get('/', (req, res, next) => {
  voucherController.getVouchers(req, res, next);
});

router.get('/:code', (req, res, next) => {
  voucherController.getVoucherByCode(req, res, next);
});

router.post('/', requireRole(['admin']), validate(CreateVoucherSchema), (req, res, next) => {
  voucherController.createVoucher(req, res, next);
});

router.patch('/:id', requireRole(['admin']), validate(UpdateVoucherSchema), (req, res, next) => {
  voucherController.updateVoucher(req, res, next);
});

router.delete('/:id', requireRole(['admin']), (req, res, next) => {
  voucherController.deleteVoucher(req, res, next);
});

export const voucherRouter = router;
