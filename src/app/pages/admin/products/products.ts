import { Component, inject, signal } from '@angular/core';
import { CreateProduct } from './create-product/create-product';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { Product } from '@app/services';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [
    CommonModule,
    FormsModule,
    CreateProduct,
    TableModule,
    SkeletonModule,
    ToggleSwitchModule,
  ],
  selector: 'app-products',
  styleUrl: './products.scss',
  templateUrl: './products.html',
})
export class Products {
  private _productRepository = inject(Product);

  products = signal<any[]>([]);
  loading = signal(true);
  skeletonRows = [1, 2, 3, 4, 5, 6];

  async ngOnInit() {
    try {
      this.products.set(await this._productRepository.getList());

      console.log(this.products());
    } finally {
      this.loading.set(false);
    }
  }

  async onChange(event: any, product: any) {
    const status = event.checked;

    console.log(status);

    // await this._productRepository.updateRoomTableById(
    //   {
    //     is_active: status,
    //   },
    //   room.id,
    // );
  }
}
