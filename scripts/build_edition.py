#!/usr/bin/env python3
"""Builds THE 9:15 (mobile pages + desktop broadsheet) from data/brief.json, charts.json, explain.json. No dependencies."""
import json, html, datetime as dt, os, sys, urllib.parse
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
now = dt.datetime.now(IST)
TODAY = now.strftime("%Y-%m-%d")
if now.weekday() >= 5 and not os.environ.get("FORCE"):
    print("weekend: edition not rebuilt"); sys.exit(0)
J = lambda f, d=None: json.load(open(f"{R}/data/{f}")) if os.path.exists(f"{R}/data/{f}") else d
brief, explain, charts, quizzes = J("brief.json"), J("explain.json"), J("charts.json", {}), J("quiz.json", [])
e = lambda s: html.escape(html.unescape(str(s)))  # brief titles may already carry &amp; — unescape first so & is escaped exactly once
items = brief["items"]
# Drop liveblog stubs: stories whose summary is just the headline again, so they
# never become a story-less slot with the headline printed three times.
items = [i for i in items if (i.get("summary") or "").strip() and i["summary"].strip() != (i.get("title") or "").strip()]
# Drop third-party buy/sell advice (not SEBI-registered; Edition 38 Page 2
# carried "5 stocks to buy"). Before lead/page selection, so it cannot print.
import re as _re
ADVICE_RE = _re.compile(r"\b(stocks?|shares?|scrips?) to (buy|sell)\b|\b(buy|sell) (call|recommendation)s?\b|\btrading guide\b|\btop (stock )?picks?\b|\bprice targets?\b|\b(accumulate|add on dips)\b|\brecommends? (buying|selling|a buy|a sell)\b", _re.I)
_kept = []
for _i in items:
    if ADVICE_RE.search(_i.get("title", "")):
        print(f"DROPPED advice headline from paper: {_i['title'][:90]}")
    else:
        _kept.append(_i)
items = _kept
DH_DATE = "2026-11-06"
DW_DATE = "2026-11-07"  # Diwali weekend special: front page gets Diwali animation + Learn promo
FW_DATE = "2026-12-11"  # Fed Week tab: Edition 34 only, one day (closes by itself)
FW = TODAY == FW_DATE
OF = 6 if FW else 5          # footer "PAGE n OF ..." — 6 on Fed Week day, else 5
SL_P = 6 if FW else 5         # Sprout's Lesson page number (last page)
SL_G = 5 if FW else 4         # Sprout's Lesson tab index (data-go)
DH_ITEM = {"category": "Equity", "title": "Happy Dhanteras: why India buys gold today",
 "summary": "Dhanteras, also called Dhantrayodashi, falls on the thirteenth day of the waning moon in the month of Kartik, and opens the five days of Diwali. The name joins \u2018dhan\u2019, wealth, with \u2018teras\u2019, thirteen. Families traditionally mark the day by bringing home something new \u2014 often gold, silver or a utensil \u2014 as a sign of prosperity for the year ahead.",
 "why": "Festival days move a lot of gold buying, so the tradition behind the headlines is worth knowing first. A custom is not a market signal, and this paper never treats it as one.",
 "source": "WealthyTrees"}
if TODAY == DH_DATE:
    items.insert(0, DH_ITEM)
by = lambda *c: [i for i in items if i["category"] in c]

def short(s, n=230):
    s = s.strip()
    if len(s) <= n: return s
    cut = s[:n]; m = max(cut.rfind(". "), cut.rfind("; "))
    return cut[:m + 1] if m > 80 else cut.rsplit(" ", 1)[0] + "…"

_exp = now.date() - dt.timedelta(days=1)
while _exp.weekday() >= 5: _exp -= dt.timedelta(days=1)
EXPECTED_CLOSE = _exp.isoformat()  # the close this edition claims to print
def lc(n):
    """Last CLOSE only, and only if it is the expected previous-weekday close.
    Edition 38 printed Tue gold/crude/rupee as Wed because lc() took the last
    row whatever its date. A stale row now returns None (card/row omitted,
    warning printed) -- never stale dressed as fresh. A holiday on the
    expected day also omits: safe failure, visible in the build log."""
    rows = [r for r in (charts.get(n) or []) if r["time"] < TODAY]
    if len(rows) < 2: return None
    if rows[-1]["time"] != EXPECTED_CLOSE:
        print(f"WARNING price guard v2: {n} last chart row {rows[-1]['time']}, expected {EXPECTED_CLOSE}; omitting from price box")
        return None
    p, q = rows[-2]["close"], rows[-1]["close"]
    if rows[-1].get("volume", 1) == 0 and rows[-1]["open"] == p and rows[-1]["high"] == p:
        # Meta-fill row (yahoo_rows snapshot fill, not a real candle): value is
        # regularMarketPrice. Usually exact for Nifty/Bank/IT, but Sensex
        # printed 83,528 vs actual 83,537.32 in Edition 38. Still printed
        # (omitting the whole Indian strip most mornings is worse), but
        # flagged so the morning check verifies it against a live source.
        print(f"WARNING price guard v2: {n} {rows[-1]['time']} is a meta-fill snapshot row, not a candle; verify close {q}")
    return {"v": q, "c": (q - p) / p * 100, "d": rows[-1]["time"]}
FMT = {"Gold": "${:,.0f}", "Crude WTI": "${:,.2f}", "USD/INR": "{:,.2f}"}
def card(n, label=None):
    t = lc(n)
    if not t: return ""
    cls = "up" if t["c"] >= 0 else "dn"
    return (f'<div class="cd"><small>{e(label or n)}</small><strong>{e(FMT.get(n, "{:,.0f}").format(t["v"]))}</strong>'
            f'<b class="{cls}">{"▲" if t["c"] >= 0 else "▼"} {abs(t["c"]):.2f}%</b></div>')

def glance():
    rows, mx = [], 0.5
    for n, lab in [("Bank Nifty", "Banks"), ("Nifty IT", "IT"), ("Nifty Pharma", "Pharma"), ("Nifty Auto", "Auto"), ("Nifty Metal", "Metals")]:
        t = lc(n)
        if t: rows.append((lab, t)); mx = max(mx, abs(t["c"]))
    if not rows: return ""
    body = "".join(f'<div class="gr"><span class="gl">{lab}</span><span class="gb"><i class="{"up" if t["c"] >= 0 else "dn"}" style="width:{max(6, abs(t["c"]) / mx * 100):.0f}%"></i></span>'
                   f'<b class="{"up" if t["c"] >= 0 else "dn"}">{"▲" if t["c"] >= 0 else "▼"} {abs(t["c"]):.2f}%</b></div>' for lab, t in rows)
    r = lc("USD/INR")
    foot = (f'<p class="gf">USD/INR closed <b>{abs(r["c"]):.2f}%</b> {"lower, a stronger rupee" if r["c"] < 0 else "higher, a weaker rupee"}.</p>') if r else ""
    return f'<article class="sty glance"><small class="tag">AT A GLANCE</small><h3>Sector scoreboard</h3><p class="src">Last close, % change</p><div class="rows">{body}</div>{foot}</article>'

