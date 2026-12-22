// [FLOW-05] Nội dung & Khuyến mãi — REST API /api/v1/articles (bài viết tin tức/kiến thức)
/**
 * @file article.routes.ts
 * @description Định nghĩa các RESTful routes cho Tin tức & Bài viết (/api/v1/articles) kèm RBAC Admin & Zod Validation.
 */

import { Router } from 'express';
import { articleController } from '../controllers/article.controller';
import { optionalAuth, requireRole } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { CreateArticleSchema, UpdateArticleSchema } from '../validations/article.validation';

const router = Router();

router.get('/', optionalAuth, (req, res, next) => {
  articleController.getArticles(req, res, next);
});

router.get('/:id', optionalAuth, (req, res, next) => {
  articleController.getArticleById(req, res, next);
});

router.post('/', requireRole(['admin']), validate(CreateArticleSchema), (req, res, next) => {
  articleController.createArticle(req, res, next);
});

router.patch('/:id', requireRole(['admin']), validate(UpdateArticleSchema), (req, res, next) => {
  articleController.updateArticle(req, res, next);
});

router.delete('/:id', requireRole(['admin']), (req, res, next) => {
  articleController.deleteArticle(req, res, next);
});

export const articleRouter = router;
