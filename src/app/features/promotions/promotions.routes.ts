import { Routes } from '@angular/router';

export const PROMOTIONS_ROUTES: Routes = [
  {
    path: '',
    title: 'Đặc Quyền Hội Viên & Ưu Đãi Câu Lạc Bộ Privé | AUTHENTIC',
    loadComponent: () =>
      import('./promotions-page/promotions-page.component').then((m) => m.PromotionsPageComponent),
  },
];
