import { Routes } from '@angular/router';
import { PosTerminalComponent } from './pos-terminal/pos-terminal.component';

export const POS_ROUTES: Routes = [
  {
    path: '',
    title: 'Quầy Thu Ngân POS | AUTHENTIC Haute Parfumerie',
    component: PosTerminalComponent,
  },
  {
    path: '**',
    redirectTo: '',
  },
];
