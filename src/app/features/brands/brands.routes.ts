import { Routes } from '@angular/router';

export const BRANDS_ROUTES: Routes = [
  {
    path: '',
    title: 'Nhà Làm Hương Niche Quốc Tế & Bộ Sưu Tập Danh Tiếng | AUTHENTIC',
    loadComponent: () =>
      import('./brands-page/brands-page.component').then((m) => m.BrandsPageComponent),
  },
];
