import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { WaitlistCountDTO } from '@app/dto';
import { Waitlist } from '@app/services';

@Component({
  imports: [CommonModule, TableModule, SkeletonModule],
  selector: 'app-waitlists',
  styleUrl: './waitlists.scss',
  templateUrl: './waitlists.html',
})
export class Waitlists {
  private readonly _waitlistService = inject(Waitlist);

  readonly entries = signal<WaitlistCountDTO[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly skeletonRows = [1, 2, 3, 4, 5];
  readonly rows = computed<(WaitlistCountDTO | number)[]>(() =>
    this.loading() ? this.skeletonRows : this.entries(),
  );
  readonly totalWaiting = computed(() =>
    this.entries().reduce((total, entry) => total + entry.queue_size, 0),
  );

  async ngOnInit(): Promise<void> {
    await this._load();
  }

  private async _load(): Promise<void> {
    try {
      this.entries.set(await this._waitlistService.counts());
    } catch {
      this.error.set('No se pudieron cargar las listas de espera. Intentá de nuevo.');
    } finally {
      this.loading.set(false);
    }
  }
}
