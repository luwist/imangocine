import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Drawer } from '@openng/optimus-ui/drawer';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { TextareaModule } from '@openng/optimus-ui/textarea';
import { SelectModule } from '@openng/optimus-ui/select';
import { InputNumberModule } from '@openng/optimus-ui/inputnumber';
import { Product, ProductCategory, Storage } from '@app/services';
import { ImageUploaderComponent } from '@app/components/ui';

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
  ],
  selector: 'app-create-product',
  styleUrl: './create-product.scss',
  templateUrl: './create-product.html',
})
export class CreateProduct {
  private _productCategoryService = inject(ProductCategory);
  private _productRepository = inject(Product);
  private _storageService = inject(Storage);

  categories = signal<any[]>([]);

  visible = signal(false);
  isLoading = signal(false);

  form = new FormGroup({
    image: new FormControl(null, Validators.required),
    name: new FormControl(null, Validators.required),
    description: new FormControl(null, Validators.required),
    category: new FormControl(null, Validators.required),
    price: new FormControl(null, [
      Validators.required,
      Validators.min(0.01),
      Validators.max(100000),
    ]),
  });

  getFormControl(controlName: string) {
    return this.form.get(controlName);
  }

  async ngOnInit() {
    this.categories.set(await this._productCategoryService.getList());

    console.log(this.categories());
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
    try {
      if (this.form.invalid) return this.form.markAllAsTouched();

      const data = this.form.getRawValue() as any;

      this.form.markAsPending();

      const image = await this._storageService.uploadImage(data.image);

      await this._productRepository.add({
        product_category_id: data.category,
        name: data.name,
        description: data.description,
        price: data.price,
        image: image,
      });

      this.visible.set(false);

      this.form.reset();
    } catch (error) {
      console.log(error);
    }
  }
}
