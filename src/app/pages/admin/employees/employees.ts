import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import {
  FormsModule,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DrawerModule } from '@openng/optimus-ui/drawer';
import { InputMaskModule } from '@openng/optimus-ui/inputmask';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { SelectModule } from '@openng/optimus-ui/select';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageService } from '@openng/optimus-ui/api';
import { AvatarUploader } from '@app/components/ui';
import { ADMIN_SECTIONS, AdminSection, EUserRole } from '@app/enums';
import { AuthService, EyeColor, Role as RoleService, Supabase, User } from '@app/services';
import { birthDateValidator } from '@app/validators';

type EmployeesTab = 'employees' | 'roles';

@Component({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    DrawerModule,
    InputMaskModule,
    InputTextModule,
    SelectModule,
    SkeletonModule,
    TableModule,
    AvatarUploader,
    DialogModule,
    ToastModule,
  ],
  providers: [MessageService],
  selector: 'app-employees',
  styleUrl: './employees.scss',
  templateUrl: './employees.html',
})
export class Employees implements OnInit {
  private readonly _userService = inject(User);
  private readonly _authService = inject(AuthService);
  private readonly _eyeColorService = inject(EyeColor);
  private readonly _supabaseService = inject(Supabase);
  private readonly _roleService = inject(RoleService);
  private readonly _messageService = inject(MessageService);

  readonly bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  readonly adminSections = ADMIN_SECTIONS;

  readonly activeTab = signal<EmployeesTab>('employees');
  readonly employees = signal<any[]>([]);
  readonly eyeColors = signal<any[]>([]);
  readonly roles = signal<any[]>([]);
  readonly rolePermissions = signal<Record<string, AdminSection[]>>({});
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly visible = signal(false);
  readonly roleDrawerVisible = signal(false);
  readonly roleSaving = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly roleError = signal<string | null>(null);
  readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  readonly rows = computed(() => (this.loading() ? this.skeletonRows : this.employees()));
  readonly roleOptions = computed(() => [
    { id: null, name: 'Sin rol personalizado' },
    ...this.roles().map((role) => ({ id: role.id as string, name: role.name as string })),
  ]);
  readonly roleSelectOverlayOptions = { baseZIndex: 2000 };
  readonly deleteDialogVisible = signal(false);
  readonly deleteTarget = signal<any | null>(null);
  readonly deleteKind = signal<'employee' | 'role'>('employee');
  readonly deleting = signal(false);

