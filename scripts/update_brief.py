"""Daily WealthyTrees brief: fetch headlines + market numbers, summarize with Claude, write JSON."""
import html, json, os, re, sys, time, gzip, http.cookiejar, urllib.parse, urllib.request, urllib.error, xml.etree.ElementTree as ET
from datetime import datetime, timezone, timedelta

OUT = "data/brief.json"
MODEL = "claude-haiku-5-5"
UA = {"User-Agent": "Mozilla/5.0 (WealthyTrees daily brief bot)"}
FEEDS = {
    "Economic Times": "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
    "Mint": "https://www.livemint.com/rss/markets",
    "Business Standard": "https://www.business-standard.com/rss/markets-106.rss",
    "RBI": "https://www.rbi.org.in/pressreleases_rss.xml",
}
GN = "https://news.google.com/rss/search?hl=en-IN&gl=IN&ceid=IN:en&q="
GOOGLE_FEEDS = {  # Google News search feeds: headline + publisher, work from servers
    "gn1": GN + "Sensex+Nifty+when:1d",
    "gn2": GN + "Indian+stock+market+when:1d",
    "gn3": GN + "gold+silver+price+India+when:1d",
    "gn4": GN + "crude+oil+rupee+RBI+when:1d",
    "gn5": GN + "Wall+Street+S%26P+500+Nasdaq+when:1d",
    "gn6": GN + "Federal+Reserve+US+economy+markets+when:1d",
    "gn7": GN + "WPI+OR+wholesale+inflation+India+when:1d",
    "gn8": GN + "RBI+repo+rate+interest+rate+India+when:1d",
}
SYMBOLS = [("NIFTY 50", "^NSEI", "{:,.0f}"), ("SENSEX", "^BSESN", "{:,.0f}"),
           ("GOLD $/oz", "GC=F", "{:,.0f}"), ("CRUDE WTI", "CL=F", "${:,.1f}"),
           ("USD/INR", "USDINR=X", "{:.2f}"),
           ("S&P 500", "^GSPC", "{:,.0f}"), ("NASDAQ", "^IXIC", "{:,.0f}"), ("DOW", "^DJI", "{:,.0f}")]

def cut_words(s, n=200):
    """Truncate to at most n chars at a word boundary, with an ellipsis if cut.
    Stops stories being cut mid-word (e.g. '...poised', '...soon aft')."""
    s = (s or "").strip()
    if len(s) <= n:
        return s
    cut = s[:n].rsplit(" ", 1)[0]
    return cut + "\u2026"


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25).read()

# Auto-generated stock live-price pages, not news. They flood the ET markets
# feed (all 8 slots) and would crowd real stories out of the brief.
SKIP_PHRASES = ("share price live updates", "stock live updates", "live updates: ")
# --- Advice-headline filter (17 Dec 2026, widened 19 Dec 2026) ---
# Widened after Edition 39's lead: a brokerage 'bullish on Shalimar Paints,
# 18-20% upside' story passed because the vocabulary only knew buy/sell.
# Now also: bullish/bearish on, % upside/downside, target price (either
# order), rating words (overweight/outperform/buy rating), multibagger,
# stock picks, brokerage/analyst recommend. Still narrow: 'RBI inflation
# target', 'SEBI recommends disclosure', 'buyback' survive (tested).
# WealthyTrees is not SEBI-registered: no buy/sell ratings, own or third-party.
# Edition 38 Page 2 carried ET's "Market Trading Guide: Lupin, Allied Blenders
# among 5 stocks to buy on..." -- the only guard was the AI prompt saying
# "no buy/sell advice", which does not stop a raw headline being picked, and
# the no-AI fallback had no filter at all. Drop advice headlines at fetch
# time (headlines()), before both the AI pick and the fallback pick.
# Patterns are deliberately narrow: "buyback", "buyers", "why India buys gold"
# and "RBI buys dollars" are news, not advice, and must survive.
ADVICE_RE = re.compile(
    r"\b(stocks?|shares?|scrips?) to (buy|sell)\b"
    r"|\b(buy|sell) (call|recommendation)s?\b"
    r"|\btrading guide\b"
    r"|\btop (stock )?picks?\b"
    r"|\bprice targets?\b"
    r"|\b(accumulate|add on dips)\b"
    r"|\brecommends? (buying|selling|a buy|a sell)\b"
    r"|\b(bullish|bearish) on\b|\b\d+(\.\d+)?\s?%?\s*(upside|downside)\b|\b(upside|downside) (potential|of)\b|\btarget price\b|\b(overweight|underweight|outperform|underperform)\b|\bmultibagger\b|\bstock picks?\b|\b(buy|sell|hold) rating\b|\brated (buy|sell|hold)\b|\b(brokerage|broker|analyst)s?\b[^.]{0,40}\b(recommend\w*|bullish|bearish)\b|\bstock recommendations?\b"
    r"|\b(buy|sell) (now|today)\b.*\b(stock|share)s?\b", re.I)

