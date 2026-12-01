/* WealthyTrees site.js v30: theme bar (under header), IST clock + market status, newsletter box, design + Daily Edition loaders, PWA install, offline indicator, push notification prompt */
(function () {
  "use strict";
  var BD = "arorapriyansh";
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  var wrap = document.querySelector("header .wrap");

  /* ---- Theme bar: a slim row right under the header (not floating) ---- */
  var TH = [["light", "Light", "#fbfaf6"], ["dark", "Dark", "#15211b"], ["sepia", "Paper", "#f3ecdd"]];
  function setTheme(t) { document.documentElement.setAttribute("data-theme", t); try { localStorage.setItem("wt-theme", t); } catch (e) {} }
  function curTheme() { return document.documentElement.getAttribute("data-theme") || "light"; }
  var anchor = document.querySelector(".ticker") || document.querySelector("header");
  if (anchor) {
    var bar = el("div", "themebar"), bw = el("div", "wrap"), grp = el("div", "tseg"); grp.setAttribute("role", "group"); grp.setAttribute("aria-label", "Theme");
    bw.append(el("span", "tlabel", "Theme")); bw.append(grp); bar.append(bw);
    function paint() { grp.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.t === curTheme())); }); }
    TH.forEach(function (t) {
      var b = el("button"); b.type = "button"; b.dataset.t = t[0]; var sw = el("span", "sw"); sw.style.background = t[2]; b.append(sw, document.createTextNode(t[1]));
      b.onclick = function () { setTheme(t[0]); paint(); }; grp.append(b);
    });
    paint(); anchor.after(bar);
  }

  if (wrap) {
  /* ---- IST clock + market status ---- */
    var cw = el("div", "clockbox"), cb = el("button", "clock"); cb.type = "button"; cb.setAttribute("aria-label", "India time and market status");
    var dot = el("span", "dot closed"), ct = el("span", "ct"), cz = el("span", "cz", "IST"); cb.append(dot, ct, cz);
    var cp = el("div", "cpop"); cp.hidden = true; cw.append(cb, cp);
    cb.onclick = function (e) { e.stopPropagation(); cp.hidden = !cp.hidden; };
    document.addEventListener("click", function (e) { if (!cw.contains(e.target)) cp.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cp.hidden = true; });
    var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    function ist() { var p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; }); return { d: DAYS.indexOf(p.weekday), h: +p.hour, m: +p.minute, s: p.second }; }
    function hm(h, m) { return h * 60 + m; }
    function fmt12(h, m) { var a = h >= 12 ? "PM" : "AM"; return ((h + 11) % 12 + 1) + ":" + (m < 10 ? "0" : "") + m + " " + a; }
    function tick() {
      var t = ist(), n = hm(t.h, t.m), wk = t.d >= 1 && t.d <= 5, st = "closed", label = "Stocks closed";
      if (wk && n >= hm(9, 0) && n < hm(9, 15)) { st = "pre"; label = "Pre-open session"; }
      else if (wk && n >= hm(9, 15) && n < hm(15, 30)) { st = "open"; label = "Stocks open"; }
      var mcx = wk && n >= hm(9, 0) && n < hm(23, 30);
      ct.textContent = fmt12(t.h, t.m); dot.className = "dot " + st;
      if (!cp.hidden || !cp.firstChild) {
        cp.innerHTML = "";
        var h4 = el("h4", "", "India time \u00B7 " + fmt12(t.h, t.m)); cp.append(h4);
        [["Stocks (NSE/BSE)", "9:15 AM \u2013 3:30 PM"], ["Pre-open", "9:00 AM \u2013 9:15 AM"], ["Commodities (MCX)", "9:00 AM \u2013 11:30 PM"]].forEach(function (r) { var d = el("div", "row"); d.append(el("span", "", r[0]), el("b", "", r[1])); cp.append(d); });
        cp.append(el("p", "cs", label + (mcx ? " \u00B7 Commodities open" : " \u00B7 Commodities closed")), el("small", "", "Monday to Friday, Indian time. Exchange holidays are not included."));
      }
    }
    tick(); setInterval(tick, 1000);
    wrap.append(cw);
  }

  /* ---- Newsletter box (Buttondown). Always shown; the form switches on once a username is set. ---- */
  var nl = document.getElementById("nl");
  if (nl) {
    var on = BD && BD.indexOf("YOUR_") !== 0, u = encodeURIComponent(BD);
    nl.className = "nl";
    nl.innerHTML = '<div class="wrap"><h2>Get the daily brief</h2><p>One short, clear email a day. Learning only, no tips.</p>' +
      (on ? '<form action="https://buttondown.com/api/emails/embed-subscribe/' + u + '" method="post" target="popupwindow" onsubmit="window.open(\'https://buttondown.com/' + u + '\',\'popupwindow\')">' +
        '<input type="email" name="email" placeholder="Your email" aria-label="Email address" required><button class="btn" type="submit">Subscribe</button></form>'
        : '<p><strong>The newsletter opens soon.</strong></p>') +
      '<small>Free. Unsubscribe anytime. Education only, not investment advice.</small></div>';
  }
})();

