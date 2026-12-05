/**
 * @file article.controller.ts
 * @description Controller điều phối API Blog CMS và Cẩm nang mùi hương.
 */

import { Response, NextFunction } from 'express';
import { articleService } from '../services/article.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

export class ArticleController {
  async getArticles(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = req.query['category'] as string | undefined;
      const isAdmin = req.user?.role === 'admin';
      const includeInactive = isAdmin && req.query['includeInactive'] !== 'false';
      const articles = await articleService.getArticles(category, includeInactive);
      res.status(200).json({
        success: true,
        data: articles,
      });
    } catch (error) {
      next(error);
    }
  }

  async getArticleById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const idOrSlug = req.params['id'] as string;
      const isAdmin = req.user?.role === 'admin';
      const article = await articleService.getArticleByIdOrSlug(idOrSlug, isAdmin);
      res.status(200).json({
        success: true,
        data: article,
      });
    } catch (error) {
      next(error);
    }
  }

  async createArticle(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const article = await articleService.createArticle(req.body);
      res.status(201).json({
        success: true,
        data: article,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateArticle(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      const article = await articleService.updateArticle(id, req.body);
      res.status(200).json({
        success: true,
        data: article,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteArticle(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'] as string;
      await articleService.deleteArticle(id);
      res.status(200).json({
        success: true,
        message: 'Đã xóa bài viết thành công',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const articleController = new ArticleController();

