import { Routes } from '@angular/router';

export const BRANDS_ROUTES: Routes = [
  {
    path: '',
    title: 'Thương Hiệu Nước Hoa Chính Hãng | AUTHENTIC',
    loadComponent: () =>
      import('./brands-page/brands-page.component').then((m) => m.BrandsPageComponent),
  },
];
