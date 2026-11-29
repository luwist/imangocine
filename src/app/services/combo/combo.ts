import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase/supabase';

@Service()
export class Combo {
  private _tableName = 'combos';
  private _db = inject(Supabase);

  async getAvailableWithCategory() {
    const { data, error } = await this._db.client
      .from('products')
      .select('*, product_categories(id, name)')
      .eq('is_available', true);

    if (error) throw error;

    return data;
  }

  async getListWithItems(): Promise<any[]> {
    const { data } = await this._db.client
      .from(this._tableName)
      .select('*, combo_categories(*), combo_items(*, products(*))');

    return data ?? [];
  }

  async add(table: any): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(table)
      .select()
      .single();

    if (error) throw new Error(`Failed to create combo: ${error.message}`);

    return data;
  }

  async addComboItems(table: any): Promise<any> {
    const { data, error } = await this._db.client.from('combo_items').insert(table).select();

    if (error) throw new Error(`Failed to create combo items: ${error.message}`);

    return data;
  }

  async update(changes: any, id: string): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .update(changes)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update combo: ${error.message}`);

    return data;
  }
}
