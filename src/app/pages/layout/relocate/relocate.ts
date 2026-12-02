import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, Credit, Order, Showtime } from '@app/services';

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-relocate',
  styleUrl: './relocate.scss',
  templateUrl: './relocate.html',
})
export class Relocate {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _orderService = inject(Order);
  private readonly _showtimeService = inject(Showtime);
  private readonly _creditService = inject(Credit);
  private readonly _authService = inject(AuthService);

  readonly order = signal<any>(null);
  readonly alternatives = signal<any[]>([]);
  readonly selectedId = signal<string | null>(null);
  readonly balance = signal(0);
  readonly loading = signal(true);
  readonly relocating = signal(false);
  readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const orderId = this._route.snapshot.queryParamMap.get('order_id');
    const preselectedId = this._route.snapshot.queryParamMap.get('showtime_id');

    if (!orderId) {
      this.error.set('No se identificó la compra a reubicar.');
      this.loading.set(false);

      return;
    }

    try {
      const order = await this._orderService.getById(orderId);

      if (!order) throw new Error('No se encontró la compra.');

      this.order.set(order);

      const movieId = order.showtimes?.movies?.id;

      if (movieId) {
        const alternatives = await this._showtimeService.getUpcomingByMovieId(movieId);

        this.alternatives.set(alternatives.filter((showtime) => showtime.id !== order.showtime_id));
      }

      const preselected = this.alternatives().find((showtime) => showtime.id === preselectedId);

      this.selectedId.set(preselected?.id ?? this.alternatives()[0]?.id ?? null);

      const profile = await this._authService.getCurrentProfile();

      if (profile?.id) this.balance.set(await this._creditService.getBalance(profile.id));
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No se pudo cargar la reubicación.');
    } finally {
      this.loading.set(false);
    }
  }

  creditAmount(): number {
    const order = this.order();

    return Math.round((Number(order?.total ?? 0) + Number(order?.credit_used ?? 0)) * 100) / 100;
  }

  timeOf(value: string): string {
    return new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(new Date(value));
  }

  async confirm(): Promise<void> {
    const order = this.order();
    const showtimeId = this.selectedId();

    if (!order?.id || !showtimeId || this.relocating()) return;

    this.relocating.set(true);
    this.error.set(null);

    try {
      const newOrderId = await this._orderService.relocate(order.id, showtimeId);
      await this._router.navigate(['/orders', newOrderId ?? order.id, 'confirmation']);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No se pudo reubicar la compra.');
    } finally {
      this.relocating.set(false);
    }
  }
}
