// WealthyTrees push notifications — composes one notification per slot
// and sends it via the OneSignal REST API. Run by .github/workflows/notify.yml
// on cron (Mon-Fri, IST). No dependencies (Node 18+ global fetch).
// Env: ONESIGNAL_APP_ID, ONESIGNAL_API_KEY (GitHub secret, never logged).
// Slot is found from the current IST time (nearest of the 9, within 45 min),
// so a late cron run still sends the right message — or nothing at all.

const APP_ID = process.env.ONESIGNAL_APP_ID || "852dcf6d-472f-45bf-8aae-c86c4478acde";
const API_KEY = process.env.ONESIGNAL_API_KEY;
const SITE = "https://wealthytrees.online";

// Educational pool — Zomato/Swiggy style: short, catchy, curious.
// Educational, never tips. No buy/sell, no predictions, no stock names.
// Rotated deterministically by date so no state file is needed.
const EDU = [
  {t:"Sprout says: SIP is not a stock.", b:"It's a habit. Same date, same amount, no mood swings. 1-minute lesson inside."},
  {t:"Have you ever wondered…", b:"…why gold and the rupee move opposite? 2-minute answer inside."},
  {t:"Aaj ka Market Word: Bull", b:"Bull matlab market upar ja raha hai. Bear matlab neeche. 1 line mein samjho."},
  {t:"Aaj ka Market Word: P/E ratio", b:"Price divided by earnings. Low P/E = cheap? Not always. 1-minute lesson."},
  {t:"Aaj ka Market Word: Dividend", b:"Company apne profit ka ek hissa shareholders ko deti hai. Yehi dividend hai."},
  {t:"Have you ever wondered…", b:"…Sensex aur Nifty mein kya fark hai? 30 stocks vs 50 stocks. 2-minute answer."},
  {t:"Sprout says: Emergency fund first.", b:"Market mein paisa daalne se pehle 3–6 months ka kharcha alag rakho. Kyun? Padho."},
  {t:"Aaj ka Market Word: IPO", b:"Jab company pehli baar public ko shares bechti hai, use IPO kehte hain. 1-minute lesson."},
  {t:"Have you ever wondered…", b:"…market kabhi kabhi achhi khabar par bhi kyun girta hai? 2-minute jawab."},
  {t:"Aaj ka Market Word: Circuit breaker", b:"Market bahut tezi se gire to trading ruk jaati hai. Yehi circuit breaker hai."},
  {t:"Sprout says: Price check karna band karo.", b:"Har ghante price dekhna aadat bigaadta hai. Week mein ek baar kaafi hai. Kyun? Padho."},
  {t:"Aaj ka Market Word: Market cap", b:"Share price × total shares = company ki keemat. Badi cap, badi company. 1-minute lesson."},
  {t:"Have you ever wondered…", b:"…RBI repo rate badhaye to aapka loan EMI kyun badhta hai? 2-minute jawab."},
  {t:"Aaj ka Market Word: ETF", b:"Ek basket jismein bahut saare shares hote hain. Ek hi khareed mein poora market. Samjho."},
  {t:"Sprout says: Risk aur return saath chalte hain.", b:"Zyada return chahiye to zyada risk lena padega. Dono ka balance samjho."},
  {t:"Aaj ka Market Word: Bear market", b:"Jab market 20% se zyada gir jaaye, use bear market kehte hain. Darna nahi, samajhna hai."},
  {t:"Have you ever wondered…", b:"…crude oil mehenga ho to petrol ke saath shares par bhi kya asar hota hai? 2-minute jawab."},
  {t:"Aaj ka Market Word: Sensex", b:"BSE ke 30 bade shares ka index. 1979 se chal raha hai. 1-minute lesson."},
  {t:"Sprout says: Diversify karo.", b:"Saare ande ek tokri mein mat rakho. Alag-alag jagah paisa = kam risk. Samjho."},
  {t:"Aaj ka Market Word: Nifty 50", b:"NSE ke 50 bade shares ka index. India ke market ka sabse bada benchmark."},
  {t:"Have you ever wondered…", b:"…rupee dollar ke mukable kyun girta hai? 2-minute jawab, bina jargon ke."},
  {t:"Aaj ka Market Word: Inflation", b:"Jab cheezein mehengi hoti jaayein, paisa ki keemat ghatti hai. Yehi inflation hai."},
  {t:"Sprout says: Compounding is slow magic.", b:"Chhota paisa + lamba time = bada farak. Compounding kaise kaam karta hai? Padho."},
  {t:"Aaj ka Market Word: SEBI", b:"Market ka watchman. Rules banata hai, dhokha rokta hai. 1-minute lesson."},
  {t:"Have you ever wondered…", b:"…gold hamesha 'safe' kyun mana jaata hai? 2-minute jawab."},
  {t:"Aaj ka Market Word: T+1 settlement", b:"Share khareedo to ek din mein aapke account mein. Yehi T+1 hai. Samjho."},
  {t:"Sprout says: Goal pehle, investment baad mein.", b:"Pehle batao paisa kis liye chahiye — phir decide karo kahan lagana hai."},
  {t:"Aaj ka Market Word: Blue chip", b:"Badi, purani, bharosemand companies ke shares. Blue chip kyun kehte hain? Padho."},
  {t:"Have you ever wondered…", b:"…market subah 9:15 kyun khulta hai? Ek chhota sa itihaas, 2 minute mein."},
  {t:"Aaj ka Market Word: RBI", b:"India ka central bank. Interest rate aur rupee dono ko sambhalta hai. 1-minute lesson."}
];

