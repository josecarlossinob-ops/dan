const CACHE_NAME = 'financeflow-v1';
const URLS_TO_CACHE = ['/', '/index.html', '/favicon.svg', '/manifest.json', '/icons/icon.svg', '/icons/icon-maskable.svg', '/icons/badge.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(URLS_TO_CACHE).catch(() => undefined)));
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (!response || response.status !== 200 || response.type === 'error') return response;
        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseToCache));
        return response;
      })
      .catch(() => caches.match(event.request).then((response) => response || new Response('Offline - página não disponível', { status: 503, statusText: 'Service Unavailable' })))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((cacheNames) => Promise.all(cacheNames.map((cacheName) => (cacheName !== CACHE_NAME ? caches.delete(cacheName) : undefined)))));
});

self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : { title: 'FinanceFlow', body: 'Você tem uma nova notificação.' };
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    icon: data.icon || '/icons/icon.svg',
    badge: data.badge || '/icons/badge.svg',
    tag: data.tag,
    requireInteraction: data.requireInteraction
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.matchAll({ type: 'window' }).then((clientList) => {
    for (const client of clientList) {
      if (client.url === '/' && 'focus' in client) return client.focus();
    }
    if (clients.openWindow) return clients.openWindow('/');
    return undefined;
  }));
});

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-transactions') event.waitUntil(syncTransactions());
});

async function syncTransactions() {
  const request = indexedDB.open('FinanceFlow', 1);
  await new Promise((resolve, reject) => {
    request.onerror = reject;
    request.onsuccess = resolve;
  });
  const db = request.result;
  if (!db.objectStoreNames.contains('pending')) return;
  const transaction = db.transaction('pending', 'readwrite');
  const store = transaction.objectStore('pending');
  const getAll = store.getAll();
  await new Promise((resolve, reject) => {
    getAll.onerror = reject;
    getAll.onsuccess = resolve;
  });
  for (const pendingTransaction of getAll.result) {
    await fetch('/api/transactions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pendingTransaction) });
    store.delete(pendingTransaction.id);
  }
}