(function () {
  var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/css/design.css?v=9"; document.head.appendChild(l);
  var s = document.createElement("script"); s.src = "/js/design.js?v=2"; s.defer = true; document.body.appendChild(s);
  var m = document.createElement("link"); m.rel = "stylesheet"; m.href = "/css/motion.css?v=9"; document.head.appendChild(m);
  var ms = document.createElement("script"); ms.src = "/js/motion.js?v=10"; ms.defer = true; document.body.appendChild(ms);
})();

(function () {
  if (!document.getElementById("p-live")) return;
  var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/css/edition.css?v=12"; document.head.appendChild(l);
  var s = document.createElement("script"); s.src = "/js/edition.js?v=18"; s.defer = true; document.body.appendChild(s);
})();


(function () {
  function add(n, cb) { var s = document.createElement("script"); s.src = "/js/" + n + ".js?v=6" + (location.search.indexOf("fest=") > -1 ? "&t=" + Date.now() : ""); s.onload = s.onerror = cb || null; document.body.appendChild(s); }
  add("holidays", function () { add("festival"); });
})();

(function(){var s=document.createElement("script");s.src="/js/footer-popup.js?v=5";s.defer=true;document.body.appendChild(s);})();

/* Ask Sprout — floating finance friend (one-stop: markets, all finance, calculators).
   Loads on every page that loads site.js. */
(function () {
  var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/css/sprout-ai.css?v=7"; document.head.appendChild(l);
  var s = document.createElement("script"); s.src = "/js/sprout-ai.js?v=6"; s.defer = true; document.body.appendChild(s);
})();

/* PWA — installable app: manifest + theme colour, service worker,
   Install pill in the theme bar (mobile only) + iOS hint. */
(function () {
  function mkLink(rel, href) {
    var l = document.createElement("link");
    l.rel = rel; l.href = href;
    document.head.appendChild(l);
  }
  mkLink("manifest", "/manifest.webmanifest");
  mkLink("apple-touch-icon", "/assets/icons/apple-touch-icon.png");
  if (!document.querySelector('meta[name="theme-color"]')) {
    var tc = document.createElement("meta");
    tc.name = "theme-color"; tc.content = "#0f3d2e";
    document.head.appendChild(tc);
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }

  var deferredPrompt = null;
  var installed = false;
  try {
    installed = window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  } catch (e) {}
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || "") && !window.MSStream;
  var pill = null, hint = null;

  function showPill() {
    if (pill || installed) return;
    var bar = document.querySelector(".themebar .wrap");
    if (!bar) return;
    pill = document.createElement("button");
    pill.type = "button";
    pill.className = "wt-install";
    pill.textContent = "\u2193 Install app";
    pill.setAttribute("aria-label", "Install the WealthyTrees app");
    pill.onclick = onInstallTap;
    bar.insertBefore(pill, bar.firstChild);
  }

  function hidePill() {
    if (pill && pill.parentNode) pill.parentNode.removeChild(pill);
    pill = null;
  }

  function onInstallTap() {
    if (deferredPrompt) {
      var p = deferredPrompt;
      deferredPrompt = null;
      p.prompt();
      if (p.userChoice) p.userChoice.then(function () { hidePill(); });
      else hidePill();
      return;
    }
    if (isIOS) showIOSHint();
  }

  function showIOSHint() {
    if (hint) return;
    hint = document.createElement("div");
    hint.className = "wt-ios-hint";
    hint.innerHTML = '<b>Install WealthyTrees on your iPhone</b>' +
      'Tap the Share button below, then choose <b>Add to Home Screen</b>. ' +
      'The app will open full-screen, like a real app.' +
      '<br><button type="button" class="btn wt-ios-ok">Got it</button>';
    hint.querySelector(".wt-ios-ok").onclick = function () {
      if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
      hint = null;
    };
    document.body.appendChild(hint);
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (!installed) showPill();
  });
  window.addEventListener("appinstalled", function () {
    installed = true; deferredPrompt = null; hidePill();
  });

  /* iOS Safari never fires beforeinstallprompt — offer the hint instead. */
  if (isIOS && !installed) showPill();
})();

/* Offline indicator — a slim strip under the header while the phone
   has no connection, so saved (possibly stale) data is not mistaken
   for live data. */
