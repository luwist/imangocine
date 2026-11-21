import { inject, Service } from '@angular/core';
import { Supabase } from '@app/services';

@Service()
export class OrderItemRepository {
  private _tableName = 'order_items';
  private _db = inject(Supabase);

  async add(table: any): Promise<any> {
    const { data, error } = await this._db.client.from(this._tableName).insert(table);

    if (error) throw error;

    return data;
  }
}
