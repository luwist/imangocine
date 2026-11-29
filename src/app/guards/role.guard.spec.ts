import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { EUserRole } from '@app/enums';
import { Access, AuthService, Role } from '@app/services';
import { adminGuard, employeeGuard, sectionGuard, validationGuard } from './role.guard';

describe('role guards', () => {
  let role: EUserRole | null;
  let permissions: string[];
  let links: any[];
  let landingRoute: string;
  let router: Router;

  beforeEach(() => {
    role = null;
    permissions = [];
    links = [];
    landingRoute = '/';

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { getCurrentRole: () => Promise.resolve(role) } },
        {
          provide: Role,
          useValue: {
            getMyPermissions: () => Promise.resolve(permissions),
            hasPermission: (section: string) => Promise.resolve(permissions.includes(section)),
          },
        },
        {
          provide: Access,
          useValue: {
            getContext: () => Promise.resolve({ links, landingRoute }),
          },
        },
      ],
    });

    router = TestBed.inject(Router);
  });

  const runGuard = (guard: CanActivateFn) =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );

  const redirectsHome = (result: unknown) =>
    result instanceof UrlTree && result.toString() === '/';

  it('allows admins in adminGuard', async () => {
    role = EUserRole.Admin;

    expect(await runGuard(adminGuard)).toBe(true);
  });

  it('rejects other roles in adminGuard', async () => {
    role = EUserRole.Employee;

    expect(redirectsHome(await runGuard(adminGuard))).toBe(true);
  });

  it('allows employees in employeeGuard', async () => {
    role = EUserRole.Employee;

    expect(await runGuard(employeeGuard)).toBe(true);
  });

  it('rejects other roles in employeeGuard', async () => {
    role = EUserRole.Admin;

    expect(redirectsHome(await runGuard(employeeGuard))).toBe(true);
  });

  it('redirects when there is no session', async () => {
    expect(redirectsHome(await runGuard(adminGuard))).toBe(true);
    expect(redirectsHome(await runGuard(employeeGuard))).toBe(true);
    expect(router.url).toBe('/');
  });

  it('allows a custom role with admin permissions in adminGuard', async () => {
    role = EUserRole.Employee;
    permissions = ['reports'];

    expect(await runGuard(adminGuard)).toBe(true);
  });

  it('allows only granted sections in sectionGuard', async () => {
    role = EUserRole.Employee;
    permissions = ['reports'];

    expect(await runGuard(sectionGuard('reports'))).toBe(true);

    const result = await runGuard(sectionGuard('users'));

    expect(result instanceof UrlTree && result.toString() === '/admin').toBe(true);
  });

  it('does not open the admin panel for validation-only permissions', async () => {
    role = EUserRole.Employee;
    permissions = ['validation'];

    expect(redirectsHome(await runGuard(adminGuard))).toBe(true);
  });

  it('allows employees with validation in validationGuard', async () => {
    role = EUserRole.Employee;
    links = [{ section: 'validation', routerLink: '/employee/scan' }];

    expect(await runGuard(validationGuard)).toBe(true);
  });

  it('sends employees without validation to their granted section', async () => {
    role = EUserRole.Employee;
    links = [{ section: 'movies', routerLink: '/admin/movies' }];
    landingRoute = '/admin/movies';

    const result = await runGuard(validationGuard);

    expect(result instanceof UrlTree && result.toString() === '/admin/movies').toBe(true);
  });
});
