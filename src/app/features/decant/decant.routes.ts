import { Routes } from '@angular/router';

export const DECANT_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./decant-atelier/decant-atelier.component').then((m) => m.DecantAtelierComponent),
    title: 'Decant Privé Atelier | Chiết Áp Suất Khí Trơ Argon | AUTHENTIC Haute Parfumerie',
  },
];
