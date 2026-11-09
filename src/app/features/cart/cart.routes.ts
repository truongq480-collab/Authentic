import { Routes } from '@angular/router';
import { CartPageComponent } from './cart-page/cart-page.component';
import { CheckoutComponent } from './checkout/checkout.component';
import { authGuard } from '../../core/guards/auth.guard';

export const CART_ROUTES: Routes = [
  {
    path: '',
    title: 'Giỏ Hàng Mua Sắm & Tùy Chọn Hộp Quà Bespoke | AUTHENTIC',
    component: CartPageComponent,
  },
  {
    path: 'checkout',
    title: 'Thanh Toán An Toàn & Đặt Lịch Giao Xe Lạnh Chuyên Dụng | AUTHENTIC',
    canActivate: [authGuard],
    component: CheckoutComponent,
  },
];
