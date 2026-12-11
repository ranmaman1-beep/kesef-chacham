// מטמון לעבודה בלי אינטרנט: קבצי האפליקציה קודם מהמטמון, השאר מהרשת עם גיבוי מהמטמון
const C = 'kesef-v22', SHELL = ['./', 'index.html', 'app.js', 'engine.js', 'agents.js', 'manifest.webmanifest', 'icon.svg', 'icon-512.png', 'know.html', 'sc/scrollcraft.js', 'sc/scrollcraft.css'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