def story(i, w=True):
    src = f'<a href="{e(i["url"])}" rel="noopener">Source: {e(i["source"])} →</a>' if i.get("url") else f'Source: {e(i.get("source", ""))}'
    # Short and long spans exist so phones show the short text and desktops the full
    # text. When the text is already short they are identical, so render only one
    # span — otherwise any view that shows both prints the line twice.
    # The summary is the story now: show it in full on every screen, no short cut.
    sum_html = f'<p>{e(i["summary"])}</p>'
    s_why = short(i["why"], 120)
    why_html = f'<span class="w-sm">{e(s_why)}</span><span class="w-lg">{e(i["why"])}</span>' if s_why != i["why"] else f'<span>{e(i["why"])}</span>'
    return (f'<article class="sty"><h3>{e(i["title"])}</h3>{sum_html}'
            f'<p class="why{"" if w else " m-off"}"><b>WHY IT MATTERS</b> {why_html}</p>'
            f'<p class="src">{src}</p></article>')

def page(n, tag, head, body, title):
    return (f'<section class="pg" id="p{n}" data-title="{e(title)}"><div class="bar"><b>THE 9:15</b><span>{e(edno)}</span></div>'
            f'<div class="in"><small class="tag">PAGE {n} · {tag}</small><h2>{head}</h2>{body}</div>'
            f'<footer><span>wealthytrees.online · PAGE {n} OF {OF}</span><span>EDUCATION ONLY · NOT INVESTMENT ADVICE</span></footer></section>')

d0, d, n, x = dt.date(2026, 10, 27), now.date(), 0, dt.date(2026, 10, 27)
while x <= d:
    n += x.weekday() < 5; x += dt.timedelta(days=1)
edno = f"Edition No. {n} · {now.strftime('%a %d %b %Y')}"
if TODAY == DW_DATE:
    # Weekend special: no weekday number (Monday's run is still No. 10).
    edno = f"Diwali Weekend Special · {now.strftime('%a %d %b %Y')}"
_n = lc("Nifty 50")
_wd = now.date() - dt.timedelta(days=1)
while _wd.weekday() >= 5: _wd -= dt.timedelta(days=1)
if _n and _n["d"] < _wd.isoformat(): print(f"WARNING: latest Nifty close is {_n['d']}, expected {_wd.isoformat()} unless that day was an NSE holiday. Re-run the Daily brief workflow, then this one.")
stamp = "Closing prices · " + (dt.date.fromisoformat(_n["d"]).strftime("%a %d %b") if _n else "last close")
eq, ec, cm, us = by("Equity"), by("Economy"), by("Commodity"), by("US Markets")
lead = eq[0] if eq else items[0]
inside = [(2, "MARKETS", (eq[1:] or [lead])[0]), (3, "INDIA &amp; ECONOMY", (ec or [lead])[0]), (4, "COMMODITIES &amp; WORLD", (cm + us or [lead])[0])]
if FW:
    inside.append((5, "FED WEEK", {"title": "Fed Week: poora hafta, ek jagah"}))
def _mod(t): return (t.get("learn") or "").split("#")[0].split("?")[0]
_seq, _pool, _last = [], [], None
for _k in range(max(n, 0) + 1):  # replay from Edition 0 so each day is new and never opens the same module two days running
    if not _pool: _pool = list(range(len(explain)))
    _c = [j for j in _pool if _mod(explain[j]) != _last] or _pool
    _j = _c[0]; _pool.remove(_j); _last = _mod(explain[_j]); _seq.append(_j)
ex = explain[_seq[-1]]
if TODAY == DH_DATE:
    ex = next((x for x in explain if x["title"].startswith("Gold as an asset")), ex)

def quiz(k):
    if not quizzes: return ""
    if TODAY == DH_DATE and k == 2:
        z = next((x for x in quizzes if x["q"].startswith("Paper gold")), quizzes[(n * 3 + k) % len(quizzes)])
    else:
        z = quizzes[(n * 3 + k) % len(quizzes)]
    opts = "".join(f'<button type="button" data-i="{j}">{e(o)}</button>' for j, o in enumerate(z["o"]))
    return (f'<div class="quiz" data-a="{z["a"]}"><div class="qh"><small>SPROUT QUIZ</small><h4>{e(z["q"])}</h4></div>'
            f'<div class="qo">{opts}</div><p class="qw" hidden>{e(z["w"])}</p></div>')
def closetbl():
    rows = []
    for nm, lab in [("Nifty 50", "Nifty 50"), ("Sensex", "Sensex"), ("Bank Nifty", "Bank Nifty"), ("Nifty IT", "Nifty IT"), ("Gold", "Gold"), ("Crude WTI", "Crude (WTI)"), ("USD/INR", "USD/INR"), ("S&P 500", "S&P 500")]:
        t = lc(nm)
        if t: rows.append(f'<tr><td>{e(lab)}</td><td>{e(FMT.get(nm, "{:,.0f}").format(t["v"]))}</td><td class="{"up" if t["c"] >= 0 else "dn"}">{"▲" if t["c"] >= 0 else "▼"} {abs(t["c"]):.2f}%</td></tr>')
    return "<table class=\"ct\">" + "".join(rows) + "</table>" if rows else ""
BAN = ("predict", "forecast", "outlook", "expected to rise", "expected to fall", "likely to rise", "likely to fall", "price target", "tomorrow", "next session", "buy ", "sell ")
for i in items:
    for fld in ("title", "summary", "why"):
        for w in BAN:
            if w in str(i.get(fld, "")).lower(): print(f"WARNING: forward-looking or advice wording ({w.strip()!r}) in story: {i['title'][:60]}")

watch = []
def lvl(n_, txt):
    t = lc(n_)
    if t: watch.append(txt.format(v=FMT.get(n_, "{:,.0f}").format(t["v"]), c=t["c"]))
lvl("Nifty 50", "Nifty 50 closed at {v} ({c:+.2f}%).")
lvl("Sensex", "Sensex closed at {v} ({c:+.2f}%).")
lvl("Crude WTI", "Crude (WTI) settled at {v} ({c:+.2f}%).")
lvl("S&P 500", "Wall Street’s S&P 500 ended {c:+.2f}%.")
btm = ('<div class="btm dx"><a class="bx" href="#p' + str(SL_P) + '" data-go="' + str(SL_G) + '"><small>SPROUT’S LESSON</small><h4>'+e(ex['title'])+'</h4><p>'+e(ex['intro'])+'</p><i>Page ' + str(SL_P) + ' →</i></a>'
       '<div class="bx"><small>LATEST CLOSE</small>'+closetbl()+'</div>'
       '<a class="bx bg" href="#" data-wt-sub><small>GET IT FREE</small><h4>THE 9:15, every weekday morning</h4><p>Get it in your inbox every weekday morning. Free, learning only, no tips.</p><i>Subscribe free →</i></a></div>')
