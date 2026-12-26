import { Routes } from '@angular/router';

import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./auth/login').then((m) => m.Login) },
  { path: 'register', loadComponent: () => import('./auth/register').then((m) => m.Register) },
  {
    path: 'boards',
    canActivate: [authGuard],
    loadComponent: () => import('./boards/boards').then((m) => m.Boards),
  },
  {
    path: 'boards/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./boards/board-detail').then((m) => m.BoardDetail),
  },
  { path: '', pathMatch: 'full', redirectTo: 'boards' },
  { path: '**', redirectTo: 'boards' },
];