import { Component, inject, signal } from '@angular/core';
import { CreateProduct } from './create-product/create-product';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { ToggleSwitchModule } from '@openng/optimus-ui/toggleswitch';
import { DialogModule } from '@openng/optimus-ui/dialog';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ActivityLog, Product } from '@app/services';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from '@openng/optimus-ui/api';
import { ToastModule } from '@openng/optimus-ui/toast';

const PRICE_FORMAT = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});

@Component({
  imports: [
    CommonModule,
    FormsModule,
    CreateProduct,
    TableModule,
    SkeletonModule,
    ToggleSwitchModule,
    ToastModule,
    DialogModule,
    ButtonModule,
  ],
  providers: [MessageService],
  selector: 'app-products',
  styleUrl: './products.scss',
  templateUrl: './products.html',
})
export class Products {
  private _productRepository = inject(Product);
  private readonly _activityLog = inject(ActivityLog);
  private readonly _messageService = inject(MessageService);

  products = signal<any[]>([]);
  loading = signal(true);
  skeletonRows = [1, 2, 3, 4, 5, 6];
  editingPriceId = signal<string | null>(null);
  priceDrafts = signal<Record<string, string>>({});
  deleteDialogVisible = signal(false);
  deleteTarget = signal<any | null>(null);
  deleting = signal(false);

  async ngOnInit() {
    try {
      this.products.set(await this._productRepository.getList());
    } finally {
      this.loading.set(false);
    }
  }

  async onChange(event: any, product: any) {
    const status = event.checked;

    try {
      await this._productRepository.update({ is_available: status }, product.id);

      this.products.update((products) =>
        products.map((item) => (item.id === product.id ? { ...item, is_available: status } : item)),
      );

      this._messageService.add({
        severity: 'success',
        summary: status ? 'Producto habilitado' : 'Producto deshabilitado',
        detail: `${product.name} ${status ? 'está disponible' : 'ya no está disponible'}.`,
      });
    } catch {
      product.is_available = !status;
      this.products.update((products) => [...products]);

      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: `No se pudo ${status ? 'habilitar' : 'deshabilitar'} el producto. Intentá de nuevo.`,
      });
    }
  }

  startPriceEdit(product: any): void {
    this.editingPriceId.set(product.id);
    this.priceDrafts.update((drafts) => ({ ...drafts, [product.id]: String(product.price) }));
  }

  cancelPriceEdit(): void {
    this.editingPriceId.set(null);
  }

  onPriceInput(event: Event, id: string): void {
    const value = (event.target as HTMLInputElement).value;
    this.priceDrafts.update((drafts) => ({ ...drafts, [id]: value }));
  }

  async savePrice(product: any): Promise<void> {
    const nextPrice = Number(this.priceDrafts()[product.id]);
    const previousPrice = Number(product.price);

    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      this._messageService.add({
        severity: 'error',
        summary: 'Precio inválido',
        detail: 'Ingresá un precio mayor a cero.',
      });

      return;
    }

    if (nextPrice === previousPrice) {
      this.editingPriceId.set(null);

      return;
    }

    try {
      await this._productRepository.update({ price: nextPrice }, product.id);

      this.products.update((products) =>
        products.map((item) => (item.id === product.id ? { ...item, price: nextPrice } : item)),
      );
      this.editingPriceId.set(null);

      this._messageService.add({
        severity: 'success',
        summary: 'Precio actualizado',
        detail: `${product.name} ahora cuesta ${PRICE_FORMAT.format(nextPrice)}.`,
      });

      await this._activityLog.register(
        'price_changed',
        `Modificó el precio de ${product.name} de ${PRICE_FORMAT.format(previousPrice)} a ${PRICE_FORMAT.format(nextPrice)}.`,
        {
          productId: product.id,
          productName: product.name,
          oldPrice: previousPrice,
          newPrice: nextPrice,
        },
      );
    } catch {
      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo actualizar el precio. Intentá de nuevo.',
      });
    }
  }

  requestDelete(product: any): void {
    this.deleteTarget.set(product);
    this.deleteDialogVisible.set(true);
  }

  closeDeleteDialog(): void {
    this.deleteDialogVisible.set(false);
    this.deleteTarget.set(null);
  }

  async confirmDelete(): Promise<void> {
    const product = this.deleteTarget();
    if (!product || this.deleting()) return;

    this.deleting.set(true);
    try {
      await this._productRepository.remove(product.id);
      this.products.update((products) => products.filter((item) => item.id !== product.id));
      this._messageService.add({
        severity: 'success',
        summary: 'Producto eliminado',
        detail: `"${product.name}" se eliminó correctamente.`,
      });
      this.closeDeleteDialog();
    } catch (error: any) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo eliminar el producto',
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
}
