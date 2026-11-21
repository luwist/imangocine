import { inject, Service } from '@angular/core';
import { ReviewRequestDTO } from '@app/dto';
import { Supabase } from '../supabase';

@Service()
export class Review {
  private _tableName = 'reviews';
  private _db = inject(Supabase);

  async getListByMovieId(movieId: string): Promise<any[]> {
    const { data } = await this._db.client
      .from(this._tableName)
      .select('*, users(*)')
      .eq('movie_id', movieId);

    return data ?? [];
  }

  async getListByUserId(userId: string): Promise<any[]> {
    const { data } = await this._db.client
      .from(this._tableName)
      .select('*, movies(id, title, slug, poster, duration, released)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    return data ?? [];
  }

  async add(request: ReviewRequestDTO): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(request)
      .select('*, users(*)')
      .single();

    if (error) throw new Error(`Failed to create review: ${error.message}`);

    return data;
  }
}