def advice_headline(title):
    """True if this headline is third-party buy/sell advice, not news."""
    return bool(ADVICE_RE.search(title or ""))

def drop_advice_headlines(items):
    kept = []
    for x in items:
        if advice_headline(x.get("title", "")):
            print(f"dropped advice headline: {x['title'][:90]}")
        else:
            kept.append(x)
    return kept



def headlines():
    items, seen = [], set()
    allfeeds = [(n, u, False) for n, u in FEEDS.items()] + [(n, u, True) for n, u in GOOGLE_FEEDS.items()]
    for name, url, google in allfeeds:
        count = 0
        try:
            root = ET.fromstring(get(url))
            for it in root.iter("item"):
                t = (it.findtext("title") or "").strip()
                l = (it.findtext("link") or "").strip()
                src = name
                if google:
                    src = (it.findtext("source") or "Google News").strip()
                    t = re.sub(r"\s+-\s+[^-]+$", "", t)
                    # Google News has no real summary; its description is
                    # "headline + source". Keep it so the fallback summary
                    # differs from the title (the paper drops summary==title).
                    d = cut_words(html.unescape(re.sub(r"<[^>]+>", "", it.findtext("description") or "")).replace("\xa0", " ").strip(), 200)
                else:
                    d = cut_words(re.sub(r"<[^>]+>", "", it.findtext("description") or ""), 200)
                key = t.lower()[:60]
                if any(p in t.lower() for p in SKIP_PHRASES):
                    continue
                if advice_headline(t):
                    print(f"dropped advice headline: {t[:90]}")
                    continue
                if t and l and key not in seen:
                    seen.add(key)
                    items.append({"source": src, "title": t, "desc": d, "url": l})
                    count += 1
                if count >= 8:
                    break
            print(f"feed ok: {name}: {count} items")
        except Exception as e:
            print(f"feed failed: {name}: {e}", file=sys.stderr)
    return items


# --- Stale inflation-print guard (14 Dec 2026, user-approved WPI picker fix) ---
# WPI/CPI for month M are released in mid M+1 (WPI ~14th, CPI ~12th). The
# pipeline kept picking up recirculated/preview headlines quoting an older
# month's figure (e.g. October WPI 12.29% still being picked after the
# November print was due), and the paper printed it as the latest number.
# Rule: a WPI/CPI headline that names only a month older than the latest
# expected print is dropped before the AI pick and the fallback pick, so it
# can never reach the paper. A headline naming the latest month (even if it
# also mentions the previous month for comparison) is kept. A headline with
# no month named is kept -- it cannot be proved stale -- and the AI prompt
# below tells the writer to label any previous-month figure with its month.
MONTHS = {m: i + 1 for i, m in enumerate(
    ("january", "february", "march", "april", "may", "june", "july",
     "august", "september", "october", "november", "december"))}
MONTHS.update({m[:3]: n for m, n in list(MONTHS.items())})
# "may" is also a modal verb ("WPI may rise") -- never treat it as a month,
# or fresh headlines would be dropped as stale. May prints simply skip the guard.
del MONTHS["may"]

def latest_print_month(today, release_day):
    """(year, month) of the newest WPI/CPI print expected to exist today."""
    y, m = today.year, today.month
    # On/after the release day, last month's print exists; before it, the
    # newest print is the month before last.
    back = 1 if today.day >= release_day else 2
    m -= back
    while m < 1:
        m += 12; y -= 1
    return (y, m)

def _named_months(text, today):
    """Months named in text, as (year, month); a named month ahead of today
    (e.g. 'December' read in January) belongs to the previous year."""
    out = set()
    for w in re.findall(r"[a-z]+", text.lower()):
        if w in MONTHS:
            m = MONTHS[w]
            y = today.year - 1 if m > today.month else today.year
            out.add((y, m))
    return out

