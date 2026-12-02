import { inject, Service } from '@angular/core';
import { ADMIN_SECTIONS, AdminSection, EUserRole } from '@app/enums';
import { AuthService } from '../auth/auth';
import { Role } from '../role/role';

export interface AccessLink {
  section: AdminSection | 'validation';
  label: string;
  icon: string;
  routerLink: string;
}

export interface AccessContext {
  role: EUserRole | null;
  permissions: AdminSection[];
  isAdmin: boolean;
  isStaff: boolean;
  links: AccessLink[];
  landingRoute: string;
}

export const ACCESS_LINKS: AccessLink[] = [
  { section: 'movies', label: 'Películas', icon: 'pi-film', routerLink: '/admin/movies' },
  {
    section: 'showtimes',
    label: 'Funciones',
    icon: 'pi-calendar',
    routerLink: '/admin/showtimes',
  },
  {
    section: 'waitlists',
    label: 'Listas de espera',
    icon: 'pi-users',
    routerLink: '/admin/waitlists',
  },
  {
    section: 'proposals',
    label: 'Propuestas de películas',
    icon: 'pi-lightbulb',
    routerLink: '/admin/movie-proposals',
  },
  {
    section: 'products',
    label: 'Productos',
    icon: 'pi-shopping-bag',
    routerLink: '/admin/products',
  },
  { section: 'combos', label: 'Combos', icon: 'pi-candy', routerLink: '/admin/combos' },
  {
    section: 'coupons',
    label: 'Promociones',
    icon: 'pi-percentage',
    routerLink: '/admin/promotions',
  },
  { section: 'reports', label: 'Reportes', icon: 'pi-chart-bar', routerLink: '/admin/reports' },
  { section: 'users', label: 'Usuarios', icon: 'pi-users', routerLink: '/admin/users' },
  {
    section: 'roles',
    label: 'Empleados y roles',
    icon: 'pi-id-card',
    routerLink: '/admin/employees',
  },
  {
    section: 'activity_log',
    label: 'Actividad',
    icon: 'pi-history',
    routerLink: '/admin/activity',
  },
  {
    section: 'validation',
    label: 'Validar entradas y candy',
    icon: 'pi-qrcode',
    routerLink: '/employee/scan',
  },
];

@Service()
export class Access {
  private readonly _auth = inject(AuthService);
  private readonly _roles = inject(Role);

  async getContext(profileOverride?: any): Promise<AccessContext> {
    const profile = profileOverride ?? (await this._getProfile());
    const role = (profile?.role as EUserRole | null) ?? (await this._getRole());
    let permissions = await this._getPermissions();

    if (!permissions.length && profile?.role_id) {
      permissions = await this._roles.getPermissions(profile.role_id).catch(() => []);
    }

    const isAdmin = role === EUserRole.Admin;
    const isStaff = isAdmin || role === EUserRole.Employee || Boolean(profile?.role_id);
    const granted = new Set<AdminSection>(
      isAdmin ? ADMIN_SECTIONS.map((section) => section.value) : permissions,
    );
    const canValidate =
      isAdmin ||
      granted.has('validation') ||
      (role === EUserRole.Employee && Boolean(profile && !profile.role_id));
    const links = isStaff
      ? ACCESS_LINKS.filter((link) =>
          link.section === 'validation' ? canValidate : granted.has(link.section),
        )
      : [];
    const landingRoute = isAdmin
      ? '/admin'
      : (links[0]?.routerLink ?? (role === EUserRole.Employee ? '/employee/scan' : '/'));

    return { role, permissions, isAdmin, isStaff, links, landingRoute };
  }

  async getLinks(): Promise<AccessLink[]> {
    return (await this.getContext()).links;
  }

  async getLandingRoute(): Promise<string> {
    return (await this.getContext()).landingRoute;
  }

  private async _getProfile(): Promise<any | null> {
    try {
      return await this._auth.getCurrentProfile();
    } catch {
      return null;
    }
  }

  private async _getRole(): Promise<EUserRole | null> {
    try {
      return await this._auth.getCurrentRole();
    } catch {
      return null;
    }
  }

  private async _getPermissions(): Promise<AdminSection[]> {
    try {
      return await this._roles.getMyPermissions();
    } catch {
      return [];
    }
  }
}