LEARN_STRIP = """<a class="learn9" href="/pages/learn.html"><small>NEW TO MARKETS? · LEARN, FREE</small><h4>Start with Learn — 6 beginner modules, 23 short lessons, about 35 minutes</h4><p>Market basics, reading a company, key ratios, charts, RBI to portfolio, risk &amp; behaviour. Plain English, no tips, no predictions.</p><i>Start learning →</i></a>"""
p1 = (f'<div class="strip">{card("Nifty 50","NIFTY 50")}{card("Sensex","SENSEX")}{card("Bank Nifty","BANK NIFTY")}{card("Nifty IT","NIFTY IT")}</div>'
      f'<p class="stamp">{e(stamp)}</p><div class="fwrap"><div class="fmain"><small class="tag">THE LEAD</small>'
      f'<h1>{e(lead["title"])}</h1><p class="lead">{e(lead["summary"])}</p>'
      f'<p class="why dx"><b>WHY IT MATTERS</b> {e(lead["why"])}</p>'
      f'<p class="src">{(f'<a href="{e(lead["url"])}" rel="noopener">Source: {e(lead["source"])} →</a>' if lead.get("url") else f"Source: {e(lead.get('source', ''))}")}</p></div>'
      f'<aside class="fside"><div class="ins"><b>INSIDE TODAY</b>'
      + "".join(f'<a href="#p{p}" data-go="{p-1}"><i>PAGE {p}</i> {e(i["title"])}</a>' for p, t, i in inside)
      + f'<a class="ex m-only" href="#p{SL_P}" data-go="{SL_G}"><i>PAGE {SL_P} · SPROUT’S LESSON</i> {e(ex["title"])}</a></div></aside></div>'
      + btm + (LEARN_STRIP if TODAY == DW_DATE else ""))