(function () {
  var header = document.querySelector("header");
  if (!header) return;
  var bar = document.createElement("div");
  bar.className = "wt-offline";
  bar.textContent = "You're offline — showing saved pages and prices.";
  bar.hidden = true;
  header.after(bar);
  function sync() { bar.hidden = navigator.onLine; }
  window.addEventListener("online", sync);
  window.addEventListener("offline", sync);
  sync();
})();

/* Push notifications — raw Web Push (VAPID), NO third-party SDK.
   App opens -> if not subscribed, the browser's own permission popup
   appears right away -> Allow -> notifications start. Once subscribed,
   the popup never appears again.
   How it works: the browser's own Push API subscribes this phone
   (pushManager.subscribe with our VAPID public key) and the
   subscription is saved on our server (/api/subscribe). No SDK to
   load, no outside company in the middle — so nothing can fail to
   load the way OneSignal's SDK did. The popup is asked for only
   when the browser permission is still undecided ("default"): we
   ask right after load, and also on the first tap as a backup
   (Chrome only shows the popup from a tap in some cases, so the
   tap guarantees it appears).
   One service worker (sw.js) does both PWA caching and push. */
(function () {
  var VAPID_PUBLIC_KEY = "BACTKceTvlhWNP66X4wFksxZOGWA9NsAXT86kKafWXeqa8nWjUiEfhin-avopLcwVxHG50_kTdQ66RQh-0pI7Zw";
  // Mobile only; desktop keeps the quiet default.
  // Test hook: ?testpush=1 enables the flow on desktop too, so the
  // whole subscription can be verified in a desktop browser.
  var isMobile = false;
  try { isMobile = window.matchMedia("(max-width: 640px)").matches; } catch (e) {}
  try { if (/[?&]testpush=1/.test(location.search)) isMobile = true; } catch (e) {}
  if (!isMobile || !("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) return;
  // iPhone, not yet installed as an app: web push cannot work here.
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || "") && !window.MSStream;
  var installed = false;
  try {
    installed = window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  } catch (e) {}
  if (isIOS && !installed) return;

  function urlBase64ToUint8Array(base64String) {
    var padding = "=".repeat((4 - base64String.length % 4) % 4);
    var base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    var rawData = window.atob(base64);
    var outputArray = new Uint8Array(rawData.length);
    for (var i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
    return outputArray;
  }

  var subscribed = false;
  function doSubscribe() {
    if (subscribed) return;
    subscribed = true;
    navigator.serviceWorker.ready.then(function (reg) {
      // Always refresh: an old subscription can go stale (410) when the
      // service worker updates or the app is closed and reopened, and
      // the browser keeps returning it. Unsubscribe first, then take a
      // fresh one, so the stored subscription is always current.
      return reg.pushManager.getSubscription().then(function (existing) {
        if (existing) return existing.unsubscribe().catch(function () {}).then(function () {
          return reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
          });
        });
        return reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
        });
      });
    }).then(function (sub) {
      window.__wtPushSub = "ok";
      return fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub)
      });
    }).then(function (r) {
      window.__wtPushSaved = r && r.ok ? "ok" : "http " + (r && r.status);
    }).catch(function (e) {
      window.__wtPushSub = "error: " + (e && e.message ? e.message : e);
      subscribed = false;
    });
  }

  // If permission is already granted, subscribe silently on every load.
  if (Notification.permission === "granted") { doSubscribe(); return; }
  if (Notification.permission !== "default") return;
  // Debug readout, only with ?testpush=1: permission + subscription state.
  if (/[?&]testpush=1/.test(location.search)) {
    var dbg = document.createElement("div");
    dbg.id = "wt-push-debug";
    dbg.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;background:#0f3d2e;color:#fff;font:14px/1.5 monospace;padding:10px;white-space:pre-wrap;";
    dbg.textContent = "push debug: starting...";
    document.addEventListener("DOMContentLoaded", function () {
      document.body.appendChild(dbg);
      var t = 0;
      var iv = setInterval(function () {
        t += 1;
        var perm = "Notification" in window ? Notification.permission : "n/a";
        dbg.textContent = "push debug t=" + t + "s | permission: " + perm +
          " | subscribed: " + (window.__wtPushSub || "pending") +
          " | saved: " + (window.__wtPushSaved || "pending");
        if (t >= 20) clearInterval(iv);
      }, 1000);
    });
  }
  // Ask for the permission: first try right after load (a short delay),
  // and also on the first tap as a backup. Asking happens once —
  // whichever fires first wins, and the listener is removed right away.
  var asked = false;
  function ask() {
    if (asked) return;
    asked = true;
    document.removeEventListener("click", ask, true);
    try {
      var p = Notification.requestPermission();
      if (p && p.then) p.then(function (perm) { if (perm === "granted") doSubscribe(); });
      else if (Notification.permission === "granted") doSubscribe();
    } catch (e) {}
  }
  setTimeout(ask, 2000);
  document.addEventListener("click", ask, true);
})();
