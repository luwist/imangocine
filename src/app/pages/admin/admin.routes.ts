import { Routes } from '@angular/router';
import { sectionGuard } from '@app/guards';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./admin').then((m) => m.Admin),
    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
      {
        path: 'dashboard',
        title: 'Panel de Control',
        loadComponent: () => import('./dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'activity',
        title: 'Actividad',
        canActivate: [sectionGuard('activity_log')],
        loadComponent: () => import('./activity/activity').then((m) => m.Activity),
      },
      {
        path: 'promotions',
        title: 'Promociones',
        canActivate: [sectionGuard('coupons')],
        loadComponent: () => import('./promotions/promotions').then((m) => m.Promotions),
      },
      {
        path: 'movies',
        title: 'Películas',
        canActivate: [sectionGuard('movies')],
        loadComponent: () => import('./movies/movies').then((m) => m.Movies),
      },
      {
        path: 'movies/create',
        title: 'Crear Película',
        canActivate: [sectionGuard('movies')],
        loadComponent: () =>
          import('./movies/create-movie/create-movie').then((m) => m.CreateMovie),
      },
      {
        path: 'movie-proposals',
        title: 'Propuestas de películas',
        canActivate: [sectionGuard('proposals')],
        loadComponent: () =>
          import('./movie-proposals/movie-proposals').then((m) => m.MovieProposals),
      },
      {
        path: 'showtimes',
        title: 'Funciones',
        canActivate: [sectionGuard('showtimes')],
        loadComponent: () => import('./showtimes/showtimes').then((m) => m.Showtimes),
      },
      {
        path: 'waitlists',
        title: 'Listas de espera',
        canActivate: [sectionGuard('waitlists')],
        loadComponent: () => import('./waitlists/waitlists').then((m) => m.Waitlists),
      },
      {
        path: 'rooms',
        title: 'Salas',
        canActivate: [sectionGuard('showtimes')],
        loadComponent: () => import('./rooms/rooms').then((m) => m.Rooms),
      },
      {
        path: 'products',
        title: 'Productos',
        canActivate: [sectionGuard('products')],
        loadComponent: () => import('./products/products').then((m) => m.Products),
      },
      {
        path: 'combos',
        title: 'Combos',
        canActivate: [sectionGuard('combos')],
        loadComponent: () => import('./combos/combos').then((m) => m.Combos),
      },
      {
        path: 'loyalty',
        title: 'Fidelización',
        canActivate: [sectionGuard('reports')],
        loadComponent: () => import('./loyalty/loyalty').then((m) => m.Loyalty),
      },
      {
        path: 'reports',
        title: 'Reportes',
        canActivate: [sectionGuard('reports')],
        loadComponent: () => import('./reports/reports').then((m) => m.Reports),
      },
      {
        path: 'users',
        title: 'Usuarios',
        canActivate: [sectionGuard('users')],
        loadComponent: () => import('./users/users').then((m) => m.Users),
      },
      {
        path: 'employees',
        title: 'Empleados',
        canActivate: [sectionGuard('users', 'roles')],
        loadComponent: () => import('./employees/employees').then((m) => m.Employees),
      },
    ],
  },
];
