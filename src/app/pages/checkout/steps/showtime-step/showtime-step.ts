import { CommonModule, DatePipe, NgClass } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { WaitlistEntryDTO } from '@app/dto';
import { ShowtimeRepository } from '@app/repositories';
import { CheckoutSummary, Showtime, Waitlist } from '@app/services';
import { ToastModule } from '@openng/optimus-ui/toast';
import { MessageService } from '@openng/optimus-ui/api';

@Component({
  imports: [CommonModule, NgClass, DatePipe, ToastModule],
  providers: [MessageService],
  selector: 'app-showtime-step',
  styleUrl: './showtime-step.scss',
  templateUrl: './showtime-step.html',
})
export class ShowtimeStep implements OnInit {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _showtimeService = inject(Showtime);
  private readonly _showtimeRepository = inject(ShowtimeRepository);
  private readonly _checkoutSummaryService = inject(CheckoutSummary);
  private readonly _waitlistService = inject(Waitlist);
  private readonly _messageService = inject(MessageService);

  protected readonly showtimes = signal<any[]>([]);
  protected readonly soldOutIds = signal<Set<string>>(new Set());
  protected readonly waitlistEntries = signal<WaitlistEntryDTO[]>([]);
  protected readonly waitlistMessage = signal<string | null>(null);
  protected readonly joiningId = signal<string | null>(null);

  readonly selectedTime = signal(-1);
  readonly selectedDay = signal(-1);

  protected readonly availableDays = computed(() =>
    this._showtimeService.getAvailableDays(this.showtimes()),
  );

  async ngOnInit(): Promise<void> {
    const movieId = this._route.snapshot.queryParamMap.get('movie');

    if (!movieId) return;

    const [showtimes, soldOutIds, waitlistEntries] = await Promise.all([
      this._showtimeRepository.getByMovieId(movieId),
      this._waitlistService.soldOutIds(movieId).catch(() => new Set<string>()),
      this._waitlistService.mine().catch(() => [] as WaitlistEntryDTO[]),
    ]);

    this.showtimes.set(showtimes);
    this.soldOutIds.set(soldOutIds);
    this.waitlistEntries.set(waitlistEntries);
  }

  protected isSoldOut(showtimeId: string): boolean {
    return this.soldOutIds().has(showtimeId);
  }

  protected waitlistEntryFor(showtimeId: string): WaitlistEntryDTO | null {
    return this.waitlistEntries().find((entry) => entry.showtime_id === showtimeId) ?? null;
  }

  protected isWaitlistExpired(entry: WaitlistEntryDTO): boolean {
    const startsAt = Date.parse(entry.starts_at);
    if (!Number.isNaN(startsAt) && startsAt < Date.now()) return true;

    if (entry.status !== 'notified' || !entry.expires_at) return false;

    const expiresAt = Date.parse(entry.expires_at);
    return !Number.isNaN(expiresAt) && expiresAt < Date.now();
  }

  protected canBuyWaitlist(entry: WaitlistEntryDTO | null): boolean {
    return !!entry && entry.status === 'notified' && !this.isWaitlistExpired(entry);
  }

  onSelectedTime(showtime: any, index: number): void {
    if (this.isSoldOut(showtime.id)) {
      const message = 'Esta función está agotada. Sumate a la lista de espera para recibir un turno.';
      this.waitlistMessage.set(message);
      this._messageService.add({
        severity: 'warn',
        summary: 'Función agotada',
        detail: message,
        life: 4000,
      });
      return;
    }

    this.waitlistMessage.set(null);
    this.selectedTime.set(index);
    this._checkoutSummaryService.setShowtime(showtime);
  }

  async onToggleWaitlist(showtime: any): Promise<void> {
    if (this.joiningId()) return;

    this.waitlistMessage.set(null);
    const entry = this.waitlistEntryFor(showtime.id);

    if (entry && this.canBuyWaitlist(entry)) {
      await this._router.navigate(['/checkout', 'seats'], {
        queryParams: { movie: entry.movie_id, showtime: entry.showtime_id },
      });
      return;
    }

    this.joiningId.set(showtime.id);

    try {
      if (entry) {
        await this._waitlistService.leave(showtime.id);
        this.waitlistEntries.update((entries) =>
          entries.filter((item) => item.showtime_id !== showtime.id),
        );
        this.waitlistMessage.set('Saliste de la lista de espera.');
        this._messageService.add({
          severity: 'info',
          summary: 'Lista de espera',
          detail: 'Saliste de la lista de espera.',
          life: 3500,
        });
      } else {
        await this._waitlistService.join(showtime.id);
        this.waitlistEntries.set(await this._waitlistService.mine());
        const message = 'Te anotaste en la lista de espera. Te avisaremos cuando se libere una butaca.';
        this.waitlistMessage.set(message);
        this._messageService.add({
          severity: 'success',
          summary: 'Lista de espera',
          detail: message,
          life: 4500,
        });
      }
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : 'No se pudo actualizar la lista de espera.';
      this.waitlistMessage.set(detail);
      this._messageService.add({
        severity: 'error',
        summary: 'No se pudo actualizar la lista de espera',
        detail,
        life: 5000,
      });
    } finally {
      this.joiningId.set(null);
    }
  }

  onSelectedDate(indexDate: any) {
    this.selectedDay.set(indexDate);
  }
}
