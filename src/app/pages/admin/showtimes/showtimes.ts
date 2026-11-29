import { Component, DestroyRef, inject, signal } from '@angular/core';
import { debounceTime, retry } from 'rxjs';
import { Showtime } from '@app/services';
import { CreateShowtime } from './create-showtime/create-showtime';
import { ShowtimeTimeline } from './showtime-timeline/showtime-timeline';

@Component({
  imports: [CreateShowtime, ShowtimeTimeline],
  selector: 'app-showtimes',
  styleUrl: './showtimes.scss',
  templateUrl: './showtimes.html',
})
export class Showtimes {
  private _showtimeService = inject(Showtime);
  private readonly _destroyRef = inject(DestroyRef);

  showtimes = signal<any[]>([]);
  loading = signal(true);
  skeletonRows = [1, 2, 3, 4, 5, 6];

  ngOnInit() {
    const subscription = this._showtimeService
      .watchChanges()
      .pipe(retry({ count: 5, delay: 1000 }), debounceTime(200))
      .subscribe({
        next: () => void this._loadShowtimes(),
        error: () => {},
      });

    this._destroyRef.onDestroy(() => subscription.unsubscribe());

    void this._loadInitialShowtimes();
  }

  private async _loadInitialShowtimes() {
    try {
      this.showtimes.set(await this._showtimeService.getList());
    } finally {
      this.loading.set(false);
    }
  }

  private async _loadShowtimes() {
    try {
      this.showtimes.set(await this._showtimeService.getList());
    } catch {
      return;
    }
  }
}
