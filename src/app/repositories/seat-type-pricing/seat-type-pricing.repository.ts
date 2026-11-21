import { inject, Service } from '@angular/core';
import { Supabase } from '@app/services';

@Service()
export class SeatTypePricingRepository {
  private _tableName = 'seat_type_pricing';
  private _db = inject(Supabase);

  async getAll() {
    const { data, error } = await this._db.client.from(this._tableName).select('seat_type, price');

    if (error) throw error;

    return data ?? [];
  }
}
