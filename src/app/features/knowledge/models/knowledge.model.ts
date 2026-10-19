/**
 * @file knowledge.model.ts
 * @description Định nghĩa các kiểu dữ liệu cho phân hệ Cẩm Nang Kiến Thức Nước Hoa Tinh Hoa (The Olfactory Journal)
 * Khớp 100% với đặc tả thiết kế Stitch.
 */

export type KnowledgeCategory =
  | 'all'
  | 'guide-sillage'
  | 'decant-preservation'
  | 'review-battle'
  | 'trends-2025'
  | 'auth-fake';

export interface CategoryOption {
  id: KnowledgeCategory;
  label: string;
}

export interface QuickMetric {
  value: string;
  label: string;
}

export interface SpotlightArticle {
  badge: string;
  categoryTag: string;
  readTime: string;
  title: string;
  lead: string;
  takeawayPoints: string[];
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  image: string;
  slug: string;
}

export interface MiniBreakdownItem {
  label: string;
  value: string;
  isWarning?: boolean;
}

export interface ComparisonBarItem {
  title: string;
  score: string;
  percentage: number;
  colorType: 'primary' | 'tertiary';
}

export interface KnowledgePillar {
  id: string;
  categoryBadge: string;
  readTime: string;
  highlightTag: string;
  title: string;
  description: string;
  image: string;
  type: 'breakdown' | 'dos-donts' | 'comparison';
  breakdownItems?: MiniBreakdownItem[];
  comparisonBars?: ComparisonBarItem[];
  actionText: string;
  slug: string;
}

export interface AuthFakePoint {
  step: string;
  title: string;
  description: string;
  tip: string;
}

export interface PopularArticle {
  id: string;
  category: KnowledgeCategory;
  categoryLabel: string;
  readTime: string;
  views: string;
  title: string;
  summary: string;
  author: string;
  image: string;
  slug: string;
}

export interface RelatedDecantProduct {
  id: string;
  name: string;
  typeText: string;
  price: number;
  image: string;
  slug: string;
}
