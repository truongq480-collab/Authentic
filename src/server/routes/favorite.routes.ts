// [FLOW-04] Tài khoản & Hậu mãi — REST API /api/v1/favorites (lưu & đồng bộ danh sách yêu thích)
/**
 * @file favorite.routes.ts
 * @description Định nghĩa các RESTful routes cho sản phẩm yêu thích (Bảng 1.3 ERD: favorites).
 */

import { Router } from 'express';
import { favoriteController } from '../controllers/favorite.controller';
import { requireAuth } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { AddFavoriteSchema, SyncFavoritesSchema } from '../validations/favorite.validation';

const router = Router();
router.use(requireAuth);

// GET /api/v1/favorites - Lấy danh sách yêu thích
router.get('/', (req, res, next) => {
  favoriteController.getFavorites(req, res, next);
});

// POST /api/v1/favorites - Thêm vào yêu thích
router.post('/', validate(AddFavoriteSchema), (req, res, next) => {
  favoriteController.addFavorite(req, res, next);
});

// DELETE /api/v1/favorites/:productId - Gỡ khỏi yêu thích
router.delete('/:productId', (req, res, next) => {
  favoriteController.removeFavorite(req, res, next);
});

// POST /api/v1/favorites/toggle - Đảo trạng thái yêu thích
router.post('/toggle', validate(AddFavoriteSchema), (req, res, next) => {
  favoriteController.toggleFavorite(req, res, next);
});

// POST /api/v1/favorites/sync - Đồng bộ danh sách yêu thích khi đăng nhập
router.post('/sync', validate(SyncFavoritesSchema), (req, res, next) => {
  favoriteController.syncFavorites(req, res, next);
});

export const favoriteRouter = router;

