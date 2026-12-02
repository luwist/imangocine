import { inject, Service } from '@angular/core';
import { Supabase } from '@app/services';

@Service()
export class ShowtimeRepository {
  private readonly _tableName = 'showtimes';
  private readonly _db = inject(Supabase);

  async getById(showtimeId: string): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*, movie:movies(*), rooms(*)')
      .eq('id', showtimeId)
      .single();

    if (error) throw error;

    return data;
  }

  async getByMovieId(movieId: string): Promise<any[]> {
    console.log(new Date().toISOString());

    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*, rooms(*)')
      .eq('movie_id', movieId)
      .eq('is_active', true)
      .gte('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true });

    if (error) throw error;

    return data ?? [];
  }
}
