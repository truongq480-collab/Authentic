import { Routes } from '@angular/router';

export const BRANDS_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./brands-page/brands-page.component').then((m) => m.BrandsPageComponent),
    title: 'Maisons de Parfum | Tuyển Tập Nhà Hương Niche & Haute Parfumerie | AUTHENTIC',
  },
];
