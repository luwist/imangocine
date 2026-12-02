import { Component, computed, input, output, signal } from '@angular/core';
import { WaitlistCountDTO } from '@app/dto/response';
import { MinuteToHoursPipe } from '@app/pipes';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TextareaModule } from '@openng/optimus-ui/textarea';

interface TimelineDay {
  key: string;
  label: string;
  relativeLabel: string | null;
  showtimes: any[];
}

export interface CancelShowtimeEvent {
  showtime: any;
  reason: string | null;
}

const TIME_ZONE = 'America/Argentina/Buenos_Aires';
const MS_PER_DAY = 86_400_000;

@Component({
  imports: [MinuteToHoursPipe, SkeletonModule, Dialog, ButtonModule, TextareaModule],
  selector: 'app-showtime-timeline',
  styleUrl: './showtime-timeline.scss',
  templateUrl: './showtime-timeline.html',
})
export class ShowtimeTimeline {
  readonly showtimes = input.required<any[]>();
  readonly waitlistCounts = input<WaitlistCountDTO[]>([]);
  readonly loading = input(false);
  readonly cancellingId = input<string | null>(null);
  readonly cancel = output<CancelShowtimeEvent>();
  readonly skeletonRows = [1, 2, 3, 4, 5];

  readonly cancelDialogVisible = signal(false);
  readonly cancelTarget = signal<any | null>(null);
  readonly cancelReason = signal('');

  readonly days = computed<TimelineDay[]>(() => {
    const todayKey = this._dateKey(new Date());
    const tomorrowKey = this._dateKey(new Date(Date.now() + MS_PER_DAY));
    const grouped = new Map<string, any[]>();

    const ordered = [...this.showtimes()].sort(
      (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    );

    for (const showtime of ordered) {
      if (!showtime?.starts_at) continue;

      const key = this._dateKey(new Date(showtime.starts_at));
      const entries = grouped.get(key) ?? [];

      entries.push(showtime);
      grouped.set(key, entries);
    }

    return Array.from(grouped, ([key, entries]) => {
      const label = new Intl.DateTimeFormat('es-AR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: TIME_ZONE,
      }).format(new Date(entries[0].starts_at));

      return {
        key,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        relativeLabel: key === todayKey ? 'Hoy' : key === tomorrowKey ? 'Mañana' : null,
        showtimes: entries,
      };
    }).reverse();
  });

  timeOf(value: string): string {
    return new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: TIME_ZONE,
    }).format(new Date(value));
  }

  languageLabel(value?: string): string {
    switch (value) {
      case 'original':
        return 'Original';
      case 'subtitled':
        return 'Subtitulado';
      case 'dubbed':
        return 'Doblado';
      default:
        return '—';
    }
  }

  formatOf(showtime: any): string {
    return showtime?.format ?? showtime?.room?.format ?? '—';
  }

  waitlistSize(showtimeId: string): number {
    return this.waitlistCounts().find((item) => item.showtime_id === showtimeId)?.queue_size ?? 0;
  }

  hasStarted(showtime: any): boolean {
    return new Date(showtime?.starts_at).getTime() <= Date.now();
  }

  hasEnded(showtime: any): boolean {
    const end = showtime?.ends_at ?? showtime?.starts_at;

    return new Date(end).getTime() <= Date.now();
  }

  canCancel(showtime: any): boolean {
    return Boolean(showtime?.is_active && !showtime?.cancelled_at && !this.hasStarted(showtime));
  }

  requestCancel(showtime: any): void {
    if (!this.canCancel(showtime) || this.cancellingId()) return;

    this.cancelTarget.set(showtime);
    this.cancelReason.set('');
    this.cancelDialogVisible.set(true);
  }

  confirmCancel(): void {
    const showtime = this.cancelTarget();

    if (!showtime || !this.canCancel(showtime) || this.cancellingId()) return;

    this.cancel.emit({ showtime, reason: this.cancelReason().trim() || null });

    this.closeCancelDialog();
  }

  closeCancelDialog(): void {
    this.cancelDialogVisible.set(false);
    this.cancelTarget.set(null);
    this.cancelReason.set('');
  }

  private _dateKey(value: Date): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: TIME_ZONE,
    }).formatToParts(value);
    const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';

    return `${part('year')}-${part('month')}-${part('day')}`;
  }
}
