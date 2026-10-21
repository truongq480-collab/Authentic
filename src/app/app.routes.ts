import { Routes, Router } from '@angular/router';
import { inject } from '@angular/core';
import { ClientLayoutComponent } from './layouts/client-layout/client-layout.component';
import { PosLayoutComponent } from './layouts/pos-layout/pos-layout.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  // 1. Client Storefront Shell
  {
    path: '',
    component: ClientLayoutComponent,
    children: [
      {
        path: '',
        loadChildren: () => import('./features/home/home.routes').then((m) => m.HOME_ROUTES),
      },
      {
        path: 'products',
        loadChildren: () => import('./features/products/products.routes').then((m) => m.PRODUCTS_ROUTES),
      },
      {
        path: 'decant',
        loadChildren: () => import('./features/decant/decant.routes').then((m) => m.DECANT_ROUTES),
      },
      {
        path: 'decants',
        redirectTo: 'decant',
        pathMatch: 'full',
      },
      {
        path: 'brands',
        loadChildren: () => import('./features/brands/brands.routes').then((m) => m.BRANDS_ROUTES),
      },
      {
        path: 'knowledge',
        loadChildren: () =>
          import('./features/knowledge/knowledge.routes').then((m) => m.KNOWLEDGE_ROUTES),
      },
      {
        path: 'fragrance-knowledge',
        redirectTo: 'knowledge',
        pathMatch: 'full',
      },
      {
        path: 'promotions',
        loadChildren: () =>
          import('./features/promotions/promotions.routes').then((m) => m.PROMOTIONS_ROUTES),
      },
      {
        path: 'khuyen-mai',
        redirectTo: 'promotions',
        pathMatch: 'full',
      },
      {
        path: 'cart',
        loadChildren: () => import('./features/cart/cart.routes').then((m) => m.CART_ROUTES),
      },
      {
        path: 'checkout',
        loadComponent: () =>
          import('./features/cart/checkout/checkout.component').then((m) => m.CheckoutComponent),
      },
      {
        path: 'profile',
        title: 'Hồ Sơ Cá Nhân & Không Gian Thượng Khách | AUTHENTIC Haute Parfumerie',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'wishlist',
        redirectTo: () => {
          const router = inject(Router);
          return router.createUrlTree(['/profile'], { queryParams: { tab: 'wishlist' } });
        },
      },
      {
        path: 'yeu-thich',
        redirectTo: () => {
          const router = inject(Router);
          return router.createUrlTree(['/profile'], { queryParams: { tab: 'wishlist' } });
        },
      },
      {
        path: 'order-tracking',
        loadComponent: () =>
          import('./features/orders/order-tracking/order-tracking.component').then(
            (m) => m.OrderTrackingComponent
          ),
      },
      {
        path: 'order-tracking/:id',
        loadComponent: () =>
          import('./features/orders/order-tracking/order-tracking.component').then(
            (m) => m.OrderTrackingComponent
          ),
      },
      {
        path: 'tra-cuu-don-hang',
        redirectTo: 'order-tracking',
        pathMatch: 'full',
      },
      {
        path: 'tra-cuu-don-hang/:id',
        redirectTo: 'order-tracking/:id',
        pathMatch: 'full',
      },
    ],
  },

  // 2. Boutique Cashier POS Shell
  {
    path: 'pos',
    component: PosLayoutComponent,
    canActivate: [adminGuard],
    loadChildren: () => import('./features/pos/pos.routes').then((m) => m.POS_ROUTES),
  },

  // 3. Admin & Physical Decanting Laboratory Shell
  {
    path: 'admin',
    component: AdminLayoutComponent,
    canActivate: [adminGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // Fallback
  {
    path: '**',
    redirectTo: '',
  },
];
