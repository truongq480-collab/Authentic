/**
 * @file inventory.routes.ts
 * @description Định nghĩa các RESTful routes cho quản lý kho Flacon và Trạm San Chiết.
 */

import { Router } from 'express';
import { inventoryController } from '../controllers/inventory.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireRole } from '../middlewares/auth.middleware';
import { DecantDeductionSchema } from '../validations/inventory.validation';

const router = Router();

router.get('/', (req, res, next) => {
  inventoryController.getInventories(req, res, next);
});

router.get('/flacons', (req, res, next) => {
  inventoryController.getInventories(req, res, next);
});

router.get('/vials', (req, res, next) => {
  inventoryController.getVials(req, res, next);
});

router.post('/deduct', requireRole(['admin', 'cashier']), validate(DecantDeductionSchema), (req, res, next) => {
  inventoryController.deductDecant(req, res, next);
});

router.post('/deductions', requireRole(['admin', 'cashier']), validate(DecantDeductionSchema), (req, res, next) => {
  inventoryController.deductDecant(req, res, next);
});

export const inventoryRouter = router;
