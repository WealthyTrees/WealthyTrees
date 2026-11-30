/* WealthyTrees service worker — makes the site installable and fast.
   App shell is cached on install, so repeat visits open instantly.
   Pages and live data (prices, news) are network-first, so they stay
   fresh; the cache is only the fallback when the network fails.
   Bump CACHE whenever the precached shell files change (their ?v=). */
var CACHE = "wealthytrees-v1";
var SHELL = [
  "/",
  "/css/style.css?v=25",
  "/css/design.css?v=7",
  "/js/site.js?v=46",
  "/assets/logo.svg",
  "/manifest.webmanifest",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png"
];

var OFFLINE_HTML = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\">" +
  "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
  "<title>WealthyTrees — you are offline</title><style>" +
  "body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;" +
  "background:#0e1f1a;color:#e8f0eb;font:17px/1.6 Inter,system-ui,sans-serif;text-align:center}" +
  "main{max-width:26rem;padding:2rem}h1{font-family:Georgia,serif;font-size:1.6rem;margin:.2rem 0}" +
  "p{color:#b8c8bf}a{color:#3ecf8e}</style></head><body><main>" +
  "<h1>WealthyTrees</h1><p>You are offline right now.</p>" +
  "<p>Pages you have already opened will still work. For fresh news and " +
  "live prices, check your connection and try again.</p>" +
  "<p><a href=\"/\">Try the homepage again</a></p></main></body></html>";

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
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
          return caches.match("/").then(function (home) {
            return home || new Response(OFFLINE_HTML,
              { headers: { "Content-Type": "text/html" } });
          });
        });
      })
    );
    return;
  }

  /* Live data (prices, charts, brief): fresh first, stale cache if offline. */
  if (isLiveData(url)) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return caches.match(req); })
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
