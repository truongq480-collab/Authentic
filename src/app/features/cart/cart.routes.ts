import { Routes } from '@angular/router';
import { CartPageComponent } from './cart-page/cart-page.component';
import { CheckoutComponent } from './checkout/checkout.component';

export const CART_ROUTES: Routes = [
  {
    path: '',
    title: 'Giỏ Hàng Mua Sắm & Tùy Chọn Hộp Quà Bespoke | AUTHENTIC',
    component: CartPageComponent,
  },
  {
    path: 'checkout',
    title: 'Thanh Toán An Toàn & Đặt Lịch Giao Xe Lạnh Chuyên Dụng | AUTHENTIC',
    component: CheckoutComponent,
  },
];
