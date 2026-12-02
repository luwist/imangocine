import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout').then((m) => m.Layout),
    children: [
      {
        path: '',
        title: 'Inicio',
        loadComponent: () => import('./home/home').then((m) => m.Home),
      },
      {
        path: 'profile',
        title: 'Mi perfil',
        loadComponent: () => import('./profile/profile').then((m) => m.Profile),
      },
      {
        path: 'my-tickets',
        title: 'Mis entradas',
        loadComponent: () => import('./my-tickets/my-tickets').then((m) => m.MyTickets),
      },
      {
        path: 'relocate',
        title: 'Reubicar compra',
        loadComponent: () => import('./relocate/relocate').then((m) => m.Relocate),
      },
      {
        path: 'my-movies',
        title: 'Mis películas',
        loadComponent: () => import('./my-movies/my-movies').then((m) => m.MyMovies),
      },
      {
        path: 'propose-movie',
        title: 'Proponer película',
        loadComponent: () => import('./propose-movie/propose-movie').then((m) => m.ProposeMovie),
      },
      {
        path: 'movie/:slug',
        title: 'Movie Detail',
        loadComponent: () => import('./movie-detail/movie-detail').then((m) => m.MovieDetail),
      },
      {
        path: 'orders/:orderId/confirmation',
        loadComponent: () =>
          import('./order-confirmation/order-confirmation').then((m) => m.OrderConfirmation),
      },
    ],
  },
];
