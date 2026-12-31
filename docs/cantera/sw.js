// Guarda la app de la cantera para que funcione sin internet. Sube el número al publicar cambios.
const C = 'cantera-2';
const F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'icon-180.png'];
const EXT = /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cantera-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // La página: primero la red (para recibir actualizaciones), si no hay conexión la copia guardada.
    if (r.mode === 'navigate') { e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put('index.html', cp)); return res; }).catch(() => caches.match('index.html'))); return; }
    e.respondWith(caches.match(r, { ignoreSearch: true }).then(x => x || fetch(r)));
  } else if (EXT.test(r.url)) {
    // Librerías (PDF, Excel) y tipografías: se guardan la primera vez que se usan.
    e.respondWith(caches.match(r).then(x => x || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })));
  }
});
