import { inject, Service } from '@angular/core';
import { SeatHoldRepository, SeatTypePricingRepository, TicketRepository } from '@app/repositories';
import { EMPTY, catchError, from, merge, Observable, retry, switchMap, timer } from 'rxjs';
import { environment } from '@environments/environment';
import { Room } from '../room';

@Service()
export class SeatMapService {
  private readonly _seatHoldRepository = inject(SeatHoldRepository);
  private readonly _ticketRepository = inject(TicketRepository);
  private readonly _seatTypePricingRepository = inject(SeatTypePricingRepository);
  private readonly _room = inject(Room);

  async getPricing(): Promise<any> {
    const rows = await this._seatTypePricingRepository.getAll();

    return Object.fromEntries(rows.map((row) => [row.seat_type, row.price]));
  }

  async getOccupiedSeats(showtimeId: string, sessionId: string): Promise<string[]> {
    const [soldSeats, holds] = await Promise.all([
      this._ticketRepository.getSeatCodesByShowtimeId(showtimeId),
      this._seatHoldRepository.getActiveByShowtimeId(showtimeId),
    ]);

    console.log('soldSeats');
    console.log(soldSeats);

    console.log('holds');
    console.log(holds);
    const heldByOthers = holds
      .filter((hold) => hold.session_id !== sessionId)
      .map((hold) => hold.seat_code);

    return [...new Set([...soldSeats, ...heldByOthers])];
  }

  watchOccupiedSeats(showtimeId: string, sessionId: string): Observable<string[]> {
    const holdChanges = this._seatHoldRepository.setHoldChanges(showtimeId).pipe(
      retry({ count: 5, delay: 2000 }),
      catchError(() => EMPTY),
    );
    const ticketChanges = this._ticketRepository.watchChanges(showtimeId).pipe(
      retry({ count: 5, delay: 2000 }),
      catchError(() => EMPTY),
    );

    return merge(timer(0, 5000), holdChanges, ticketChanges).pipe(
      switchMap(() =>
        from(this.getOccupiedSeats(showtimeId, sessionId)).pipe(catchError(() => EMPTY)),
      ),
    );
  }

  async holdSeat(showtimeId: string, seatCode: string, sessionId: string): Promise<void> {
    const occupiedSeats = await this.getOccupiedSeats(showtimeId, sessionId);

    console.log('occupiedSeats');
    console.log(occupiedSeats);

    if (occupiedSeats.includes(seatCode)) {
      throw new Error('SEAT_TAKEN');
    }

    console.log('ROMPE 1');

    await this._room.hold(showtimeId, seatCode, sessionId);
    console.log('ROMPE 2');
    await this._seatHoldRepository.notifyHoldChange(showtimeId).catch(() => {});
    console.log('ROMPE 3');
  }

  async releaseSeat(showtimeId: string, seatCode: string, sessionId: string): Promise<void> {
    await this._room.release(showtimeId, seatCode, sessionId);
    await this._seatHoldRepository.notifyHoldChange(showtimeId).catch(() => {});
  }

  async releaseSeats(showtimeId: string, seatCodes: string[], sessionId: string): Promise<void> {
    await this._room.releaseSeats(showtimeId, seatCodes, sessionId);
    await this._seatHoldRepository.notifyHoldChange(showtimeId).catch(() => {});
  }

  releaseSeatsOnUnload(
    showtimeId: string,
    seatCodes: string[],
    sessionId: string,
    accessToken: string | null,
  ): void {
    if (!seatCodes.length || !accessToken) return;

    const url = new URL(`${environment.supabaseUrl}/rest/v1/seat_holds`);

    url.searchParams.set('showtime_id', `eq.${showtimeId}`);
    url.searchParams.set('session_id', `eq.${sessionId}`);
    url.searchParams.set('seat_code', `in.(${seatCodes.join(',')})`);

    void fetch(url, {
      method: 'DELETE',
      keepalive: true,
      headers: {
        apikey: environment.supabasePublishableKey,
        Authorization: `Bearer ${accessToken}`,
      },
    });
  }
}
