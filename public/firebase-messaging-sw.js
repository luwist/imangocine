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