def stale_data_print(item, today=None):
    """True if this headline reports only a stale WPI/CPI month."""
    today = today or datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
    text = (item.get("title", "") + " " + item.get("desc", "")).lower()
    for keys, release_day in ((("wpi", "wholesale"), 14), (("cpi", "consumer price"), 12)):
        if not any(k in text for k in keys):
            continue
        named = _named_months(text, today)
        if named and max(named) < latest_print_month(today, release_day):
            return True
    return False

def drop_stale_data_prints(items, today=None):
    kept = []
    for x in items:
        if stale_data_print(x, today):
            print(f"dropped stale WPI/CPI headline: {x['title'][:90]}")
        else:
            kept.append(x)
    return kept

def old_ticker():
    try:
        return json.load(open(OUT, encoding="utf-8")).get("ticker", [])
    except Exception:
        return []

# --- Price-box close guard (16 Dec 2026) ---
# The paper's price box is a LATEST CLOSE box, but ticker() used to take
# Yahoo meta regularMarketPrice + chartPreviousClose. chartPreviousClose is
# NOT yesterday's close (it is the close before the requested range), and
# regularMarketPrice for ^BSESN / USDINR=X is an average/offshore snapshot,
# not the close: Edition 36 printed Sensex 84,350 (actual close 84,602.55)
# and rupee 92.75 "weaker" (actual 92.18, stronger); Edition 37 printed
# Sensex 84,489 (actual 84,459.91) and rupee 92.38 (actual 91.99).
# Guard: cross-check the snapshot against the last COMPLETED daily candle
# closes from yahoo_rows() (which drops a still-running session, and whose
# meta-filled rows are excluded here -- a fill is the same snapshot in
# disguise). If they disagree beyond tolerance, the completed closes win.
# Value and % change always come from the same two closes, so the printed
# direction can never disagree with the printed value.
GUARD_TOL = {"USD/INR": 0.001}   # 0.10%; everything else 0.05%
GUARD_TOL_DEFAULT = 0.0005
GUARD_MAX_AGE_DAYS = 5           # older than this: candle data is broken, keep snapshot

def guarded_close(name, snapshot, closes):
    """closes: [(date, close), ...] actual completed candles, oldest first.
    Returns (value, prev, guarded) -- the pair the box must print."""
    if len(closes) < 2:
        return snapshot, None, False
    (d_last, last), (d_prev, prev) = closes[-1], closes[-2]
    tol = GUARD_TOL.get(name, GUARD_TOL_DEFAULT)
    if snapshot and abs(snapshot / last - 1) <= tol:
        return last, prev, False
    print(f"price guard: {name} snapshot {snapshot} != last completed close "
          f"{last} ({d_last}); printing completed closes {last} vs {prev} ({d_prev})",
          file=sys.stderr)
    return last, prev, True


# --- Price guard v2: candle-date freshness (17 Dec 2026) ---
# v1 (16 Dec) cross-checked the snapshot against the last completed candle,
# but never checked the candle's DATE. Edition 38 (Thu 17 Dec) printed
# Tuesday's closes as Wednesday's: gold $3,738 +1.31%, crude $76.08 -1.86%,
# USD/INR 92.18 "stronger" -- Yahoo's last GC=F/CL=F/USDLINR=X candle at the
# 07:15 IST build was dated Tue 15 Dec, and a stale-but-consistent pair
# passed every v1 check (GUARD_MAX_AGE_DAYS=5). The brief ticker even
# printed Tue Sensex 84,460 / Nifty 25,901 as the latest close.
# v2 rule: the last completed candle must be dated the previous weekday
# (the close this morning's paper claims to print). If it is not, the value
# is OMITTED and a warning printed -- stale is never dressed as fresh, and
# the snapshot is never substituted (Editions 36/37: the Sensex/rupee
# snapshot is an average/offshore price, not the close). A market holiday
# on the expected day also omits + warns: safe failure, fix by hand that
# morning, rather than a wrong direction in print.
def expected_close_date(today):
    """Previous weekday: the close a morning build must be printing."""
    d = today - timedelta(days=1)
    while d.weekday() >= 5:
        d -= timedelta(days=1)
    return d.isoformat()

