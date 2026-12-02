import { Component, DestroyRef, inject, signal } from '@angular/core';
import { debounceTime, retry } from 'rxjs';
import { WaitlistCountDTO } from '@app/dto/response';
import { Showtime, Waitlist } from '@app/services';
import { MessageService } from '@openng/optimus-ui/api';
import { ToastModule } from '@openng/optimus-ui/toast';
import { CreateShowtime } from './create-showtime/create-showtime';
import { ShowtimeTimeline } from './showtime-timeline/showtime-timeline';

@Component({
  imports: [CreateShowtime, ShowtimeTimeline, ToastModule],
  providers: [MessageService],
  selector: 'app-showtimes',
  styleUrl: './showtimes.scss',
  templateUrl: './showtimes.html',
})
export class Showtimes {
  private _showtimeService = inject(Showtime);
  private _waitlistService = inject(Waitlist);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _messageService = inject(MessageService);

  showtimes = signal<any[]>([]);
  waitlistCounts = signal<WaitlistCountDTO[]>([]);
  loading = signal(true);
  cancellingId = signal<string | null>(null);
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
      await this._loadWaitlistCounts();
    } finally {
      this.loading.set(false);
    }
  }

  private async _loadShowtimes() {
    try {
      this.showtimes.set(await this._showtimeService.getList());
      await this._loadWaitlistCounts();
    } catch {
      return;
    }
  }

  private async _loadWaitlistCounts() {
    try {
      this.waitlistCounts.set(await this._waitlistService.counts());
    } catch {
      this.waitlistCounts.set([]);
    }
  }

  async cancelShowtime(event: { showtime: any; reason: string | null }): Promise<void> {
    const id = event.showtime?.id;

    if (!id || this.cancellingId()) return;

    this.cancellingId.set(id);

    try {
      const result = await this._showtimeService.cancel(id, event.reason);

      await this._loadShowtimes();

      const credited = Number(result?.orders_credited ?? 0);

      this._messageService.add({
        severity: 'success',
        summary: 'Función cancelada',
        detail: credited
          ? `Se acreditaron ${credited} compras.`
          : 'La función se canceló correctamente. No había compras para acreditar.',
      });
    } catch (error) {
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo cancelar la función',
        detail: error instanceof Error ? error.message : 'Intentá de nuevo.',
      });
    } finally {
      this.cancellingId.set(null);
    }
  }
}
