import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Combo } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { CreateCombo } from './create-combo/create-combo';
import { TableModule } from '@openng/optimus-ui/table';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { FormsModule } from '@angular/forms';
import { MessageService } from '@openng/optimus-ui/api';
import { ToastModule } from '@openng/optimus-ui/toast';

@Component({
  imports: [
    CommonModule,
    ButtonModule,
    ToggleSwitchModule,
    CreateCombo,
    TableModule,
    Skeleton,
    FormsModule,
    ToastModule,
  ],
  providers: [MessageService],
  selector: 'app-combos',
  styleUrl: './combos.scss',
  templateUrl: './combos.html',
})
export class Combos implements OnInit {
  private _comboService = inject(Combo);
  private readonly _messageService = inject(MessageService);

  selectedCombo = signal<any | null>(null);

  combos = signal<any[]>([]);
  loading = signal(true);
  skeletonRows = [1, 2, 3, 4, 5, 6];

  async ngOnInit() {
    try {
      this.combos.set(await this._comboService.getListWithItems());
    } finally {
      this.loading.set(false);
    }
  }

  getTotalPrice(items: any[]) {
    const result = 0;

    return items.reduce((accum, x) => accum + x.products.price * x.quantity, result);
  }

  onRowSelect(event: any) {
    console.log('Seleccionado:', event.data);
  }

  onRowUnselect() {
    console.log('Deseleccionado');
  }

  async onChange(event: any, combo: any) {
    const status = event.checked;

    try {
      await this._comboService.update({ is_available: status }, combo.id);

      this.combos.update((combos) =>
        combos.map((item) => (item.id === combo.id ? { ...item, is_available: status } : item)),
      );

      this._messageService.add({
        severity: 'success',
        summary: status ? 'Combo habilitado' : 'Combo deshabilitado',
        detail: `${combo.name} ${status ? 'está disponible' : 'ya no está disponible'}.`,
      });
    } catch {
      combo.is_available = !status;
      this.combos.update((combos) => [...combos]);

      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: `No se pudo ${status ? 'habilitar' : 'deshabilitar'} el combo. Intentá de nuevo.`,
      });
    }
  }
}
