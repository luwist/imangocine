import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TableModule } from '@openng/optimus-ui/table';
import { DashboardReport, Report } from '@app/services';

type RangeKey = 'last30' | 'last90' | 'custom';

@Component({
  imports: [CommonModule, TableModule],
  selector: 'app-reports',
  styleUrl: '../dashboard/dashboard.scss',
  templateUrl: './reports.html',
})
export class Reports implements OnInit {
  private readonly _report = inject(Report);

  readonly range = signal<RangeKey>('last30');
  readonly fromDate = signal(this._toInputDate(this._daysAgo(29)));
  readonly toDate = signal(this._toInputDate(new Date()));
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly report = signal<DashboardReport | null>(null);

  readonly summary = computed(() => this.report()?.summary ?? null);
  readonly rows = computed<unknown[]>(() => this.report()?.billing ?? []);
  readonly rangeLabel = computed(() => {
    const format = new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    return `${format.format(new Date(`${this.fromDate()}T00:00:00`))} – ${format.format(
      new Date(`${this.toDate()}T00:00:00`),
    )}`;
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      this.report.set(
        await this._report.getDashboard(
          new Date(`${this.fromDate()}T00:00:00`),
          new Date(`${this.toDate()}T23:59:59`),
        ),
      );
    } catch {
      this.error.set('No se pudo cargar el reporte. Intentá de nuevo.');
      this.report.set(null);
    } finally {
      this.loading.set(false);
    }
  }

  onRangeChange(event: Event): void {
    const range = (event.target as HTMLSelectElement).value as RangeKey;

    this.range.set(range);

    if (range !== 'custom') {
      const days = range === 'last30' ? 30 : 90;
      this.fromDate.set(this._toInputDate(this._daysAgo(days - 1)));
      this.toDate.set(this._toInputDate(new Date()));
    }

    void this.load();
  }

  onFromChange(event: Event): void {
    this.fromDate.set((event.target as HTMLInputElement).value);
    this.range.set('custom');
  }

  onToChange(event: Event): void {
    this.toDate.set((event.target as HTMLInputElement).value);
    this.range.set('custom');
  }

  private _daysAgo(days: number): Date {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
  }

  private _toInputDate(date: Date): string {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 10);
  }
}
