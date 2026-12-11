import { Routes } from '@angular/router';

export const PROMOTIONS_ROUTES: Routes = [
  {
    path: '',
    title: 'Kho Mã Ưu Đãi & Voucher | AUTHENTIC',
    loadComponent: () =>
      import('./promotions-page/promotions-page.component').then((m) => m.PromotionsPageComponent),
  },
];
