// Keeps the app's own files so it opens fast. Lead details are never stored here.
const V = 'leads-2', FILES = ['./', 'app.css', 'app.js', 'icon-192.png', 'icon-180.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('leads-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request)));
});
// The push itself carries no client details, so nothing private shows on a locked screen.
self.addEventListener('push', e => e.waitUntil(self.registration.showNotification('New lead', { body: 'Tap to see it in Lynarch Leads.', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'lead', renotify: true })));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(w => w.length ? w[0].focus() : clients.openWindow('/leads/')));
});
