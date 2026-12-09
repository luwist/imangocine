import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { InputNumberModule } from '@openng/optimus-ui/inputnumber';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { SelectModule } from '@openng/optimus-ui/select';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { ToastModule } from '@openng/optimus-ui/toast';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { MessageService } from '@openng/optimus-ui/api';
import { CouponDTO, CouponKind, CouponRequestDTO } from '@app/dto';
import { CouponService } from '@app/services';
import { InputMaskModule } from '@openng/optimus-ui/inputmask';

@Component({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    Drawer,
    InputNumberModule,
    InputTextModule,
    InputMaskModule,
    SelectModule,
    SkeletonModule,
    TableModule,
    ToggleSwitchModule,
    ToastModule,
    DialogModule,
  ],
  providers: [MessageService],
  selector: 'app-promotions',
  styleUrl: './promotions.scss',
  templateUrl: './promotions.html',
})
export class Promotions implements OnInit {
  private readonly _couponService = inject(CouponService);
  private readonly _messageService = inject(MessageService);

  readonly kindOptions: { label: string; value: CouponKind }[] = [
    { label: 'Primera compra', value: 'first_purchase' },
    { label: 'Mayor a una edad', value: 'age_based' },
    { label: 'General', value: 'code' },
  ];

  readonly skeletonRows: any[] = [1, 2, 3, 4, 5, 6];

  coupons = signal<CouponDTO[]>([]);
  loading = signal(true);
  visible = signal(false);
  saving = signal(false);
  savingFirstPurchase = signal(false);
  error = signal<string | null>(null);
  deleteDialogVisible = signal(false);
  deleteTarget = signal<CouponDTO | null>(null);
  deleting = signal(false);

  firstPurchaseForm = new FormGroup({
    discountPercent: new FormControl<number | null>(20, [
      Validators.required,
      Validators.min(1),
      Validators.max(100),
    ]),
  });

  form = new FormGroup(
    {
      id: new FormControl<string | null>(null),
      name: new FormControl<string>('', { nonNullable: true, validators: Validators.required }),
      code: new FormControl<string>('', { nonNullable: true, validators: Validators.required }),
      kind: new FormControl<CouponKind>('code', {
        nonNullable: true,
        validators: Validators.required,
      }),
      discount_percent: new FormControl<number | null>(null, [
        Validators.required,
        Validators.min(1),
        Validators.max(100),
      ]),
      older_than_age: new FormControl<number | null>(null),
      is_active: new FormControl<boolean>(true, { nonNullable: true }),
      starts_at: new FormControl<string | null>(null),
      ends_at: new FormControl<string | null>(null),
    },
    {
      validators: (group) => {
        const kind = group.get('kind')?.value;
        const age = group.get('older_than_age')?.value;

        if (kind === 'AGE_OVER' && (age === null || age <= 0)) return { ageRequired: true };

        return null;
      },
    },
  );

  async ngOnInit() {
    await this._load();
  }

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  conditionOf(coupon: CouponDTO): string {
    switch (coupon.kind) {
      case 'first_purchase':
        return 'Primera compra';
      case 'age_based':
        return `Mayor a ${coupon.older_than_age} años`;
      default:
        return 'Sin condición';
    }
  }

  kindLabel(kind: CouponKind): string {
    return this.kindOptions.find((option) => option.value === kind)?.label ?? kind;
  }

  dateLabel(value: string | null): string {
    if (!value) return 'Sin fecha';

    return new Date(value).toLocaleDateString();
  }

  openCreate() {
    this.error.set(null);
    this.form.reset({ kind: 'code', is_active: true });
    this.visible.set(true);
  }

  openEdit(coupon: CouponDTO) {
    this.error.set(null);
    this.form.setValue({
      id: coupon.id,
      name: coupon.name,
      code: coupon.code,
      kind: coupon.kind,
      discount_percent: Number(coupon.discount_percent),
      older_than_age: coupon.older_than_age,
      is_active: coupon.is_active,
      starts_at: coupon.starts_at?.slice(0, 10) ?? null,
      ends_at: coupon.ends_at?.slice(0, 10) ?? null,
    });
    this.visible.set(true);
  }

