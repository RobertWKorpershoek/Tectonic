// Bewaart de app op de telefoon zodat hij zonder internet werkt.
// Verhoog VERSION bij elke wijziging, dan haalt de telefoon de nieuwe versie op.
const VERSION = 'puzzels-v9';
const FILES = ['./', 'index.html', 'tectonic.html', 'binair.html', 'binair-engine.js', 'binair-worker.js', 'lingo.html', 'lingo-words.js', 'shell.js', 'shell.css', 'zoom.js', 'booklet.js', 'boekje.html', 'hashi.html', 'hashi-engine.js', 'hashi-worker.js', 'hanjie.html', 'hanjie-engine.js', 'hanjie-worker.js', 'bijenkorf.html', 'bee-words.js', 'codekraker.html', 'codekraker-words.js', 'codekraker-engine.js', 'codekraker-worker.js', 'zeeslag.html', 'zeeslag-engine.js', 'zeeslag-worker.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Lettertype van Google: uit de cache als het kan, anders ophalen en bewaren.
  if (url.host.includes('fonts.googleapis.com') || url.host.includes('fonts.gstatic.com')) {
    e.respondWith(caches.open(VERSION).then(c => c.match(req).then(hit => hit || fetch(req).then(res => { c.put(req, res.clone()); return res; }).catch(() => hit))));
    return;
  }
  if (url.origin !== location.origin) return;
  // Eigen bestanden: eerst het netwerk (zodat updates binnenkomen), zonder internet de opgeslagen versie.
  e.respondWith(fetch(req).then(res => {
    const copy = res.clone();
    caches.open(VERSION).then(c => c.put(req, copy));
    return res;
  }).catch(() => caches.match(req, {ignoreSearch: true}).then(hit => hit || caches.match('index.html'))));
});
