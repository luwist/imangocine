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
    const { data: ranked } = await this._db.client
      .from('v_top_selling_movies')
      .select('id')
      .limit(limit);

    if ((ranked?.length ?? 0) > 0) {
      const ids = ranked!.map((row: any) => row.id);
      const { data: movies } = await this._db.client
        .from(this._tableName)
        .select('*, genres(id, name)')
        .in('id', ids);

      if (movies?.length) {
        const byId = new Map(movies.map((movie: any) => [movie.id, movie]));
        const ordered = ids.map((id: string) => byId.get(id)).filter(Boolean);
        if (ordered.length) return ordered;
      }
    }

    const { data: showing, error: showingError } = await this._db.client
      .from(this._tableName)
      .select('*, genres(id, name)')
      .eq('is_active', true)
      .in('status', ['SHOWING_NOW', 'PRESALE'])
      .order('released', { ascending: false })
      .limit(limit);

    if (showingError) throw new Error(showingError.message);
    if ((showing?.length ?? 0) > 0) return showing ?? [];

    const { data: fallback, error: fallbackError } = await this._db.client
      .from(this._tableName)
      .select('*, genres(id, name)')
      .eq('is_active', true)
      .order('released', { ascending: false })
      .limit(limit);

    if (fallbackError) throw new Error(fallbackError.message);

    return fallback ?? [];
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

  async remove(id: string): Promise<void> {
    const { error } = await this._db.client.from(this._tableName).delete().eq('id', id);

    if (error) throw new Error(error.message);
  }
}