DH_CSS = """.wt-dh-ep-mast{border-top:3px double #c9a227;padding:6px 12px 4px;text-align:center;background:linear-gradient(90deg,rgba(250,247,240,0) 0%,rgba(255,241,207,0.65) 50%,rgba(250,247,240,0) 100%);font-variant-numeric:lining-nums;opacity:0;animation:wt-dh-ep-fade 0.8s ease-out 0.05s 1 forwards;}
.wt-dh-ep-badge{display:inline-flex;align-items:center;gap:8px;padding:3px 14px;border:1px solid #c9a227;border-radius:999px;background:linear-gradient(90deg,#fff6dc 0%,#ffe3a3 50%,#fff6dc 100%);color:#16241d;}
.wt-dh-ep-orn{width:22px;height:18px;display:inline-block;vertical-align:middle;color:#0f3d2e;flex:none;}
.wt-dh-ep-txt{font-family:'Playfair Display','Inter',serif;font-size:11.5px;font-weight:700;letter-spacing:0.08em;color:#0f3d2e;line-height:1.3;}
.wt-dh-ep-hi{font-family:'Noto Serif Devanagari',serif;font-weight:700;color:#7a1f00;letter-spacing:0.02em;}
.wt-dh-ep-sep{color:#c9a227;margin:0 4px;}
@keyframes wt-dh-ep-fade{0%{opacity:0;}100%{opacity:1;}}
@media (prefers-reduced-motion:reduce){.wt-dh-ep-mast{animation:none;opacity:1;}}
@media print{.wt-dh-ep-mast{animation:none!important;opacity:1!important;background:#faf7f0!important;border-top:3px double #c9a227!important;}.wt-dh-ep-badge{background:#faf7f0!important;border:1px solid #c9a227!important;color:#16241d!important;}}"""
DH_MAST = """<div class="wt-dh-ep-mast" role="region" aria-label="Shubh Dhanteras">
  <span class="wt-dh-ep-badge">
    <svg class="wt-dh-ep-orn" viewBox="0 0 48 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M2,28 Q10,20 18,28 T34,28 T46,28" stroke="#c9a227" stroke-width="1.2" stroke-linecap="round"/><path d="M12,15 L22,15 L20,18 L14,18 Z" stroke="currentColor" stroke-width="1.2" fill="#c9a227"/><path d="M14,18 C9,20 9,28 15,30 L19,30 C25,28 25,20 20,18 Z" stroke="currentColor" stroke-width="1.3" fill="none"/><circle cx="14" cy="12" r="2" fill="#c9a227"/><circle cx="17" cy="11" r="2.2" fill="#c9a227"/><circle cx="20" cy="12" r="2" fill="#c9a227"/><path d="M29,22 Q35,28 41,22 L39.5,25.5 Q35,27 30.5,25.5 Z" stroke="currentColor" stroke-width="1.3" fill="#c9a227"/><path d="M35,13 C37,16 37,19 35,21 C33,19 33,16 35,13 Z" fill="#c9a227" stroke="currentColor" stroke-width="0.9"/></svg>
    <span class="wt-dh-ep-txt"><span class="wt-dh-ep-hi">शुभ धनतेरस</span><span class="wt-dh-ep-sep">·</span>SHUBH DHANTERAS</span>
  </span>
</div>"""
DW_CSS = """.wt-dw-ep-mast{position:relative;overflow:hidden;border-top:3px double #c9a227;padding:10px 12px 8px;text-align:center;background:linear-gradient(90deg,#fdf6dd 0%,#ffe9a8 50%,#fdf6dd 100%);}
.wt-dw-ep-row{display:flex;align-items:center;justify-content:center;gap:14px;position:relative;z-index:2;}
.wt-dw-ep-diya{width:30px;height:26px;flex:none;}
.wt-dw-ep-flame{transform-box:fill-box;transform-origin:50% 100%;animation:wt-dw-ep-flick 1.6s ease-in-out infinite;}
.wt-dw-ep-diya:nth-child(3) .wt-dw-ep-flame{animation-delay:.5s;}
@keyframes wt-dw-ep-flick{0%,100%{transform:scale(1);opacity:1}30%{transform:scale(1.1,1.18);opacity:.92}60%{transform:scale(.94,1.02);opacity:1}}
.wt-dw-ep-txt{font-family:'Playfair Display',Georgia,serif;font-size:15px;font-weight:800;letter-spacing:.06em;color:#0f3d2e;line-height:1.35;}
.wt-dw-ep-txt span{background:linear-gradient(90deg,#d61f0a,#ff6a00 55%,#c78d00);-webkit-background-clip:text;background-clip:text;color:transparent;}
.wt-dw-ep-sub{display:block;font-family:Inter,sans-serif;font-size:10.5px;font-weight:700;letter-spacing:.14em;color:#7a5b00;}
.wt-dw-ep-petal{position:absolute;top:-8px;width:9px;height:9px;border-radius:85% 0 85% 0;opacity:0;z-index:1;animation:wt-dw-ep-fall 5s ease-in infinite;}
@keyframes wt-dw-ep-fall{0%{transform:translateY(-6px) rotate(0deg);opacity:0}12%{opacity:.9}100%{transform:translateY(64px) rotate(320deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.wt-dw-ep-flame,.wt-dw-ep-petal{animation:none!important}.wt-dw-ep-petal{display:none!important}}
@media print{.wt-dw-ep-flame,.wt-dw-ep-petal{animation:none!important;opacity:1!important;}}
.learn9{display:block;margin-top:1.6rem;background:#e8f1ea;border:1px solid #bcd5c4;border-top:4px solid #0f3d2e;padding:1.1rem 1.4rem;color:inherit;text-decoration:none;}
.learn9 small{display:block;font:700 .68rem Inter,sans-serif;letter-spacing:.16em;color:#0f7b55;}
.learn9 h4{font:800 1.25rem/1.3 "Playfair Display",Georgia,serif;margin:.35rem 0 .3rem;}
.learn9 p{font-size:.95rem;line-height:1.55;color:#33453b;margin:0;}
.learn9 i{display:inline-block;margin-top:.5rem;font:700 .8rem Inter,sans-serif;color:#9a7b12;font-style:normal;}
a.learn9:hover h4{color:#0f7b55;}
@media(max-width:899.98px){.learn9{border-radius:10px;padding:1rem;}}"""
DW_MAST = """<div class="wt-dw-ep-mast" role="region" aria-label="Shubh Diwali">
  <span class="wt-dw-ep-petal" style="left:12%;background:#ff6a00;animation-delay:0s"></span>
  <span class="wt-dw-ep-petal" style="left:28%;background:#ffb400;animation-delay:1.2s"></span>
  <span class="wt-dw-ep-petal" style="left:70%;background:#d61f0a;animation-delay:.6s"></span>
  <span class="wt-dw-ep-petal" style="left:86%;background:#ff8c42;animation-delay:1.8s"></span>
  <div class="wt-dw-ep-row">
    <svg class="wt-dw-ep-diya" viewBox="0 0 24 24" aria-hidden="true"><path class="wt-dw-ep-flame" d="M12 4c1.9 2.4 2.9 4.1 2.9 5.9a2.9 2.9 0 1 1-5.8 0c0-1.8 1-3.5 2.9-5.9z" fill="#ff7a00"/><path class="wt-dw-ep-flame" d="M12 6.6c1 1.3 1.5 2.2 1.5 3a1.5 1.5 0 1 1-3 0c0-.8.5-1.7 1.5-3z" fill="#ffd23e"/><path d="M3.5 12.5h17c0 3.6-3.8 6.2-8.5 6.2s-8.5-2.6-8.5-6.2z" fill="#b34a1a"/><path d="M3.5 12.5h17" stroke="#e8a33d" stroke-width="1.4" fill="none"/></svg>
    <span class="wt-dw-ep-txt"><span>शुभ दीवाली</span> · SHUBH DIWALI<span class="wt-dw-ep-sub">DIWALI WEEKEND SPECIAL · MARKETS CLOSED, LEARNING OPEN</span></span>
    <svg class="wt-dw-ep-diya" viewBox="0 0 24 24" aria-hidden="true"><path class="wt-dw-ep-flame" d="M12 4c1.9 2.4 2.9 4.1 2.9 5.9a2.9 2.9 0 1 1-5.8 0c0-1.8 1-3.5 2.9-5.9z" fill="#ff7a00"/><path class="wt-dw-ep-flame" d="M12 6.6c1 1.3 1.5 2.2 1.5 3a1.5 1.5 0 1 1-3 0c0-.8.5-1.7 1.5-3z" fill="#ffd23e"/><path d="M3.5 12.5h17c0 3.6-3.8 6.2-8.5 6.2s-8.5-2.6-8.5-6.2z" fill="#b34a1a"/><path d="M3.5 12.5h17" stroke="#e8a33d" stroke-width="1.4" fill="none"/></svg>
  </div>
</div>"""
FW_CSS = """.gold-hero{background:linear-gradient(180deg,#fbf3d3,#f8ecc0);border:1px solid var(--gold);border-radius:12px;padding:1.1rem 1rem 1.2rem;margin:1.2rem 0}
.gold-hero .gtag{display:block;font:700 .68rem Inter,sans-serif;letter-spacing:.16em;color:#9a7b12;margin-bottom:.35rem}
.gold-hero h3{margin-bottom:.4rem}
.gold-hero p{font-size:1rem}
.gstats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:.6rem;margin:.9rem 0}
.gstat{background:#fffdf4;border:1px solid #e3d29a;border-radius:10px;padding:.7rem .5rem;text-align:center}
.gstat small{display:block;font:700 .64rem Inter,sans-serif;letter-spacing:.08em;color:#5a6a60;text-transform:uppercase}
.gstat b{display:block;font:800 1.3rem/1.25 "Playfair Display","Noto Serif",Georgia,serif;color:var(--g);margin:.15rem 0;font-variant-numeric:lining-nums}
.gstat span{font:600 .78rem Inter,sans-serif;color:#5a6a60}
@media(max-width:640px){.gstats{grid-template-columns:1fr}.gstat b{font-size:1.45rem}}
table.fc{width:100%;border-collapse:collapse;margin:.9rem 0 .4rem;font-size:.95rem}
.fc th{font:700 .66rem Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#5a6a60;text-align:left;padding:.45rem .5rem;border-bottom:2px solid var(--gold)}
.fc th:last-child,.fc td:last-child{text-align:right}
.fc td{padding:.5rem;border-bottom:1px solid #e3d29a;vertical-align:baseline}
.fc td.bank{font-weight:700}
.fc td.num{font-weight:700;white-space:nowrap;font-variant-numeric:lining-nums}
.fc tr:last-child td{border-bottom:0}
@media(max-width:640px){table.fc{font-size:.88rem}}
.fnote{font:600 .82rem Inter,sans-serif;color:#5a6a60;line-height:1.5;margin:.5rem 0}
.fline{font-size:.98rem;line-height:1.6;margin:.45rem 0}
.fline b{color:var(--g)}
ul.tl{margin:0;padding:0;list-style:none}
ul.tl li{font-size:1.02rem;line-height:1.55;padding:.8rem 0 .8rem 1.8rem;border-bottom:1px solid #c9c2ae;position:relative}
ul.tl li::before{content:"◆";color:var(--gold);position:absolute;left:0;top:.9rem;font-size:.8rem}
ul.tl li b{color:var(--g)}
.diag{background:#fff;border:1px solid #d8d0b8;border-radius:10px;padding:1rem .8rem;margin:1rem 0}
.diag svg{width:100%;height:auto;display:block}
.diag svg text{font-variant-numeric:lining-nums}
.diag figcaption{font:600 .85rem Inter,sans-serif;color:#5a6a60;margin-top:.6rem;line-height:1.5}
.chips{display:flex;flex-wrap:wrap;gap:.5rem;margin:.8rem 0}
.chip{background:#fbf1d6;border:1px solid var(--gold);border-radius:999px;padding:.4rem .9rem;font:700 .85rem Inter,sans-serif;color:var(--ink)}
.wa-card{background:#e8f1ea;border:1px solid #bcd5c4;border-top:4px solid var(--g);border-radius:10px;padding:1.2rem;margin:1.4rem 0;display:flex;gap:1rem;align-items:flex-start}
.wa-logo{flex:none;width:52px;height:52px;border-radius:50%;background:#25d366;display:grid;place-items:center}
.wa-logo svg{width:30px;height:30px}
.wa-card h3{margin-bottom:.3rem}
.wa-card p{font-size:.98rem;color:#33453b}
.wa-btn{display:inline-block;margin-top:.7rem;background:#25d366;color:#fff;text-decoration:none;font:700 .92rem Inter,sans-serif;padding:.65rem 1.2rem;border-radius:999px}
.note{background:#fbf1d6;border:1px solid var(--gold);border-radius:10px;padding:1rem 1.2rem;font:600 .95rem/1.55 Inter,sans-serif;margin:1.2rem 0}
.note b{display:block;font:800 1.05rem "Playfair Display","Noto Serif",serif;margin-bottom:.2rem}
@media(min-width:900px){.pg[data-title="Fed Week"] .sty{padding:1.1rem 0;border-bottom:1px solid #c9c2ae;border-right:0}.pg[data-title="Fed Week"] .sty:last-child{border-bottom:0}}"""
FW_BODY = '''<p class="lead">Is hafte ki poori kahani ek hi cheez ke aas-paas ghoomi — America ka central bank, Federal Reserve. Neeche poora hafta, number aur diagram ke saath, simple words mein.</p>

<!-- GOLD HERO -->
<div class="gold-hero">
<span class="gtag">GOLD · IS HAFTE KI SABSE BADI KAHANI</span>
<h3>Gold: gira, phir wapas — aur aaj kahan hai?</h3>
<div class="gstats">
<div class="gstat"><small>Aaj · Kitco 11:41 AM ET</small><b>$3,735.10</b><span>per ounce</span></div>
<div class="gstat"><small>Subah · Reuters</small><b>~$3,763</b><span>per ounce</span></div>
<div class="gstat"><small>Delhi · 10g 24k</small><b>₹1,33,000</b><span>▼ ₹1,500 · Thu 10 Dec</span></div>
</div>
<figure class="diag" style="margin:.6rem 0">
<svg viewBox="0 0 560 220" role="img" aria-label="Gold: faisle se pehle 3794 dollar, faisle ke baad 3721 dollar 50 cent, COMEX settle 3858 dollar 80 cent">
<text x="70" y="30" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="16" font-weight="800" fill="#16241d">$3,794</text>
<text x="280" y="30" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="16" font-weight="800" fill="#16241d">$3,721.50</text>
<text x="490" y="30" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="16" font-weight="800" fill="#16241d">$3,858.80</text>
<polyline points="70,110 280,178 490,68" fill="none" stroke="#c9a227" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
<circle cx="70" cy="110" r="6" fill="#0f3d2e" stroke="#faf7f0" stroke-width="2"/>
<circle cx="280" cy="178" r="6" fill="#b3261e" stroke="#faf7f0" stroke-width="2"/>
<circle cx="490" cy="68" r="6" fill="#0f7b55" stroke="#faf7f0" stroke-width="2"/>
<text x="70" y="208" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="600" fill="#5a6a60">faisle se pehle</text>
<text x="280" y="208" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="600" fill="#5a6a60">faisle ke baad · −1%</text>
<text x="490" y="208" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="600" fill="#5a6a60">COMEX settle · +1.62%</text>
</svg>
<figcaption>Faisle se pehle $3,794 → faisle ke baad $3,721.50 → COMEX settle $3,858.80 → aaj ~$3,735–3,780.</figcaption>
</figure>
<h3 style="margin-top:1rem">Bade bank kya keh rahe hain</h3>
<table class="fc">
<tr><th>Bank</th><th>Anumaan</th><th>Kab tak</th></tr>
<tr><td class="bank">J.P. Morgan</td><td class="num">$4,500</td><td>Q4 2026 average</td></tr>
<tr><td class="bank">J.P. Morgan</td><td class="num">~$4,600</td><td>end-2027</td></tr>
<tr><td class="bank">Goldman Sachs</td><td class="num">$4,150 / $4,650</td><td>end-2026 / end-2027</td></tr>
<tr><td class="bank">Bank of America</td><td class="num">$4,000 / $4,813</td><td>Q4 2026 avg / 2027 avg</td></tr>
<tr><td class="bank">Citi</td><td class="num">$4,500 / $5,000</td><td>0–3 months / 6–12 months</td></tr>
<tr><td class="bank">Morgan Stanley</td><td class="num">$4,450</td><td>Q4 2026</td></tr>
<tr><td class="bank">UBS</td><td class="num">$5,200</td><td>next 12 months</td></tr>
</table>
<p class="fnote">Sabhi anumaan 30 Nov 2026 tak ke published reports se — Goldman Sachs 16 Nov, Bank of America 12 Oct, Citi 4 Nov.</p>
<p class="fline"><b>June mein JPM ne $6,000 kaha tha, July mein $4,500 kar diya</b> — bade bank bhi apna anumaan badalte rehte hain.</p>
<p class="fline"><b>Ye unka anumaan hai, WealthyTrees ki salah nahi — hum tips nahi dete.</b></p>
<p class="fline">Log kya dekhte hain: dollar, real interest rates, central-bank buying, ETF flows.</p>
</div>

<div class="sty">
<h3>Hafte ki kahani, din-ba-din</h3>
<ul class="tl">
<li><b>Somvaar, 7 Dec</b> — Market Week Ahead series shuru. Sensex <b class="up">+681 → 84,478</b> (+0.81%), Nifty <b class="up">+222 → 25,921</b> (+0.87%).</li>
<li><b>Mangalvaar, 8 Dec</b> — RBA ne rate <b>4.85%</b> par roka. Sensex <b class="dn">−71 → 84,407</b> (−0.08%), Nifty <b class="up">+14 → 25,935</b> (+0.05%).</li>
<li><b>Budhvaar, 9 Dec</b> — Fed eve. Sensex <b class="up">+106 → 84,512</b> (+0.13%), Nifty <b class="up">+28 → 25,963</b> (+0.11%).</li>
<li><b>Budhvaar, 9 Dec ki raat, 12:30 baje (10 Dec, 12:30 AM IST)</b> — Fed ne rate <b>+25 bps</b> badhaya → <b>4.00 – 4.25%</b>. Vote <b>12–0</b>. 2026 ki doosri hike.</li>
<li><b>Guruvaar, 10 Dec · shaam 3:30 baje</b> — Market band: Sensex <b class="dn">−673 → 83,840</b> (−0.80%), Nifty <b class="dn">−244 → 25,719</b> (−0.94%), Bank Nifty <b class="dn">−426 → 63,870</b> (−0.66%). Rupee <b>₹92.75</b>.</li>
<li><b>Guruvaar, 10 Dec · shaam 7 baje</b> — US CPI: headline <b>−0.1% / +3.7%</b>, core <b>+0.2% / +2.9%</b> — ummeed ke hisaab se.</li>
<li><b>Shukravaar, 11 Dec</b> — Market reaction shaam ko aayega — shaam ki reel aur close post mein.</li>
</ul>
<p class="why"><b>EK ZAROORI BAAT</b> Guruvaar ko market CPI se pehle band hua — isliye din ki giravat Fed ki kahani hai, CPI ki nahi.</p>
</div>

<div class="sty">
<h3>Fed rate: kya badla?</h3>
<figure class="diag">
<svg viewBox="0 0 560 190" role="img" aria-label="Fed rate 3.75 se 4.00 pratishat se badhkar 4.00 se 4.25 pratishat hua, 25 basis points ki hike">
<rect x="16" y="64" width="240" height="84" rx="10" fill="#ffffff" stroke="#d8d0b8"/>
<rect x="304" y="64" width="240" height="84" rx="10" fill="#0f3d2e"/>
<text x="136" y="92" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="700" letter-spacing="2" fill="#5a6a60">PEHLE</text>
<text x="424" y="92" text-anchor="middle" font-family="Inter,sans-serif" font-size="11" font-weight="700" letter-spacing="2" fill="#e0b04f">AB</text>
<text x="136" y="128" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="30" font-weight="800" fill="#16241d">3.75% – 4.00%</text>
<text x="424" y="128" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="30" font-weight="800" fill="#f5c26b">4.00% – 4.25%</text>
<rect x="238" y="26" width="84" height="28" rx="14" fill="#c9a227"/>
<text x="280" y="45" text-anchor="middle" font-family="Inter,sans-serif" font-size="14" font-weight="700" fill="#0b2e22">+25 bps</text>
<line x1="264" y1="106" x2="296" y2="106" stroke="#c9a227" stroke-width="3"/>
<polygon points="298,106 288,99 288,113" fill="#c9a227"/>
</svg>
<figcaption>Fed ne apna target rate 25 basis points badhaya — 3.75% – 4.00% se 4.00% – 4.25%.</figcaption>
</figure>
<div class="chips"><span class="chip">Vote: 12–0 · sab ekmat</span><span class="chip">2026 ki doosri hike</span></div>
</div>

<div class="sty">
<h3>Dot plot: 2027 mein rate kahan dikhta hai?</h3>
<p>Fed ke officers ka anumaan — beech wala number (median).</p>
<figure class="diag">
<svg viewBox="0 0 560 260" role="img" aria-label="Dot plot median: 2026 me 4.1, 2027 me 4.6, 2028 me 4.1, 2029 me 3.6, lambe samay me 3.4 pratishat">
<text x="60" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="17" font-weight="800" fill="#16241d">4.1%</text>
<text x="160" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="17" font-weight="800" fill="#16241d">4.6%</text>
<text x="260" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="17" font-weight="800" fill="#16241d">4.1%</text>
<text x="360" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="17" font-weight="800" fill="#16241d">3.6%</text>
<text x="460" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="17" font-weight="800" fill="#16241d">3.4%</text>
<line x1="16" y1="87" x2="544" y2="87" stroke="#c9a227" stroke-width="1.5" stroke-dasharray="5 4"/>
<rect x="28" y="87" width="64" height="123" fill="#0f7b55"/>
<rect x="128" y="72" width="64" height="138" fill="#c9a227"/>
<rect x="228" y="87" width="64" height="123" fill="#0f7b55"/>
<rect x="328" y="102" width="64" height="108" fill="#0f7b55"/>
<rect x="428" y="108" width="64" height="102" fill="#0f7b55"/>
<line x1="16" y1="210" x2="544" y2="210" stroke="#c9c2ae" stroke-width="1.5"/>
<text x="60" y="238" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">2026</text>
<text x="160" y="238" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">2027</text>
<text x="260" y="238" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">2028</text>
<text x="360" y="238" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">2029</text>
<text x="460" y="238" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">Lamba samay</text>
</svg>
<figcaption>2027 ka median September mein 4.1% tha, ab 4.6% hai. 2027 ke liye 9 officers ko 2 aur hikes dikhte hain, 8 ko 3. Dashed line September ka median dikhati hai.</figcaption>
</figure>
</div>

<div class="sty">
<h3>Sensex: is hafte din-ba-din</h3>
<figure class="diag">
<svg viewBox="0 0 560 280" role="img" aria-label="Sensex hafte bhar: Somvaar plus 681, Mangalvaar minus 71, Budhvaar plus 106, Guruvaar minus 673 points">
<text x="80" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="16" font-weight="800" fill="#16241d">+681</text>
<text x="210" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="16" font-weight="800" fill="#16241d">−71</text>
<text x="340" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="16" font-weight="800" fill="#16241d">+106</text>
<text x="470" y="34" text-anchor="middle" font-family="Playfair Display,Noto Serif,Georgia,serif" font-size="16" font-weight="800" fill="#16241d">−673</text>
<line x1="20" y1="150" x2="540" y2="150" stroke="#c9c2ae" stroke-width="1.5" stroke-dasharray="5 4"/>
<rect x="44" y="50" width="72" height="100" fill="#0f7b55"/>
<rect x="174" y="150" width="72" height="10.4" fill="#b3261e"/>
<rect x="304" y="134.4" width="72" height="15.6" fill="#0f7b55"/>
<rect x="434" y="150" width="72" height="98.8" fill="#b3261e"/>
<text x="80" y="272" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">Som · 7 Dec</text>
<text x="210" y="272" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">Mangal · 8 Dec</text>
<text x="340" y="272" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">Budh · 9 Dec</text>
<text x="470" y="272" text-anchor="middle" font-family="Inter,sans-serif" font-size="12" font-weight="600" fill="#5a6a60">Guru · 10 Dec</text>
</svg>
<figcaption>Points mein change, din ke close par. Hafta +681 se shuru hua, −673 par band hua.</figcaption>
</figure>
</div>

<div class="sty">
<h3>US CPI: mehngai ka number</h3>
<p>Headline <b>−0.1%</b> / <b>+3.7%</b>, core <b>+0.2%</b> / <b>+2.9%</b> — bilkul ummeed ke hisaab se. Petrol <b>−8.6%</b> — isliye headline gira; core abhi bhi Fed ke 2% target se upar hai.</p>
</div>

<div class="sty">
<h3>Iska matlab kya hai?</h3>
<ul class="tl">
<li><b>Rate upar + 2027 mein 2 aur hikes ka signal →</b> dollar mazboot.</li>
<li><b>Dollar mazboot →</b> gold aur rupee par pressure.</li>
<li><b>CPI ummeed ke hisaab se →</b> Fed ka plan badla nahi.</li>
</ul>
<p class="why"><b>YAAD RAKHO</b> Ye sirf samajh hai — koi tip nahi.</p>
</div>

<div class="wa-card">
<div class="wa-logo"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#fff"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg></div>
<div>
<h3>Hamara WhatsApp channel</h3>
<p>Roz subah THE 9:15 paper yahan circulate karte hain — paper ke saath summary aur badi khabar bhi dete hain. Ye hamari community hai — join karein, free hai.</p>
<a class="wa-btn" href="https://whatsapp.com/channel/0029VbESBbl9MF8sTPAF8P11" target="_blank" rel="noopener">Join our WhatsApp channel →</a>
</div>
</div>

<div class="note"><b>Ek din ke liye</b>Ye tab sirf Edition 34 (Fri 11 Dec) mein aayega, aur Friday ki market reaction ke baad band ho jayega. Friday ki reaction shaam ki reel aur close post mein aayegi.</div>

'''
mast = (f'<header class="mast"><div class="m-l"><img src="/assets/logo-dark.svg" alt=""><span class="m-wt">WealthyTrees</span></div>'
        f'<div class="m-c"><small>WEALTHYTREES</small><h1 class="mh">THE 9:15</h1></div><span>{e(edno)}</span></header>'
        + (DH_MAST if TODAY == DH_DATE else "")
        + (DW_MAST if TODAY == DW_DATE else "")
        + f'<p class="tagl">The Morning Paper — Markets, simplified. In 2 minutes.</p>')
