import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { ToastModule } from '@openng/optimus-ui/toast';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { ButtonModule } from '@openng/optimus-ui/button';
import { MessageService } from '@openng/optimus-ui/api';
import { EUserRole } from '@app/enums';
import { User } from '@app/services';

@Component({
  imports: [CommonModule, TableModule, SkeletonModule, ToastModule, DialogModule, ButtonModule],
  providers: [MessageService],
  selector: 'app-users',
  styleUrl: './users.scss',
  templateUrl: './users.html',
})
export class Users implements OnInit {
  private readonly _userService = inject(User);
  private readonly _messageService = inject(MessageService);

  readonly users = signal<any[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  readonly rows = computed(() => (this.loading() ? this.skeletonRows : this.users()));
  readonly deleteDialogVisible = signal(false);
  readonly deleteTarget = signal<any | null>(null);
  readonly deleting = signal(false);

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

  requestDelete(user: any): void {
    this.deleteTarget.set(user);
    this.deleteDialogVisible.set(true);
  }

  closeDeleteDialog(): void {
    this.deleteDialogVisible.set(false);
    this.deleteTarget.set(null);
  }

  async confirmDelete(): Promise<void> {
    const user = this.deleteTarget();
    if (!user || this.deleting()) return;

    const name = `${user.first_name ?? ''} ${user.last_name ?? ''}`.trim() || user.email;
    this.deleting.set(true);
    try {
      await this._userService.remove(user.id);
      this.users.update((users) => users.filter((item) => item.id !== user.id));
      this._messageService.add({
        severity: 'success',
        summary: 'Usuario eliminado',
        detail: `"${name}" se eliminó correctamente.`,
      });
      this.closeDeleteDialog();
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo eliminar el usuario',
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Puede tener datos asociados.',
        life: 5000,
      });
    } finally {
      this.deleting.set(false);
    }
  }
}
