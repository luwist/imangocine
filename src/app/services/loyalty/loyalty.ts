import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';

@Service()
export class Loyalty {
  private readonly _db = inject(Supabase);

  async getBalance(userId: string): Promise<number> {
    const { data, error } = await this._db.client
      .from('loyalty_transactions')
      .select('points')
      .eq('user_id', userId);

    if (error) throw new Error(error.message);

    return (data ?? []).reduce((total, row: any) => total + Number(row.points ?? 0), 0);
  }

  async earnFromOrder(userId: string, orderId: string, ticketCount: number): Promise<number> {
    const points = Math.max(0, Math.floor(Number(ticketCount))) * 5;

    if (points <= 0) return 0;

    const { error } = await this._db.client.from('loyalty_transactions').insert({
      user_id: userId,
      order_id: orderId,
      points,
      type: 'earned',
    });

    if (error) throw new Error(error.message);

    return points;
  }

  async getRewards(): Promise<any[]> {
    const { data, error } = await this._db.client
      .from('rewards')
      .select('*, products(*)')
      .eq('is_active', true)
      .order('points_cost', { ascending: true });

    if (error) throw new Error(error.message);

    return data ?? [];
  }

  async getAllRewards(): Promise<any[]> {
    const { data, error } = await this._db.client
      .from('rewards')
      .select('*, products(*)')
      .order('points_cost', { ascending: true });

    if (error) throw new Error(error.message);

    return data ?? [];
  }

  async add(request: any): Promise<any> {
    const { data, error } = await this._db.client
      .from('rewards')
      .insert(request)
      .select('*, products(*)')
      .single();

    if (error) throw new Error(`Failed to create reward: ${error.message}`);

    return data;
  }

  async update(id: string, request: any): Promise<any> {
    const { data, error } = await this._db.client
      .from('rewards')
      .update(request)
      .eq('id', id)
      .select('*, products(*)')
      .single();

    if (error) throw new Error(`Failed to update reward: ${error.message}`);

    return data;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this._db.client.from('rewards').delete().eq('id', id);

    if (error) throw new Error(error.message);
  }

  async redeemReward(userId: string, reward: any): Promise<void> {
    await this.redeemRewardForOrder(userId, reward, null);
  }

  async redeemRewardForOrder(userId: string, reward: any, orderId: string | null): Promise<void> {
    const balance = await this.getBalance(userId);
    const cost = Number(reward.points_cost ?? 0);

    if (balance < cost) {
      throw new Error('No tenés puntos suficientes para canjear esta recompensa.');
    }

    const { error: redemptionError } = await this._db.client.from('reward_redemptions').insert({
      user_id: userId,
      reward_id: reward.id,
      points_spent: cost,
    });

    if (redemptionError) throw new Error(redemptionError.message);

    const { error: txError } = await this._db.client.from('loyalty_transactions').insert({
      user_id: userId,
      order_id: orderId,
      points: -cost,
      type: 'redeemed',
    });

    if (txError) throw new Error(txError.message);
  }
}
