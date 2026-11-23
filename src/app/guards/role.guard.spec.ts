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
import { AuthService } from '@app/services';
import { adminGuard, employeeGuard } from './role.guard';

describe('role guards', () => {
  let role: EUserRole | null;
  let router: Router;

  beforeEach(() => {
    role = null;

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { getCurrentRole: () => Promise.resolve(role) } },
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
});
