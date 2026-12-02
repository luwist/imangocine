import { inject, Service } from '@angular/core';
import { WaitlistCountDTO, WaitlistEntryDTO } from '@app/dto';
import { Supabase } from '../supabase';

interface WaitlistError {
  code?: string;
  message?: string;
}

@Service()
export class Waitlist {
  private readonly _db = inject(Supabase);

  async isSoldOut(showtimeId: string): Promise<boolean> {
    const { data, error } = await this._db.client.rpc('showtime_is_sold_out', {
      p_showtime_id: showtimeId,
    });

    if (error) throw new Error(error.message || 'No se pudo consultar la disponibilidad.');

    return Boolean(data);
  }

  async soldOutIds(movieId: string): Promise<Set<string>> {
    const { data, error } = await this._db.client.rpc('sold_out_showtimes', {
      p_movie_id: movieId,
    });

    if (error) throw new Error(error.message || 'No se pudo consultar la disponibilidad.');

    return new Set((data ?? []).map((row: { showtime_id: string }) => row.showtime_id));
  }

  async join(showtimeId: string): Promise<void> {
    const { error } = await this._db.client.rpc('join_waitlist', {
      p_showtime_id: showtimeId,
    });

    if (error) {
      throw new Error(this._message(error, 'No se pudo agregar a la lista de espera.'));
    }
  }

  async leave(showtimeId: string): Promise<void> {
    const { error } = await this._db.client.rpc('leave_waitlist', {
      p_showtime_id: showtimeId,
    });

    if (error) throw new Error(error.message || 'No se pudo salir de la lista de espera.');
  }

  async mine(): Promise<WaitlistEntryDTO[]> {
    const { data, error } = await this._db.client.rpc('my_waitlists');

    if (error) throw new Error(error.message || 'No se pudieron cargar tus listas de espera.');

    return ((data ?? []) as WaitlistEntryDTO[]).map((entry) => ({
      ...entry,
      position: Number(entry.position),
    }));
  }

  async counts(): Promise<WaitlistCountDTO[]> {
    const { data, error } = await this._db.client.rpc('waitlist_counts');

    if (error) throw new Error(error.message || 'No se pudieron cargar las listas de espera.');

    return ((data ?? []) as WaitlistCountDTO[]).map((entry) => ({
      ...entry,
      queue_size: Number(entry.queue_size),
    }));
  }

  async complete(showtimeId: string): Promise<void> {
    const { error } = await this._db.client.rpc('complete_my_waitlist', {
      p_showtime_id: showtimeId,
    });

    if (error) throw new Error(error.message || 'No se pudo confirmar tu turno.');
  }

  private _message(error: WaitlistError, fallback: string): string {
    if (error.code === '23505') return 'Ya estás en la lista de espera de esta función.';
    if (error.code === '42501') return 'Iniciá sesión para sumarte a la lista de espera.';

    return error.message || fallback;
  }
}