pages = [f'<section class="pg first" id="p1" data-title="Front Page">{mast}<div class="in">{p1}</div>'
         f'<footer><span>wealthytrees.online · PAGE 1 OF {OF}</span><span>EDUCATION ONLY · NOT INVESTMENT ADVICE</span></footer></section>']
def stories(lst, k_show=2, first_w=True, glance_html=""):
    items = "".join(story(i, first_w and k == 0).replace('class="sty"', 'class="sty%s"' % (" dx" if k >= k_show else ""), 1) for k, i in enumerate(lst))
    total = len(lst) + (1 if glance_html else 0)
    if total == 2:
        items += filler()
    if len(lst) == 0:
        items += filler(1)  # empty page: fill with the next Market Word, not the same one as a 2-item page
    return '<div class="stories">' + items + glance_html + '</div>'
WORDS = [
 ("Circuit breaker", "A pause button for the market. If an index falls too far, too fast, trading stops for a while so everyone can calm down.", "/learn/beginner/module-1.html"),
 ("Market cap", "A company\u2019s total value on the stock market. One share\u2019s price, times all the shares. It tells you the size of a company, not the quality.", "/learn/beginner/module-2.html"),
 ("P/E ratio", "Price divided by earnings per share. It tells you how much you pay for every \u20b91 the company earns.", "/learn/beginner/module-3.html"),
 ("Sensex", "Thirty big, well-established companies on the Bombay Stock Exchange. India\u2019s oldest index.", "/learn/beginner/module-1.html"),
 ("Dividend", "A share of a company\u2019s profit, paid out to shareholders. It is usually paid in cash, per share. Not every company pays one.", "/learn/beginner/module-2.html"),
 ("Nifty 50", "The fifty largest companies on the National Stock Exchange. The most-watched gauge of the Indian market.", "/learn/beginner/module-1.html"),
 ("IPO", "Initial Public Offering: the first time a company sells its shares to the public. That is when it lists on the exchange.", "/learn/beginner/module-1.html"),
]
def filler(off=0):
    t, d, u = WORDS[(n + off) % len(WORDS)]
    return (f'<article class="sty fill"><small class="tag">SPROUT\u2019S MARKET WORD</small><h3>{e(t)}</h3>'
            f'<p class="s-lg">{e(d)}</p><p class="src"><a href="{e(u)}">Learn \u2192</a></p></article>')
