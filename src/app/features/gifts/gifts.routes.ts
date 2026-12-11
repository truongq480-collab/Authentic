import { Routes } from '@angular/router';

export const GIFTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Bộ Quà Tặng Nước Hoa | AUTHENTIC',
    loadComponent: () =>
      import('./gifts-page/gifts-page.component').then((m) => m.GiftsPageComponent),
  },
];