def guarded_close_v2(name, snapshot, closes, today):
    """Returns (value, prev, status). status: 'ok' (candle fresh, snapshot
    agrees), 'guarded' (candle fresh, snapshot disagreed, candle printed),
    'stale' (last candle is not the expected close -- omit, value None),
    'no_candles' (omit, value None)."""
    if len(closes) < 2:
        print(f"price guard v2: {name} no completed candles; omitting", file=sys.stderr)
        return None, None, "no_candles"
    (d_last, last), (d_prev, prev) = closes[-1], closes[-2]
    exp = expected_close_date(today)
    if d_last != exp:
        print(f"price guard v2: {name} last completed candle {d_last}, expected "
              f"{exp}; OMITTING rather than printing a stale close", file=sys.stderr)
        return None, None, "stale"
    tol = GUARD_TOL.get(name, GUARD_TOL_DEFAULT)
    if snapshot and abs(snapshot / last - 1) <= tol:
        return last, prev, "ok"
    print(f"price guard v2: {name} snapshot {snapshot} != last completed close "
          f"{last} ({d_last}); printing completed closes {last} vs {prev} ({d_prev})",
          file=sys.stderr)
    return last, prev, "guarded"

def same_as_prior(value, change, prior):
    """Stale-value tripwire: True if this pair is identical to the prior
    edition's printed pair (the Edition 38 gold/crude/rupee signature)."""
    if not prior:
        return False
    try:
        pv = float(str(prior.get("value", "")).replace(",", "").replace("$", ""))
    except Exception:
        return False
    return abs(pv - value) <= max(0.51, abs(value) * 0.0002)  # prior value is display-rounded and abs(float(prior.get("change", 999)) - change) < 0.005

def ticker():
    out = []
    today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date()
    for name, sym, fmt in SYMBOLS:
        try:
            u = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym.replace('^','%5E')}?range=1d&interval=1d"
            m = json.loads(get(u))["chart"]["result"][0]["meta"]
            p = float(m["regularMarketPrice"])
            fill_dates, closes = [], []
            try:
                rows = yahoo_rows(sym, fill_dates=fill_dates)
                closes = [(d, rows[d]["close"]) for d in sorted(rows) if d not in fill_dates]
            except Exception as e:
                print(f"price guard: {name} candle fetch failed ({e}); keeping snapshot", file=sys.stderr)
            value, prev, status = guarded_close_v2(name, p, closes, today)
            if value is None:
                continue  # stale/missing candle: omit, never print stale as fresh
            change = round((value - prev) / prev * 100, 2)
            prior = {t.get("name"): t for t in old_ticker()}.get(name)
            if same_as_prior(value, change, prior):
                print(f"price guard v2: WARNING {name} {value} {change:+.2f}% identical to prior edition -- check for a stale feed", file=sys.stderr)
            out.append({"name": name, "value": fmt.format(value), "change": change})
        except Exception as e:
            print(f"quote failed: {name}: {e}", file=sys.stderr)
    return out

PROMPT = """You write the daily brief for WealthyTrees, an educational site on Indian markets for students and new investors.
From the numbered headlines below, pick the 8 to 10 most important for Indian equity, commodity, economy and US market news. Include at least 2 US items when available. Use different sources where possible.
For each, return JSON with: "n" (the headline number), "category" (Equity, Commodity, Economy or US Markets), "title" (your own short rewrite, max 12 words), "summary" (a proper 3-4 sentence plain-English explanation in your own words: what happened, the key numbers or facts, and the context a new reader needs — about 70-90 words, not one line), "why" (one or two sentences on why it matters or the concept behind it).
Rules: for WPI/CPI/inflation data, only the newest month's print is news; if a headline quotes an earlier month's figure, label it with that month (e.g. 'October WPI was 12.29%') and never present it as the latest number; never copy wording from the headlines or descriptions; no buy/sell advice, no tips, no price targets, no predictions; neutral tone; only state facts present in the input.
Return ONLY a JSON array, no other text.

HEADLINES:
"""

CHARTS = {
    "Nifty 50": "^NSEI", "Sensex": "^BSESN", "Bank Nifty": "^NSEBANK",
    "Nifty IT": "^CNXIT", "Nifty Pharma": "^CNXPHARMA", "Nifty Auto": "^CNXAUTO", "Nifty Metal": "^CNXMETAL",
    "India VIX": "^INDIAVIX",
    "S&P 500": "^GSPC", "Nasdaq": "^IXIC", "Dow": "^DJI",
    "Gold": "GC=F", "Silver": "SI=F", "Crude WTI": "CL=F", "Brent": "BZ=F", "Natural Gas": "NG=F", "Copper": "HG=F",
    "USD/INR": "USDINR=X",
}
# Yahoo has no history for some Nifty sectors and NSE blocks GitHub servers, so fall back to a tracking ETF (first that works).
ETF_FALLBACK = {"Nifty Auto": ["AUTOBEES.NS", "AUTOIETF.NS"], "Nifty Metal": ["METALIETF.NS", "METALBEES.NS"]}
CHARTS_OUT = "data/charts.json"