// Slots (IST). kind: paper | market | edu | evening.
const SLOTS = [
  { min: 9 * 60 + 15, id: "paper",   kind: "paper" },
  { min: 9 * 60 + 30, id: "open",    kind: "market" },
  { min: 10 * 60 + 30, id: "edu1",   kind: "edu", edu: 0 },
  { min: 11 * 60 + 30, id: "edu2",   kind: "edu", edu: 1 },
  { min: 12 * 60 + 30, id: "midday", kind: "market" },
  { min: 14 * 60,      id: "edu3",   kind: "edu", edu: 2 },
  { min: 15 * 60 + 30, id: "close",  kind: "market" },
  { min: 18 * 60,      id: "edu4",   kind: "edu", edu: 3 },
  { min: 20 * 60,      id: "evening", kind: "evening" }
];

function istNow() {
  const now = new Date();
  const ist = new Date(now.getTime() + (5 * 60 + 30) * 60000 + now.getTimezoneOffset() * 60000);
  return ist;
}
function dayOfYear(d) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 86400000);
}
function fmt(n) { return n.toLocaleString("en-IN"); }
function pct(price, prev) {
  if (!price || !prev) return "";
  const p = ((price - prev) / prev) * 100;
  return (p >= 0 ? "+" : "") + p.toFixed(2) + "%";
}
function inr(n) { return "₹" + fmt(Math.round(n)); }

async function jget(url) {
  const r = await fetch(url, { headers: { "User-Agent": "WealthyTrees-notify/1.0" } });
  if (!r.ok) throw new Error("GET " + url + " -> " + r.status);
  return r.json();
}

async function compose(slot, ist) {
  // Paper (09:15): top story of today's paper.
  if (slot.kind === "paper") {
    try {
      const b = await jget(SITE + "/data/brief.json");
      const top = (b.items || [])[0];
      if (top && top.title) {
        return { title: "☕ THE 9:15 is out.", body: top.title + " — 2-minute paper, padho.", url: SITE + "/pages/the-915.html" };
      }
    } catch (e) { console.log("paper data failed:", e.message); }
    return { title: "☕ THE 9:15 is out.", body: "Markets, simplified. In 2 minutes. Aaj ka paper padho.", url: SITE + "/pages/the-915.html" };
  }
  // Market (09:30 open, 12:30 midday, 15:30 close): live Nifty/Sensex.
  if (slot.kind === "market") {
    try {
      const j = await jget(SITE + "/api/quotes");
      const q = j.quotes || {};
      const n = q["NIFTY 50"], s = q["SENSEX"];
      if (n && s) {
        const np = pct(n.price, n.prev), sp = pct(s.price, s.prev);
        if (slot.id === "open") {
          return { title: "Market khul gaya.", body: "Nifty " + inr(n.price) + " (" + np + "), Sensex " + inr(s.price) + " (" + sp + "). Aaj kya badla?", url: SITE + "/pages/markets.html" };
        }
        if (slot.id === "midday") {
          return { title: "Lunch break check.", body: "Sensex " + inr(s.price) + " (" + sp + "), Nifty " + inr(n.price) + " (" + np + "). Aapka favourite sector aage hai?", url: SITE + "/pages/markets.html" };
        }
        return { title: "Market band.", body: "Aaj ka score: Nifty " + np + ", Sensex " + sp + ". Kal subah 9:15 pe milte hain.", url: SITE + "/pages/markets.html" };
      }
    } catch (e) { console.log("quotes failed:", e.message); }
    const fallback = { open: ["Market khul gaya.", "Aaj ka market dekh lo — Nifty aur Sensex kahan hain."],
      midday: ["Lunch break check.", "Market abhi kahan hai? Ek nazar daal lo."],
      close: ["Market band.", "Aaj ka score dekh lo. Kal subah 9:15 pe milte hain."] }[slot.id];
    return { title: fallback[0], body: fallback[1], url: SITE + "/pages/markets.html" };
  }
  // Evening (20:00): paper reminder.
  if (slot.kind === "evening") {
    return { title: "Aaj ka paper padha?", body: "THE 9:15 — Markets, simplified. In 2 minutes. Abhi padho.", url: SITE + "/pages/the-915.html" };
  }
  // Educational: rotate by date (4 edu slots/day).
  const idx = (dayOfYear(ist) * 4 + slot.edu) % EDU.length;
  const e = EDU[idx];
  return { title: e.t, body: e.b, url: SITE + "/pages/learn.html" };
}

async function main() {
  if (!API_KEY) { console.log("ONESIGNAL_API_KEY is not set — nothing sent."); process.exit(1); }
  const ist = istNow();
  const nowMin = ist.getHours() * 60 + ist.getMinutes();
  // Skip weekends: the market is shut and there is no paper.
  const dow = ist.getDay();
  if (dow === 0 || dow === 6) { console.log("Weekend — no notification."); return; }
  let best = null, bestDiff = 1e9;
  for (const s of SLOTS) {
    const diff = Math.abs(nowMin - s.min);
    if (diff < bestDiff) { bestDiff = diff; best = s; }
  }
  if (!best || bestDiff > 45) {
    console.log("No slot within 45 min of " + ist.toTimeString().slice(0, 5) + " IST — nothing sent.");
    return;
  }
  const msg = await compose(best, ist);
  console.log("Slot:", best.id, "| Title:", msg.title);
  const res = await fetch("https://onesignal.com/api/v1/notifications", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Basic " + API_KEY },
    body: JSON.stringify({
      app_id: APP_ID,
      included_segments: ["Subscribed Users"],
      headings: { en: msg.title },
      contents: { en: msg.body },
      url: msg.url
    })
  });
  const out = await res.json();
  console.log("OneSignal:", res.status, JSON.stringify(out).slice(0, 300));
  if (!res.ok) process.exit(1);
}

main().catch(function (e) { console.error(e); process.exit(1); });
