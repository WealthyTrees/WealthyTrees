/* WealthyTrees service worker — makes the site installable and fast.
   Phase 2: the key pages (paper, Markets, Learn) and their data are
   saved on the phone, so they open without internet too.
   Push notifications (raw Web Push, VAPID) live in THIS one worker:
   a "push" event shows the notification, a tap opens the link. One
   worker, one scope — simple. No third-party SDK is loaded here.
   CORE is cached on install (must succeed). EXTRA is best-effort, so
   one slow file never blocks the install.
   Pages and live data are network-first, so they stay fresh; the cache
   is only the fallback when the network fails. /data files are matched
   ignoring the ?t= cache-buster, so a saved brief/charts file is found.
   Bump CACHE whenever the precached shell files change (their ?v=). */
var CACHE = "wealthytrees-v6";
var CORE = [
  "/",
  "/css/style.css?v=25",
  "/css/design.css?v=9",
  "/js/site.js?v=57",
  "/assets/logo.svg",
  "/manifest.webmanifest",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png",
  "/offline.html"
];
var EXTRA = [
  "/pages/the-915.html",
  "/pages/markets.html",
  "/pages/learn.html",
  "/assets/logo-dark.svg",
  "/data/brief.json",
  "/data/charts.json",
  "/css/markets.css?v=15",
  "/css/notebook.css?v=18",
  "/css/edition.css?v=12",
  "/js/markets.js?v=16",
  "/js/notebook.js?v=14",
  "/js/lightweight-charts.standalone.production.js?v=1",
  "/js/edition.js?v=18"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(CORE).then(function () {
        return Promise.all(EXTRA.map(function (u) {
          return c.add(u).catch(function () {});
        }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isLiveData(url) {
  return url.pathname.indexOf("/api/") === 0 ||
         url.pathname.indexOf("/data/") === 0;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* third-party: pass through */

  /* Navigations: fresh first, cached page if offline, offline page last. */
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          return caches.match("/offline.html").then(function (off) {
            return off || caches.match("/").then(function (home) {
              return home || new Response("You are offline.",
                { headers: { "Content-Type": "text/plain" } });
            });
          });
        });
      })
    );
    return;
  }

  /* Live data (prices, charts, brief): fresh first, saved copy if offline.
     /data files ignore the ?t= cache-buster when matching the cache. */
  if (isLiveData(url)) {
    var ignoreSearch = url.pathname.indexOf("/data/") === 0;
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: ignoreSearch });
      })
    );
    return;
  }

  /* Static assets (versioned CSS/JS/images): cache first, network fills it. */
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});

/* Push notifications (raw Web Push): a push event carries
   { title, body, url, icon } as JSON; show it, and open the
   link when the user taps it. */
self.addEventListener("push", function (e) {
  var data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) {}
  var title = data.title || "WealthyTrees";
  var options = {
    body: data.body || "",
    icon: data.icon || "/assets/icons/icon-192.png",
    badge: "/assets/icons/icon-badge.png",
    data: { url: data.url || "/" }
  };
  e.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(self.location.origin) === 0) {
          list[i].navigate(url);
          return list[i].focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