NIFTY_IDX = {"Nifty Auto": "NIFTY AUTO", "Nifty Metal": "NIFTY METAL"}

def live_price(sym):
    u = f"https://query1.finance.yahoo.com/v8/finance/chart/{sym.replace('^','%5E')}?range=1d&interval=1d"
    return float(json.loads(get(u))["chart"]["result"][0]["meta"]["regularMarketPrice"])

def scale_to_index(rows, sym):
    """ETF prices are on a different scale from the index, so rescale them to the index level (shape stays the same)."""
    last = rows[max(rows)]["close"]
    f = live_price(sym) / last
    for r in rows.values():
        for k in ("open", "high", "low", "close"):
            r[k] = round(r[k] * f, 2)
    return rows

def clean_rows(rows, name):
    """Drop impossible rows and clamp wicks that Yahoo sometimes reports far outside the real range."""
    thr = 0.015 if name == "USD/INR" else (0.12 if name in ("India VIX", "VIX", "Gold", "Silver", "Crude WTI", "Brent", "Natural Gas", "Copper") else 0.035)
    out, pc = [], None
    for r in rows:
        if min(r["open"], r["high"], r["low"], r["close"]) <= 0:
            continue
        lo_ref = min(r["open"], r["close"], pc if pc else r["close"])
        hi_ref = max(r["open"], r["close"], pc if pc else r["close"])
        if r["low"] < lo_ref * (1 - thr):
            r["low"] = round(lo_ref * 0.998, 2)
        if r["high"] > hi_ref * (1 + thr):
            r["high"] = round(hi_ref * 1.002, 2)
        out.append(r)
        pc = r["close"]
    return out

def yahoo_rows(sym, fill_dates=None):
    last = None
    for host, rg in (("query1", "2y"), ("query2", "2y"), ("query1", "1y")):
        try:
            u = f"https://{host}.finance.yahoo.com/v8/finance/chart/{sym.replace('^','%5E')}?range={rg}&interval=1d"
            r = json.loads(get(u))["chart"]["result"][0]
            q, off, rows = r["indicators"]["quote"][0], r["meta"].get("gmtoffset", 0), {}
            for t, o, h, l, c, vol in zip(r["timestamp"], q["open"], q["high"], q["low"], q["close"], q.get("volume") or [0] * len(r["timestamp"])):
                if None in (o, h, l, c):
                    continue
                d = datetime.fromtimestamp(t + off, timezone.utc).strftime("%Y-%m-%d")
                rows[d] = {"time": d, "open": round(o, 2), "high": round(h, 2), "low": round(l, 2), "close": round(c, 2), "volume": int(vol or 0)}
            try:  # Guard: never store today's still-moving candle as a close.
                mt, cp = r["meta"], r["meta"].get("currentTradingPeriod", {}).get("regular", {})
                sd = datetime.fromtimestamp(mt["regularMarketTime"] + off, timezone.utc).strftime("%Y-%m-%d")
                over = (cp.get("end") and time.time() >= cp["end"] and mt["regularMarketTime"] >= cp.get("start", 0)) or sd < datetime.fromtimestamp(time.time() + off, timezone.utc).strftime("%Y-%m-%d")  # a session dated before the exchange's local today is always finished (fixes the 6 AM run missing yesterday's close)
                if sd in rows and not over:
                    # The session for sd is still running, so Yahoo's daily candle for it
                    # is a mid-session price, not a close. Drop it so it can never be
                    # read as a close (a midday row like this is what put the wrong
                    # prices into Edition 26 and Edition 28's box). The true close is
                    # written by a later run, after the session ends.
                    del rows[sd]
                elif sd not in rows and rows and over:
                    # Yahoo often leaves the latest finished session out of the daily list; fill it from meta once that session is over
                    c = float(mt["regularMarketPrice"]); pc = rows[max(rows)]["close"]
                    if sd > max(rows) and 0 < c and abs(c / pc - 1) < 0.12:
                        hi, lo = float(mt.get("regularMarketDayHigh") or c), float(mt.get("regularMarketDayLow") or c)
                        rows[sd] = {"time": sd, "open": round(pc, 2), "high": round(max(hi, c, pc), 2), "low": round(min(lo, c, pc), 2), "close": round(c, 2), "volume": int(mt.get("regularMarketVolume") or 0)}
                        if fill_dates is not None:
                            fill_dates.append(sd)  # meta snapshot, not a real candle
            except Exception:
                pass
            if len(rows) > 20:
                return rows
            last = f"only {len(rows)} rows"
        except Exception as e:
            last = e
    raise RuntimeError(last)

