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
import { Loyalty as LoyaltyService, Product } from '@app/services';

@Component({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    Drawer,
    InputNumberModule,
    InputTextModule,
    SelectModule,
    SkeletonModule,
    TableModule,
    ToggleSwitchModule,
    ToastModule,
    DialogModule,
  ],
  providers: [MessageService],
  selector: 'app-loyalty-admin',
  styleUrl: './loyalty.scss',
  templateUrl: './loyalty.html',
})
export class Loyalty implements OnInit {
  private readonly _loyaltyService = inject(LoyaltyService);
  private readonly _productService = inject(Product);
  private readonly _messageService = inject(MessageService);

  readonly skeletonRows = [1, 2, 3, 4, 5, 6];
  readonly typeOptions = [
    { label: 'Entrada gratis', value: 'ticket' },
    { label: 'Producto de candy', value: 'product' },
  ];

  rewards = signal<any[]>([]);
  products = signal<any[]>([]);
  loading = signal(true);
  visible = signal(false);
  saving = signal(false);
  deleteDialogVisible = signal(false);
  deleteTarget = signal<any | null>(null);
  deleting = signal(false);

  form = new FormGroup(
    {
      id: new FormControl<string | null>(null),
      name: new FormControl<string>('', { nonNullable: true, validators: Validators.required }),
      reward_type: new FormControl<'ticket' | 'product'>('ticket', {
        nonNullable: true,
        validators: Validators.required,
      }),
      product_id: new FormControl<string | null>(null),
      points_cost: new FormControl<number | null>(null, [
        Validators.required,
        Validators.min(1),
      ]),
      is_active: new FormControl<boolean>(true, { nonNullable: true }),
    },
    {
      validators: (group) => {
        const type = group.get('reward_type')?.value;
        const productId = group.get('product_id')?.value;
        if (type === 'product' && !productId) return { productRequired: true };
        return null;
      },
    },
  );

  async ngOnInit() {
    await this._load();
  }

  getFormControl(name: string) {
    return this.form.get(name);
  }

  get isProductReward() {
    return this.form.controls.reward_type.value === 'product';
  }

  openCreate() {
    this.form.reset({
      id: null,
      name: '',
      reward_type: 'ticket',
      product_id: null,
      points_cost: null,
      is_active: true,
    });
    this.visible.set(true);
  }

  openEdit(reward: any) {
    const type = reward.type ?? (reward.product_id ? 'product' : 'ticket');
    this.form.setValue({
      id: reward.id,
      name: reward.name ?? '',
      reward_type: type,
      product_id: reward.product_id ?? null,
      points_cost: Number(reward.points_cost ?? 0),
      is_active: !!reward.is_active,
    });
    this.visible.set(true);
  }

  close() {
    this.visible.set(false);
  }

  typeLabel(reward: any): string {
    const type = reward.type ?? (reward.product_id || reward.products ? 'product' : 'ticket');
    return type === 'product' ? 'Producto de candy' : 'Entrada gratis';
  }

  async onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);

    try {
      const value = this.form.getRawValue();
      const request = {
        name: value.name,
        points_cost: value.points_cost!,
        is_active: value.is_active,
        type: value.reward_type,
        product_id: value.reward_type === 'product' ? value.product_id : null,
      };

      if (value.id) {
        await this._loyaltyService.update(value.id, request);
        this._messageService.add({
          severity: 'success',
          summary: 'Recompensa actualizada',
          detail: 'Los cambios se guardaron correctamente.',
        });
      } else {
        await this._loyaltyService.add(request);
        this._messageService.add({
          severity: 'success',
          summary: 'Recompensa creada',
          detail: 'La recompensa se creó correctamente.',
        });
      }

      this.close();
      await this._loadRewards();
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo guardar la recompensa',
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Revisá los datos e intentá de nuevo.',
        life: 5000,
      });
    } finally {
      this.saving.set(false);
    }
  }

  async toggleActive(event: any, reward: any) {
    try {
      await this._loyaltyService.update(reward.id, { is_active: event.checked });
      await this._loadRewards();
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo cambiar el estado',
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Intentá de nuevo.',
        life: 5000,
      });
    }
  }

  requestDelete(reward: any): void {
    this.deleteTarget.set(reward);
    this.deleteDialogVisible.set(true);
  }

  closeDeleteDialog(): void {
    this.deleteDialogVisible.set(false);
    this.deleteTarget.set(null);
  }

  async confirmDelete(): Promise<void> {
    const reward = this.deleteTarget();
    if (!reward || this.deleting()) return;

    this.deleting.set(true);
    try {
      await this._loyaltyService.remove(reward.id);
      this.rewards.update((rewards) => rewards.filter((item) => item.id !== reward.id));
      this._messageService.add({
        severity: 'success',
        summary: 'Recompensa eliminada',
        detail: `"${reward.name}" se eliminó correctamente.`,
      });
      this.closeDeleteDialog();
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo eliminar la recompensa',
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
      const [rewards, products] = await Promise.all([
        this._loyaltyService.getAllRewards(),
        this._productService.getList(),
      ]);
      this.rewards.set(rewards);
      this.products.set(products);
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudieron cargar las recompensas',
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Intentá de nuevo.',
        life: 5000,
      });
      this.rewards.set([]);
      this.products.set([]);
    } finally {
      this.loading.set(false);
    }
  }

  private async _loadRewards() {
    try {
      this.rewards.set(await this._loyaltyService.getAllRewards());
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudieron actualizar las recompensas',
        detail:
          typeof error?.message === 'string' && error.message
            ? error.message
            : 'Intentá de nuevo.',
        life: 5000,
      });
    }
  }
}