pages.append(page(2, "MARKETS", "Markets", stories((eq[1:5] or eq[:1])) + quiz(0), "Markets"))
pages.append(page(3, "INDIA &amp; ECONOMY", "India &amp; Economy", stories(ec[:3], glance_html=glance()) + quiz(1), "India & Economy"))
pages.append(page(4, "COMMODITIES &amp; WORLD", "Commodities &amp; World",
    f'<div class="strip">{card("Gold","GOLD")}{card("Crude WTI","CRUDE")}{card("USD/INR")}{card("S&P 500")}</div>'
    + stories((cm[:2] + us[:2]), 2, False) + quiz(2), "Commodities & World"))
wa = "https://wa.me/?text=" + urllib.parse.quote("THE 9:15 — The Morning Paper. Markets, simplified. In 2 minutes. https://wealthytrees.online/the915", safe="")
steps = "".join(f'<div class="st"><span>{k+1}</span><div><h3>{e(s[0])}</h3><p>{e(s[1])}</p></div></div>' for k, s in enumerate(ex["steps"]))
if FW:
    pages.append(page(5, "FED WEEK · EK DIN KE LIYE", "Fed Week: poora hafta, ek jagah", FW_BODY, "Fed Week"))
pages.append(page(SL_P, "SPROUT’S LESSON", e(ex["title"]),
    f'<div class="xwrap"><div class="xl"><p class="lead">{e(ex["intro"])}</p><p class="why one"><b>THE ONE-LINE VERSION</b> {e(ex["oneline"])}</p><a class="share cta9" href="{e(ex.get("learn", "/pages/learn.html"))}">Learn this properly, free →</a> <a class="share" style="margin-top:.9rem" href="{wa}" rel="noopener">Share this paper on WhatsApp</a></div><div class="xr">{steps}</div></div>', "Sprout’s Lesson"))

