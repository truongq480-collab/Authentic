// [FLOW-01] Xác thực & Phân quyền — REST API /api/v1/auth (login, register, me, password)
/**
 * @file auth.routes.ts
 * @description Định tuyến API Xác thực (/api/v1/auth) cho Authentic Haute Parfumerie (có Rate Limiting OWASP A07).
 */

import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middlewares/validate.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import { authRateLimiter } from '../middlewares/security.middleware';
import { loginSchema, registerSchema, updateProfileSchema, changePasswordSchema } from '../validations/auth.validation';

const router = Router();

router.post('/login', authRateLimiter, validate(loginSchema), (req, res, next) => {
  authController.login(req, res, next);
});

router.post('/register', authRateLimiter, validate(registerSchema), (req, res, next) => {
  authController.register(req, res, next);
});

router.get('/me', requireAuth, (req, res, next) => {
  authController.getMe(req, res, next);
});

router.put('/me', requireAuth, validate(updateProfileSchema), (req, res, next) => {
  authController.updateMe(req, res, next);
});

router.put('/password', requireAuth, validate(changePasswordSchema), (req, res, next) => {
  authController.changePassword(req, res, next);
});

export const authRouter = router;
