import { inject, Service } from '@angular/core';
import { Supabase } from '@app/services';
import { RealtimeChannel } from '@supabase/supabase-js';
import { Observable } from 'rxjs';

@Service()
export class SeatHoldRepository {
  private _tableName = 'seat_holds';
  private _db = inject(Supabase);
  private readonly _channels = new Map<string, RealtimeChannel>();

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
        .on('broadcast', { event: 'seat-hold-changed' }, () => subscriber.next())
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            subscriber.error(new Error('Could not subscribe to seat holds channel'));
          }
        });

      this._channels.set(showtimeId, channel);

      return () => {
        if (this._channels.get(showtimeId) === channel) {
          this._channels.delete(showtimeId);
        }

        void this._db.client.removeChannel(channel);
      };
    });
  }

  async notifyHoldChange(showtimeId: string): Promise<void> {
    const channel = this._channels.get(showtimeId);

    if (!channel) return;

    await channel.send({
      type: 'broadcast',
      event: 'seat-hold-changed',
      payload: { showtimeId },
    });
  }
}
