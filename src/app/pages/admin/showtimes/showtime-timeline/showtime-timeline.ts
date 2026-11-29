import { Component, computed, input } from '@angular/core';
import { MinuteToHoursPipe } from '@app/pipes';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';

interface TimelineDay {
  key: string;
  label: string;
  relativeLabel: string | null;
  showtimes: any[];
}

const TIME_ZONE = 'America/Argentina/Buenos_Aires';
const MS_PER_DAY = 86_400_000;

@Component({
  imports: [MinuteToHoursPipe, SkeletonModule],
  selector: 'app-showtime-timeline',
  styleUrl: './showtime-timeline.scss',
  templateUrl: './showtime-timeline.html',
})
export class ShowtimeTimeline {
  readonly showtimes = input.required<any[]>();
  readonly loading = input(false);
  readonly skeletonRows = [1, 2, 3, 4, 5];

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
