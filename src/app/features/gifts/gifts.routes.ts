import { Routes } from '@angular/router';

export const GIFTS_ROUTES: Routes = [
  {
    path: '',
    title: 'Bộ Quà Tặng & Hộp Chiết Chế Tác Riêng | AUTHENTIC Haute Parfumerie',
    loadComponent: () =>
      import('./gifts-page/gifts-page.component').then((m) => m.GiftsPageComponent),
  },
];
