import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MessageService } from '@openng/optimus-ui/api';
import { SkeletonModule } from '@openng/optimus-ui/skeleton';
import { TableModule } from '@openng/optimus-ui/table';
import { ToastModule } from '@openng/optimus-ui/toast';
import type { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { DashboardReport, MoviePeriodRow, Report, ReportExport } from '@app/services';

type PeriodKey = 'month' | 'last30' | 'last90' | 'year' | 'custom';

const MOVIE_COLORS = ['#1D51FE', '#00B8D9', '#8B5CF6', '#FF9F43', '#FF5C8A'];
const GRID_COLOR = 'rgba(255, 255, 255, 0.06)';
const TICK_COLOR = '#9B9BA1';

@Component({
  imports: [CommonModule, BaseChartDirective, TableModule, SkeletonModule, ToastModule],
  providers: [MessageService],
  selector: 'app-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly _report = inject(Report);
  private readonly _reportExport = inject(ReportExport);
  private readonly _messageService = inject(MessageService);

  readonly period = signal<PeriodKey>('month');
  readonly fromDate = signal(this._toInputDate(this._startOfMonth()));
  readonly toDate = signal(this._toInputDate(new Date()));
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly report = signal<DashboardReport | null>(null);
  readonly skeletonRows = [1, 2, 3, 4, 5, 6];

  readonly summary = computed(() => this.report()?.summary ?? null);
  readonly billingRows = computed<unknown[]>(() =>
    this.loading() ? this.skeletonRows : (this.report()?.billing ?? []),
  );
  readonly topCandy = computed(() => this.report()?.candy[0] ?? null);
  readonly hasMovieData = computed(() => (this.report()?.weeklyMovies.length ?? 0) > 0);

  readonly periodLabel = computed(() => {
    const labels: Record<PeriodKey, string> = {
      month: 'Este mes',
      last30: 'Últimos 30 días',
      last90: 'Últimos 90 días',
      year: 'Este año',
      custom: 'Personalizado',
    };
    const format = new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const { from, to } = this._range();

    return `${labels[this.period()]} · ${format.format(from)} – ${format.format(to)}`;
  });

  readonly weeklyChartData = computed<ChartData<'bar'>>(() =>
    this._buildMovieChartData(this.report()?.weeklyMovies ?? []),
  );
  readonly monthlyChartData = computed<ChartData<'bar'>>(() =>
    this._buildMovieChartData(this.report()?.monthlyMovies ?? []),
  );
  readonly candyChartData = computed<ChartData<'bar'>>(() => {
    const candy = this.report()?.candy ?? [];

    return {
      labels: candy.map((row) => row.name),
      datasets: [
        {
          label: 'Unidades vendidas',
          data: candy.map((row) => row.units),
          backgroundColor: candy.map((_, index) =>
            index === 0 ? '#1D51FE' : 'rgba(61, 61, 66, 0.85)',
          ),
          borderRadius: 4,
          maxBarThickness: 22,
        },
      ],
    };
  });

  readonly weeklyChartOptions: ChartOptions<'bar'> = this._movieOptions(true);
  readonly monthlyChartOptions: ChartOptions<'bar'> = this._movieOptions(true);
  readonly candyChartOptions: ChartOptions<'bar'> = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => ` ${context.parsed.x} unidades vendidas`,
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { color: TICK_COLOR, precision: 0 },
        grid: { color: GRID_COLOR },
      },
      y: {
        ticks: { color: '#D4D4D8' },
        grid: { display: false },
      },
    },
  };

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const { from, to } = this._range();
      this.report.set(await this._report.getDashboard(from, to));
    } catch {
      this.error.set('No se pudo cargar el reporte. Intentá de nuevo.');
      this.report.set(null);
      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo cargar el reporte. Intentá de nuevo.',
      });
    } finally {
      this.loading.set(false);
    }
  }

  onPeriodChange(event: Event): void {
    const period = (event.target as HTMLSelectElement).value as PeriodKey;

    this.period.set(period);

    if (period !== 'custom') {
      const { from, to } = this._presetRange(period);
      this.fromDate.set(from);
      this.toDate.set(to);
    }

    void this.load();
  }

  onFromChange(event: Event): void {
    this.fromDate.set((event.target as HTMLInputElement).value);
    this.period.set('custom');
  }

  onToChange(event: Event): void {
    this.toDate.set((event.target as HTMLInputElement).value);
    this.period.set('custom');
  }

  applyFilters(): void {
    void this.load();
  }

  async exportPdf(): Promise<void> {
    const report = this.report();
    if (!report) return;

    try {
      await this._reportExport.toPdf(report, this._exportContext());
      this._messageService.add({
        severity: 'success',
        summary: 'PDF generado',
        detail: 'El reporte de facturación se descargó correctamente.',
      });
    } catch {
      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo generar el PDF. Intentá de nuevo.',
      });
    }
  }

  async exportExcel(): Promise<void> {
    const report = this.report();
    if (!report) return;

    try {
      await this._reportExport.toExcel(report, this._exportContext());
      this._messageService.add({
        severity: 'success',
        summary: 'Excel generado',
        detail: 'El reporte de facturación se descargó correctamente.',
      });
    } catch {
      this._messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se pudo generar el Excel. Intentá de nuevo.',
      });
    }
  }

  private _exportContext() {
    const { from, to } = this._range();

    return { periodLabel: this.periodLabel(), from, to };
  }

  private _range(): { from: Date; to: Date } {
    return {
      from: new Date(`${this.fromDate()}T00:00:00`),
      to: new Date(`${this.toDate()}T23:59:59`),
    };
  }

  private _presetRange(period: Exclude<PeriodKey, 'custom'>): { from: string; to: string } {
    const today = new Date();
    const from = new Date(today);

    switch (period) {
      case 'month':
        from.setDate(1);
        break;
      case 'last30':
        from.setDate(today.getDate() - 29);
        break;
      case 'last90':
        from.setDate(today.getDate() - 89);
        break;
      case 'year':
        from.setMonth(0, 1);
        break;
    }

    from.setHours(0, 0, 0, 0);

    return { from: this._toInputDate(from), to: this._toInputDate(today) };
  }

  private _startOfMonth(): Date {
    const date = new Date();
    date.setDate(1);
    date.setHours(0, 0, 0, 0);

    return date;
  }

  private _toInputDate(date: Date): string {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

    return local.toISOString().slice(0, 10);
  }

  private _buildMovieChartData(rows: MoviePeriodRow[]): ChartData<'bar'> {
    const periods = new Map<string, string>();
    const movies: string[] = [];
    const counts = new Map<string, Map<string, number>>();

    for (const row of rows) {
      periods.set(row.period, row.label);
      if (!movies.includes(row.movie)) movies.push(row.movie);

      const byMovie = counts.get(row.period) ?? new Map<string, number>();
      byMovie.set(row.movie, row.tickets);
      counts.set(row.period, byMovie);
    }

    return {
      labels: Array.from(periods.values()),
      datasets: movies.map((movie, index) => ({
        label: movie,
        data: Array.from(periods.keys()).map((period) => counts.get(period)?.get(movie) ?? 0),
        backgroundColor: MOVIE_COLORS[index % MOVIE_COLORS.length],
        borderRadius: 4,
        maxBarThickness: 34,
      })),
    };
  }

  private _movieOptions(showLegend: boolean): ChartOptions<'bar'> {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          display: showLegend,
          position: 'bottom',
          labels: { color: '#D4D4D8', usePointStyle: true, boxWidth: 8 },
        },
        tooltip: {
          callbacks: {
            label: (context) => ` ${context.dataset.label}: ${context.parsed.y} entradas`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: TICK_COLOR },
          grid: { display: false },
        },
        y: {
          beginAtZero: true,
          ticks: { color: TICK_COLOR, precision: 0 },
          grid: { color: GRID_COLOR },
        },
      },
    };
  }
}
