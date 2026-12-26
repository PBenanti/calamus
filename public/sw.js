// Guscio dell'app disponibile fuori rete; la rete, quando c'è, aggiorna la copia.
const C = 'calamus-v17';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/versione.json')) return;   // la verifica degli aggiornamenti va sempre alla rete
  e.respondWith(caches.open(C).then(async c => {
    const inCopia = await c.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
    const rete = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => inCopia);
    return inCopia || rete;
  }));
});
