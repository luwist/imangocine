import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';

export type OrderValidationMode = 'tickets' | 'candy';

export interface OrderValidationResult {
  status: 'validated' | 'already' | 'not_found' | 'cancelled';
  order: any | null;
}

@Service()
export class Order {
  private _tableName = 'orders';
  private _db = inject(Supabase);

  async add(table: any): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(table)
      .select()
      .single();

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
        tickets(*)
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

    console.log('VALIDATE BY CODE');
    console.log(data);
    console.log(error);

    if (error) throw new Error(`Failed to validate order: ${error.message}`);

    return { status: data ? 'validated' : 'already', order: { ...order, ...data } };
  }
}
