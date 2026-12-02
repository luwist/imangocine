import { Component, HostListener, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterOutlet } from '@angular/router';
import { Topbar } from './topbar/topbar';
import { Summary } from './summary/summary';
import { ShowtimeRepository } from '@app/repositories';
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
  private _showtimeRepository = inject(ShowtimeRepository);
  private _route = inject(ActivatedRoute);
  private _router = inject(Router);
  private _holdsReleased = false;

  async ngOnInit() {
    const movieId = this._route.snapshot.queryParamMap.get('movie');
    const showtimeId = this._route.snapshot.queryParamMap.get('showtime');

    if (showtimeId) {
      const showtime = await this._showtimeRepository.getById(showtimeId);

      if (this._isShowtimePast(showtime)) {
        await this._router.navigate(['/movies', showtime.movie_id ?? movieId ?? ''], {
          replaceUrl: true,
        });
        return;
      }

      this._checkoutSummaryService.setShowtime(showtime);

      if (showtime.movie) {
        this._checkoutSummaryService.setMovie(showtime.movie);

        return;
      }
    }

    if (movieId) {
      const movie = await this._movieService.getById(movieId);

      this._checkoutSummaryService.setMovie(movie);
    }
  }

  private _isShowtimePast(showtime: any): boolean {
    const startsAt = Date.parse(showtime?.starts_at);
    return !Number.isNaN(startsAt) && startsAt < Date.now();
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