CSS = open(f"{R}/scripts/edition.css").read() + open(f"{R}/scripts/edition-desk.css").read() + open(f"{R}/scripts/tools.css").read() + open(f"{R}/scripts/mobile.css").read() + open(f"{R}/scripts/quiz.css").read() + (DH_CSS if TODAY == DH_DATE else "") + (DW_CSS if TODAY == DW_DATE else "") + (FW_CSS if FW else "")
titles = ["Front Page", "Markets", "India & Economy", "Commodities & World", "Sprout’s Lesson"]
if FW:
    titles.insert(4, "Fed Week")
util = ('<div class="util"><a href="/" aria-label="WealthyTrees home">←<span class="ut"> WealthyTrees</span></a><nav class="tabs9">'
        + "".join(f'<button data-go="{k}">{e(t)}</button>' for k, t in enumerate(titles))
        + '</nav><span class="arr"><button id="pv" aria-label="Previous page">←</button><button id="nx" aria-label="Next page">→</button></span></div>')
JS = """(function(){var p=[].slice.call(document.querySelectorAll('.pg')),m=document.querySelector('main'),q=matchMedia('(min-width:900px)'),b=[].slice.call(document.querySelectorAll('.tabs9 button')),i=0;
function show(n,w){i=Math.max(0,Math.min(4,n));p.forEach(function(s,k){s.classList.toggle('on',k===i)});b.forEach(function(x,k){x.classList.toggle('on',k===i)});if(w)history.replaceState(null,'','#p'+(i+1));window.scrollTo(0,0)}
function init(){m.classList.toggle('flip',q.matches);if(q.matches){var h=/^#p([1-5])$/.exec(location.hash);show(h?h[1]-1:i,0)}}
document.addEventListener('click',function(ev){var g=ev.target.closest('[data-go]');if(g&&q.matches){ev.preventDefault();show(+g.getAttribute('data-go'),1)}});
document.getElementById('pv').onclick=function(){show(i-1,1)};document.getElementById('nx').onclick=function(){show(i+1,1)};
document.addEventListener('keydown',function(ev){if(!q.matches)return;if(ev.key==='ArrowRight')show(i+1,1);if(ev.key==='ArrowLeft')show(i-1,1)});
q.addEventListener?q.addEventListener('change',init):0;init()})();"""
if FW:
    JS = JS.replace("Math.min(4,n)", "Math.min(5,n)").replace("/^#p([1-5])$/", "/^#p([1-6])$/")
