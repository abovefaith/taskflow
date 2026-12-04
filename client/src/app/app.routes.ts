import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guards';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    title: 'My tasks · TaskFlow',
    loadComponent: () => import('./pages/tasks-page').then((m) => m.TasksPage),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Sign in · TaskFlow',
    loadComponent: () => import('./pages/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    title: 'Create account · TaskFlow',
    loadComponent: () => import('./pages/register-page').then((m) => m.RegisterPage),
  },
  { path: '**', redirectTo: '' },
];
