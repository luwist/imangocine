import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';

@Service()
export class Product {
  private _tableName = 'products';
  private _db = inject(Supabase);

  async getList() {
    const { data } = await this._db.client.from(this._tableName).select('*, product_categories(*)');

    return data ?? [];
  }

  async getAvailableWithCategory() {
    const { data, error } = await this._db.client
      .from('products')
      .select('*, product_categories(id, name)')
      .eq('is_available', true);

    if (error) throw error;

    return data;
  }

  async add(table: any): Promise<any> {
    const { data, error } = await this._db.client.from(this._tableName).insert(table).select();

    if (error) throw new Error(`Failed to create product: ${error.message}`);

    return data;
  }

  async update(changes: any, id: string): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .update(changes)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update product: ${error.message}`);

    return data;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this._db.client.from(this._tableName).delete().eq('id', id);

    if (error) throw new Error(error.message);
  }
}
