import { Service } from '@angular/core';
import { environment } from '@environments/environment';
import { initializeApp } from 'firebase/app';
import { getMessaging, onRegistered, register } from 'firebase/messaging';

@Service()
export class PushNotificationService {
  private readonly messaging = getMessaging(initializeApp(environment.firebase));

  constructor() {
    onRegistered(this.messaging, (fid) => {
      console.log('FID:', fid);
    });
  }

  async enable(): Promise<void> {
    const permission = await Notification.requestPermission();

    if (permission !== 'granted') {
      console.warn('Notification permission not granted:', permission);
      return;
    }

    await register(this.messaging, { vapidKey: environment.vapidPublicKey });
  }
}
