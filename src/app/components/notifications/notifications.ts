import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Notification, PushNotificationService } from '@app/services';
import { MessageService } from '@openng/optimus-ui/api';
import { PopoverModule } from '@openng/optimus-ui/popover';
import { ToastModule } from '@openng/optimus-ui/toast';
import { Subscription } from 'rxjs';

@Component({
  imports: [CommonModule, PopoverModule, RouterLink, ToastModule],
  providers: [MessageService],
  selector: 'app-notifications',
  styleUrl: './notifications.scss',
  templateUrl: './notifications.html',
})
export class Notifications {
  private readonly _notifications = inject(Notification);
  private readonly _pushNotifications = inject(PushNotificationService);
  private readonly _messageService = inject(MessageService);
  private readonly _destroyRef = inject(DestroyRef);
  private _subscription: Subscription | null = null;
  private _currentUserId: string | null = null;

  readonly user = input<any | null>(null);
  readonly items = this._notifications.items;
  readonly unreadCount = this._notifications.unreadCount;
  readonly loading = this._notifications.loading;
  readonly enablingPush = signal(false);
  readonly pushMessage = signal<string | null>(null);
  readonly visibleItems = computed(() =>
    this.items().filter((item) => !(item.type === 'waitlist_turn' && this.isWaitlistTurnExpired(item))),
  );

  constructor() {
    effect(() => {
      const userId = this.user()?.id ?? null;

      if (userId === this._currentUserId) return;

      this._currentUserId = userId;
      this._subscription?.unsubscribe();
      this._subscription = null;
      this.items.set([]);

      if (!userId) return;

      this._subscription = this._notifications.watchChanges(userId).subscribe((change) => {
        void this._notifications.load();

        if (change.eventType !== 'INSERT' || !change.notification || change.notification.read_at) {
          return;
        }

      this._messageService.add({
        severity: 'info',
        summary: change.notification.title,
        detail: change.notification.body,
        life: 7000,
      });
      });
      void this._notifications.load();
    });

    this._destroyRef.onDestroy(() => {
      this._subscription?.unsubscribe();
    });
  }

  onOpen(): void {
    if (this._currentUserId) void this._notifications.load();
  }

  isWaitlistTurnExpired(item: { type?: string; data?: Record<string, unknown> }): boolean {
    if (item.type !== 'waitlist_turn') return false;

    const expiresAt = item.data?.['expires_at'];
    if (typeof expiresAt === 'string') {
      const time = Date.parse(expiresAt);
      if (!Number.isNaN(time) && time < Date.now()) return true;
    }

    const startsAt = item.data?.['starts_at'];
    if (typeof startsAt === 'string') {
      const time = Date.parse(startsAt);
      if (!Number.isNaN(time) && time < Date.now()) return true;
    }

    return false;
  }

  isActionable(item: { type?: string; data?: Record<string, unknown> }): boolean {
    if (item.type === 'waitlist_turn') return !this.isWaitlistTurnExpired(item);
    if (item.type === 'showtime_cancelled') return typeof item.data?.['order_id'] === 'string';
    return true;
  }

  linkOf(item: { type?: string; data?: Record<string, unknown> }): string | null {
    if (!this.isActionable(item)) return null;

    if (item.type === 'showtime_cancelled' && typeof item.data?.['order_id'] === 'string') {
      return '/relocate';
    }

    const url = item.data?.['url'];

    if (typeof url === 'string' && url.startsWith('/')) {
      return url.split('?')[0];
    }

    if (item.type === 'waitlist_turn' && typeof item.data?.['showtime_id'] === 'string') {
      return '/checkout/seats';
    }

    return '/';
  }

  queryParamsOf(item: { type?: string; data?: Record<string, unknown> }): Record<string, string> {
    const params: Record<string, string> = {};

    if (item.type === 'showtime_cancelled') {
      const orderId = item.data?.['order_id'];
      const showtimeId = item.data?.['showtime_id'];

      if (typeof orderId === 'string') params['order_id'] = orderId;
      if (typeof showtimeId === 'string') params['showtime_id'] = showtimeId;

      return params;
    }

    const url = item.data?.['url'];

    if (typeof url === 'string' && url.includes('?')) {
      const query = url.slice(url.indexOf('?') + 1);

      for (const [key, value] of new URLSearchParams(query)) {
        params[key] = value;
      }

      return params;
    }

    if (item.type === 'waitlist_turn') {
      const movieId = item.data?.['movie_id'];
      const showtimeId = item.data?.['showtime_id'];

      if (typeof movieId === 'string') params['movie'] = movieId;
      if (typeof showtimeId === 'string') params['showtime'] = showtimeId;
    }

    return params;
  }

  open(item: { id: string }, popover: { hide: () => void }): void {
    void this._notifications.markRead(item.id).catch(() => {});
    popover.hide();
  }

  async markAll(): Promise<void> {
    try {
      await this._notifications.markAllRead();
    } catch {}
  }

  async enablePush(): Promise<void> {
    if (this.enablingPush()) return;

    this.enablingPush.set(true);
    this.pushMessage.set(null);

    try {
      await this._pushNotifications.enable();
      this.pushMessage.set('Notificaciones activadas.');
    } catch (error) {
      this.pushMessage.set(
        error instanceof Error ? error.message : 'No se pudieron activar las notificaciones.',
      );
    } finally {
      this.enablingPush.set(false);
    }
  }
}
