import { inject, Service } from '@angular/core';
import { Genre } from '@app/dto';
import { Supabase } from '../supabase';

@Service()
export class GenreService {
  private _tableName = 'genres';
  private _db = inject(Supabase);

  async getList(): Promise<Genre[]> {
    const { data, error } = await this._db.client.from(this._tableName).select('*');

    if (error) throw new Error(error.message);

    return data ?? [];
  }
}
