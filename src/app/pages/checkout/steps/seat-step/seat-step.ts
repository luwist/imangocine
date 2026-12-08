import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MessageService } from '@openng/optimus-ui/api';
import { ToastModule } from '@openng/optimus-ui/toast';
import { SeatMap } from './seat-map/seat-map';
import { SeatLegend } from './seat-legend/seat-legend';
import { ActivatedRoute } from '@angular/router';
import { CheckoutSummary, SeatMapService, SessionId } from '@app/services';
import { buildSeatRows } from './seat-layout';

@Component({
  imports: [ToastModule, SeatMap, SeatLegend],
  selector: 'app-seat-step',
  styleUrl: './seat-step.scss',
  templateUrl: './seat-step.html',
  providers: [MessageService],
})
export class SeatStep {
  readonly maxSeats = 10;

  private readonly _destroyRef = inject(DestroyRef);
  private readonly _messageService = inject(MessageService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _seatMapService = inject(SeatMapService);
  private readonly _checkoutSummary = inject(CheckoutSummary);
  private readonly _sessionIdService = inject(SessionId);

  private _showtimeId!: string;
  private _sessionId!: string;
  private _occupiedSeats: string[] = [];
  private _pricing: any = { standard: 0, vip: 0, accessible: 0 };

  readonly selectedSeats = signal<any[]>([]);
  readonly rows = signal<any[]>([]);
  readonly limitReached = signal(false);

  async ngOnInit(): Promise<void> {
    this._showtimeId = this._route.snapshot.queryParamMap.get('showtime')!;

    if (!this._showtimeId) return;

    this._sessionId = await this._sessionIdService.get();

    this._checkoutSummary.setUserId(this._sessionId);

    this._pricing = await this._seatMapService.getPricing();

    this._seatMapService
      .watchOccupiedSeats(this._showtimeId, this._sessionId)
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((occupiedSeats) => this._applyOccupiedSeats(occupiedSeats));
  }

  async onSeatToggle(seat: any): Promise<void> {
    if (seat.status === 'occupied') return;

    const isSelected = this.selectedSeats().some((s) => s.code === seat.code);

    if (isSelected) {
      await this._deselectSeat(seat);

      return;
    }

    if (this.selectedSeats().length >= this.maxSeats) {
      this.limitReached.set(true);

      this._messageService.add({
        detail: 'Llegaste al máximo de 10 butacas permitidas',
      });

      return;
    }

    await this._selectSeat(seat);
  }

  private async _selectSeat(seat: any): Promise<void> {
    try {
      await this._seatMapService.holdSeat(this._showtimeId, seat.code, this._sessionId);
    } catch (error) {
      await this._refreshOccupiedSeats();

      const taken =
        error instanceof Error &&
        (error.message === 'SEAT_TAKEN' ||
          error.message.includes('duplicate key') ||
          error.message.includes('unique constraint'));

      this._messageService.add({
        severity: 'error',
        detail: taken
          ? 'La butaca acaba de ser reservada por otro usuario.'
          : 'No se pudo reservar la butaca. Intentá de nuevo.',
      });

      return;
    }

    const price = this._pricing[seat.type] ?? 0;

    this.selectedSeats.update((seats) => [
      ...seats,
      { code: seat.code, type: seat.type, status: 'selected', price },
    ]);

    this.limitReached.set(false);

    this._checkoutSummary.setSeats(this.selectedSeats());

    this._render();
  }

  private async _deselectSeat(seat: any): Promise<void> {
    try {
      await this._seatMapService.releaseSeat(this._showtimeId, seat.code, this._sessionId);
    } catch {
      this._messageService.add({
        severity: 'error',
        detail: 'No se pudo liberar la butaca. Intentá de nuevo.',
      });

      return;
    }

    this.selectedSeats.update((seats: any) => seats.filter((s: any) => s.code !== seat.code));

    this._checkoutSummary.setSeats(this.selectedSeats());

    this._render();
  }

  private async _refreshOccupiedSeats(): Promise<void> {
    try {
      const occupiedSeats = await this._seatMapService.getOccupiedSeats(
        this._showtimeId,
        this._sessionId,
      );

      this._applyOccupiedSeats(occupiedSeats);
    } catch {}
  }

  private _applyOccupiedSeats(occupiedSeats: string[]): void {
    const noLongerAvailable = this.selectedSeats().filter((seat) =>
      occupiedSeats.includes(seat.code),
    );

    if (noLongerAvailable.length) {
      this.selectedSeats.update((seats) =>
        seats.filter((seat) => !occupiedSeats.includes(seat.code)),
      );

      this._checkoutSummary.setSeats(this.selectedSeats());

      this._messageService.add({
        severity: 'error',
        detail: 'Algunas butacas seleccionadas ya no están disponibles.',
      });
    }

    this._occupiedSeats = occupiedSeats;

    this._render();
  }

  private _render(): void {
    const selectedCodes = this.selectedSeats().map((s) => s.code);

    this.rows.set(buildSeatRows(this._occupiedSeats, selectedCodes));
  }
}
