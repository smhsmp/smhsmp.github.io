// Réseau d'abord, copie gardée pour le hors-ligne.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const c = r.clone(); caches.open('smh-v1').then(k => k.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request)));
});
