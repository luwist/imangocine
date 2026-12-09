import { inject, Service } from '@angular/core';
import { MovieGenre } from '@app/models';
import { Supabase } from '@app/services';

@Service()
export class MovieGenreRepository {
  private _tableName = 'movie_genres';
  private _db = inject(Supabase);

  async add(movieGenres: MovieGenre[]): Promise<MovieGenre[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(movieGenres)
      .select();

    if (error) throw new Error(`Failed to create movie-genres: ${error.message}`);

    return data;
  }

  async removeByMovieId(movieId: string): Promise<void> {
    const { error } = await this._db.client.from(this._tableName).delete().eq('movie_id', movieId);

    if (error) throw new Error(error.message);
  }
}
