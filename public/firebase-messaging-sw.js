importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: 'AIzaSyDETJAn-oRkNfSde8kpYb1km_jafCpTVOI',
  authDomain: 'imangocine.firebaseapp.com',
  projectId: 'imangocine',
  storageBucket: 'imangocine.firebasestorage.app',
  messagingSenderId: '643193617595',
  appId: '1:643193617595:web:4143228e928edacfca3d9e',
});

firebase.messaging();

self.addEventListener('push', (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {}

  const notification = payload.notification ?? {};
  const data = payload.data ?? {};
  const title = notification.title ?? data.title ?? 'imangocine';
  const body = notification.body ?? data.body ?? '';
  const url = data.url ?? '/';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      data: { url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = new URL(event.notification.data?.url ?? '/', self.location.origin).href;
  const origin = new URL(url).origin;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const target = list.find(
        (client) => new URL(client.url).origin === origin && 'focus' in client,
      );

      if (!target) return clients.openWindow(url);

      if (target.url !== url && 'navigate' in target) {
        return target.navigate(url).then((client) => client?.focus());
      }

      return target.focus();
    }),
  );
});