def niftyindices_rows(idx):
    """Fallback: NSE's own index history (niftyindices.com), two one-year requests."""
    rows, end = {}, datetime.now().date()
    for k in range(2):
        e = end - timedelta(days=365 * k)
        st = e - timedelta(days=364)
        cinfo = json.dumps({"name": idx, "startDate": st.strftime("%d-%b-%Y"), "endDate": e.strftime("%d-%b-%Y"), "indexName": idx})
        req = urllib.request.Request("https://www.niftyindices.com/Backpage.aspx/getHistoricaldatatabletoString",
            data=json.dumps({"cinfo": cinfo}).encode(),
            headers={"Content-Type": "application/json; charset=UTF-8", "User-Agent": "Mozilla/5.0", "Referer": "https://www.niftyindices.com/reports/historical-data", "X-Requested-With": "XMLHttpRequest"})
        res = json.loads(json.loads(urllib.request.urlopen(req, timeout=40).read())["d"])
        for x in res:
            try:
                d = datetime.strptime(x["HistoricalDate"].strip(), "%d %b %Y").strftime("%Y-%m-%d")
                o, h, l, c = [float(str(x[f]).replace(",", "")) for f in ("OPEN", "HIGH", "LOW", "CLOSE")]
                rows[d] = {"time": d, "open": o, "high": h, "low": l, "close": c, "volume": 0}
            except Exception:
                continue
    if len(rows) <= 20:
        raise RuntimeError(f"only {len(rows)} rows")
    return rows

def nse_open():
    """A browser-like session for nseindia.com (it needs the cookies from its own pages first)."""
    op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    op.addheaders = [("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"), ("Accept-Language", "en-US,en;q=0.9"), ("Accept-Encoding", "gzip")]
    for u in ("https://www.nseindia.com/", "https://www.nseindia.com/reports-indices-historical-index-data"):
        op.open(u, timeout=30).read()
    return op

def nse_json(op, url):
    req = urllib.request.Request(url, headers={"Accept": "application/json, text/plain, */*", "Referer": "https://www.nseindia.com/reports-indices-historical-index-data", "X-Requested-With": "XMLHttpRequest"})
    r = op.open(req, timeout=40)
    b = r.read()
    if r.headers.get("Content-Encoding") == "gzip":
        b = gzip.decompress(b)
    return json.loads(b)

def nse_rows(op, idx):
    """NSE's own index history API, two one-year requests."""
    rows, end = {}, datetime.now().date()
    for k in range(2):
        e = end - timedelta(days=365 * k)
        st = e - timedelta(days=364)
        j = nse_json(op, "https://www.nseindia.com/api/historical/indicesHistory?indexType=" + urllib.parse.quote(idx) + "&from=" + st.strftime("%d-%m-%Y") + "&to=" + e.strftime("%d-%m-%Y"))
        for x in j["data"]["indexCloseOnlineRecords"]:
            try:
                d = (x.get("TIMESTAMP") or "")[:10] or datetime.strptime(x["EOD_TIMESTAMP"], "%d-%b-%Y").strftime("%Y-%m-%d")
                o, h, l, c = [float(x[f]) for f in ("EOD_OPEN_INDEX_VAL", "EOD_HIGH_INDEX_VAL", "EOD_LOW_INDEX_VAL", "EOD_CLOSE_INDEX_VAL")]
                rows[d] = {"time": d, "open": o, "high": h, "low": l, "close": c, "volume": 0}
            except Exception:
                continue
    if len(rows) <= 20:
        raise RuntimeError(f"only {len(rows)} rows")
    return rows

