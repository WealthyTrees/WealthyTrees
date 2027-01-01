// Sprout Planner personal touch + living mood — original code.
// Name/age live ONLY in this browser's localStorage. No server, no account.
// Mood is AUTOMATIC only (Priyansh, 31 Dec): morning/afternoon/evening/night
// by the clock, rain/cloud if weather says so. No mood preference is offered.
// Weather (Open-Meteo, no key) is attempted silently ONLY when location
// permission was already granted earlier — never a prompt, never a button.
// Theme (Light/Dark/Paper) is the only visitor preference.
(function () {
  'use strict';
  var PROFILE_KEY = 'sproutPlanner.profile.v1';
  var THEME_KEY = 'sproutPlanner.theme.v1';
  try { localStorage.removeItem('sproutPlanner.moodPreview'); } catch (e) {}

  function loadProfile() {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY)) || null; }
    catch (e) { return null; }
  }
  function saveProfile(p) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function daypart(h) {
    if (h < 5) return 'night';
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    if (h < 20) return 'evening';
    return 'night';
  }
  function greetWord() {
    var d = daypart(new Date().getHours());
    return d === 'night' ? 'Good evening' : 'Good ' + d;
  }
  function ageLine(age) {
    if (!age || age < 5 || age > 110) return '';
    var toSixty = 60 - age;
    if (toSixty > 1) return 'At ' + age + ', you have about ' + toSixty +
      ' years until 60 — that is a lot of small boxes. 🌱';
    if (toSixty === 1) return 'At ' + age + ', 60 is just a year away — one box at a time. 🌱';
    return 'At ' + age + ', every box you tick is a gift to your future self. 🌱';
  }

  // ---------- Greeting ----------
  function renderGreeting() {
    var p = loadProfile();
    var name = p && p.name ? p.name : '';
    var line = greetWord() + (name ? ', ' + name : '') + ' 🌱';
    document.querySelectorAll('[data-greeting]').forEach(function (el) {
      el.textContent = line;
    });
    document.querySelectorAll('[data-age-line]').forEach(function (el) {
      el.textContent = p ? ageLine(p.age) : '';
      el.style.display = el.textContent ? '' : 'none';
    });
    document.querySelectorAll('[data-edit-profile]').forEach(function (el) {
      el.textContent = name ? 'Edit name (' + name + ')' : 'Add your name';
    });
  }

  // ---------- First-visit popup ----------
  var overlay = null;
  function closePopup() { if (overlay) { overlay.remove(); overlay = null; } }
  function openPopup() {
    closePopup();
    var p = loadProfile() || {};
    overlay = document.createElement('div');
    overlay.className = 'profile-overlay';
    overlay.innerHTML =
      '<div class="profile-card" role="dialog" aria-modal="true" aria-label="Make it yours">' +
      '<div class="mascot-img profile-mascot" aria-hidden="true"></div>' +
      '<h2>Namaste! Make it yours 🌱</h2>' +
      '<p>Sprout would love to greet you by name. Just your first name and age — ' +
      'both optional.</p>' +
      '<label class="field" for="pfName">Your name</label>' +
      '<input type="text" id="pfName" maxlength="30" autocomplete="given-name" ' +
      'placeholder="e.g. Priyansh" value="' + esc(p.name || '') + '">' +
      '<label class="field" for="pfAge" style="margin-top:.8rem">Your age</label>' +
      '<input type="number" id="pfAge" min="5" max="110" inputmode="numeric" ' +
      'placeholder="e.g. 21" value="' + (p.age || '') + '">' +
      '<p class="privacy-note">🔒 This stays only on your phone, in this browser. ' +
      'Nothing is sent to any server — we cannot see it.</p>' +
      '<div class="profile-actions">' +
      '<button class="btn btn-gold" id="pfSave" type="button">Save &amp; start</button>' +
      '<button class="btn btn-ghost" id="pfSkip" type="button">Skip</button>' +
      (p.name || p.age
        ? '<button class="btn btn-ghost" id="pfReset" type="button">Forget me</button>' : '') +
      '</div></div>';
    document.body.appendChild(overlay);
    var nameEl = overlay.querySelector('#pfName');
    nameEl.focus();
    overlay.querySelector('#pfSave').addEventListener('click', function () {
      var age = parseInt(overlay.querySelector('#pfAge').value, 10);
      saveProfile({
        name: nameEl.value.trim().slice(0, 30),
        age: (age >= 5 && age <= 110) ? age : null,
        asked: true
      });
      closePopup(); renderGreeting();
    });
    overlay.querySelector('#pfSkip').addEventListener('click', function () {
      var cur = loadProfile() || {};
      cur.asked = true; saveProfile(cur);
      closePopup(); renderGreeting();
    });
    var reset = overlay.querySelector('#pfReset');
    if (reset) reset.addEventListener('click', function () {
      saveProfile({ name: '', age: null, asked: true });
      closePopup(); renderGreeting();
    });
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) overlay.querySelector('#pfSkip').click();
    });
  }

  // ---------- Living mood (automatic only — no preference) ----------
  var weatherInfo = null; // {temp, code} once loaded
  var simHour = null;
  function nowDate() { var d = new Date(); if (simHour !== null) d.setHours(simHour); return d; }
  function clockMood() {
    var h = nowDate().getHours();
    if (h < 5) return 'night';
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    if (h < 20) return 'evening';
    return 'night';
  }
  function autoMood() {
    if (weatherInfo) {
      var c = weatherInfo.code;
      if ([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].indexOf(c) !== -1) return 'rain';
      if ([2,3,45,48].indexOf(c) !== -1) return 'cloudy';
    }
    return clockMood();
  }
  var moodLabels = {
    morning: '🌅 Morning mood', afternoon: '☀️ Afternoon mood',
    evening: '🌇 Evening mood', night: '🌙 Night mood — Sprout is resting',
    cloudy: '☁️ Cloudy mood', rain: '🌧️ Rainy mood — Sprout has an umbrella'
  };
  function applyMood() {
    var mood = autoMood();
    document.documentElement.setAttribute('data-mood', mood);
    document.querySelectorAll('[data-mood-label]').forEach(function (el) {
      el.textContent = moodLabels[mood];
    });
    document.querySelectorAll('[data-weather]').forEach(function (el) {
      el.textContent = weatherInfo
        ? '🌡️ ' + Math.round(weatherInfo.temp) + '°C outside'
        : '';
    });
  }
  function fetchWeather(lat, lon) {
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat +
      '&longitude=' + lon + '&current=temperature_2m,weather_code';
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.current) {
        weatherInfo = { temp: j.current.temperature_2m, code: j.current.weather_code };
        applyMood();
      }
    }).catch(function () {});
  }
  // Silent weather: only if location permission is ALREADY granted.
  // No prompt, no button, no choice UI — otherwise mood follows the clock.
  function silentWeather() {
    if (!navigator.geolocation || !navigator.permissions || !navigator.permissions.query) return;
    navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
      if (st.state !== 'granted') return;
      navigator.geolocation.getCurrentPosition(function (pos) {
        fetchWeather(pos.coords.latitude, pos.coords.longitude);
      }, function () {}, { timeout: 8000, maximumAge: 1800000 });
    }).catch(function () {});
  }

  // ---------- Theme: Light / Dark / Paper (the only preference) ----------
  function applyTheme(name) {
    if (['light', 'dark', 'paper'].indexOf(name) === -1) name = 'paper';
    document.documentElement.setAttribute('data-theme', name);
    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
      btn.setAttribute('aria-pressed',
        btn.getAttribute('data-theme-btn') === name ? 'true' : 'false');
    });
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    applyTheme(saved || 'paper');
    document.querySelectorAll('[data-theme-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-theme-btn');
        try { localStorage.setItem(THEME_KEY, name); } catch (e) {}
        applyTheme(name);
      });
    });
  }

  // ---------- Visible clock + date (always on) ----------
  function renderClock() {
    var d = new Date();
    var time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
    var date = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    document.querySelectorAll('[data-clock]').forEach(function (el) {
      el.textContent = '🕐 ' + time + ' · ' + date;
    });
  }

  // ---------- Happy New Year: 1 Jan 00:00–00:10 local, or ?newyear=1 preview ----------
  var nyShown = false;
  function isNewYearMoment(d) {
    if (/[?&]newyear=1\b/.test(location.search)) return true;
    return d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 10;
  }
  function showNewYear() {
    if (nyShown) return; nyShown = true;
    var wrap = document.createElement('div');
    wrap.className = 'newyear'; wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'Happy New Year');
    var words = ['Save first 🌱', 'One box a day 📦', 'Learn before you earn 📚',
      'No tips, sirf samajh 🌳', 'December will be light ✨', 'Pay yourself first 🪙'];
    var colours = ['#C9A227', '#3ECF8E', '#159B6B', '#E0B04F', '#FFFCF4'];
    var html = '<div class="ny-banner"><h2>🎉 Happy New Year 2027!</h2>' +
      '<p>Resolutions are falling — catch one, tick Day 1, and let the tree grow.</p>' +
      '<button class="ny-close" type="button">Start 2027 🌱</button></div>';
    for (var i = 0; i < 70; i++) {
      var s = 6 + Math.random() * 8;
      html += '<span class="confetti" style="left:' + (Math.random() * 100) + 'vw;width:' + s +
        'px;height:' + (s * 1.6) + 'px;background:' + colours[i % colours.length] +
        ';animation-duration:' + (3.5 + Math.random() * 4) + 's;animation-delay:' +
        (Math.random() * 2.5) + 's"></span>';
    }
    words.forEach(function (w, i) {
      html += '<span class="resolution" style="left:' + (4 + i * 15) +
        'vw;animation-duration:' + (7 + i) + 's;animation-delay:' + (i * 0.9) + 's">' + w + '</span>';
    });
    wrap.innerHTML = html;
    document.body.appendChild(wrap);
    wrap.querySelector('.ny-close').addEventListener('click', function () { wrap.remove(); });
    setTimeout(function () { if (wrap.parentNode) wrap.remove(); }, 60000);
  }
  function checkNewYear() { if (isNewYearMoment(new Date())) showNewYear(); }

  // ---------- Wire up ----------
  document.addEventListener('DOMContentLoaded', function () {
    renderGreeting();
    initTheme();
    applyMood();
    silentWeather();
    renderClock(); checkNewYear();
    setInterval(function () { renderClock(); }, 1000);
    setInterval(function () { applyMood(); checkNewYear(); }, 30000);
    document.querySelectorAll('[data-edit-profile]').forEach(function (el) {
      el.addEventListener('click', openPopup);
    });
    var p = loadProfile();
    if (!p || !p.asked) setTimeout(openPopup, 900);
  });

  // Exposed for verification / future mascot swap testing
  window.SproutPersonal = { openPopup: openPopup, applyMood: applyMood, applyTheme: applyTheme, clockMood: clockMood,
    renderGreeting: renderGreeting, showNewYear: showNewYear, _setHour: function (h) { simHour = h; applyMood(); }, _setWeather: function (t, c) {
      weatherInfo = { temp: t, code: c }; applyMood(); } };
})();
