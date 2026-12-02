import { inject, Service } from '@angular/core';
import { Supabase } from '@app/services';
import { Observable } from 'rxjs';

@Service()
export class TicketRepository {
  private _tableName = 'tickets';
  private _db = inject(Supabase);

  async getSeatCodesByShowtimeId(showtimeId: string): Promise<string[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('seat_code')
      .eq('showtime_id', showtimeId)
      .eq('status', 'active');

    if (error) throw error;

    return (data ?? []).map((ticket) => ticket.seat_code);
  }

  watchChanges(showtimeId: string): Observable<void> {
    return new Observable<void>((subscriber) => {
      const channel = this._db.client
        .channel(`tickets:${showtimeId}`)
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
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            subscriber.error(new Error('Could not subscribe to tickets channel'));
          }
        });

      return () => {
        void this._db.client.removeChannel(channel);
      };
    });
  }
}
