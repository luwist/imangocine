import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';

export interface CreditTransaction {
  id: string;
  user_id: string;
  amount: number;
  type: string;
  order_id: string | null;
  created_at: string;
}

@Service()
export class Credit {
  private readonly _db = inject(Supabase);

  async getBalance(userId: string): Promise<number> {
    const { data, error } = await this._db.client
      .from('credit_transactions')
      .select('amount')
      .eq('user_id', userId);

    if (error) throw new Error(error.message);

    return this._round(
      (data ?? []).reduce((total, row: any) => total + Number(row.amount ?? 0), 0),
    );
  }

  async getTransactions(userId: string, limit = 5): Promise<CreditTransaction[]> {
    const { data, error } = await this._db.client
      .from('credit_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);

    return (data ?? []) as CreditTransaction[];
  }

  async spend(userId: string, amount: number, orderId: string | null = null): Promise<void> {
    const value = this._round(amount);

    if (value <= 0) return;

    const balance = await this.getBalance(userId);

    if (balance < value) throw new Error('No tenés crédito suficiente para esta compra.');

    const { error } = await this._db.client.from('credit_transactions').insert({
      user_id: userId,
      amount: -value,
      type: 'purchase',
      order_id: orderId,
    });

    if (error) throw new Error(error.message);
  }

  private _round(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
