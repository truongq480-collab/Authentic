/**
 * @file perfume.routes.ts
 * @description Định nghĩa các RESTful routes cho danh mục nước hoa.
 */

import { Router } from 'express';
import { perfumeController } from '../controllers/perfume.controller';
import { validate } from '../middlewares/validate.middleware';
import { GetPerfumesQuerySchema, GetPerfumeByIdSchema } from '../validations/perfume.validation';

const router = Router();

router.get('/', validate(GetPerfumesQuerySchema), (req, res, next) => {
  perfumeController.getPerfumes(req, res, next);
});

router.get('/:id', validate(GetPerfumeByIdSchema), (req, res, next) => {
  perfumeController.getPerfumeById(req, res, next);
});

export const perfumeRouter = router;
