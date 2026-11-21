import { inject, Service } from '@angular/core';
import { MovieResponseDTO } from '@app/dto';
import { Movie } from '@app/models/movie.model';
import { Supabase } from '@app/services';

@Service()
export class MovieRepository {
  private _tableName = 'movies';
  private _db = inject(Supabase);

  async getList(): Promise<MovieResponseDTO[]> {
    const { data, error } = await this._db.client
      .from('v_movies_with_showtimes')
      .select('*')
      .order('released', { ascending: false });

    if (error) throw new Error(error.message);

    return data;
  }

  async getSchedulable() {
    const { data, error } = await this._db.client
      .from('v_movies_for_showtimes')
      .select('*')
      .order('title');
    if (error) throw new Error(error.message);
    return data;
  }

  async getBySlug(slug: string): Promise<MovieResponseDTO | null> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*, genres(id, name)')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw new Error(error.message);

    return data ?? null;
  }

  async getTopSelling(limit = 3): Promise<any[]> {
    const today = new Date().toISOString().slice(0, 10);

    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*, genres(id, name)')
      .eq('is_active', true)
      .order('released', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);

    return data ?? [];
  }

  async getById(id: string): Promise<MovieResponseDTO | null> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);

    return data ?? null;
  }

  async add(movie: Movie): Promise<MovieResponseDTO> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(movie)
      .select()
      .single();

    if (error) throw new Error(`Failed to create movie: ${error.message}`);

    return data;
  }
}
