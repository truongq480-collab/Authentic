/**
 * @file article.controller.ts
 * @description Controller điều phối API Blog CMS và Cẩm nang mùi hương.
 */

import { Request, Response, NextFunction } from 'express';
import { articleService } from '../services/article.service';

export class ArticleController {
  async getArticles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = req.query['category'] as string | undefined;
      const articles = await articleService.getArticles(category);
      res.status(200).json({
        success: true,
        data: articles,
      });
    } catch (error) {
      next(error);
    }
  }

  async getArticleById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const idOrSlug = req.params['id'] as string;
      const article = await articleService.getArticleByIdOrSlug(idOrSlug);
      res.status(200).json({
        success: true,
        data: article,
      });
    } catch (error) {
      next(error);
    }
  }

  async createArticle(req: Request, res: Response, next: NextFunction): Promise<void> {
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

  async updateArticle(req: Request, res: Response, next: NextFunction): Promise<void> {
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

  async deleteArticle(req: Request, res: Response, next: NextFunction): Promise<void> {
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

