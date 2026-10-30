/**
 * @file article.routes.ts
 * @description Định nghĩa các RESTful routes cho Blog CMS và Cẩm nang mùi hương (/api/v1/articles).
 */

import { Router } from 'express';
import { articleController } from '../controllers/article.controller';

const router = Router();

router.get('/', (req, res, next) => {
  articleController.getArticles(req, res, next);
});

router.get('/:id', (req, res, next) => {
  articleController.getArticleById(req, res, next);
});

router.post('/', (req, res, next) => {
  articleController.createArticle(req, res, next);
});

router.patch('/:id', (req, res, next) => {
  articleController.updateArticle(req, res, next);
});

router.delete('/:id', (req, res, next) => {
  articleController.deleteArticle(req, res, next);
});

export const articleRouter = router;

