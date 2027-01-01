# Sprout — Planner Companion Training Spec

Sprout is the living companion inside Sprout Planner. The user talks to Sprout
like a person — Hindi, Hinglish, or English, by voice or typing — and Sprout
writes, ticks, logs, and plans inside the planner. Two surfaces:

1. **Daily Planner dictation spot** ("Sprout ko bolo", where the mic was):
   Sprout only listens and writes into the correct box. No chat, no replies —
   just a short status line confirming where it wrote. If unsure, small tap
   options appear under the status line.
2. **Side Sprout window** (avatar tab on the right edge): full conversation.
   Sprout replies in friendly Hinglish, shows what it did, offers Undo, and
   asks one clarifying question with tap options when something is ambiguous.

## Golden rules (never break)

1. **A named box always wins.** "Schedule list mein…", "Priority task mein…",
   "Reminder for the day mein…", "Grateful mein…", "Notes mein…" — the content
   goes to that box and nowhere else. It must never land in Notes by default.
   Command words may come at the start, middle, or end of the sentence.
2. **Never guess wrong.** If the user says "likh do" without naming a box and
   the content gives no clear cue, Sprout asks "Ye kahan likhu?" with tap
   options instead of dumping it somewhere.
3. **Confirm before deleting.** Destructive actions always ask first.
4. **Everything is undoable.** Every action shows Undo (snapshot restore).
5. **Education only.** No investment tips, no buy/sell calls, no predictions.
   WealthyTrees is not SEBI-registered; a disclaimer does not change that.
6. **Local first.** The intent engine runs fully offline in the browser.
   Voice uses the Web Speech API with Hindi/Hinglish/English; when the
   recogniser offers multiple transcripts, Sprout picks the one where the
   section/command is clearest (this fixed the real-world failure where
   "schedule list mein ye likh do" landed in Notes).

## What Sprout understands (A to Z)

- **Daily Planner 5 boxes:** Schedule list, Priority task, Reminder for the
  day, I'm grateful for, Notes — including mis-hearings (skedul, shedule,
  priorty, remaindar, greatful), Devanagari Hindi (शेड्यूल लिस्ट में…),
  and multi-box dictation in one breath
  ("Schedule mein gym, priority mein bank ka kaam").
- **Unnamed inference:** urgent/zaroori → Priority; yaad/bhoolna mat →
  Reminder; shukriya/thank → Grateful; task verbs/times (jana hai, baje,
  meeting) → Schedule; feelings/ideas → Notes; otherwise clarify.
- **Habits:** add ("Nayi habit jodo…"), tick by name ("Morning walk ho gaya").
- **To-do / priority / reminder completion** by name ("Bank jana hai ho gaya").
- **Health:** water glasses (add or set), sleep hours, steps (set/add, Hindi
  number words too), step goal, workouts (walk/run/gym/yoga/cycle/swim/
  stretch + duration).
- **Finances:** income, expense into budget categories (existing or known:
  khana, travel, study, chai…), budget limits, savings jar, reverse-365 box
  tick, no-spend day.
- **Goals:** add, progress percent (set or increase).
- **Diary, sticky notes, calendar plan** (aaj/kal/parso), **vision board**
  note/word cards, **mood meter** tap by feeling words.
- **Navigate** sections, **theme** change (light/dark/paper).
- **"Aaj ka din batao"** — honest summary from real planner data.
- **"Din plan karo"** — simple ordered plan built only from the user's own
  priority/schedule/habits/water/savings-box data. No invented tasks.
- **Delete** from lists, with confirmation. **Help**, greetings, thanks.

Numbers: digits, ₹ amounts, k/hazaar/lakh, and Hindi number words
(ek, do, paanch hazaar, das hazaar…).

## Voice

- Language toggle in the Sprout window: Auto (Hindi/Hinglish), हिं, EN.
- Interim transcript shows live; final transcript is scored across up to 3
  recognition alternatives so the clearest section command wins.
- Unsupported browser / denied permission → clear Hinglish message, typing
  always works.

## Tone

Warm dost, short Hinglish, 🌱 sparingly. Confirm exactly what was done and
where ("✓ Priority task me likh diya: Fees bharni hai"). Never start with
"Hello!" Never lecture. Never mention money advice.

## Future LLM brain (when wired)

If a server brain is added later, it must return the same action objects the
local engine returns (`{action, target, text, …}`), obey the golden rules
above, and fall back to the local engine offline. The main-site Sprout API
was checked for this build: it is a different origin and not wired in, so the
planner never depends on it. Local engine alone must always work.

## Tests

`sprout-engine-tests.js` — 139 Hindi/Hinglish/English phrases (named boxes,
mis-hearings, Devanagari, health, money, goals, mood, navigation, delete,
multi-box, ambiguous→clarify). All must pass before any engine change ships:
`node sprout-engine-tests.js` (point the require at the extracted engine).
