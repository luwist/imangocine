import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';
import { ActivityLog } from '../activity-log';

export type OrderValidationMode = 'tickets' | 'candy';

const CANCELLATION_WINDOW_MS = 2 * 60 * 60 * 1000;

export interface OrderValidationResult {
  status: 'validated' | 'already' | 'not_found' | 'cancelled';
  order: any | null;
}

export interface OrderCancellationResult {
  order: any | null;
  credit: number;
}

@Service()
export class Order {
  private _tableName = 'orders';
  private _db = inject(Supabase);
  private _activityLog = inject(ActivityLog);

  async add(table: any): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(table)
      .select()
      .single();

    console.log('ERROR ORDER ADDDDD');
    console.log(error);
    console.log('ERROR ORDER ADDDDD');
    if (error) throw new Error(`Failed to create order: ${error.message}`);

    return data;
  }

  async getById(id: string) {
    const { data } = await this._db.client
      .from(this._tableName)
      .select(
        `
        *,
        showtimes(
          *, 
          rooms(*), 
          movies(*)
        ),
        tickets(*),
        order_items(
          id,
          quantity,
          unit_price,
          products(name),
          combos(name)
        )
      `,
      )
      .eq('id', id)
      .single();

    return data ?? null;
  }

  async getListByUserId(userId: string): Promise<any[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select(
        `
        *,
        showtimes(
          *, 
          rooms(*), 
          movies(*)
        ),
        tickets(*)
      `,
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to load orders: ${error.message}`);

    return data ?? [];
  }

  async getByCode(code: string): Promise<any | null> {
    const normalizedCode = code?.trim();

    console.log(normalizedCode);

    if (!normalizedCode) return null;

    const { data, error } = await this._db.client
      .from(this._tableName)
      .select(
        `
        *,
        showtimes(
          starts_at,
          movies(title, slug, poster),
          rooms(name)
        ),
        tickets(id, seat_code, seat_type, status),
        order_items(
          id,
          quantity,
          unit_price,
          products(name),
          combos(name)
        )
      `,
      )
      .eq('code', normalizedCode)
      .maybeSingle();

    console.log(data);

    if (error) throw new Error(`Failed to find order: ${error.message}`);

    return data;
  }

  async validateByCode(
    code: string,
    mode: OrderValidationMode,
    userId: string,
  ): Promise<OrderValidationResult> {
    const order = await this.getByCode(code);

    console.log('ORDER VALIDATE BY CODE');
    console.log(order);
    console.log(code);

    if (!order) return { status: 'not_found', order: null };
    if (order.status === 'cancelled') return { status: 'cancelled', order };

    const timestampField = mode === 'tickets' ? 'tickets_validated_at' : 'candy_delivered_at';
    const userField = mode === 'tickets' ? 'tickets_validated_by' : 'candy_delivered_by';

    const { data, error } = await this._db.client
      .from(this._tableName)
      .update({ [timestampField]: new Date().toISOString(), [userField]: userId })
      .eq('id', order.id)
      .is(timestampField, null)
      .select()
      .maybeSingle();

    if (error) throw new Error(`Failed to validate order: ${error.message}`);

    if (data) {
      await this._activityLog.register(
        'qr_validated',
        `Validó el QR de la orden ${order.code} (${mode === 'tickets' ? 'entradas' : 'candy'}).`,
        { orderId: order.id, orderCode: order.code, mode },
        userId,
      );

      return { status: 'validated', order: { ...order, ...data } };
    }

    const current = await this.getByCode(code);

    if (!current?.[timestampField]) {
      throw new Error('No se pudo registrar la validación. Verificá permisos del empleado.');
    }

    return { status: 'already', order: current };
  }

  cancellationBlocker(order: any): string | null {
    if (!order) return 'No se encontró la compra.';
    if (order.status === 'cancelled') return 'La compra ya fue cancelada.';
    if (order.status !== 'paid') return 'Esta compra no se puede cancelar.';
    if (order.tickets_validated_at || order.candy_delivered_at) {
      return 'La compra ya fue utilizada y no se puede cancelar.';
    }

    const startsAt = new Date(order.showtimes?.starts_at).getTime();

    if (!Number.isFinite(startsAt)) return 'No se pudo verificar el horario de la función.';
    if (startsAt - Date.now() < CANCELLATION_WINDOW_MS) {
      return 'Solo se pueden cancelar compras hasta 2 horas antes de la función.';
    }

    return null;
  }

  canCancel(order: any): boolean {
    return this.cancellationBlocker(order) === null;
  }

  async cancel(id: string): Promise<OrderCancellationResult> {
    console.log('CANCELANDO LA ORDEN');
    console.log(id);
    const { data, error } = await this._db.client.rpc('cancel_order_with_credit', {
      p_order_id: id,
    });

    console.log(data);
    console.log(error);
    if (error) throw new Error(error.message || 'No se pudo cancelar la compra.');

    return { order: await this.getById(id), credit: Number(data ?? 0) };
  }

  async relocate(orderId: string, showtimeId: string): Promise<any> {
    const { data, error } = await this._db.client.rpc('relocate_with_credit', {
      p_order_id: orderId,
      p_showtime_id: showtimeId,
    });

    if (error) throw new Error(error.message || 'No se pudo reubicar la compra.');

    return data;
  }
}
