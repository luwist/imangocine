import { Component, computed, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumberModule } from '@openng/optimus-ui/inputnumber';
import { SelectModule } from '@openng/optimus-ui/select';

@Component({
  imports: [FormsModule, InputNumberModule, SelectModule],
  selector: 'app-combo-items-editor',
  styleUrl: './combo-items-editor.scss',
  templateUrl: './combo-items-editor.html',
})
export class ComboItemsEditor {
  readonly products = input.required<any[]>();
  readonly items = input<any[]>([]);
  readonly itemsChange = output<any[]>();

  protected readonly isPickerOpen = signal(false);

  protected readonly maxProducts = 5;

  protected readonly availableProducts = computed(() => {
    const selectedIds = new Set(this.items().map((item) => item.product.id));
    return this.products().filter((product) => !selectedIds.has(product.id));
  });

  protected readonly isLimitReached = computed(() => this.items().length >= this.maxProducts);

  protected readonly canAddProducts = computed(
    () => !this.isLimitReached() && this.availableProducts().length > 0,
  );

  protected readonly total = computed(() =>
    this.items().reduce((sum, item) => sum + item.product.price * item.quantity, 0),
  );

  protected togglePicker(): void {
    this.isPickerOpen.update((isOpen) => !isOpen);
  }

  protected addProduct(product: any): void {
    if (!product || this.isLimitReached()) return;
    this.itemsChange.emit([...this.items(), { product, quantity: 1 }]);
    this.isPickerOpen.set(false);
  }

  protected changeQuantity(productId: string, quantity: number | null): void {
    this.itemsChange.emit(
      this.items().map((item) =>
        item.product.id === productId ? { ...item, quantity: quantity ?? 1 } : item,
      ),
    );
  }

  protected removeItem(productId: string): void {
    this.itemsChange.emit(this.items().filter((item) => item.product.id !== productId));
  }
}
