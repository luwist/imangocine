import { inject, Service } from '@angular/core';
import { Supabase } from '@app/services';
import { Observable } from 'rxjs';

@Service()
export class SeatHoldRepository {
  private _tableName = 'seat_holds';
  private _db = inject(Supabase);

  async hold(showtimeId: string, seatCode: string): Promise<string> {
    const { data, error } = await this._db.client.rpc('hold_seat', {
      p_showtime_id: showtimeId,
      p_seat_code: seatCode,
    });

    if (error) throw error;

    return data;
  }

  async release(showtimeId: string, seatCode: string): Promise<void> {
    const { error } = await this._db.client
      .from(this._tableName)
      .delete()
      .eq('showtime_id', showtimeId)
      .eq('seat_code', seatCode);

    if (error) throw error;
  }

  async releaseAll(showtimeId: string): Promise<void> {
    const { error } = await this._db.client
      .from(this._tableName)
      .delete()
      .eq('showtime_id', showtimeId);

    if (error) throw error;
  }

  async getActiveByShowtimeId(showtimeId: string) {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('seat_code, session_id, expires_at')
      .eq('showtime_id', showtimeId)
      .gt('expires_at', new Date().toISOString());

    if (error) throw error;

    return data ?? [];
  }

  setHoldChanges(showtimeId: string): Observable<void> {
    return new Observable<void>((subscriber) => {
      const channel = this._db.client
        .channel(`seat-holds:${showtimeId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: this._tableName,
            filter: `showtime_id=eq.${showtimeId}`,
          },
          () => subscriber.next(),
        )
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR') {
            subscriber.error(new Error('Could not subscribe to seat holds channel'));
          }
        });

      return () => {
        void this._db.client.removeChannel(channel);
      };
    });
  }
}
