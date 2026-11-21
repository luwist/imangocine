import { inject, Service } from '@angular/core';
import { Combo } from '../combo';
import { ComboCategory } from '../combo-category';
import { Product } from '../product';

@Service()
export class CandyBar {
  private _comboCategoryService = inject(ComboCategory);
  private _productService = inject(Product);
  private _comboService = inject(Combo);

  async getGroupedCombos(): Promise<any[]> {
    const [categories, combos] = await Promise.all([
      this._comboCategoryService.getList(),
      this._comboService.getListWithItems(),
    ]);

    const combosWithPrice = combos
      .filter((combo) => combo.combo_items?.length > 0)
      // .filter((combo) => combo.is_available) // opcional, para la vista del cliente
      .map((combo) => ({
        ...combo,
        total_price: combo.combo_items.reduce(
          (accum: number, item: any) => accum + item.products.price * item.quantity,
          0,
        ),
      }));

    return [...categories]
      .sort((a, b) => a.display_order - b.display_order)
      .map((category) => ({
        category,
        combos: combosWithPrice.filter((c) => c.combo_category_id === category.id),
      }))
      .filter((group) => group.combos.length > 0);
  }

  async getFoodMenu() {
    const [comboGroups, products] = await Promise.all([
      this.getGroupedCombos(),
      this._productService.getAvailableWithCategory(),
    ]);

    const comboSections: any[] = comboGroups.map((group) => ({
      combo_id: `${group.category.id}`,
      name: group.category.name,
      items: group.combos.map((combo: any) => ({
        type: 'combo',
        id: combo.id,
        name: combo.name,
        description: combo.description,
        image: combo.image,
        price: combo.total_price,
        is_available: combo.is_available,
        includes: combo.combo_items.map((i: any) => `${i.quantity}x ${i.products.name}`).join(', '),
      })),
    }));

    const productsByCategory = new Map<string, any>();

    for (const product of products) {
      const category = product.product_categories;

      if (!productsByCategory.has(category.id)) {
        productsByCategory.set(category.id, {
          key: `product-${category.id}`,
          name: category.name,
          items: [],
        });
      }

      productsByCategory.get(category.id)!.items.push({
        type: 'product',
        id: product.id,
        name: product.name,
        is_available: product.is_available,
        description: product.description,
        image: product.image,
        price: product.price,
      });
    }

    return [...comboSections, ...productsByCategory.values()];
  }
}
