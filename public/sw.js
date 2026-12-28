// Guscio dell'app disponibile fuori rete; la rete, quando c'è, aggiorna la copia.
const C = 'calamus-v19';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest']))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/versione.json')) return;   // la verifica degli aggiornamenti va sempre alla rete
  // La pagina si chiede sempre alla rete, così non resta mai indietro rispetto ai suoi file; la copia serve solo fuori rete.
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(C).then(c => fetch(e.request).then(r => { if (r.ok) c.put('./', r.clone()); return r; }).catch(async () => (await c.match('./')) || Response.error())));
    return;
  }
  e.respondWith(caches.open(C).then(async c => {
    const inCopia = await c.match(e.request);
    const rete = fetch(e.request).then(r => { if (r.ok && !(r.headers.get('content-type') || '').includes('text/html')) c.put(e.request, r.clone()); return r; }).catch(() => inCopia);
    return inCopia || rete;
  }));
});
