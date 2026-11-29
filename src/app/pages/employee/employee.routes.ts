import { Routes } from '@angular/router';
import { validationGuard } from '@app/guards';

export const routes: Routes = [
  {
    path: '',
    canActivate: [validationGuard],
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
