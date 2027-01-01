# Sprout Planner — prototype (31 Dec 2026)

Static site, no build step. Launch target: **Saturday 2 January 2027**.
Parent brand: WealthyTrees. Promise: "Know what's coming, and what to learn before it does."
Education only, no tips, not SEBI-registered. All code is original (the pasted
third-party template was used only as a feel reference — nothing copied).

## Files

| File | What it is |
|---|---|
| `index.html` | Landing page — showroom zones, scroll-driven animation, sample, pricing placeholder, FAQ |
| `planner.html` | Planner app — 365-day challenge, 2027 key dates, goals, Sprout lesson |
| `styles.css` | WealthyTrees DNA: paper `#FBF6EA`, dark green `#0F3D2E`, gold `#C9A227`, Playfair/Inter |
| `planner.js` | Challenge logic, localStorage (`sproutPlanner.v1`), monthly lessons |
| `manifest.webmanifest` | PWA manifest (installable, theme `#0F3D2E`) |
| `sw.js` | Service worker — offline cache of the app shell |
| `assets/logo.svg` | Official WealthyTrees logo, used as-is |
| `personal.js` | Personal touch (name/age popup, greeting) + living mood (time/weather) |
| `assets/sprout.png` | Old Sprout avatar — **no longer used** (Priyansh: not stunning; he will choose a new mascot) |
| `preview/` | Screenshots from verification (mobile + desktop) |

## Design essence (Priyansh, 31 Dec)

- **Scroll-driven animation:** ambient animation (coins, leaves, Sprout bob, sun)
  runs only while the user is scrolling (`html.is-scrolling`, removed after
  180 ms idle; also paused when the tab is hidden). Scroll position drives
  `--grow` (sapling stem/leaves grow as you scroll the hero) and `--page-p`
  (side vine, coin parallax, Sprout tilt). `prefers-reduced-motion` disables it.
- **Showroom feel:** sections are zones (01 Entrance → 02 Collection →
  03 Hero product on a pedestal/shelf with spotlight + price tag →
  04 How it works → 05 Billing counter → 06 Help desk). Sprout guides the
  walk with a speech bubble that changes per zone.

## Personal touch + living mood + mascot (31 Dec evening)

- **First-visit popup** asks only name + age (optional, skippable), stored
  only in `localStorage` (`sproutPlanner.profile.v1`) — the popup says so
  plainly; nothing goes to a server. Greeting (Good morning/afternoon/
  evening + name) on landing hero and planner; age gives one friendly
  years-to-60 line, never advice. "Edit name" link reopens the popup
  (includes "Forget me" reset).
- **Living mood is AUTOMATIC only** (Priyansh, 31 Dec 19:01 — no customer
  preference, no switcher): morning/afternoon/evening/night by the clock,
  rain/cloud if weather says so, umbrella over Sprout in rain. Weather via
  Open-Meteo is attempted silently **only if location permission was already
  granted** — never a prompt or button; otherwise mood follows the clock.
  Rain/ambient animation still pauses when idle (scroll-driven rule).
- **Theme Light / Dark / Paper** (main-site DNA) is the ONLY visitor
  preference: equal-size header buttons, saved in localStorage
  (`sproutPlanner.theme.v1`), default Paper.
- **Animation restraint** (31 Dec 19:01): fewer, bigger motions — large hero
  scene/sapling, slow coin parallax, deep reveals. Framed photo slots
  (`data-photo-slot`, gold frame + gradient fallback) wait for Priyansh's
  Gemini photos: save as `assets/photo-showroom.jpg` and it fills the frame.
- **Mascot swap point:** guide is now the simple sapling (official logo),
  not the round avatar. To drop in Priyansh's chosen mascot later, change
  `--mascot` at the top of the last section of `styles.css` to the new
  asset path — one place, whole site (bubble, lesson, popup, planner sky).

## Preview locally

```bash
cd sprout-planner
python3 -m http.server 8791
# open http://localhost:8791/index.html
```

## Deploy (Cloudflare Pages from GitHub)

