/* Ask Sprout — the floating finance friend. One-stop answers for markets, all finance
   and the site's calculators. A plain "Ask Sprout" pill button, bottom-right on every
   page; tap it and a compact chat opens. Answers come from /api/ask (Gemini + live
   prices + headlines). Educational only. Not investment advice. */
(function () {
  "use strict";
  if (document.getElementById("spFloat")) return; // already here
  var CHIPS = ["What is Nifty?", "What is a SIP?", "What is EMI?", "How does the SIP calculator work?", "Why did gold move today?"];
  /* On the Delimitation Bill page, the chat opens with bill questions — punchy,
     preloaded, so tapping one answers at once. (Each maps to a fast-path answer
     or to the Delimitation knowledge in /api/ask.) */
  var BILL_CHIPS = ["What is the Delimitation Bill?", "Why 824 seats?", "Why did the southern states agree?", "What happens next?", "What is the 33% women's quota?", "What is the freeze till 2051?"];
  var ON_BILL_PAGE = /delimitation/i.test(location.pathname);
  /* Preloaded answers, keyed by question — so a visible chip answers at once. */
  var cache = {};
  var preloads = {};
  function preload(q) {
    if (cache[q] || preloads[q]) return preloads[q];
    preloads[q] = fetch("/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ q: q }),
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.answer) cache[q] = j.answer;
      return j;
    }).catch(function () { return null; });
    return preloads[q];
  }
  function renderChips(list) {
    chips.innerHTML = "";
    (list || CHIPS).forEach(function (c) {
      var b = el("button", "chip"); b.type = "button"; b.textContent = c;
      b.onclick = function () { ask(c); };
      chips.append(b);
    });
    // Preload the visible questions in the background, so tapping one is instant.
    (list || CHIPS).forEach(function (c) { preload(c); });
  }
  var chipsLoaded = false;
  function loadChips() {
    if (chipsLoaded) return;
    chipsLoaded = true;
    if (ON_BILL_PAGE) { renderChips(BILL_CHIPS); return; }
    fetch("/api/ask?suggest=1").then(function (r) { return r.json(); }).then(function (j) {
      if (j.questions && j.questions.length) renderChips(j.questions);
    }).catch(function () { /* keep the fallback chips */ });
  }

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }

  /* One button only: a plain "Ask Sprout" pill, like an AI button. No bud face,
     no × to hide it, no tab — it is always there, bottom-right. */
  var wrap = el("div", "sp-float-wrap");
  var btn = el("button", "sp-float");
  btn.id = "spFloat"; btn.type = "button";
  btn.setAttribute("aria-label", "Ask Sprout");
  btn.setAttribute("aria-expanded", "false");
  btn.textContent = "✦ Ask Sprout";
  wrap.append(btn);
  document.body.appendChild(wrap);

  /* Welcome nudge: when the site is first opened in a session, the button pops in
     and a small bubble says hello, so everyone notices Ask Sprout. The bubble
     closes itself after 5 seconds (or sooner if tapped or the chat is opened).
     Once per session only — it never nags on every page. */
  var nudgeTimer = null;
  function closeNudge() {
    var n = document.getElementById("spNudge");
    if (!n || n.classList.contains("closing")) return;
    n.classList.add("closing");
    if (nudgeTimer) { clearTimeout(nudgeTimer); nudgeTimer = null; }
    setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 320);
  }
  try {
    if (!sessionStorage.getItem("sp-nudge-shown")) {
      sessionStorage.setItem("sp-nudge-shown", "1");
      wrap.classList.add("sp-pop-in");
      var nudge = el("div", "sp-nudge");
      nudge.id = "spNudge";
      nudge.setAttribute("role", "status");
      nudge.appendChild(el("span", "", "Hi! I'm Sprout — ask me anything about the market."));
      var nx = el("button", "sp-nudge-x"); nx.type = "button";
      nx.setAttribute("aria-label", "Dismiss"); nx.textContent = "\u00d7";
      nx.onclick = function (e) { e.stopPropagation(); closeNudge(); };
      nudge.appendChild(nx);
      wrap.appendChild(nudge);
      nudgeTimer = setTimeout(closeNudge, 5000);
      btn.addEventListener("click", closeNudge);
    }
  } catch (e) { /* sessionStorage unavailable — skip the nudge, button still works */ }

  var chat = el("div", "sp-chat");
  chat.id = "spChat"; chat.setAttribute("role", "dialog"); chat.setAttribute("aria-label", "Ask Sprout");
  var head = el("div", "sp-head");
  /* Sprout's logo in the header: the same green two-leaf bud, 30px. */
  var logo = el("span", "sp-logo");
  logo.style.cssText = "flex:0 0 auto;display:flex;align-items:center";
  logo.innerHTML = '<svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true" focusable="false"><path d="M32 62 C30 52 30 44 32 36" stroke="#58a34a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M32 38 C18 38 8 30 6 14 C18 14 28 24 32 38 Z" fill="#7cc46a"/><path d="M29 34 C24 29 19 23 14 17" stroke="#d9f0b4" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M32 38 C46 38 56 30 58 14 C46 14 36 24 32 38 Z" fill="#8fd07a"/><path d="M35 34 C40 29 45 23 50 17" stroke="#e2f4bd" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>';
  var tt = el("div");
  tt.append(el("b", "", "Ask Sprout"));
  var sm = el("small", "", "Your finance friend");
  tt.append(sm);
  var x = el("button", "x"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.textContent = "×";
  head.append(logo, tt, x);
  var msgs = el("div", "sp-msgs"); msgs.id = "spMsgs";
  var chips = el("div", "chips");
  renderChips(ON_BILL_PAGE ? BILL_CHIPS : CHIPS); // fallback chips first; today's questions replace them when the panel opens (bill questions on the Delimitation page)
  var form = el("form", "sp-in");
  var inp = el("input"); inp.id = "spInput"; inp.type = "text"; inp.placeholder = "Ask anything about money…"; inp.setAttribute("autocomplete", "off");
  var send = el("button"); send.type = "submit"; send.textContent = "Ask";
  form.append(inp, send);
  var disc = el("div", "sp-disc", "Education only. Not investment advice.");
  chat.append(head, msgs, chips, form, disc);
  document.body.appendChild(chat);

  /* Phones: never pop the keyboard by focusing, and put it away once an answer
     lands so the answer is fully readable. Desktop keeps focus to type the next one. */
  var isTouch = window.matchMedia ? matchMedia("(hover: none)").matches : ("ontouchstart" in window);
  function focusInput() { if (!isTouch) inp.focus(); }
  function afterAnswer() { if (isTouch) { try { inp.blur(); } catch (e) {} } else inp.focus(); }
  function showAnswer(el) {
    // The answer comes first: scroll the list so the answer starts at the top.
    requestAnimationFrame(function () { msgs.scrollTop = Math.max(0, el.offsetTop - 8); });
  }

  function addMsg(html, who) {
    var d = el("div", "msg " + who); d.innerHTML = html;
    msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
    return d;
  }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  /* Answers arrive as HTML so they can carry links and choice buttons, but the
     text comes from an AI fed by the visitor's question and outside headlines.
     Only a short safe list may reach the page: line breaks, bold/italic, links
     that start with / (our own pages), and the sp-opt choice buttons. Anything
     else (images, scripts, event handlers, outside links) is replaced by its
     plain words, so no markup from outside can run. */
  function sanitizeAnswer(html) {
    var tmp = document.createElement("div");
    tmp.innerHTML = html;
    var ALLOWED = { BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, A: 1, BUTTON: 1 };
    function clean(node) {
      var kids = Array.prototype.slice.call(node.childNodes);
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        if (k.nodeType === 3) continue; // plain text is safe
        if (k.nodeType !== 1) { node.removeChild(k); continue; }
        var tag = k.tagName;
        if (!ALLOWED[tag]) { // not on the safe list: keep its words, drop the markup
          node.replaceChild(document.createTextNode(k.textContent), k);
          continue;
        }
        if (tag === "A") {
          var href = k.getAttribute("href") || "";
          if (href.charAt(0) !== "/") { // outside links are not allowed
            node.replaceChild(document.createTextNode(k.textContent), k);
            continue;
          }
          var aAttrs = Array.prototype.slice.call(k.attributes);
          aAttrs.forEach(function (a) { if (a.name !== "href") k.removeAttribute(a.name); });
        } else if (tag === "BUTTON") {
          if (k.className !== "sp-opt") { // only the choice buttons
            node.replaceChild(document.createTextNode(k.textContent), k);
            continue;
          }
          var q = k.getAttribute("data-q") || "";
          var bAttrs = Array.prototype.slice.call(k.attributes);
          bAttrs.forEach(function (a) { k.removeAttribute(a.name); });
          k.setAttribute("class", "sp-opt");
          k.setAttribute("type", "button");
          if (q) k.setAttribute("data-q", q);
        } else { // BR, B, STRONG, I, EM: no attributes at all
          var oAttrs = Array.prototype.slice.call(k.attributes);
          oAttrs.forEach(function (a) { k.removeAttribute(a.name); });
        }
        clean(k);
      }
    }
    clean(tmp);
    return tmp.innerHTML;
  }
  var busy = false;
  function ask(q) {
    if (!q || !q.trim() || busy) return;
    q = q.trim();
    var qEl = addMsg(esc(q), "user");
    inp.value = "";
    // A preloaded answer appears at once; otherwise Sprout "brews" it live.
    if (cache[q]) {
      var m = addMsg(sanitizeAnswer(cache[q]), "bot");
      qEl.classList.add("faded");
      showAnswer(m);
      afterAnswer();
      return;
    }
    var t = addMsg('<span class="brew" role="status" aria-label="Sprout is thinking"><span class="brew-txt">Sprout is brewing your answer</span><span class="dots3"><i></i><i></i><i></i></span></span>', "bot");
    busy = true;
    function fresh() {
      return fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ q: q }),
      }).then(function (r) { return r.json(); });
    }
    // Use the preloaded answer if it arrived; if the preload failed, ask again fresh.
    var done = preloads[q]
      ? preloads[q].then(function (j) { return (j && j.answer) ? j : fresh(); })
      : fresh();
    done.then(function (j) {
      if (j && j.answer) { t.innerHTML = sanitizeAnswer(j.answer); cache[q] = j.answer; }
      else t.innerHTML = esc((j && j.error) || "Sprout is taking a short break. Try again in a minute.");
      qEl.classList.add("faded");
      showAnswer(t);
    }).catch(function () {
      t.innerHTML = "Sprout is taking a short break right now. Check your connection and try again — the Learn pages and calculators are always there.";
      qEl.classList.add("faded");
      showAnswer(t);
    }).finally(function () { busy = false; afterAnswer(); });
  }
  function toggle(open) {
    var on = open !== undefined ? open : !chat.classList.contains("on");
    chat.classList.toggle("on", on);
    btn.setAttribute("aria-expanded", String(on));
    if (on) {
      loadChips(); // today's questions, which change with the market
      if (!msgs.children.length) {
        addMsg("Hi! I'm Sprout — your one-stop finance friend. Ask me anything: markets, saving, tax, insurance, or how any calculator works. I'll explain it in plain English.", "bot");
      }
      focusInput();
    }
  }
  btn.onclick = function () { toggle(); };
  x.onclick = function () { toggle(false); };
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(inp.value); });
  /* Tappable options inside an answer — for example, the "One-time / Monthly SIP"
     question Sprout asks when a calculation does not say which it is. Tapping one
     sends that choice as the next question, so the two of you work it out together. */
  msgs.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".sp-opt") : null;
    if (b && b.dataset && b.dataset.q) ask(b.dataset.q);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") toggle(false); });
})();
