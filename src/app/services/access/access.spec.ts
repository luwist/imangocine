import { TestBed } from '@angular/core/testing';
import { EUserRole } from '@app/enums';
import { AuthService } from '../auth/auth';
import { Role } from '../role/role';
import { Access } from './access';

describe('Access', () => {
  let profile: any;
  let permissions: string[];
  let rolePermissions: string[];

  beforeEach(() => {
    profile = { role: EUserRole.Employee, role_id: 'role-programacion' };
    permissions = [];
    rolePermissions = [];

    TestBed.configureTestingModule({})
      .overrideProvider(AuthService, {
        useValue: {
          getCurrentProfile: async () => profile,
          getCurrentRole: async () => profile?.role ?? null,
        },
      })
      .overrideProvider(Role, {
        useValue: {
          getMyPermissions: async () => permissions,
          getPermissions: async () => rolePermissions,
        },
      });
  });

  const getContext = (user?: any) => TestBed.inject(Access).getContext(user);

  it('links an employee to the admin sections granted by their custom role', async () => {
    permissions = ['movies', 'showtimes', 'proposals'];

    const context = await getContext();

    expect(context.links.map((link) => link.routerLink)).toEqual([
      '/admin/movies',
      '/admin/showtimes',
      '/admin/movie-proposals',
    ]);
    expect(context.landingRoute).toBe('/admin/movies');
    expect(context.links.some((link) => link.section === 'validation')).toBe(false);
  });

  it('falls back to the permissions stored for the assigned role', async () => {
    rolePermissions = ['movies', 'showtimes', 'proposals'];

    const context = await getContext(profile);

    expect(context.links.map((link) => link.routerLink)).toEqual([
      '/admin/movies',
      '/admin/showtimes',
      '/admin/movie-proposals',
    ]);
    expect(context.landingRoute).toBe('/admin/movies');
  });

  it('lands on the admin panel when the employee also has validation', async () => {
    permissions = ['movies', 'validation'];

    const context = await getContext();

    expect(context.links.map((link) => link.section)).toEqual(['movies', 'validation']);
    expect(context.landingRoute).toBe('/admin/movies');
  });

  it('takes an employee with only validation to the scanner', async () => {
    permissions = ['validation'];

    const context = await getContext();

    expect(context.links.map((link) => link.routerLink)).toEqual(['/employee/scan']);
    expect(context.landingRoute).toBe('/employee/scan');
  });

  it('keeps validation available for employees without a custom role', async () => {
    profile = { role: EUserRole.Employee, role_id: null };

    const context = await getContext();

    expect(context.landingRoute).toBe('/employee/scan');
  });

  it('sends admins to the full panel and exposes every link', async () => {
    profile = { role: EUserRole.Admin, role_id: null };

    const context = await getContext();

    expect(context.isAdmin).toBe(true);
    expect(context.landingRoute).toBe('/admin');
    expect(context.links.some((link) => link.section === 'validation')).toBe(true);
  });

  it('does not expose staff links to customers', async () => {
    profile = { role: EUserRole.Customer, role_id: null };
    permissions = ['movies'];

    const context = await getContext();

    expect(context.links).toEqual([]);
    expect(context.landingRoute).toBe('/');
  });
});