JS += open(f"{R}/scripts/tools.js").read()
JS += """document.addEventListener('click',function(ev){var b=ev.target.closest('.quiz .qo button');if(!b)return;var q=b.closest('.quiz');if(q.classList.contains('done'))return;q.classList.add('done');var a=+q.getAttribute('data-a'),i=+b.getAttribute('data-i');[].forEach.call(q.querySelectorAll('.qo button'),function(x,k){if(k===a)x.classList.add('ok');else if(k===i)x.classList.add('no')});var w=q.querySelector('.qw');w.hidden=false;w.insertAdjacentText('afterbegin',(i===a?'Correct. ':'Not quite. '))});"""
GA_TAG = '<!-- Google tag (gtag.js) --><script async src="https://www.googletagmanager.com/gtag/js?id=G-4YSB382RQ0"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-4YSB382RQ0");</script>'
# Structured data (SEO/AEO/GEO bundle, 14 Dec 2026): every edition is a
# NewsArticle so search and AI engines can identify the paper, its date and
# publisher without guessing. json.dumps keeps headline quoting safe.
SCHEMA = '<script type="application/ld+json">' + json.dumps({
    "@context": "https://schema.org", "@type": "NewsArticle",
    "headline": f"THE 9:15 \u00b7 {edno} \u00b7 WealthyTrees",
    "description": f"{lead['title']}. Markets, simplified. In 2 minutes.",
    "datePublished": now.strftime("%Y-%m-%dT07:15:00+05:30"),
    "dateModified": now.strftime("%Y-%m-%dT07:15:00+05:30"),
    "author": {"@type": "Organization", "name": "WealthyTrees", "url": "https://wealthytrees.online/"},
    "publisher": {"@type": "Organization", "name": "WealthyTrees",
                  "logo": {"@type": "ImageObject", "url": "https://wealthytrees.online/assets/logo.svg"}},
    "mainEntityOfPage": "https://wealthytrees.online/pages/the-915",
    "image": "https://wealthytrees.online/assets/og-card.png?v=2",
    "inLanguage": "en-IN", "isAccessibleForFree": True}, ensure_ascii=False) + '</script>'
out = (f'<!doctype html><html lang="en"><head>' + GA_TAG + f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
       f'<title>THE 9:15 · {e(edno)} · WealthyTrees</title><meta name="description" content="{e(lead["title"])}. Markets, simplified. In 2 minutes.">'
       f'<link rel="icon" href="/assets/logo.svg"><link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@700&family=Noto+Serif:wght@600;700&family=Playfair+Display:wght@800;900&family=Inter:wght@400;600&display=swap" rel="stylesheet">'
       '<link rel="canonical" href="https://wealthytrees.online/pages/the-915"><meta property="og:type" content="website"><meta property="og:site_name" content="WealthyTrees">'
       '<meta property="og:title" content="THE 9:15 · The Morning Paper by WealthyTrees"><meta property="og:description" content="Yesterday’s closing prices, short market stories and a daily lesson. Free every weekday. Education only.">'
       '<meta property="og:url" content="https://wealthytrees.online/pages/the-915"><meta property="og:image" content="https://wealthytrees.online/assets/og-card.png?v=2"><meta name="twitter:card" content="summary">'
       f'{SCHEMA}<style>{CSS}</style><link rel="stylesheet" href="/css/sprout-ai.css?v=5"></head><body>{util}<main>{"".join(pages)}</main><script>{JS}</script><script src="/js/sprout-ai.js?v=5" defer></script></body></html>')
os.makedirs(f"{R}/pages", exist_ok=True); os.makedirs(f"{R}/edition", exist_ok=True)
open(f"{R}/pages/the-915.html", "w").write(out)
open(f"{R}/edition/{now.strftime('%Y-%m-%d')}.html", "w").write(out)
# Sitemap: keep the new edition listed (idempotent — skips if already there).
_ed_url = f"https://wealthytrees.online/edition/{TODAY}.html"
_sm_p = f"{R}/sitemap.xml"
_sm = open(_sm_p).read()
if _ed_url not in _sm:
    open(_sm_p, "w").write(_sm.replace("</urlset>", f"<url><loc>{_ed_url}</loc></url>\n</urlset>"))
    print("sitemap: added", _ed_url)
print("built edition", n, now.isoformat())
