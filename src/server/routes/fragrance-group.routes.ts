/**
 * @file fragrance-group.routes.ts
 * @description RESTful routes cho Nhóm hương (ERD Bảng 2.7: fragrance_group).
 */

import { Router } from 'express';
import { fragranceGroupController } from '../controllers/fragrance-group.controller';
import { requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  CreateFragranceGroupSchema,
  UpdateFragranceGroupSchema,
} from '../validations/fragrance-group.validation';

const router = Router();

router.get('/', (req, res, next) => {
  fragranceGroupController.getFragranceGroups(req, res, next);
});

router.post(
  '/',
  requireRole(['admin']),
  validate(CreateFragranceGroupSchema),
  (req, res, next) => {
    fragranceGroupController.createFragranceGroup(req, res, next);
  }
);

router.put(
  '/:id',
  requireRole(['admin']),
  validate(UpdateFragranceGroupSchema),
  (req, res, next) => {
    fragranceGroupController.updateFragranceGroup(req, res, next);
  }
);

router.delete('/:id', requireRole(['admin']), (req, res, next) => {
  fragranceGroupController.deleteFragranceGroup(req, res, next);
});

export const fragranceGroupRouter = router;
