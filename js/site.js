/* WealthyTrees site.js v25: theme bar (under header), IST clock + market status, newsletter box, design + Daily Edition loaders, PWA install, offline indicator, push notification prompt */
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

/* Push notifications (OneSignal) — a branded prompt card on first app
   open (mobile only). Allow triggers the browser permission; Not now
   hides it for 7 days. Nothing is sent until the user allows.
   The card is shown from the browser's own permission state, NOT from
   OneSignal's init — so it appears even if the OneSignal SDK is slow
   or fails to load. On iPhone, web push only works inside the installed
   app, so a not-yet-installed iPhone gets install steps instead. */
(function () {
  var APP_ID = "852dcf6d-472f-45bf-8aae-c86c4478acde";
  // Mobile only (same as the Install pill); desktop keeps the quiet default.
  var isMobile = false;
  try { isMobile = window.matchMedia("(max-width: 640px)").matches; } catch (e) {}
  if (!isMobile || !("Notification" in window)) return;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || "") && !window.MSStream;
  var installed = false;
  try {
    installed = window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  } catch (e) {}
  // Respect a recent "Not now" (7 days).
  var snoozed = 0;
  try { snoozed = +localStorage.getItem("wt-notif-snooze") || 0; } catch (e) {}
  if (Date.now() - snoozed < 7 * 86400000) return;
  // Load the OneSignal SDK in the background (for the actual subscription).
  var s = document.createElement("script");
  s.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
  s.defer = true;
  document.head.appendChild(s);
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  window.OneSignalDeferred.push(async function (OneSignal) {
    try {
      await OneSignal.init({
        appId: APP_ID,
        serviceWorkerPath: "push/onesignal/OneSignalSDKWorker.js",
        serviceWorkerParam: { scope: "/push/onesignal/" }
      });
    } catch (e) {}
  });
  // Show the card a few seconds after load — do NOT wait for OneSignal.
  setTimeout(showCard, 3000);
  function showCard() {
    // iPhone, not yet installed as an app: web push cannot work here.
    // Show the install steps instead of an Allow button that would do nothing.
    if (isIOS && !installed) {
      showInstallCard();
      return;
    }
    // Only ask if the browser has not been asked yet.
    if (Notification.permission !== "default") return;
    var card = document.createElement("div");
    card.className = "wt-notif";
    card.innerHTML = '<div class="wt-notif-top"><img src="/assets/logo.svg" alt="" width="44" height="44">' +
      '<div><b>Market updates on your phone?</b>' +
      '<span>THE 9:15, market opens &amp; closes, and one small lesson a day — catchy, in 2 minutes.</span></div></div>' +
      '<div class="wt-notif-btns"><button type="button" class="wt-notif-allow">Allow</button>' +
      '<button type="button" class="wt-notif-later">Not now</button></div>';
    card.querySelector(".wt-notif-allow").onclick = function () {
      remove();
      // Trigger the browser permission prompt via OneSignal (which also
      // registers the subscription in the same step). If the SDK is not
      // ready yet, retry briefly; if it never becomes ready (slow or
      // blocked), fall back to the browser's own permission prompt, so
      // the tap always does something. With the native prompt the
      // subscription is then created on the next app open, when the
      // SDK init runs and sees the permission already granted.
      requestPerm(0);
      function requestPerm(attempt) {
        var OS = window.OneSignal;
        if (OS && OS.Notifications && OS.Notifications.requestPermission) {
          try { OS.Notifications.requestPermission(); } catch (e) {}
          return;
        }
        if (attempt < 10) { setTimeout(function () { requestPerm(attempt + 1); }, 500); return; }
        try { Notification.requestPermission(); } catch (e) {}
      }
    };
    card.querySelector(".wt-notif-later").onclick = function () {
      try { localStorage.setItem("wt-notif-snooze", String(Date.now())); } catch (e) {}
      remove();
    };
    function remove() { if (card.parentNode) card.parentNode.removeChild(card); }
    document.body.appendChild(card);
  }
  function showInstallCard() {
    var card = document.createElement("div");
    card.className = "wt-notif";
    card.innerHTML = '<div class="wt-notif-top"><img src="/assets/logo.svg" alt="" width="44" height="44">' +
      '<div><b>Notifications on your iPhone?</b>' +
      '<span>First install the app: tap Share below, then <b>Add to Home Screen</b>. Then open the app and allow notifications there.</span></div></div>' +
      '<div class="wt-notif-btns"><button type="button" class="wt-notif-allow">Got it</button>' +
      '<button type="button" class="wt-notif-later">Not now</button></div>';
    card.querySelector(".wt-notif-allow").onclick = function () {
      if (card.parentNode) card.parentNode.removeChild(card);
    };
    card.querySelector(".wt-notif-later").onclick = function () {
      try { localStorage.setItem("wt-notif-snooze", String(Date.now())); } catch (e) {}
      if (card.parentNode) card.parentNode.removeChild(card);
    };
    document.body.appendChild(card);
  }
})();
