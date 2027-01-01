/* MAZZIX — زر قناة التلجرام
   سكربت مستقل: بيضيف زرار واحد بس جوه شاشة البداية أو شاشة الإيقاف.
   مش بيلمس أي عنصر موجود ومش بيغير أي حاجة في اللعب. */
(function () {
  if (window.__mzTgChannel) return;
  window.__mzTgChannel = 1;

  var URL = 'https://t.me/MazzikaGames';
  var LANG = document.documentElement.getAttribute('data-mz-tg-lang') ||
             document.documentElement.getAttribute('lang') || 'ar';
  var AR = !/^en/i.test(LANG);
  var LABEL = AR ? 'انضم لقناة التلجرام' : 'Join our Telegram channel';
  var START = /^(ابدأ|ابدا|إبدأ|أبدأ|العب|إلعب|اركب|يلا|افتح|هيّا|هيا|سجّل|سجل|دخول|جاهز|Start|Play|Let|Open|Enter)/i;
  var RESUME = /^(كمّل|كمل|إستمر|استمر|وقفة|قائمة|منيو|رجوع|Resume|Continue|Menu)/i;
  var ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.9 19c-.2 1-.8 1.3-1.7.8l-4.6-3.4-2.2 2.1c-.2.2-.5.4-.9.4l.3-4.6 8.5-7.7c.4-.3-.1-.5-.6-.2L7.2 12.9 2.7 11.5c-1-.3-1-1 .2-1.5l17.6-6.8c.8-.3 1.6.2 1.4 1.1z"/></svg>';

  var CSS = '.mz-tg-channel{display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;' +
    'width:100%;max-width:320px;height:46px;margin:10px auto 0;padding:0 14px;' +
    'background:linear-gradient(180deg,#2AABEE,#229ED9);color:#fff!important;' +
    'text-decoration:none!important;border:0;border-radius:12px;' +
    'box-shadow:0 6px 18px rgba(42,171,238,.28);' +
    'font:800 14.5px/1 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif;' +
    'direction:rtl;cursor:pointer;flex:0 0 auto;-webkit-tap-highlight-color:transparent}' +
    '.mz-tg-channel:active{transform:scale(.985)}' +
    '.mz-tg-channel svg{flex:0 0 auto}' +
    '.mz-tg-channel.mz-fixed{position:fixed;left:50%;margin:0;width:auto;max-width:min(80vw,280px);' +
    'height:34px;padding:0 12px;font-size:12.5px;border-radius:10px;' +
    'top:calc(6px + env(safe-area-inset-top,0px));transform:translateX(-50%);' +
    'z-index:2147483000;box-shadow:0 6px 18px rgba(0,0,0,.45);opacity:.92}' +
    '.mz-tg-channel.mz-fixed:active{transform:translateX(-50%) scale(.985)}';

  function style() {
    if (document.getElementById('mz-tg-css')) return;
    var s = document.createElement('style');
    s.id = 'mz-tg-css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function visible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    if (r.bottom < 0 || r.top > (window.innerHeight || 1e9)) return false;
    var s;
    try { s = getComputedStyle(el); } catch (e) { return false; }
    if (!s || s.visibility === 'hidden' || s.display === 'none') return false;
    if (parseFloat(s.opacity || '1') < 0.05) return false;
    return true;
  }

  function textOf(el) {
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function make(fixed) {
    var a = document.createElement('a');
    a.className = 'mz-tg-channel' + (fixed ? ' mz-fixed' : '');
    a.href = URL;
    a.target = '_blank';
    a.rel = 'noopener';
    a.setAttribute('aria-label', LABEL);
    a.innerHTML = ICON + '<span>' + LABEL + '</span>';
    return a;
  }

  function hasLink(scope) {
    try {
      return !!scope.querySelector('a.mz-tg-channel, a[href*="t.me/MazzikaGames"]');
    } catch (e) { return false; }
  }

  var SEL = 'button,[role="button"],a.btn,.btn,.cta,.big,.action,[class*="btn-"]';

  function inject() {
    style();
    var list;
    try { list = document.querySelectorAll(SEL); } catch (e) { return; }
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (b.tagName === 'A' && /t\.me\//.test(b.getAttribute('href') || '')) continue;
      if (!visible(b)) continue;
      var t = textOf(b);
      if (!t || t.length > 30) continue;
      if (!(START.test(t) || RESUME.test(t))) continue;
      var parent = b.parentElement;
      if (!parent) continue;
      if (hasLink(parent)) continue;
      var link = make(false);
      var ps;
      try { ps = getComputedStyle(parent); } catch (e) { ps = {}; }
      var row = String(ps.display || '').indexOf('flex') === 0 && String(ps.flexDirection || '').indexOf('row') === 0;
      if (row && parent.children.length > 1 && parent.parentElement) {
        parent.parentElement.insertBefore(link, parent.nextSibling);
      } else {
        parent.insertBefore(link, b.nextSibling);
      }
      return;
    }
    // second try: a visible screen/overlay/menu container that has a button in it
    injectScreen();
    // fallback: pages with no DOM start button (canvas / Godot builds)
    if (document.documentElement.getAttribute('data-mz-tg-fixed') === '1' && document.body &&
        !document.body.querySelector('.mz-tg-channel')) {
      document.body.appendChild(make(true));
    }
  }

  function injectScreen() {
    var els;
    try {
      els = document.querySelectorAll('[id*="screen" i],[class*="screen" i],[class*="overlay" i],[class*="menu" i],[class*="modal" i]');
    } catch (e) { return; }
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!visible(el)) continue;
      var r = el.getBoundingClientRect();
      if (r.height < (window.innerHeight || 600) * 0.4) continue;
      if (r.width < (window.innerWidth || 400) * 0.8) continue;
      if (hasLink(el)) continue;
      var ctrls;
      try { ctrls = el.querySelectorAll('button,[role="button"],a.btn,.btn,.cta'); } catch (e2) { continue; }
      var ok = false;
      for (var j = 0; j < ctrls.length; j++) { if (visible(ctrls[j])) { ok = true; break; } }
      if (!ok) continue;
      var s;
      try { s = getComputedStyle(el); } catch (e3) { continue; }
      var d = String(s.display || ''), fd = String(s.flexDirection || '');
      if (d.indexOf('flex') === 0 && fd.indexOf('row') === 0) continue;
      if (d === 'inline' || d === 'contents') continue;
      var link = make(false);
      link.style.marginTop = '12px';
      link.style.marginBottom = '14px';
      el.appendChild(link);
      return;
    }
  }

  var t = null;
  function queue() {
    if (t) return;
    t = setTimeout(function () { t = null; try { inject(); } catch (e) {} }, 350);
  }

  function boot() {
    // الصفحة عندها لينك القناة أصلاً في الـHTML؟ يبقى مانضيفش تاني
    if (document.documentElement.getAttribute('data-mz-tg-skip') === '1') return;
    if (document.querySelector('a[href*="t.me/MazzikaGames"]')) return;
    style();
    try { inject(); } catch (e) {}
    try {
      new MutationObserver(queue).observe(document.body || document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
    [600, 1500, 3000, 6000, 10000, 20000].forEach(function (ms) { setTimeout(function () { try { inject(); } catch (e) {} }, ms); });
    window.addEventListener('load', queue);
    window.addEventListener('orientationchange', queue);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
