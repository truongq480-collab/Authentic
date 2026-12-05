/**
 * @file article.model.ts
 * @description Global Data Model cho Bài viết Blog CMS & Cẩm nang mùi hương (Atelier Journal).
 */

export interface Article {
  id: string;
  title: string;
  slug: string;
  /** Cột chuẩn ERD 4.1 `news.summary` */
  summary?: string;
  /** Cột chuẩn ERD 4.1 `news.image` */
  image?: string;
  /** Cột chuẩn ERD 4.1 `news.is_active` */
  isActive?: boolean;
  category: string;
  excerpt: string;
  content: string;
  author: string;
  thumbnail: string;
  tags?: string[];
  readTimeMinutes?: number;
  isPublished?: boolean;
  publishedAt?: string;
  views?: number;
  createdAt?: string;
  updatedAt?: string;
}

