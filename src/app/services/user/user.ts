import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';

@Service()
export class User {
  private _tableName = 'users';
  private _db = inject(Supabase);

  async getById(id: string) {
    const { data } = await this._db.client
      .from(this._tableName)
      .select('*')
      .eq('id', id)
      .maybeSingle();

    return data ?? null;
  }

  async getList(): Promise<any[]> {
    const { data, error } = await this._db.client.from(this._tableName).select('*');

    if (error) throw new Error(`Failed to load users: ${error.message}`);

    return data ?? [];
  }

  async getListByRole(role: string): Promise<any[]> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*')
      .eq('role', role);

    if (error) throw new Error(`Failed to load users: ${error.message}`);

    return data ?? [];
  }

  async add(request: any): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .insert(request)
      .select()
      .single();

    if (error) throw new Error(`Failed to create movie: ${error.message}`);

    return data;
  }

  async remove(id: string): Promise<void> {
    const { error } = await this._db.client.from(this._tableName).delete().eq('id', id);

    if (error) throw new Error(error.message);
  }
}
