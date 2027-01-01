// Sprout Planner service worker — simple offline cache for the app shell.
var CACHE = 'sprout-planner-v24';
var ASSETS = [
  './', 'index.html', 'planner.html', 'app.html', 'styles.css', 'planner.js',
  'personal.js', 'manifest.webmanifest', 'assets/logo.svg', 'assets/morning.svg', 'assets/evening.svg', 'assets/night.svg', 'assets/financier-sprout.webp'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  // Network-first so design updates reach visitors; cache is offline fallback.
  e.respondWith(
    fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
    }).catch(function () {
      return caches.match(e.request).then(function (hit) {
        return hit || caches.match('index.html');
      });
    })
  );
});
