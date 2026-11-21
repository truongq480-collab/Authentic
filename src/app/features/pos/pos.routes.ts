import { Routes } from '@angular/router';
import { PosTerminalComponent } from './pos-terminal/pos-terminal.component';
import { PosHoldOrdersComponent } from './pos-hold-orders/pos-hold-orders.component';
import { PosShiftOrdersComponent } from './pos-shift-orders/pos-shift-orders.component';
import { ReceiptPreviewComponent } from './receipt-preview/receipt-preview.component';

export const POS_ROUTES: Routes = [
  {
    path: '',
    title: 'Quầy Thu Ngân POS Boutique Flagship | AUTHENTIC',
    component: PosTerminalComponent,
  },
  {
    path: 'hold-orders',
    title: 'Đơn Chờ Xử Lý & Thu Ngân Lưu Tạm • POS | AUTHENTIC',
    component: PosHoldOrdersComponent,
  },
  {
    path: 'shift-orders',
    title: 'Đơn Hàng Trong Ca • POS | AUTHENTIC',
    component: PosShiftOrdersComponent,
  },
  {
    path: 'receipt/:orderId',
    title: 'Xem Trước Hóa Đơn Nhiệt K80 • POS | AUTHENTIC',
    component: ReceiptPreviewComponent,
  },
];