def chart_data():
    """Two years of daily candles per index, saved for the site's own chart. Also writes data/chart_status.json (why each chart worked or failed)."""
    try:
        out = json.load(open(CHARTS_OUT, encoding="utf-8"))
    except Exception:
        out = {}
    status, op = {}, None
    for name, sym in CHARTS.items():
        rows, st = None, {}
        try:
            rows = yahoo_rows(sym); st["yahoo"] = "ok"
        except Exception as e:
            st["yahoo"] = str(e)[:120]
            print(f"chart failed (yahoo): {name}: {e}", file=sys.stderr)
        for etf in ([] if rows else ETF_FALLBACK.get(name, [])):
            try:
                rows = scale_to_index(yahoo_rows(etf), sym); st["etf"] = etf + " ok (scaled)"; break
            except Exception as e:
                st["etf"] = (etf + ": " + str(e))[:120]
        if rows:
            out[name] = clean_rows([rows[k] for k in sorted(rows)], name)
            print(f"chart ok: {name}: {len(rows)} days")
        elif name in out:
            try:  # drop old rows whose level is far from the live index (for example old unscaled ETF data)
                if name in ETF_FALLBACK and abs(out[name][-1]["close"] / live_price(sym) - 1) > 0.35:
                    del out[name]; st["dropped"] = "old data far from live level"
            except Exception:
                pass
            if name in out:
                out[name] = clean_rows(out[name], name)
        st["rows"] = len(out.get(name, []))
        status[name] = st
    if out:
        with open(CHARTS_OUT, "w", encoding="utf-8") as f:
            json.dump(out, f, separators=(",", ":"))
    with open("data/chart_status.json", "w", encoding="utf-8") as f:
        json.dump({"updated": datetime.now(timezone.utc).isoformat(timespec="seconds"), "charts": status}, f, indent=1)

GEMINI_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]  # current models (2.5/2.0/1.5-flash retired Nov 2026; Google's 404 says use these)

