// Guarda la app para que funcione sin internet. Sube el número al publicar cambios.
const C = 'editor-tactico-3';
const F = ['./', 'index.html', 'styles.css', 'draw.js', 'export.js', 'metrics-core.js', 'metrics.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'demo.mp4', 'lib/mediabunny.min.js', 'lib/pptxgen.bundle.js', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('editor-tactico-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(n => {
  // El modelo de jugadores (16 MB) se guarda la primera vez que se usa
  if (n.ok && /\/ia\//.test(e.request.url)) { const k = n.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return n; }))); });
