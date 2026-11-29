import { inject, Service } from '@angular/core';
import { Supabase } from '../supabase';
import { AuthService } from '../auth';
import { User } from '../user';

export type ActivityAction = 'showtime_created' | 'price_changed' | 'qr_validated';

export interface ActivityLogEntry {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action: ActivityAction;
  description: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export const ACTIVITY_LABELS: Record<ActivityAction, string> = {
  showtime_created: 'Función creada',
  price_changed: 'Precio modificado',
  qr_validated: 'QR validado',
};

@Service()
export class ActivityLog {
  private _tableName = 'activity_log';
  private _db = inject(Supabase);
  private _auth = inject(AuthService);
  private _users = inject(User);

  async list(limit = 50): Promise<any> {
    const { data, error } = await this._db.client
      .from(this._tableName)
      .select('*, users(*)')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(`Failed to load activity log: ${error.message}`);

    return data ?? [];
  }

  async register(
    action: ActivityAction,
    description: string,
    metadata: Record<string, unknown> = {},
    actorId?: string,
  ): Promise<void> {
    try {
      console.log('REGISTRAR LOGSITO');

      const actor = actorId
        ? await this._users.getById(actorId)
        : await this._auth.getCurrentProfile();

      // const actorName =
      //   [actor?.first_name, actor?.last_name].filter(Boolean).join(' ') ||
      //   actor?.email ||
      //   'Usuario del sistema';

      const { error } = await this._db.client.from(this._tableName).insert({
        user_id: actor?.id ?? actorId ?? null,
        // actor_name: actorName,
        action: action,
        // description,
        details: metadata,
      });

      if (error) console.error('No se pudo registrar la actividad:', error.message);
    } catch (error) {
      console.error('No se pudo registrar la actividad:', error);
    }
  }
}
