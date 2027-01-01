// Sprout Planner app logic — original code. Data lives in localStorage only.
(function () {
  'use strict';
  var KEY = 'sproutPlanner.v1';
  var DAYS = 365;

  var state = { mode: 'full', ticked: [], goals: { year: '', month: '', week: '' } };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.ticked)) state = parsed;
    }
  } catch (e) { /* private mode etc. — planner still works for the session */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function inr(n) { return '₹' + n.toLocaleString('en-IN'); }

  // Amount for a given day (1..365) in the current mode.
  // Full: 365 down to 1 (total 66,795). Half: rounded half (total 33,397 ≈ 33,400).
  // Pick-any-box uses full amounts; the user simply ticks whatever fits the day.
  function amount(day) {
    var full = DAYS + 1 - day;
    return state.mode === 'half' ? Math.round(full / 2) : full;
  }
  function planTotal() {
    var t = 0; for (var d = 1; d <= DAYS; d++) t += amount(d); return t;
  }

  var boxesEl = document.getElementById('boxes');
  var toast = document.getElementById('toast');
  var toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  function nextDay() {
    for (var d = 1; d <= DAYS; d++) if (state.ticked.indexOf(d) === -1) return d;
    return null;
  }

  function render() {
    var next = nextDay();
    boxesEl.innerHTML = '';
    var frag = document.createDocumentFragment();
    for (var d = 1; d <= DAYS; d++) {
      (function (day) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'box' + (state.ticked.indexOf(day) !== -1 ? ' done' : '')
                            + (day === next && state.mode !== 'pick' ? ' next' : '');
        b.innerHTML = inr(amount(day)) + '<small>Day ' + day + '</small>';
        b.setAttribute('aria-pressed', state.ticked.indexOf(day) !== -1 ? 'true' : 'false');
        b.setAttribute('aria-label', 'Day ' + day + ', save ' + inr(amount(day)));
        b.addEventListener('click', function () { toggle(day); });
        frag.appendChild(b);
      })(d);
    }
    boxesEl.appendChild(frag);

    var saved = state.ticked.reduce(function (s, d) { return s + amount(d); }, 0);
    var total = planTotal();
    var pct = total ? Math.round(saved / total * 100) : 0;
    document.getElementById('statSaved').textContent = inr(saved);
    document.getElementById('statDays').textContent = state.ticked.length + ' / ' + DAYS;
    document.getElementById('statPct').textContent = pct + '%';
    document.getElementById('bar').style.width = pct + '%';

    var notes = {
      full: 'Full plan: ' + inr(total) + ' across the year. January is the heaviest month — that is the point.',
      half: 'Half plan: about ' + inr(total) + ' across the year. Same habit, gentler January.',
      pick: 'Pick any box: save whatever fits today, tick that box. Every tick counts.'
    };
    document.getElementById('modeNote').textContent = notes[state.mode];

    document.querySelectorAll('.mode-btn').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.mode === state.mode ? 'true' : 'false');
    });
  }

  function toggle(day) {
    var i = state.ticked.indexOf(day);
    if (i === -1) {
      state.ticked.push(day);
      var done = state.ticked.length;
      if (done === DAYS) showToast('🎉 All 365 boxes! Look at the tree you grew.');
      else if (done === 1) showToast('🌱 Day 1 done. The hardest box is behind you.');
      else if (done % 50 === 0) showToast('🌿 ' + done + ' boxes ticked. Sprout is proud of you.');
      else showToast('✓ ' + inr(amount(day)) + ' saved — Day ' + day + ' ticked.');
    } else {
      state.ticked.splice(i, 1);
      showToast('Day ' + day + ' unticked. No judgement.');
    }
    save(); render();
  }

  document.querySelectorAll('.mode-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.mode = btn.dataset.mode; save(); render();
    });
  });

  document.getElementById('resetBtn').addEventListener('click', function () {
    if (state.ticked.length && !window.confirm('Reset the challenge? All ticks will be cleared.')) return;
    state.ticked = []; save(); render();
    showToast('Fresh start. Day 1 is waiting. 🌱');
  });

  // Goals — saved as you type
  var fields = { year: 'goalYear', month: 'goalMonth', week: 'goalWeek' };
  Object.keys(fields).forEach(function (k) {
    var el = document.getElementById(fields[k]);
    el.value = state.goals[k] || '';
    el.addEventListener('input', function () {
      state.goals[k] = el.value; save();
      document.getElementById('goalSaved').textContent = 'Saved on this device ✓';
    });
  });

  // Sprout's monthly lesson (original lines, education only)
  var lessons = [
    ['Start heavy, end light', 'January asks the most of you, December the least. That is the reverse challenge: effort first, ease later — like most good habits.'],
    ['Pay yourself first', 'When money arrives, move your savings out before spending begins. What is left is what you spend, not the other way round.'],
    ['An emergency fund is a seatbelt', 'Before chasing growth, keep a small cushion for surprises. It is boring, and that is exactly why it works.'],
    ['New year, fresh page', 'April begins a new financial year in India. Review last year honestly, then set one clear goal for this one.'],
    ['Small and regular beats big and rare', 'A modest amount saved every month builds the habit. Habits compound quietly, long before money does.'],
    ['Know what you own', 'If you cannot explain an investment to a friend in two simple lines, you do not understand it yet. Learn first.'],
    ['Paperwork month', 'Tax season is a reminder: keep your documents in one place all year, and July becomes easy.'],
    ['Beware guaranteed returns', 'Anyone promising fixed high returns with no risk is selling a story. Real investing always carries risk.'],
    ['Review, do not react', 'Check your plan on a schedule, not on headlines. News is daily; your goals are yearly.'],
    ['Festive spending plan', 'Celebrations are better with a budget decided in advance. Joy planned is joy without January regret.'],
    ['The quiet months count', 'November asks little of your wallet in this challenge. Use quiet months to learn one new money word.'],
    ['December is light — enjoy it', 'Your last boxes are tiny. Look back at the year: the habit you built matters more than any single amount.']
  ];
  var now = new Date();
  var m = now.getMonth();
  var monthName = now.toLocaleString('en-IN', { month: 'long' });
  document.getElementById('lessonMonth').textContent = "Sprout's lesson · " + monthName;
  document.getElementById('lessonTitle').textContent = lessons[m][0];
  document.getElementById('lessonBody').textContent = lessons[m][1];

  // Greeting (with the visitor's name) is set by personal.js

  // Ambient animation only while scrolling; pause when idle / tab hidden.
  var idleT = null;
  function activity() {
    document.documentElement.classList.add('is-scrolling');
    clearTimeout(idleT);
    idleT = setTimeout(function () {
      document.documentElement.classList.remove('is-scrolling');
    }, 180);
  }
  window.addEventListener('scroll', activity, { passive: true });
  window.addEventListener('touchmove', activity, { passive: true });
  document.addEventListener('visibilitychange', function () {
    document.documentElement.classList.toggle('tab-hidden', document.hidden);
  });

  // ---------- Digital diary + sticky notes (local only) ----------
  var DIARY_KEY = 'sproutPlanner.diary.v1', STICKY_KEY = 'sproutPlanner.sticky.v1';
  function loadJSON(k, fb) { try { return JSON.parse(localStorage.getItem(k)) || fb; } catch (e) { return fb; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function escHtml(s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var diary = loadJSON(DIARY_KEY, {}); // {YYYY-MM-DD: text}
  var stickies = loadJSON(STICKY_KEY, []); // [{id, text}]
  var todayKey = new Date().toISOString().slice(0, 10);
  var diaryText = document.getElementById('diaryText');
  if (diaryText) {
    document.getElementById('diaryDate').textContent =
      new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    diaryText.value = diary[todayKey] || '';
    function renderDiary() {
      var days = Object.keys(diary).filter(function (k) { return diary[k]; }).sort().reverse();
      document.getElementById('diaryList').innerHTML = days.length
        ? days.slice(0, 14).map(function (k) {
            return '<div class="diary-entry"><b>' + k + '</b><p>' + escHtml(diary[k]) + '</p></div>';
          }).join('')
        : '<p class="saved-note">No entries yet — today can be the first page. 🌱</p>';
    }
    document.getElementById('diarySave').addEventListener('click', function () {
      diary[todayKey] = diaryText.value.trim();
      if (!diary[todayKey]) delete diary[todayKey];
      saveJSON(DIARY_KEY, diary); renderDiary();
      document.getElementById('diarySaved').textContent = 'Entry saved on this device ✓';
      showToast('📔 Diary entry saved.');
    });
    renderDiary();
  }
  var stickyGrid = document.getElementById('stickyGrid');
  if (stickyGrid) {
    function renderStickies() {
      stickyGrid.innerHTML = stickies.length
        ? stickies.map(function (n) {
            return '<div class="sticky">' + escHtml(n.text) +
              '<button type="button" data-del="' + n.id + '" aria-label="Delete note">×</button></div>';
          }).join('')
        : '<p class="saved-note">No sticky notes yet — pin your first reminder.</p>';
      stickyGrid.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          stickies = stickies.filter(function (n) { return String(n.id) !== btn.dataset.del; });
          saveJSON(STICKY_KEY, stickies); renderStickies();
        });
      });
    }
    document.getElementById('stickyAdd').addEventListener('click', function () {
      var input = document.getElementById('stickyText');
      var text = input.value.trim().slice(0, 140);
      if (!text) return;
      stickies.unshift({ id: Date.now(), text: text });
      saveJSON(STICKY_KEY, stickies); input.value = ''; renderStickies();
      showToast('📌 Note pinned.');
    });
    renderStickies();
  }

  render();
  if ('serviceWorker'  in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
