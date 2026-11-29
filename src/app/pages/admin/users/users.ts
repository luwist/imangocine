import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { EUserRole } from '@app/enums';
import { User } from '@app/services';

@Component({
  imports: [CommonModule, TableModule, SkeletonModule],
  selector: 'app-users',
  styleUrl: './users.scss',
  templateUrl: './users.html',
})
export class Users implements OnInit {
  private readonly _userService = inject(User);

  readonly users = signal<any[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  readonly rows = computed(() => (this.loading() ? this.skeletonRows : this.users()));

  roleLabel(role: string): string {
    switch (role) {
      case EUserRole.Admin:
        return 'Administrador';
      case EUserRole.Employee:
        return 'Empleado';
      case EUserRole.Customer:
        return 'Cliente';
      default:
        return '—';
    }
  }

  formatDate(value: unknown): string {
    if (!value) return '—';

    const datePart =
      value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);

    return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value);
  }

  initialOf(user: any): string {
    return String(user.first_name || user.email || '?').charAt(0).toUpperCase();
  }

  async ngOnInit(): Promise<void> {
    try {
      this.users.set(await this._userService.getList());
    } catch {
      this.error.set('No se pudieron cargar los usuarios. Intentá de nuevo.');
      this.users.set([]);
    } finally {
      this.loading.set(false);
    }
  }
}
