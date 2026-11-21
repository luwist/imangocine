import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Combo } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { CreateCombo } from './create-combo/create-combo';
import { TableModule } from '@openng/optimus-ui/table';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [
    CommonModule,
    ButtonModule,
    ToggleSwitchModule,
    CreateCombo,
    TableModule,
    Skeleton,
    FormsModule,
  ],
  selector: 'app-combos',
  styleUrl: './combos.scss',
  templateUrl: './combos.html',
})
export class Combos implements OnInit {
  private _comboService = inject(Combo);

  selectedCombo = signal<any | null>(null);

  combos = signal<any[]>([]);
  loading = signal(true);
  skeletonRows = [1, 2, 3, 4, 5, 6];

  async ngOnInit() {
    try {
      this.combos.set(await this._comboService.getListWithItems());

      console.log(this.combos());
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

  async onChange(event: any, product: any) {
    const status = event.checked;

    console.log(status);
  }
}
