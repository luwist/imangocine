import { inject, Service } from '@angular/core';
import { CouponDTO, CouponRequestDTO } from '@app/dto';
import { Supabase } from '@app/services';

@Service()
export class CouponRepository {
  private readonly _tableName = 'coupons';
  private readonly _redemptionsTable = 'coupon_redemptions';
  private readonly _db = inject(Supabase);

  async getList(): Promise<CouponDTO[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return data ?? [];
  }

  async add(coupon: CouponRequestDTO): Promise<CouponDTO> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(coupon)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  async update(id: string, coupon: Partial<CouponRequestDTO>): Promise<CouponDTO> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .update(coupon)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return data;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this._db.client.from(this._tableName).delete().eq('id', id);

    if (error) throw new Error(error.message);
  }

  async getRedeemedCouponIds(userId: string): Promise<string[]> {
    const { data, error } = await this._db.client
      .from(this._redemptionsTable)
      .select('coupon_id')
      .eq('user_id', userId);

    if (error) throw new Error(error.message);

    return (data ?? []).map((entry) => entry.coupon_id);
  }

  async hasOrders(userId: string): Promise<boolean> {
    const { data, error } = await this._db.client
      .from('orders')
      .select('id')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);

    return Boolean(data);
  }

  async redeem(couponId: string, userId: string, orderId: string): Promise<void> {
    const { error } = await this._db.client.from(this._redemptionsTable).insert({
      coupon_id: couponId,
      user_id: userId,
      order_id: orderId,
    });

    if (error) throw new Error(error.message);
  }
}
