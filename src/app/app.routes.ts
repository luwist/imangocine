import { Routes } from '@angular/router';
import { adminGuard, employeeGuard } from '@app/guards';

export const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./pages/layout/layout.routes').then((m) => m.routes),
  },
  {
    path: 'checkout',
    loadChildren: () => import('./pages/checkout/checkout.routes').then((m) => m.routes),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./pages/admin/admin.routes').then((m) => m.routes),
  },
  {
    path: 'employee',
    canActivate: [employeeGuard],
    loadChildren: () => import('./pages/employee/employee.routes').then((m) => m.routes),
  },
];