  close() {
    this.visible.set(false);
  }

  async onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);

    try {
      const { id, ...values } = this.form.getRawValue();
      const request: CouponRequestDTO = {
        name: values.name,
        code: values.code,
        kind: values.kind,
        discount_percent: values.discount_percent!,
        older_than_age: values.kind === 'age_based' ? values.older_than_age : null,
        is_active: values.is_active,
        starts_at: values.starts_at,
        ends_at: values.ends_at,
      };

      if (id) {
        await this._couponService.update(id, request);
      } else {
        await this._couponService.add(request);
      }

      this.close();
      await this._load();
    } catch {
      this.error.set('No se pudo guardar el cupón. Revisá los datos e intentá de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }

  async saveFirstPurchase() {
    if (this.firstPurchaseForm.invalid) {
      this.firstPurchaseForm.markAllAsTouched();
      return;
    }

    this.savingFirstPurchase.set(true);
    this.error.set(null);

    try {
      const discountPercent = this.firstPurchaseForm.controls.discountPercent.value!;
      const current = this.coupons().find((coupon) => coupon.kind === 'first_purchase');
      const request: CouponRequestDTO = {
        name: 'Cupón de bienvenida',
        code: current?.code ?? `BIENVENIDA${discountPercent}`,
        kind: 'first_purchase',
        discount_percent: discountPercent,
        older_than_age: null,
        is_active: true,
        starts_at: current?.starts_at ?? null,
        ends_at: current?.ends_at ?? null,
      };

      if (current) {
        await this._couponService.update(current.id, request);
      } else {
        await this._couponService.add(request);
      }

      await this._load();
    } catch {
      this.error.set('No se pudo actualizar el cupón de primera compra.');
    } finally {
      this.savingFirstPurchase.set(false);
    }
  }

  async toggleActive(event: any, coupon: CouponDTO) {
    try {
      await this._couponService.update(coupon.id, { is_active: event.checked });
      await this._load();
    } catch {
      this.error.set('No se pudo cambiar el estado del cupón.');
    }
  }

  requestDelete(coupon: CouponDTO) {
    this.deleteTarget.set(coupon);
    this.deleteDialogVisible.set(true);
  }

  closeDeleteDialog() {
    this.deleteDialogVisible.set(false);
    this.deleteTarget.set(null);
  }

  async confirmDelete() {
    const coupon = this.deleteTarget();
    if (!coupon || this.deleting()) return;

    this.deleting.set(true);
    try {
      await this._couponService.remove(coupon.id);
      this.coupons.update((coupons) => coupons.filter((item) => item.id !== coupon.id));
      this._messageService.add({
        severity: 'success',
        summary: 'Cupón eliminado',
        detail: `"${coupon.name}" se eliminó correctamente.`,
      });
      this.closeDeleteDialog();
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo eliminar el cupón',
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Puede tener canjes asociados.',
        life: 5000,
      });
    } finally {
      this.deleting.set(false);
    }
  }

  private async _load() {
    this.loading.set(true);

    try {
      const coupons = await this._couponService.getList();

      console.log('CUPONESSS');
      console.log(coupons);
      console.log('CUPONESSS');

      this.coupons.set(coupons);

      const firstPurchase = coupons.find((coupon) => coupon.kind === 'first_purchase');

      this.firstPurchaseForm.controls.discountPercent.setValue(
        firstPurchase ? Number(firstPurchase.discount_percent) : 20,
      );
    } catch {
      this.error.set(
        'No se pudieron cargar las promociones. Ejecutá la migración de supabase/migrations/001_promotions.sql.',
      );
      this.coupons.set([]);
    } finally {
      this.loading.set(false);
    }
  }
}