def ask_gemini(prompt, model, gkey):
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        method="POST",
        data=json.dumps({"contents": [{"parts": [{"text": prompt}]}],
                         "generationConfig": {"responseMimeType": "application/json"}}).encode(),
        headers={"x-goog-api-key": gkey, "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(req, timeout=90).read())["candidates"][0]["content"]["parts"][0]["text"]

def ask_llm(prompt):
    gkey = os.environ.get("GEMINI_API_KEY", "").strip()
    last = None
    if gkey:
        for model in GEMINI_MODELS:  # quota hit (429) or model missing (404): try the next model at once
            try:
                return ask_gemini(prompt, model, gkey)
            except urllib.error.HTTPError as e:
                last = e
                try:
                    detail = e.read().decode("utf-8", "replace")[:400]
                except Exception:
                    detail = ""
                print(f"Gemini {model} failed: HTTP {e.code} {detail}", file=sys.stderr)
                if e.code not in (404, 429, 500, 502, 503, 504):
                    raise
        if not os.environ.get("ANTHROPIC_API_KEY", "").strip():
            raise last
    req = urllib.request.Request("https://api.anthropic.com/v1/messages", method="POST",
        data=json.dumps({"model": MODEL, "max_tokens": 2500,
                         "messages": [{"role": "user", "content": prompt}]}).encode(),
        headers={"x-api-key": os.environ.get("ANTHROPIC_API_KEY", ""), "anthropic-version": "2023-06-01",
                 "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(req, timeout=90).read())["content"][0]["text"]

def summarize(items):
    body = "\n".join(f"{i}. [{x['source']}] {x['title']} | {x['desc']}" for i, x in enumerate(items))
    text = None
    for attempt in range(2):  # retry on timeouts and busy-service errors
        try:
            text = ask_llm(PROMPT + body)
            break
        except Exception as e:
            code = getattr(e, "code", None)
            retryable = code in (500, 502, 503, 504) or (code is None and isinstance(e, OSError))
            if retryable and attempt < 1:
                wait = 20
                print(f"AI call failed ({code or type(e).__name__}); retrying in {wait}s...", file=sys.stderr)
                time.sleep(wait)
            else:
                raise
    text = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M).strip()
    return json.loads(text)

def fallback_items(items):
    """No-AI fallback: build brief items straight from the raw headlines so the
    brief never goes stale when the AI call fails. Less polished than the AI
    rewrite (no plain-English summary), but always fresh — fresh real news
    beats a 3-day-old polished brief."""
    def cat(t):
        w = t.lower()
        if any(k in w for k in ("gold", "silver", "crude", "oil", "brent", "natural gas", "copper")):
            return "Commodity"
        if any(k in w for k in ("rbi", "rupee", "inflation", "gdp", "economy", "repo rate", "interest rate",
                             "wpi", "wholesale", "cpi", "consumer price", "iip", "industrial production",
                             "fiscal", "trade deficit", "current account", "unemployment")):
            return "Economy"
        if any(k in w for k in ("wall street", "s&p", "nasdaq", "dow jones", "federal reserve", "u.s.", "us markets")):
            return "US Markets"
        return "Equity"
    WHY = {
        "Equity": ["Share prices move on news like this.",
                   "A company's share price reacts to its own news first.",
                   "News changes what investors think a business is worth."],
        "Commodity": ["Commodity prices feed into costs and inflation.",
                      "Raw material prices shape what everything else costs.",
                      "Energy and metal prices move first, and the rest follows."],
        "Economy": ["Policy and economic news shape rates and the rupee.",
                    "What the RBI and the government do reaches your money.",
                    "Growth and inflation numbers set the mood for rates."],
        "US Markets": ["US markets set the mood for global trading.",
                       "When Wall Street moves, world markets notice.",
                       "US trading often leads the next morning in India."],
    }
    # Balanced pick: take a quota from each category instead of the first 10
    # raw headlines in feed order (which were all ET's top stories, mostly
    # "Share Price Live Updates" filler, so Economy/Commodity/US pages came
    # out empty). Quotas: 2 Economy, 2 Commodity, 2 US Markets, 4 Equity.
    # Any shortfall is filled from whatever is left, so we still get 10.
    by_cat = {"Economy": [], "Commodity": [], "US Markets": [], "Equity": []}
    for x in items:
        by_cat[cat(x["title"])].append(x)
    # Data prints first inside Economy: a specific WPI/CPI/GDP/IIP number is the
    # day's biggest economy story and should win the Economy slots over general
    # rate talk and routine notices.
    def eco_rank(x):
        t = x["title"].lower()
        if any(k in t for k in ("wpi", "cpi", "gdp", "iip")):
            return 0
        if any(k in t for k in ("inflation", "repo rate", "interest rate")):
            return 1
        return 2
    by_cat["Economy"].sort(key=eco_rank)
    picked_items = []
    for c, q in (("Economy", 2), ("Commodity", 2), ("US Markets", 2), ("Equity", 4)):
        picked_items.extend(by_cat[c][:q])
    if len(picked_items) < 10:
        rest = [x for x in items if x not in picked_items]
        picked_items.extend(rest[:10 - len(picked_items)])
    out = []
    for x in picked_items[:10]:
        title = " ".join(x["title"].split()[:12])
        summ = (x.get("desc") or "").strip() or x["title"]
        c = cat(x["title"])
        variants = WHY[c]
        out.append({"category": c, "title": title, "summary": summ, "why": variants[len(out) % len(variants)],
                    "source": x["source"], "url": x["url"]})
    return out

def keep_old(msg):
    # Fail the workflow (exit 1) so a stale brief is visible, never silent.
    # Charts and ticker were already saved before this point, so they still update.
    print(msg + " Keeping the previous brief.", file=sys.stderr)
    sys.exit(1)

def main():
    chart_data()
    try:
        d = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        d = {"items": []}
    d["ticker"] = ticker() or d.get("ticker", [])
    def save():
        with open(OUT, "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, indent=1)
    save()
    items = drop_stale_data_prints(headlines())
    if len(items) < 5:
        return keep_old("Too few headlines.")
    print(f"Fetched {len(items)} headlines; asking AI to summarize...")
    try:
        picked = summarize(items)
    except Exception as e:
        print(f"AI summary failed ({type(e).__name__}: {str(e)[:200]}). Falling back to raw headlines.", file=sys.stderr)
        picked = None
    if picked is None:
        out = fallback_items(items)
    else:
        out = []
        for p in picked:
            try:
                n = int(p["n"])
                if 0 <= n < len(items) and p.get("category") in ("Equity", "Commodity", "Economy", "US Markets"):
                    out.append({"category": p["category"], "title": p["title"], "summary": p["summary"],
                                "why": p["why"], "source": items[n]["source"], "url": items[n]["url"]})
            except Exception:
                continue
    out = drop_advice_headlines(out)
    if len(out) < 3:
        return keep_old("Too few valid items.")
    ist = datetime.now(timezone(timedelta(hours=5, minutes=30)))
    d["date"] = ist.strftime("%A, %d %B %Y"); d["items"] = out
    save()
    print(f"Wrote {len(out)} items, {len(d['ticker'])} ticker entries.")

if __name__ == "__main__":
    main()
