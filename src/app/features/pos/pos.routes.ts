import { Routes } from '@angular/router';
import { PosTerminalComponent } from './pos-terminal/pos-terminal.component';
import { PosHoldOrdersComponent } from './pos-hold-orders/pos-hold-orders.component';
import { ReceiptPreviewComponent } from './receipt-preview/receipt-preview.component';

export const POS_ROUTES: Routes = [
  {
    path: '',
    component: PosTerminalComponent,
  },
  {
    path: 'hold-orders',
    component: PosHoldOrdersComponent,
  },
  {
    path: 'receipt/:orderId',
    component: ReceiptPreviewComponent,
  },
];
