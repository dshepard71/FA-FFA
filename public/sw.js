// Lightweight network-first service worker for Fryeburg Academy FFA PWA
// Enables native home-screen installation without caching stale Firebase data.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', () => {
  // Always let requests go directly to the network so live Firebase updates appear immediately
});
