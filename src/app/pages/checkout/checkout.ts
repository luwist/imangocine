import { Component, HostListener, inject } from '@angular/core';
import { ActivatedRoute, RouterOutlet } from '@angular/router';
import { Topbar } from './topbar/topbar';
import { Summary } from './summary/summary';
import { CheckoutSummary, MovieService, SeatMapService, SessionId } from '@app/services';

@Component({
  imports: [RouterOutlet, Topbar, Summary],
  selector: 'app-checkout',
  styleUrl: './checkout.scss',
  templateUrl: './checkout.html',
})
export class Checkout {
  private _movieService = inject(MovieService);
  private _checkoutSummaryService = inject(CheckoutSummary);
  private _seatMapService = inject(SeatMapService);
  private _sessionIdService = inject(SessionId);
  private _route = inject(ActivatedRoute);
  private _holdsReleased = false;

  async ngOnInit() {
    const movieId = this._route.snapshot.queryParamMap.get('movie')!;

    const movie = await this._movieService.getById(movieId);

    this._checkoutSummaryService.setMovie(movie);
  }

  @HostListener('window:pagehide')
  _onPageHide(): void {
    this._releaseHolds(true);
  }

  ngOnDestroy() {
    this._releaseHolds(false);
    this._checkoutSummaryService.reset();
  }

  private _releaseHolds(keepalive: boolean): void {
    if (this._holdsReleased) return;

    const { showtime, seats, userId } = this._checkoutSummaryService.snapshot;

    if (!showtime?.id || !seats?.length || !userId) return;

    this._holdsReleased = true;

    const seatCodes = seats.map((seat: any) => seat.code);

    if (keepalive) {
      this._seatMapService.releaseSeatsOnUnload(
        showtime.id,
        seatCodes,
        userId,
        this._sessionIdService.accessToken,
      );

      return;
    }

    void this._seatMapService.releaseSeats(showtime.id, seatCodes, userId).catch(() => {});
  }
}
