import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/api';

export const routes: Routes = [
  /* ---------- Storefront (everyone) ---------- */
  { path: '', loadComponent: () => import('./pages/home/home'), title: 'Mythri Fashions — Women’s Ethnic Wear' },
  { path: 'shop', loadComponent: () => import('./pages/shop/shop'), title: 'Shop | Mythri Fashions' },
  { path: 'product/:id', loadComponent: () => import('./pages/product/product'), title: 'Product | Mythri Fashions' },
  { path: 'cart', loadComponent: () => import('./pages/cart/cart'), title: 'Your Bag | Mythri Fashions' },
  { path: 'wishlist', loadComponent: () => import('./pages/wishlist'), title: 'Wishlist | Mythri Fashions' },
  { path: 'contact', loadComponent: () => import('./pages/contact'), title: 'Contact | Mythri Fashions' },

  /* ---------- Accounts ---------- */
  { path: 'login', canActivate: [guestGuard], loadComponent: () => import('./pages/auth/login'), title: 'Sign in | Mythri Fashions' },
  { path: 'register', canActivate: [guestGuard], loadComponent: () => import('./pages/auth/register'), title: 'Create account | Mythri Fashions' },

  /* ---------- Signed-in customers ---------- */
  { path: 'checkout', canActivate: [authGuard], loadComponent: () => import('./pages/checkout'), title: 'Checkout | Mythri Fashions' },
  { path: 'account', canActivate: [authGuard], loadComponent: () => import('./pages/account'), title: 'My Account | Mythri Fashions' },
  { path: 'orders/:number', canActivate: [authGuard], loadComponent: () => import('./pages/order-detail'), title: 'Order | Mythri Fashions' },

  /* ---------- Company employees only ---------- */
  {
    path: 'admin',
    canActivate: [adminGuard],
    canActivateChild: [adminGuard],
    loadComponent: () => import('./admin/admin-layout'),
    children: [
      { path: '', loadComponent: () => import('./admin/dashboard'), title: 'Dashboard | Mythri Admin' },
      { path: 'products', loadComponent: () => import('./admin/products'), title: 'Products | Mythri Admin' },
      { path: 'orders', loadComponent: () => import('./admin/orders'), title: 'Orders | Mythri Admin' },
      { path: 'users', loadComponent: () => import('./admin/users'), title: 'Users & Staff | Mythri Admin' },
    ],
  },

  { path: '**', loadComponent: () => import('./pages/not-found'), title: 'Page not found | Mythri Fashions' },
];
