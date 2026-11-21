import { inject, Service } from '@angular/core';
import { Supabase } from '@app/services';

@Service()
export class TicketRepository {
  private _tableName = 'tickets';
  private _db = inject(Supabase);

  async getSeatCodesByShowtimeId(showtimeId: string): Promise<string[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('seat_code')
      .eq('showtime_id', showtimeId);

    if (error) throw error;

    return (data ?? []).map((ticket) => ticket.seat_code);
  }
}