1. Push this folder to its own GitHub repo (or a branch) — **not done yet,
   awaiting Priyansh's go-ahead**.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git →
   pick the repo. Framework preset: **None**. Build command: *(empty)*.
   Output directory: `/` (or the folder containing `index.html`).
3. Custom domains (bought 31 Dec 2026 as a GoDaddy bundle):
   **primary `wealthytreesplanner.online`** (Priyansh's pick, 31 Dec 19:01;
   canonical tags already point here) and `wealthytreesplanner.store`
   redirecting to it. If DNS stays at GoDaddy, add the CNAME records
   Cloudflare shows; or move nameservers to Cloudflare (preferred — same
   account as wealthytrees.online).
4. Verify on a real phone: install prompt / Add to Home Screen, tick a box,
   reload, confirm it persisted.

## Still to decide / do before launch

- [ ] **Free vs paid** — undecided. Pricing section has a clearly marked
      `PRICE_PLACEHOLDER` in `index.html` ("Announced at launch"); swap in the
      decided price (playbook suggests ₹99 digital) or make it free. No paid
      advice is promised anywhere — keep it that way (SEBI line).
- [ ] **Payment + delivery** if paid: a service that releases the file only
      after payment; keep any paid file out of the public repo. Check fees.
- [ ] **2027 dates verification** — only 1 Jan (market open) and 26 Jan
      (Republic Day, first holiday) are stated confidently. Items marked
      `verify` in `planner.html` must be checked against the official
      NSE/BSE 2027 holiday list and government deadlines before launch.
- [ ] Domain DNS: `.online` primary, `.store` → redirect to `.online` (above).
- [ ] Link from wealthytrees.online homepage + WhatsApp/Instagram launch kit
      (reel, feed 4:5, story 9:16, caption) for 2 Jan.
- [ ] Priyansh's phone verdict on this prototype.

## Verified 31 Dec 2026 (headless Chromium, 390×844 + desktop)

- Idle: animations `paused`, `--grow 0.2`. Scrolling: `is-scrolling` on,
  coin animation `running`, `--grow` → 1.0, Sprout speech updates per zone.
  After 180 ms idle: paused again.
- Planner: 365 boxes; ticking Day 1 + Day 2 → ₹729 saved, persisted in
  localStorage across reload; half-plan total ₹33,489 (~₹33,400);
  full-plan total ₹66,795; month table matches the playbook exactly.
- No horizontal overflow at 390 px; no JS errors. Screenshots in `preview/`.
- Evening update verified (headless Chromium 390×844, 23/23 checks):
  popup on first visit, skip works and does not reappear, name greeting +
  age line persist across reload on both pages, mood switcher changes
  scene (sunny/cloudy/rain+umbrella/night), simulated weather (31°C, rain
  code) sets rain mood + temperature label, mascot = logo sapling, no
  `sprout.png` references left, no overflow, no JS errors. Real weather
  fetch itself needs location permission + internet on the visitor's
  phone — not testable headless; code path is the same one simulated.
- 31 Dec 19:01 feedback verified (headless Chromium 390×844): zero mood
  buttons in DOM on both pages, automatic afternoon mood by clock, theme
  Light/Dark/Paper switches + persists across reload (default Paper),
  photo-frame slot present, no mobile overflow, no JS errors (only the
  expected 404 for the not-yet-supplied `assets/photo-showroom.jpg`, which
  falls back to the gradient scene). Screenshots: `preview/theme-*-mobile.png`,
  `preview/photo-frame-mobile.png`. Service worker is now network-first
  (cache v3) so design updates are not stuck behind the offline cache.

## Premium app (app.html, 31 Dec 2026)
Original premium planner: first-run setup (name, word for 2027, 3 goals, 4 habits), Today (automatic mood scene + clock, to-do, habits/streaks, points/level, confetti), Calendar 2027 with day plans + known market dates, Goals progress, Money reverse-365 savings jar, Diary + sticky notes (shared storage with planner.html), Year in dots, Settings (themes Light/Dark/Paper, backup download, reset). All localStorage, no sample data, linked from planner.html nav ("Premium app"). Verified headless mobile 19/19. Not deployed yet — deploy app.html with the site bundle (sw.js cache v5 includes it).
