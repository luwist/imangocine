import { computed, inject, Service, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../auth';
import { Supabase } from '../supabase';

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export interface NotificationChange {
  eventType: string;
  notification: AppNotification | null;
}

@Service()
export class Notification {
  private readonly _db = inject(Supabase);
  private readonly _authService = inject(AuthService);

  readonly items = signal<AppNotification[]>([]);
  readonly loading = signal(false);
  readonly unreadCount = computed(() => this.items().filter((item) => !item.read_at).length);

  async load(): Promise<string | null> {
    const profile = await this._authService.getCurrentProfile();

    if (!profile?.id) {
      this.items.set([]);

      return null;
    }

    this.loading.set(true);

    try {
      const { data, error } = await this._db.client
        .from('notifications')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      this.items.set((data ?? []) as AppNotification[]);

      return profile.id;
    } catch {
      this.items.set([]);

      return null;
    } finally {
      this.loading.set(false);
    }
  }

  async markRead(id: string): Promise<void> {
    const now = new Date().toISOString();

    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, read_at: now } : item)),
    );

    const { error } = await this._db.client
      .from('notifications')
      .update({ read_at: now })
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  async markAllRead(): Promise<void> {
    const now = new Date().toISOString();

    this.items.update((items) => items.map((item) => ({ ...item, read_at: now })));

    const { error } = await this._db.client.rpc('mark_all_notifications_read');

    if (error) throw new Error(error.message);
  }

  watchChanges(userId: string): Observable<NotificationChange> {
    return new Observable<NotificationChange>((subscriber) => {
      const channel = this._db.client
        .channel(`notifications:${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            subscriber.next({
              eventType: payload.eventType,
              notification: (payload.new ?? null) as unknown as AppNotification | null,
            });
          },
        )
        .subscribe();

      return () => {
        void this._db.client.removeChannel(channel);
      };
    });
  }
}
