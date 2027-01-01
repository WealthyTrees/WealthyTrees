// Sprout Planner service worker — simple offline cache for the app shell.
var CACHE = 'sprout-planner-v51';
var ASSETS = [
  './app.html', 'app.html', 'manifest.webmanifest', 'assets/logo.svg', 'assets/icon-192.png','assets/icon-512.png', 'assets/mountain-morning.svg', 'assets/mountain-afternoon.svg', 'assets/mountain-evening.svg','diary-final.html'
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
        return hit || caches.match('app.html');
      });
    })
  );
});

self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(function(cs){for(var i=0;i<cs.length;i++){if('focus' in cs[i])return cs[i].focus();}if(clients.openWindow)return clients.openWindow('./app.html');}));});
