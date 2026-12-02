import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { Supabase } from '../supabase';

const TIME_ZONE = 'America/Argentina/Buenos_Aires';
const MS_PER_DAY = 86_400_000;

@Service()
export class Showtime {
  private _tableName = 'showtimes';
  private _db = inject(Supabase);

  getAvailableDays(showtimes: any[]) {
    const today = new Date();
    const tomorrow = new Date(Date.now() + MS_PER_DAY);

    const availableDays = Array.from(
      new Set(
        showtimes.map((s) =>
          new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE }).format(new Date(s.starts_at)),
        ),
      ),
    ).sort();

    return availableDays.map((value) => {
      const date = new Date(value);

      let label: string;

      if (value === today.toISOString()) label = 'Hoy';
      else if (value === tomorrow.toISOString()) label = 'Mañana';
      else
        label = new Intl.DateTimeFormat('es-AR', { weekday: 'long', timeZone: TIME_ZONE }).format(
          date,
        );

      return {
        date: date,
        label: label,
        showtimes: showtimes.filter(
          (s) =>
            new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE }).format(
              new Date(s.starts_at),
            ) === value,
        ),
      };
    });
  }

  async getList(): Promise<any[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select(
        `
        *,
        movie:movies(*),
        room:rooms(*)
      `,
      )
      .order('starts_at', { ascending: false });

    if (error) throw error;

    return data ?? [];
  }

  async getListByMovieId(movieId: string): Promise<any[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select(
        `
        *,
        movie:movies(*),
        room:rooms(*)
      `,
      )
      .eq('movie_id', movieId);

    if (error) throw error;

    return data ?? [];
  }

  async getUpcomingByMovieId(movieId: string): Promise<any[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select(
        `
        *,
        rooms(*)
      `,
      )
      .eq('movie_id', movieId)
      .eq('is_active', true)
      .gt('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true });

    if (error) throw error;

    return data ?? [];
  }

  watchChanges(): Observable<void> {
    return new Observable<void>((subscriber) => {
      const channel = this._db.client
        .channel(`showtimes:${Math.random().toString(36).slice(2)}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: this._tableName,
          },
          () => subscriber.next(),
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            subscriber.error(new Error('Could not subscribe to showtimes channel'));
          }
        });

      return () => {
        void this._db.client.removeChannel(channel);
      };
    });
  }

  async createShowtime(values: any) {
    const { data, error } = await this._db.client.rpc('create_showtimes', values);

    if (error) throw error;

    return data;
  }

  async cancel(id: string, reason?: string | null): Promise<any> {
    const { data, error } = await this._db.client.rpc('cancel_showtime', {
      p_showtime_id: id,
      p_reason: reason ?? null,
    });

    if (error) throw new Error(error.message || 'No se pudo cancelar la función.');

    return data;
  }
}
