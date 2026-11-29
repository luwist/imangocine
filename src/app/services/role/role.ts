import { inject, Service } from '@angular/core';
import { AdminSection } from '@app/enums';
import { Supabase } from '../supabase';

@Service()
export class Role {
  private readonly _db = inject(Supabase);

  async getList(): Promise<any[]> {
    const { data, error } = await this._db.client
      .from('roles')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw new Error(`Failed to load roles: ${error.message}`);

    return data ?? [];
  }

  async getPermissions(roleId: string): Promise<AdminSection[]> {
    const { data, error } = await this._db.client
      .from('role_permissions')
      .select('section')
      .eq('role_id', roleId);

    if (error) throw new Error(`Failed to load role permissions: ${error.message}`);

    return (data ?? []).map((row: any) => row.section as AdminSection);
  }

  async add(name: string, description: string | null, sections: AdminSection[]): Promise<any> {
    const { data, error } = await this._db.client
      .from('roles')
      .insert({ name, description })
      .select()
      .single();

    if (error) throw new Error(`Failed to create role: ${error.message}`);

    await this.setPermissions(data.id, sections);

    return data;
  }

  async update(id: string, changes: { name: string; description: string | null }): Promise<void> {
    const { error } = await this._db.client.from('roles').update(changes).eq('id', id);

    if (error) throw new Error(`Failed to update role: ${error.message}`);
  }

  async setPermissions(roleId: string, sections: AdminSection[]): Promise<void> {
    const removed = await this._db.client.from('role_permissions').delete().eq('role_id', roleId);

    if (removed.error)
      throw new Error(`Failed to clear role permissions: ${removed.error.message}`);

    if (!sections.length) return;

    const inserted = await this._db.client
      .from('role_permissions')
      .insert(sections.map((section) => ({ role_id: roleId, section })));

    if (inserted.error)
      throw new Error(`Failed to save role permissions: ${inserted.error.message}`);
  }

  async remove(id: string): Promise<void> {
    const { error } = await this._db.client.from('roles').delete().eq('id', id);

    if (error) throw new Error(`Failed to delete role: ${error.message}`);
  }

  async assignToUser(userId: string, roleId: string | null): Promise<void> {
    const { error } = await this._db.client.rpc('assign_role', {
      p_user_id: userId,
      p_role_id: roleId,
    });

    if (error) throw new Error(`Failed to assign role: ${error.message}`);
  }

  async getMyPermissions(): Promise<AdminSection[]> {
    const { data, error } = await this._db.client.rpc('my_permissions');

    if (error) return [];

    return ((data ?? []) as any[])
      .map((row) => (typeof row === 'string' ? row : (row?.my_permissions ?? row?.section)))
      .filter((section): section is AdminSection => Boolean(section));
  }

  async hasPermission(section: AdminSection): Promise<boolean> {
    const { data, error } = await this._db.client.rpc('has_permission', { p_section: section });

    return !error && Boolean(data);
  }
}
