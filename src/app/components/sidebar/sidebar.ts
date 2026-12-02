import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MenuItem } from '@openng/optimus-ui/api';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ADMIN_SECTIONS, AdminSection } from '@app/enums';
import { Access } from '@app/services';

const SECTION_BY_LINK: Record<string, AdminSection[]> = {
  activity: ['activity_log'],
  movies: ['movies'],
  'movie-proposals': ['proposals'],
  showtimes: ['showtimes'],
  waitlists: ['waitlists'],
  rooms: ['showtimes'],
  products: ['products'],
  combos: ['combos'],
  promotions: ['coupons'],
  loyalty: ['reports'],
  reports: ['reports'],
  users: ['users'],
  employees: ['users', 'roles'],
};

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-sidebar',
  styleUrl: './sidebar.scss',
  templateUrl: './sidebar.html',
})
export class Sidebar implements OnInit {
  private readonly _access = inject(Access);

  readonly permissions = signal<AdminSection[]>([]);
  readonly isAdmin = signal(false);

  menuItems: MenuItem[] = [
    {
      label: '',
      items: [
        { label: 'Resumen', icon: 'category', routerLink: 'dashboard' },
        { label: 'Actividad', icon: 'activity', routerLink: 'activity' },
      ],
    },
    {
      label: 'Cartelera',
      items: [
        { label: 'Películas', icon: 'videotape', routerLink: 'movies' },
        { label: 'Propuestas', icon: 'activity', routerLink: 'movie-proposals' },
        { label: 'Funciones', icon: 'calendar', routerLink: 'showtimes' },
        { label: 'Listas de espera', icon: 'profile-2-user', routerLink: 'waitlists' },
        { label: 'Salas', icon: 'chair', routerLink: 'rooms' },
      ],
    },
    {
      label: 'Candy Bar',
      items: [
        { label: 'Productos', icon: 'bag', routerLink: 'products' },
        { label: 'Combos', icon: 'candy', routerLink: 'combos' },
      ],
    },
    {
      label: 'Ventas',
      items: [
        { label: 'Promociones', icon: 'discount-shape', routerLink: 'promotions' },
        { label: 'Fidelización', icon: 'medal-star', routerLink: 'loyalty' },
        { label: 'Reportes', icon: 'activity', routerLink: 'reports' },
      ],
    },
    {
      label: 'Personas',
      items: [
        { label: 'Usuarios', icon: 'profile-2-user', routerLink: 'users' },
        { label: 'Empleados', icon: 'personal-card', routerLink: 'employees' },
      ],
    },
  ];

  readonly visibleMenuItems = computed<MenuItem[]>(() =>
    this.menuItems
      .map((menu) => ({
        ...menu,
        items: (menu.items ?? []).filter((item) => this._canSee(item.routerLink)),
      }))
      .filter((menu) => menu.items?.length),
  );

  async ngOnInit(): Promise<void> {
    const context = await this._access.getContext();

    this.isAdmin.set(context.isAdmin);
    this.permissions.set(
      context.isAdmin ? ADMIN_SECTIONS.map((section) => section.value) : context.permissions,
    );
  }

  private _canSee(routerLink?: string): boolean {
    if (!routerLink) return true;
    if (routerLink === 'dashboard') {
      return this.isAdmin() || this.permissions().some((section) => section !== 'validation');
    }

    const sections = SECTION_BY_LINK[routerLink];

    return !sections?.length || sections.some((section) => this.permissions().includes(section));
  }
}
