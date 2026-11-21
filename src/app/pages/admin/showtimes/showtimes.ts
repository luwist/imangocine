import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { debounceTime } from 'rxjs';
import { Showtime } from '@app/services';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { CreateShowtime } from './create-showtime/create-showtime';

@Component({
  imports: [CommonModule, ButtonModule, TableModule, SkeletonModule, CreateShowtime],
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

  async ngOnInit() {
    try {
      this.showtimes.set(await this._showtimeService.getList());
    } finally {
      this.loading.set(false);
    }

    const subscription = this._showtimeService
      .watchChanges()
      .pipe(debounceTime(200))
      .subscribe({
        next: () => void this._loadShowtimes(),
        error: () => {},
      });

    this._destroyRef.onDestroy(() => subscription.unsubscribe());
  }

  private async _loadShowtimes() {
    this.showtimes.set(await this._showtimeService.getList());
  }
}
