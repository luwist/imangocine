import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';

export interface BillingRow {
  id: string;
  code: string;
  createdAt: string;
  movie: string;
  room: string;
  tickets: number;
  subtotal: number;
  discount: number;
  total: number;
}

export interface MoviePeriodRow {
  period: string;
  label: string;
  movie: string;
  tickets: number;
}

export interface CandyRow {
  name: string;
  units: number;
  revenue: number;
}

export interface ReportSummary {
  billing: number;
  orders: number;
  tickets: number;
  candyUnits: number;
  averageOrder: number;
}

export interface DashboardReport {
  billing: BillingRow[];
  weeklyMovies: MoviePeriodRow[];
  monthlyMovies: MoviePeriodRow[];
  candy: CandyRow[];
  summary: ReportSummary;
}

interface ReportOrder {
  id: string;
  code: string;
  created_at: string;
  subtotal: number | null;
  discount_amount: number | null;
  total: number | null;
  showtimes: {
    starts_at: string;
    movies: { id: string; title: string } | null;
    rooms: { name: string } | null;
  } | null;
  tickets: Array<{ id: string; price: number | null }> | null;
  order_items: Array<{
    id: string;
    quantity: number | null;
    unit_price: number | null;
    products: { id: string; name: string } | null;
    combos: { id: string; name: string } | null;
  }> | null;
}

const TOP_MOVIES = 5;
const TOP_CANDY = 6;

@Service()
export class Report {
  private _tableName = 'orders';
  private _db = inject(Supabase);

  async getDashboard(from: Date, to: Date = new Date()): Promise<DashboardReport> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select(
        `
        id,
        code,
        created_at,
        subtotal,
        discount_amount,
        total,
        showtimes(starts_at, movies(id, title), rooms(name)),
        tickets(id, price),
        order_items(id, quantity, unit_price, products(id, name), combos(id, name))
      `,
      )
      .gte('created_at', from.toISOString())
      .lte('created_at', to.toISOString())
      .eq('status', 'paid')
      .order('created_at', { ascending: true });

    if (error) throw new Error(`Failed to load report: ${error.message}`);

    const orders = (data ?? []) as unknown as ReportOrder[];

    return this._buildReport(orders);
  }

  private _buildReport(orders: ReportOrder[]): DashboardReport {
    const billing: BillingRow[] = orders.map((order) => ({
      id: order.id,
      code: order.code,
      createdAt: order.created_at,
      movie: order.showtimes?.movies?.title ?? 'Sin película',
      room: order.showtimes?.rooms?.name ?? '—',
      tickets: order.tickets?.length ?? 0,
      subtotal: Number(order.subtotal ?? 0),
      discount: Number(order.discount_amount ?? 0),
      total: Number(order.total ?? 0),
    }));

    const weeklyCounts = new Map<string, Map<string, number>>();
    const monthlyCounts = new Map<string, Map<string, number>>();
    const movieTotals = new Map<string, number>();
    const candyTotals = new Map<string, { units: number; revenue: number }>();

    let ticketsSold = 0;
    let candyUnits = 0;

    for (const order of orders) {
      const movie = order.showtimes?.movies?.title ?? 'Sin película';
      const date = new Date(order.showtimes?.starts_at ?? order.created_at);
      const week = this._weekKey(date);
      const month = this._monthKey(date);

      for (const ticket of order.tickets ?? []) {
        ticketsSold += 1;
        this._increment(weeklyCounts, week, movie);
        this._increment(monthlyCounts, month, movie);
        movieTotals.set(movie, (movieTotals.get(movie) ?? 0) + 1);
      }

      for (const item of order.order_items ?? []) {
        const name = item.products?.name ?? item.combos?.name;
        if (!name) continue;

        const quantity = Number(item.quantity ?? 0);
        const revenue = quantity * Number(item.unit_price ?? 0);
        const current = candyTotals.get(name) ?? { units: 0, revenue: 0 };

        candyTotals.set(name, {
          units: current.units + quantity,
          revenue: current.revenue + revenue,
        });
        candyUnits += quantity;
      }
    }

    const billingTotal = billing.reduce((sum, row) => sum + row.total, 0);

    return {
      billing,
      weeklyMovies: this._buildMoviePeriods(weeklyCounts, movieTotals, (key) => {
        const date = new Date(`${key}T00:00:00`);
        return `Semana del ${new Intl.DateTimeFormat('es-AR', {
          day: '2-digit',
          month: '2-digit',
        }).format(date)}`;
      }),
      monthlyMovies: this._buildMoviePeriods(monthlyCounts, movieTotals, (key) => {
        const [year, month] = key.split('-').map(Number);
        const label = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(
          new Date(year, month - 1, 1),
        );

        return label.charAt(0).toUpperCase() + label.slice(1);
      }),
      candy: Array.from(candyTotals.entries())
        .map(([name, totals]) => ({ name, ...totals }))
        .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
        .slice(0, TOP_CANDY),
      summary: {
        billing: billingTotal,
        orders: orders.length,
        tickets: ticketsSold,
        candyUnits,
        averageOrder: orders.length ? billingTotal / orders.length : 0,
      },
    };
  }

  private _buildMoviePeriods(
    counts: Map<string, Map<string, number>>,
    totals: Map<string, number>,
    label: (key: string) => string,
  ): MoviePeriodRow[] {
    const topMovies = Array.from(totals.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, TOP_MOVIES)
      .map(([movie]) => movie);

    const rows: MoviePeriodRow[] = [];

    for (const [period, movies] of Array.from(counts.entries()).sort((a, b) =>
      a[0].localeCompare(b[0]),
    )) {
      for (const movie of topMovies) {
        rows.push({
          period,
          label: label(period),
          movie,
          tickets: movies.get(movie) ?? 0,
        });
      }
    }

    return rows;
  }

  private _increment(map: Map<string, Map<string, number>>, key: string, movie: string): void {
    const movies = map.get(key) ?? new Map<string, number>();
    movies.set(movie, (movies.get(movie) ?? 0) + 1);
    map.set(key, movies);
  }

  private _weekKey(value: Date): string {
    const monday = new Date(value);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

    return `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(
      monday.getDate(),
    ).padStart(2, '0')}`;
  }

  private _monthKey(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;
  }
}
