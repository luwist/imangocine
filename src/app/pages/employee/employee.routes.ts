import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./employee').then((m) => m.Employee),
    children: [
      { path: '', redirectTo: 'scan', pathMatch: 'full' },
      {
        path: 'scan',
        title: 'Validación de códigos',
        loadComponent: () => import('./scan/scan').then((m) => m.Scan),
      },
    ],
  },
];
