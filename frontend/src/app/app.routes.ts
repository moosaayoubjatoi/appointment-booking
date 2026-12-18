import { Routes } from '@angular/router';

import { adminGuard, authGuard } from './core/guards';

// Pages are loaded only when first opened (lazy loading), which keeps the first download small.
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'book' },
  { path: 'book', loadComponent: () => import('./pages/book.page').then(m => m.BookPage), title: 'QuickCut: book a chair' },
  { path: 'login', loadComponent: () => import('./pages/login.page').then(m => m.LoginPage), title: 'Log in' },
  { path: 'register', loadComponent: () => import('./pages/register.page').then(m => m.RegisterPage), title: 'Create account' },
  {
    path: 'my-bookings', canActivate: [authGuard], title: 'My bookings',
    loadComponent: () => import('./pages/my-bookings.page').then(m => m.MyBookingsPage),
  },
  {
    path: 'admin', canActivate: [authGuard, adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'bookings' },
      { path: 'bookings', loadComponent: () => import('./pages/admin-bookings.page').then(m => m.AdminBookingsPage), title: 'Day schedule' },
      { path: 'services', loadComponent: () => import('./pages/admin-services.page').then(m => m.AdminServicesPage), title: 'Services' },
      { path: 'hours', loadComponent: () => import('./pages/admin-hours.page').then(m => m.AdminHoursPage), title: 'Opening hours' },
    ],
  },
  { path: '**', redirectTo: 'book' },
];
