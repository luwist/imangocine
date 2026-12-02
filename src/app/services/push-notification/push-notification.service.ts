import { inject, Service } from '@angular/core';
import { environment } from '@environments/environment';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getMessaging, getToken, isSupported, onMessage, type Messaging } from 'firebase/messaging';
import { AuthService } from '../auth';
import { Supabase } from '../supabase';

@Service()
export class PushNotificationService {
  private readonly _db = inject(Supabase);
  private readonly _authService = inject(AuthService);
  private _messaging: Messaging | null = null;

  constructor() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    void this._getMessaging()
      .then((messaging) => {
        if (!messaging) return;

        onMessage(messaging, (payload) => {
          if (globalThis.Notification?.permission !== 'granted') return;

          const data = payload.data ?? {};
          const title = payload.notification?.title ?? String(data['title'] ?? 'imangocine');
          const body = payload.notification?.body ?? String(data['body'] ?? '');
          const url = String(data['url'] ?? '/');
          const notification = new globalThis.Notification(title, {
            body,
            data: { url },
          });

          notification.onclick = () => {
            window.focus();
            window.location.assign(url);
          };
        });
      })
      .catch(() => {});
  }

  async enable(): Promise<void> {
    if (!('serviceWorker' in navigator) || !('Notification' in globalThis)) {
      throw new Error('Este navegador no admite notificaciones push.');
    }

    const messaging = await this._getMessaging();

    if (!messaging) throw new Error('Este navegador no admite notificaciones push.');

    const permission = await globalThis.Notification.requestPermission();

    if (permission !== 'granted') {
      throw new Error('Permiso de notificaciones denegado.');
    }

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const token = await getToken(messaging, {
      vapidKey: environment.vapidPublicKey,
      serviceWorkerRegistration: registration,
    });

    if (!token) throw new Error('No se pudo obtener el token de notificaciones.');

    const profile = await this._authService.getCurrentProfile();

    if (!profile?.id) throw new Error('Iniciá sesión para activar las notificaciones.');

    const { error } = await this._db.client.rpc('save_push_token', { p_token: token });

    if (error) throw new Error(error.message || 'No se pudo guardar el token de notificaciones.');
  }

  async disable(): Promise<void> {
    if (!('serviceWorker' in navigator)) return;

    const messaging = await this._getMessaging();

    if (!messaging) return;

    const token = await getToken(messaging, {
      vapidKey: environment.vapidPublicKey,
    });

    if (!token) return;

    const { error } = await this._db.client.rpc('delete_push_token', { p_token: token });

    if (error) throw new Error(error.message || 'No se pudo desactivar el token.');
  }

  private async _getMessaging(): Promise<Messaging | null> {
    if (this._messaging) return this._messaging;

    try {
      if (!(await isSupported())) return null;

      const app = getApps().length ? getApp() : initializeApp(environment.firebase);

      this._messaging = getMessaging(app);

      return this._messaging;
    } catch {
      return null;
    }
  }
}
