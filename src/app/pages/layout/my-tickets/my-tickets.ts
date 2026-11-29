import { CommonModule, formatCurrency } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService, Order, Supabase } from '@app/services';
import QRCode from 'qrcode';

@Component({
  imports: [CommonModule, RouterLink],
  selector: 'app-my-tickets',
  styleUrl: './my-tickets.scss',
  templateUrl: './my-tickets.html',
})
export class MyTickets {
  private readonly _authService = inject(AuthService);
  private readonly _orderService = inject(Order);
  private readonly _supabaseService = inject(Supabase);
  private readonly _destroyRef = inject(DestroyRef);

  orders = signal<any[]>([]);
  qrs = signal<Record<string, string>>({});
  loading = signal(true);
  error = signal(false);
  currentUserId = signal<string | null>(null);
  cancellingId = signal<string | null>(null);
  cancelError = signal<string | null>(null);
  cancelSuccess = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this._loadOrders();

    const { data } = this._supabaseService.authChanges((event, session) => {
      if (event === 'SIGNED_OUT' || !session || session.user.is_anonymous) {
        this.orders.set([]);
        this.qrs.set({});
        this.currentUserId.set(null);
        this.loading.set(false);

        return;
      }

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        void this._loadOrders();
      }
    });

    this._destroyRef.onDestroy(() => {
      data.subscription.unsubscribe();
    });
  }

  seatCodes(order: any): string {
    return (order?.tickets ?? []).map((ticket: any) => ticket.seat_code).join(', ');
  }

  statusLabel(status?: string): string {
    switch (status) {
      case 'paid':
        return 'Pagada';
      case 'cancelled':
        return 'Cancelada';
      case 'pending':
        return 'Pendiente';
      default:
        return status ?? '-';
    }
  }

  canCancel(order: any): boolean {
    return this._orderService.canCancel(order);
  }

  creditAmount(order: any): number {
    return Math.round((Number(order?.total ?? 0) + Number(order?.credit_used ?? 0)) * 100) / 100;
  }

  async cancel(order: any): Promise<void> {
    this.cancelError.set(null);
    this.cancelSuccess.set(null);

    if (!this.currentUserId()) {
      this.cancelError.set('Iniciá sesión para cancelar una compra.');

      return;
    }

    const blocker = this._orderService.cancellationBlocker(order);

    if (blocker) {
      this.cancelError.set(blocker);

      return;
    }

    this.cancellingId.set(order.id);

    try {
      console.log('CANCELAR EL BOLETO');
      const result = await this._orderService.cancel(order.id);

      await this._loadOrders();

      this.cancelSuccess.set(
        `Compra cancelada. Acreditamos ${this._formatCurrency(result.credit)} a tu cuenta.`,
      );
    } catch (error) {
      this.cancelError.set(
        error instanceof Error ? error.message : 'No se pudo cancelar la compra.',
      );
    } finally {
      this.cancellingId.set(null);
    }
  }

  private _formatCurrency(value: number): string {
    return formatCurrency(value, 'es-AR', '$', 'ARS');
  }

  private async _loadOrders(): Promise<void> {
    this.loading.set(true);
    this.error.set(false);

    try {
      const user = await this._authService.getCurrentProfile();

      this.currentUserId.set(user?.id ?? null);

      if (!user?.id) {
        this.orders.set([]);
        this.qrs.set({});

        return;
      }

      const orders = await this._orderService.getListByUserId(user.id);

      this.orders.set(orders);
      this.qrs.set(await this._buildQrs(orders));
    } catch {
      this.orders.set([]);
      this.qrs.set({});
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  private async _buildQrs(orders: any[]): Promise<Record<string, string>> {
    const entries = await Promise.all(
      orders.map(async (order) => {
        if (!order.code) return [order.id, ''] as const;

        try {
          const qr = await QRCode.toDataURL(String(order.code), {
            width: 256,
            margin: 1,
            errorCorrectionLevel: 'M',
          });

          return [order.id, qr] as const;
        } catch {
          return [order.id, ''] as const;
        }
      }),
    );

    return Object.fromEntries(entries);
  }
}
