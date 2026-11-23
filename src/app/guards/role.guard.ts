import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { EUserRole } from '@app/enums';
import { AuthService } from '@app/services';

const roleGuard =
  (...allowedRoles: EUserRole[]): CanActivateFn =>
  async () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const role = await authService.getCurrentRole().catch(() => null);

    return role && allowedRoles.includes(role) ? true : router.createUrlTree(['/']);
  };

export const adminGuard: CanActivateFn = roleGuard(EUserRole.Admin);
export const employeeGuard: CanActivateFn = roleGuard(EUserRole.Employee);
