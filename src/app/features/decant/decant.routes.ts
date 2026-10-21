import { Routes } from '@angular/router';

export const DECANT_ROUTES: Routes = [
  {
    path: '',
    title: 'Atelier San Chiết Vô Trùng Y Khoa & Khí Trơ Argon | AUTHENTIC',
    loadComponent: () =>
      import('./decant-atelier/decant-atelier.component').then((m) => m.DecantAtelierComponent),
  },
];
