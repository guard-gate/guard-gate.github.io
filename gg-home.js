/* =====================================================================
   حارس البوابة — الشاشة الرئيسية الجديدة
   طبقة HTML فوق اللعبة (بره شجرة React) عشان متتأثرش بأي إعادة رسم.
   كل الأرقام اللي فيها من حفظ اللعبة نفسه (localStorage gg_save)
   ومن رسالة "اللعبة اتحدثت" (GG_WHATS_NEW). مفيش أرقام مزوّقة.
   ===================================================================== */
(function () {
  if (window.__ggHomeReady) return;
  window.__ggHomeReady = 1;

  var TOTAL_DAYS = 60;

  var IC = {
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.2-6.8c.6-.4.6-1.3 0-1.7L9.6 4.3c-.7-.4-1.6.1-1.6.9Z"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    help: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M9.2 9a3 3 0 1 1 4.1 2.8c-.8.4-1.3 1.2-1.3 2.1v.4"/><circle cx="12" cy="18" r="1.2" fill="currentColor" stroke="none"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15.5H6.5A2.5 2.5 0 0 0 4 21Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19"/></svg>',
    news: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h11v14H6a2 2 0 0 1-2-2Z"/><path d="M15 9h3a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-3"/><path d="M7 8.5h5M7 12h5M7 15.5h3"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/></svg>',
    android: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 9h10a1 1 0 0 1 1 1v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7a1 1 0 0 1 1-1Zm-2.5.6a1.3 1.3 0 0 1 1.3 1.3v4.4a1.3 1.3 0 0 1-2.6 0v-4.4a1.3 1.3 0 0 1 1.3-1.3Zm15 0a1.3 1.3 0 0 1 1.3 1.3v4.4a1.3 1.3 0 0 1-2.6 0v-4.4A1.3 1.3 0 0 1 19.5 9.6ZM9.6 3.4l.9 1.7a5.6 5.6 0 0 1 3 0l.9-1.7a.5.5 0 0 1 .9.5l-.9 1.7A4.6 4.6 0 0 1 17 9.4H7a4.6 4.6 0 0 1 2.6-3.8l-.9-1.7a.5.5 0 1 1 .9-.5ZM10.6 22v1.2a1.3 1.3 0 0 1-2.6 0V22Zm5.4 0v1.2a1.3 1.3 0 0 1-2.6 0V22Z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.2 12 4l8 7.2"/><path d="M6.2 10v9.5h11.6V10"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 15.5V11a6 6 0 1 0-12 0v4.5L4.5 18h15Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 5.5H5.5V7a3 3 0 0 0 3 3M16 5.5h2.5V7a3 3 0 0 1-3 3"/><path d="M12 13v4M9 20h6"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13L7.2 14.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5h3.2L12 5.5v13L7.2 14.5H4Z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
  };

  function readSave() {
    try { return JSON.parse(localStorage.getItem('gg_save') || 'null'); } catch (e) { return null; }
  }
  function readWN() {
    try { return window.GG_WHATS_NEW || null; } catch (e) { return null; }
  }
  function fmt(n) {
    n = Math.max(0, Math.round(n || 0));
    return n.toLocaleString('en-US');
  }
  function bgPhoto() {
    return "url('gate3-MK9JHY5R.jpg')";
  }

  /* ---------- بناء الشاشة ---------- */
  var root = document.createElement('div');
  root.id = 'gg-home';
  root.setAttribute('dir', 'rtl');
  root.setAttribute('lang', 'ar');
  root.innerHTML = [
    '<div class="gh-bg" aria-hidden="true"></div>',
    '<div class="gh-wrap">',

    '  <div class="gh-hud">',
    '    <div class="gh-lvl">',
    '      <span class="gh-lvl-num" id="gh-daynum">1</span>',
    '      <div class="gh-lvl-body">',
    '        <div class="gh-lvl-top"><b>حارس البوابة</b><span id="gh-daylabel">اليوم 1</span></div>',
    '        <div class="gh-bar"><i id="gh-bar" style="width:2%"></i></div>',
    '        <div class="gh-lvl-sub"><span id="gh-daysub">يوم 1 من 60</span><span id="gh-daysub2">الوردية الأولى</span></div>',
    '      </div>',
    '    </div>',
    '    <div class="gh-hud2">',
    '      <div class="gh-coins"><span class="gh-coin" aria-hidden="true"></span><b id="gh-coins">0</b><button class="gh-plus" id="gh-plus" type="button" aria-label="تقدّمي وفلوسي">+</button></div>',
    '      <div class="gh-icons">',
    '        <button type="button" data-act="help" id="gh-help" aria-label="إزاي تلعب"></button>',
    '        <button type="button" data-act="sound" id="gh-sound" aria-label="الصوت"></button>',
    '        <button type="button" data-act="stats" id="gh-trophy" aria-label="تقدّمي"></button>',
    '      </div>',
    '    </div>',
    '  </div>',

    '  <div class="gh-panel" id="gh-p-home">',
    '    <div class="gh-logo-wrap">',
    '      <h1 class="gh-logo">حارس البوابة</h1>',
    '      <span class="gh-logo-sub">كومباوند · وردية ليلية</span>',
    '    </div>',
    '    <button class="gh-cta" id="gh-start" type="button">' + IC.play + '<span id="gh-start-t">ابدأ الشيفت</span></button>',
    '    <div class="gh-spacer"></div>',
    '    <p class="gh-hero-note">قارن الكارنيه بورقة الساكنين: الاسم، الشقة، والوقت</p>',
    '    <div class="gh-menu">',
    '      <button class="gh-row" type="button" data-act="help"><span class="gh-ico">' + IC.book + '</span><span class="gh-label">طريقة اللعب</span><span class="gh-chev">' + IC.chev + '</span></button>',
    '      <button class="gh-row" type="button" data-act="new"><span class="gh-ico">' + IC.news + '</span><span class="gh-label">الجديد في التحديث</span><span class="gh-chev">' + IC.chev + '</span></button>',
    '      <button class="gh-row" type="button" data-act="stats"><span class="gh-ico">' + IC.chart + '</span><span class="gh-label">تقدّمي</span><span class="gh-chev">' + IC.chev + '</span></button>',
    '      <button class="gh-row" type="button" data-act="apk"><span class="gh-ico">' + IC.android + '</span><span class="gh-label">نزّل اللعبة للأندرويد</span><span class="gh-chev">' + IC.chev + '</span></button>',
    '    </div>',
    '    <button class="gh-news" type="button" data-act="new" id="gh-news">',
    '      <span class="gh-news-thumb" id="gh-news-thumb"></span>',
    '      <span class="gh-news-txt"><span class="gh-news-tag" id="gh-news-tag">جديد</span><span class="gh-news-t" id="gh-news-t">اللعبة اتحدثت</span><span class="gh-news-s" id="gh-news-s"></span></span>',
    '      <span class="gh-chev">' + IC.chev + '</span>',
    '    </button>',
    '    <button class="gh-news" type="button" data-act="new" id="gh-news2">',
    '      <span class="gh-news-thumb" id="gh-news-thumb2"></span>',
    '      <span class="gh-news-txt"><span class="gh-news-tag">من يوم 21</span><span class="gh-news-t">الوردية الليلية</span><span class="gh-news-s">الدنيا بتبقى أغمق، والكارت مش بيتقرا غير بالكشاف</span></span>',
    '      <span class="gh-chev">' + IC.chev + '</span>',
    '    </button>',
    '  </div>',

    '  <div class="gh-panel" id="gh-p-new" hidden>',
    '    <div class="gh-panel-title"><button class="gh-back" type="button" data-act="home" aria-label="رجوع">' + IC.back + '</button><span id="gh-new-title">الجديد في التحديث</span></div>',
    '    <div class="gh-list" id="gh-new-list"></div>',
    '  </div>',

    '  <div class="gh-panel" id="gh-p-stats" hidden>',
    '    <div class="gh-panel-title"><button class="gh-back" type="button" data-act="home" aria-label="رجوع">' + IC.back + '</button><span>تقدّمي</span></div>',
    '    <div class="gh-stat-grid">',
    '      <div class="gh-stat"><em>اليوم</em><b id="gh-s-day">1</b></div>',
    '      <div class="gh-stat"><em>فلوسك</em><b id="gh-s-coins">0</b></div>',
    '      <div class="gh-stat"><em>تقييمك</em><b id="gh-s-rating">4.5</b></div>',
    '      <div class="gh-stat"><em>فاضل</em><b id="gh-s-left">60</b></div>',
    '    </div>',
    '    <p class="gh-note" id="gh-s-note">لسه مفيش تقدم محفوظ. ابدأ الشيفت وكل يوم بتخلصه بيتحفظ لوحده.</p>',
    '    <button class="gh-row" type="button" data-act="reveal"><span class="gh-ico">' + IC.help + '</span><span class="gh-label">شوف شاشة البداية الأصلية</span><span class="gh-chev">' + IC.chev + '</span></button>',
    '  </div>',

    '</div>',
    '<nav class="gh-tabs">',
    '  <button class="gh-fab" id="gh-fab" type="button" aria-label="الجديد">' + IC.bell + '<span class="gh-badge" id="gh-badge">0</span></button>',
    '  <button class="gh-tab is-on" type="button" data-tab="home">' + IC.home + '<span>الرئيسية</span></button>',
    '  <button class="gh-tab" type="button" data-tab="new">' + IC.bell + '<span>الجديد</span></button>',
    '  <button class="gh-tab" type="button" data-tab="stats">' + IC.trophy + '<span>تقدّمي</span></button>',
    '</nav>'
  ].join('\n');

  function mount() {
    if (!document.body) { document.addEventListener('DOMContentLoaded', mount); return; }
    document.body.appendChild(root);
    wire();
    refresh();
    root.hidden = true;
    tick();
  }

  var $ = function (id) { return document.getElementById(id); };

  function refresh() {
    var s = readSave();
    var day = s && typeof s.day === 'number' ? s.day : 0;      // 0-based
    var coins = s && typeof s.coins === 'number' ? s.coins : 0;
    var rating = s && typeof s.rating === 'number' ? s.rating : 4.5;
    var wn = readWN();

    $('gh-daynum').textContent = String(day + 1);
    $('gh-daylabel').textContent = 'اليوم ' + (day + 1);
    $('gh-daysub').textContent = 'يوم ' + (day + 1) + ' من ' + TOTAL_DAYS;
    $('gh-daysub2').textContent = day + 1 >= 21 ? 'وردية ليلية' : 'وردية بالنهار';
    $('gh-bar').style.width = Math.max(2, Math.min(100, Math.round(((day + 1) / TOTAL_DAYS) * 100))) + '%';
    $('gh-coins').textContent = fmt(coins);
    $('gh-start-t').textContent = s ? ('كمّل من يوم ' + (day + 1)) : 'ابدأ الشيفت';

    $('gh-s-day').textContent = String(day + 1);
    $('gh-s-coins').textContent = fmt(coins);
    $('gh-s-rating').textContent = rating.toFixed(1);
    $('gh-s-left').textContent = String(Math.max(0, TOTAL_DAYS - (day + 1)));
    $('gh-s-note').textContent = s
      ? 'تقدمك محفوظ على الجهاز: بترجع من يوم ' + (day + 1) + ' بفلوسك وتقييمك زي ما هما.'
      : 'لسه مفيش تقدم محفوظ. ابدأ الشيفت وكل يوم بتخلصه بيتحفظ لوحده.';

    if (wn) {
      $('gh-news-t').textContent = 'الجديد في نسخة ' + wn.version;
      $('gh-news-tag').textContent = 'جديد';
      $('gh-news-s').textContent = (wn.items && wn.items.length ? wn.items[0] : '');
      $('gh-new-title').textContent = 'الجديد في نسخة ' + wn.version;
      var html = '';
      (wn.items || []).forEach(function (it) {
        html += '<div class="gh-li"><span class="gh-star">★</span><span>' + escapeHtml(it) + '</span></div>';
      });
      $('gh-new-list').innerHTML = html || '<div class="gh-empty">مفيش جديد دلوقتي.</div>';
      var n = (wn.items || []).length;
      $('gh-badge').textContent = n > 9 ? '9+' : String(n);
      $('gh-badge').hidden = n === 0;
    } else {
      $('gh-news').hidden = true;
      $('gh-badge').hidden = true;
    }
    $('gh-news-thumb').style.backgroundImage = bgPhoto();
    var t2 = $('gh-news-thumb2'); if (t2) t2.style.backgroundImage = "url('gate2-NB4VCX8Q.jpg')";
    root.style.setProperty('--gh-photo', bgPhoto());
    syncSound();
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function gameSoundBtn() {
    var list = document.querySelectorAll('.hrt-icon-btn');
    for (var i = 0; i < list.length; i++) {
      var l = list[i].getAttribute('aria-label') || '';
      if (l.indexOf('الصوت') >= 0) return list[i];
    }
    return null;
  }
  function soundOn() {
    var b = gameSoundBtn();
    if (!b) return true;
    return (b.textContent || '').indexOf('سكوت') >= 0; // الزرار بيعرض "سكوت" لما الصوت شغال
  }
  function syncSound() {
    var b = $('gh-sound');
    if (!b) return;
    b.innerHTML = soundOn() ? IC.sound : IC.mute;
    b.setAttribute('aria-label', soundOn() ? 'اقفل الصوت' : 'شغّل الصوت');
  }

  function showPanel(name) {
    ['home', 'new', 'stats'].forEach(function (k) {
      var p = $('gh-p-' + k);
      if (p) p.hidden = (k !== name);
    });
    Array.prototype.forEach.call(root.querySelectorAll('.gh-tab'), function (t) {
      t.classList.toggle('is-on', t.getAttribute('data-tab') === name);
    });
    var wrap = root.querySelector('.gh-wrap');
    if (wrap) wrap.scrollTop = 0;
  }

  function hideHome() {
    root.hidden = true;
  }
  function showHome() {
    refresh();
    root.hidden = false;
    showPanel('home');
  }

  function startGame() {
    var btn = document.querySelector('.hrt-overlay .hrt-cta');
    hideHome();
    if (btn) btn.click();
  }

  function wire() {
    $('gh-help').innerHTML = IC.help;
    $('gh-trophy').innerHTML = IC.trophy;
    $('gh-sound').innerHTML = IC.sound;
    $('gh-sound').addEventListener('click', function (e) {
      e.stopPropagation();
      var b = gameSoundBtn();
      if (b) b.click();
      setTimeout(syncSound, 120);
      setTimeout(syncSound, 400);
    });
    $('gh-start').addEventListener('click', startGame);
    $('gh-plus').addEventListener('click', function () { showPanel('stats'); });
    $('gh-fab').addEventListener('click', function () { showPanel('new'); });
    Array.prototype.forEach.call(root.querySelectorAll('.gh-tab'), function (t) {
      t.addEventListener('click', function () { showPanel(t.getAttribute('data-tab')); });
    });
    Array.prototype.forEach.call(root.querySelectorAll('[data-act]'), function (el) {
      el.addEventListener('click', function (e) {
        var a = el.getAttribute('data-act');
        if (a === 'help') {
          hideHome();
          var b = null, list = document.querySelectorAll('.hrt-icon-btn');
          for (var i = 0; i < list.length; i++) {
            if ((list[i].getAttribute('aria-label') || '').indexOf('تلعب') >= 0) { b = list[i]; break; }
          }
          if (b) b.click(); else showHome();
        } else if (a === 'new') {
          showPanel('new');
        } else if (a === 'stats') {
          showPanel('stats');
        } else if (a === 'home') {
          showPanel('home');
        } else if (a === 'reveal') {
          hideHome();
        } else if (a === 'apk') {
          var link = document.getElementById('gg-apk');
          if (link && link.href) window.open(link.href, '_blank', 'noopener');
        }
      });
    });
  }

  /* ---------- متابعة حالة اللعبة ---------- */
  var started = false;
  var lastState = '';
  function tick() {
    var gameRoot = document.getElementById('root');
    if (!gameRoot) return;
    var wnOpen = !!document.querySelector('.hrt-overlay-wn');
    var title = document.querySelector('.hrt-overlay .hrt-card-title');
    var isStart = !!(title && title.textContent.replace(/\s+/g, ' ').trim() === 'حارس البوابة' && document.querySelector('.hrt-overlay .hrt-cta'));
    var st = wnOpen ? 'wn' : (isStart ? 'start' : 'game');
    if (st === lastState) return;
    lastState = st;
    if (st === 'wn') { hideHome(); return; }
    if (st === 'start') { if (!started) { started = true; showHome(); } return; }
    hideHome();
  }

  var pending = null;
  function scheduleTick() {
    if (pending) return;
    pending = setTimeout(function () { pending = null; try { tick(); } catch (e) {} }, 160);
  }

  mount();
  var r = document.getElementById('root');
  if (r) new MutationObserver(scheduleTick).observe(r, { childList: true, subtree: true, characterData: true });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) scheduleTick(); });
})();
