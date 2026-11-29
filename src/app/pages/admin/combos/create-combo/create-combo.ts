import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { SelectModule } from '@openng/optimus-ui/select';
import { InputNumberModule } from '@openng/optimus-ui/inputnumber';
import { Combo, ComboCategory, Product, ProductCategory, Storage } from '@app/services';
import { ImageUploaderComponent } from '@app/components/ui';
import { ComboItemsEditor } from './combo-items-editor/combo-items-editor';
import { MessageService } from '@openng/optimus-ui/api';
import { ToastModule } from '@openng/optimus-ui/toast';

@Component({
  imports: [
    ReactiveFormsModule,
    Drawer,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    SelectModule,
    ImageUploaderComponent,
    InputNumberModule,
    ComboItemsEditor,
    ToastModule,
  ],
  providers: [MessageService],
  selector: 'app-create-combo',
  styleUrl: './create-combo.scss',
  templateUrl: './create-combo.html',
})
export class CreateCombo {
  private _productCategoryRepository = inject(ProductCategory);
  private _comboCategoryRepository = inject(ComboCategory);
  private _comboRepository = inject(Combo);
  private _productRepository = inject(Product);
  private _storageService = inject(Storage);
  private readonly _messageService = inject(MessageService);

  categories = signal<any[]>([]);
  products = signal<any[]>([]);
  comboItems = signal<any[]>([]);

  visible = signal(false);
  isLoading = signal(false);

  form = new FormGroup({
    image: new FormControl(null, Validators.required),
    name: new FormControl(null, Validators.required),
    description: new FormControl(null, Validators.required),
    category: new FormControl(null, Validators.required),
  });

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  async ngOnInit() {
    this.categories.set(await this._comboCategoryRepository.getList());
    this.products.set(await this._productRepository.getList());

    console.log(this.categories());
    console.log(this.products());
  }

  onImageSelected(file: any) {
    this.form.get('image')?.setValue(file);
  }

  close(): void {
    this.visible.set(false);
  }

  onOpen() {
    this.visible.set(true);
  }

  async onCreate() {
    if (this.form.invalid) return this.form.markAllAsTouched();

    this.isLoading.set(true);

    try {
      const data = this.form.getRawValue() as any;

      this.form.markAsPending();

      const image = await this._storageService.uploadImage(data.image);

      const combo = await this._comboRepository.add({
        combo_category_id: data.category,
        name: data.name,
        description: data.description,
        image: image,
      });

      const comboItems = this.comboItems().map((x: any) => {
        return {
          combo_id: combo.id,
          product_id: x.product.id,
          quantity: x.quantity,
        };
      });

      await this._comboRepository.addComboItems(comboItems);

      this._messageService.add({
        severity: 'success',
        summary: 'Combo creado',
        detail: `${data.name} se creó correctamente.`,
      });

      this.visible.set(false);

      this.form.reset();
      this.comboItems.set([]);
    } catch {
      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo crear el combo. Intentá de nuevo.',
      });
    } finally {
      this.isLoading.set(false);
    }
  }
}
