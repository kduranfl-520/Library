// Kelly's Library offline cache
var APP = 'lib-app-v107', EXT = 'lib-ext-v1';
var SHELL = ['./', 'index.html', 'manifest.json', 'apple-touch-icon.png', 'favicon.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(APP).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== APP && k !== EXT; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function trim(c, max) { c.keys().then(function (ks) { if (ks.length > max) c.delete(ks[0]); }); }
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin === location.origin) {
    // network first so updates arrive; fall back to the saved copy offline
    e.respondWith(fetch(r).then(function (res) {
      if (res && res.ok) { var cp = res.clone(); caches.open(APP).then(function (c) { c.put(r, cp); }); }
      return res;
    }).catch(function () { return caches.match(r, { ignoreSearch: true }).then(function (m) { return m || caches.match('index.html'); }); }));
    return;
  }
  // fonts and linked covers: cache after first view, use saved copy first
  e.respondWith(caches.match(r).then(function (m) {
    if (m) return m;
    return fetch(r).then(function (res) {
      if (res && (res.ok || res.type === 'opaque')) { var cp = res.clone(); caches.open(EXT).then(function (c) { c.put(r, cp).then(function () { trim(c, 3000); }); }); }
      return res;
    });
  }));
});
