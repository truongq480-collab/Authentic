/**
 * @file auth.routes.ts
 * @description Định tuyến API Xác thực (/api/v1/auth) cho Authentic Haute Parfumerie.
 */

import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import { loginSchema, registerSchema, updateProfileSchema } from '../validations/auth.validation';

const router = Router();

router.post('/login', validate(loginSchema), (req, res, next) => {
  authController.login(req, res, next);
});

router.post('/register', validate(registerSchema), (req, res, next) => {
  authController.register(req, res, next);
});

router.get('/me', requireAuth, (req, res, next) => {
  authController.getMe(req, res, next);
});

router.put('/me', requireAuth, validate(updateProfileSchema), (req, res, next) => {
  authController.updateMe(req, res, next);
});

export const authRouter = router;

