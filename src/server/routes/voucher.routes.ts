/**
 * @file voucher.routes.ts
 * @description Định nghĩa các RESTful routes cho mã ưu đãi & khấu trừ voucher (/api/v1/vouchers).
 */

import { Router } from 'express';
import { voucherController } from '../controllers/voucher.controller';

const router = Router();

router.get('/', (req, res, next) => {
  voucherController.getVouchers(req, res, next);
});

router.get('/:code', (req, res, next) => {
  voucherController.getVoucherByCode(req, res, next);
});

router.post('/', (req, res, next) => {
  voucherController.createVoucher(req, res, next);
});

router.delete('/:id', (req, res, next) => {
  voucherController.deleteVoucher(req, res, next);
});

export const voucherRouter = router;

