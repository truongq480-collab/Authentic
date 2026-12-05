import { Routes } from '@angular/router';

export const KNOWLEDGE_ROUTES: Routes = [
  {
    path: '',
    title: 'Tạp Chí Hương Thơm & Nghệ Thuật Thẩm Hương Niche | AUTHENTIC',
    loadComponent: () =>
      import('./knowledge-page/knowledge-page.component').then((m) => m.KnowledgePageComponent),
  },
  {
    path: ':slug',
    title: 'Chi Tiết Bài Viết | Tạp Chí AUTHENTIC',
    loadComponent: () =>
      import('./article-detail/article-detail.component').then((m) => m.ArticleDetailComponent),
  },
];
