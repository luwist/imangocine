import { inject, Service } from '@angular/core';
import { SeatHoldRepository, SeatTypePricingRepository, TicketRepository } from '@app/repositories';
import { merge, Observable, startWith, switchMap } from 'rxjs';

@Service()
export class SeatMapService {
  // private _ticketRepository = inject(TicketRepository);
  // private _seatHoldRepository = inject(SeatHoldRepository);
  // private _seatTypePricingRepository = inject(SeatTypePricingRepository);
  // private _pricing?: Promise<any>;
  // getPricing(): Promise<any> {
  //   this._pricing ??= this._seatTypePricingRepository
  //     .getAll()
  //     .then((rows) => Object.fromEntries(rows.map((r) => [r.seat_type, r.price])) as any)
  //     .catch((error) => {
  //       this._pricing = undefined;
  //       throw error;
  //     });
  //   return this._pricing;
  // }
  // watchOccupiedSeats(showtimeId: string, userId: string): Observable<string[]> {
  //   return merge(
  //     this._ticketRepository.watchChanges(showtimeId),
  //     this._seatHoldRepository.watchChanges(showtimeId),
  //   ).pipe(
  //     startWith(undefined),
  //     switchMap(() => this._getOccupiedSeats(showtimeId, userId)),
  //   );
  // }
  // async holdSeat(showtimeId: string, seat: { code: string; type: any }) {
  //   const pricing = await this.getPricing();
  //   try {
  //     await this._seatHoldRepository.hold(showtimeId, seat.code);
  //   } catch (error: any) {
  //     if (error?.message?.includes('SEAT_TAKEN')) throw error;
  //     throw error;
  //   }
  //   return { code: seat.code, type: seat.type, status: 'selected', price: pricing[seat.type] ?? 0 };
  // }
  // releaseSeat(showtimeId: string, seatCode: string): Promise<void> {
  //   return this._seatHoldRepository.release(showtimeId, seatCode);
  // }
  // releaseAllSeats(showtimeId: string): Promise<void> {
  //   return this._seatHoldRepository.releaseAll(showtimeId);
  // }
  // private async _getOccupiedSeats(showtimeId: string, userId: string) {
  //   const [soldSeats, holds] = await Promise.all([
  //     this._ticketRepository.getSeatCodesByShowtimeId(showtimeId),
  //     this._seatHoldRepository.getActiveByShowtimeId(showtimeId),
  //   ]);
  //   const heldByOthers = holds.filter((hold) => hold.session_id !== userId).map((hold) => hold.seat_code);
  //   return [...new Set([...soldSeats, ...heldByOthers])];
  // }
}
