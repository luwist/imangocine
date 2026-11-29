import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AdminSection, EUserRole } from '@app/enums';
import { Access, AuthService, Role } from '@app/services';

const roleGuard =
  (...allowedRoles: EUserRole[]): CanActivateFn =>
  async () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const role = await authService.getCurrentRole().catch(() => null);

    return role && allowedRoles.includes(role) ? true : router.createUrlTree(['/']);
  };

export const adminGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const roleService = inject(Role);
  const router = inject(Router);
  const role = await authService.getCurrentRole().catch(() => null);

  if (role === EUserRole.Admin) return true;

  const permissions = await roleService.getMyPermissions().catch(() => []);

  return permissions.some((section) => section !== 'validation')
    ? true
    : router.createUrlTree(['/']);
};

export const sectionGuard =
  (...sections: AdminSection[]): CanActivateFn =>
  async () => {
    const authService = inject(AuthService);
    const roleService = inject(Role);
    const router = inject(Router);
    const role = await authService.getCurrentRole().catch(() => null);

    if (role === EUserRole.Admin) return true;

    const allowed = await Promise.all(
      sections.map((section) => roleService.hasPermission(section).catch(() => false)),
    );

    return allowed.some(Boolean) ? true : router.createUrlTree(['/admin']);
  };

export const employeeGuard: CanActivateFn = roleGuard(EUserRole.Employee);

export const validationGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const access = inject(Access);
  const router = inject(Router);
  const role = await authService.getCurrentRole().catch(() => null);

  if (role === EUserRole.Admin) return true;
  if (role !== EUserRole.Employee) return router.createUrlTree(['/']);

  const context = await access.getContext();

  return context.links.some((link) => link.section === 'validation')
    ? true
    : router.createUrlTree([context.links.length ? context.landingRoute : '/']);
};