  readonly form = new FormGroup({
    avatar: new FormControl<File | null>(null, Validators.required),
    firstName: new FormControl('', Validators.required),
    lastName: new FormControl('', Validators.required),
    birthDate: new FormControl('', [Validators.required, birthDateValidator]),
    bloodType: new FormControl('', Validators.required),
    eyeColor: new FormControl<any>(null, Validators.required),
    vacationDays: new FormControl(0, [Validators.required, Validators.min(0), Validators.max(45)]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', Validators.required),
  });

  readonly roleForm = new FormGroup({
    id: new FormControl<string | null>(null),
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    description: new FormControl('', { nonNullable: true }),
    sections: new FormControl<AdminSection[]>([], { nonNullable: true }),
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([this._load(), this._loadEyeColors(), this._loadRoles()]);
  }

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  getRoleFormControl(controlName: string) {
    return this.roleForm.get(controlName);
  }

  formatDate(value: unknown): string {
    if (!value) return '—';

    const datePart =
      value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);

    return match ? `${match[3]}/${match[2]}/${match[1]}` : String(value);
  }

  initialOf(employee: any): string {
    return String(employee.first_name || employee.email || '?')
      .charAt(0)
      .toUpperCase();
  }

  roleName(employee: any): string {
    if (employee.role_id) {
      const role = this.roles().find((item) => item.id === employee.role_id);

      return role?.name ?? 'Rol personalizado';
    }

    return employee.role === EUserRole.Admin ? 'Admin' : 'Empleado';
  }

  permissionCount(roleId: string): number {
    return this.rolePermissions()[roleId]?.length ?? 0;
  }

  isSectionSelected(section: AdminSection): boolean {
    return this.roleForm.controls.sections.value.includes(section);
  }

  toggleSection(section: AdminSection, checked: boolean): void {
    const current = this.roleForm.controls.sections.value;
    const next = checked ? [...current, section] : current.filter((item) => item !== section);

    this.roleForm.controls.sections.setValue(next);
  }

  openCreate(): void {
    this.formError.set(null);
    this.form.reset({ vacationDays: 0, eyeColor: null });
    this.visible.set(true);
  }

  close(): void {
    this.visible.set(false);
  }

  openRoleCreate(): void {
    this.roleError.set(null);
    this.roleForm.reset({ id: null, name: '', description: '', sections: [] });
    this.roleDrawerVisible.set(true);
  }

  openRoleEdit(role: any): void {
    this.roleError.set(null);
    this.roleForm.setValue({
      id: role.id,
      name: role.name ?? '',
      description: role.description ?? '',
      sections: this.rolePermissions()[role.id] ?? [],
    });
    this.roleDrawerVisible.set(true);
  }

  closeRoleDrawer(): void {
    this.roleDrawerVisible.set(false);
  }

  async onRoleSubmit(): Promise<void> {
    if (this.roleForm.invalid || this.roleSaving()) {
      this.roleForm.markAllAsTouched();

      return;
    }

    this.roleSaving.set(true);
    this.roleError.set(null);

    const values = this.roleForm.getRawValue();
    const description = values.description.trim() || null;

    try {
      if (values.id) {
        await this._roleService.update(values.id, { name: values.name, description });
        await this._roleService.setPermissions(values.id, values.sections);
      } else {
        await this._roleService.add(values.name, description, values.sections);
      }

      await this._loadRoles();
      this.closeRoleDrawer();
    } catch {
      this.roleError.set('No se pudo guardar el rol. Revisá el nombre e intentá de nuevo.');
    } finally {
      this.roleSaving.set(false);
    }
  }

  requestDeleteRole(role: any): void {
    this.deleteKind.set('role');
    this.deleteTarget.set(role);
    this.deleteDialogVisible.set(true);
  }

  requestDeleteEmployee(employee: any): void {
    this.deleteKind.set('employee');
    this.deleteTarget.set(employee);
    this.deleteDialogVisible.set(true);
  }

  closeDeleteDialog(): void {
    this.deleteDialogVisible.set(false);
    this.deleteTarget.set(null);
  }

  async confirmDelete(): Promise<void> {
    const target = this.deleteTarget();
    if (!target || this.deleting()) return;

    this.deleting.set(true);
    try {
      if (this.deleteKind() === 'role') {
        await this._roleService.remove(target.id);
        await Promise.all([this._loadRoles(), this._load()]);
        this._messageService.add({
          severity: 'success',
          summary: 'Rol eliminado',
          detail: `"${target.name}" se eliminó correctamente.`,
        });
      } else {
        const name = `${target.first_name ?? ''} ${target.last_name ?? ''}`.trim() || target.email;
        await this._userService.remove(target.id);
        this.employees.update((list) => list.filter((item) => item.id !== target.id));
        this._messageService.add({
          severity: 'success',
          summary: 'Empleado eliminado',
          detail: `"${name}" se eliminó correctamente.`,
        });
      }
      this.closeDeleteDialog();
    } catch (error: any) {
      const subject = this.deleteKind() === 'role' ? 'el rol' : 'el empleado';
      this._messageService.add({
        severity: 'error',
        summary: `No se pudo eliminar ${subject}`,
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Intentá de nuevo.',
        life: 5000,
      });
    } finally {
      this.deleting.set(false);
    }
  }

  async onRoleChange(event: any, employee: any): Promise<void> {
    const roleId = (event?.value ?? null) as string | null;
    const previousRoleId = employee.role_id ?? null;

    this.error.set(null);
    this.employees.update((list) =>
      list.map((item) => (item.id === employee.id ? { ...item, role_id: roleId } : item)),
    );

    try {
      await this._roleService.assignToUser(employee.id, roleId);
    } catch (err) {
      this.employees.update((list) =>
        list.map((item) =>
          item.id === employee.id ? { ...item, role_id: previousRoleId } : item,
        ),
      );
      this.error.set(
        `No se pudo asignar el rol: ${err instanceof Error ? err.message : 'Intentá de nuevo.'}`,
      );
    }
  }

  onFileSelected(file: File): void {
    this.form.patchValue({ avatar: file });
  }

  async onSubmit(): Promise<void> {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();

      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    const { data: current } = await this._supabaseService.client.auth.getSession();
    const adminSession = current.session;

    try {
      const values = this.form.getRawValue();

      await this._authService.register(
        {
          firstName: values.firstName,
          lastName: values.lastName,
          birthDate: values.birthDate,
          bloodType: values.bloodType,
          eyeColor: values.eyeColor,
          vacationDays: values.vacationDays,
          email: values.email,
          password: values.password,
          avatar: values.avatar,
        },
        EUserRole.Employee,
      );

      await this._load();
      this.close();
    } catch {
      this.formError.set('No se pudo crear el empleado. Revisá los datos e intentá de nuevo.');
    } finally {
      if (adminSession?.access_token && adminSession.refresh_token) {
        await this._supabaseService.client.auth
          .setSession({
            access_token: adminSession.access_token,
            refresh_token: adminSession.refresh_token,
          })
          .catch(() => {});
      }

      this.saving.set(false);
    }
  }

  private async _load(): Promise<void> {
    this.loading.set(true);

    try {
      this.employees.set(await this._userService.getListByRole(EUserRole.Employee));
    } catch {
      this.error.set('No se pudieron cargar los empleados. Intentá de nuevo.');
      this.employees.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private async _loadEyeColors(): Promise<void> {
    try {
      this.eyeColors.set(await this._eyeColorService.getList());
    } catch {
      this.eyeColors.set([]);
    }
  }

  private async _loadRoles(): Promise<void> {
    try {
      const roles = await this._roleService.getList();

      console.log('ROLES');
      console.log(roles);

      const entries = await Promise.all(
        roles.map(async (role): Promise<[string, AdminSection[]]> => [
          role.id as string,
          await this._roleService.getPermissions(role.id),
        ]),
      );

      this.roles.set(roles);
      this.rolePermissions.set(Object.fromEntries(entries));
    } catch {
      this.error.set('No se pudieron cargar los roles. Intentá de nuevo.');
      this.roles.set([]);
      this.rolePermissions.set({});
    }
  }
}
