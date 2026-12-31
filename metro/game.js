/* عامل مترو — third person station worker */ /* b14 */
(function () {
'use strict';
var $ = function (s) { return document.querySelector(s); };
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var rnd = function (a, b) { return a + Math.random() * (b - a); };
var ri = function (a, b) { return Math.floor(rnd(a, b + 1)); };
var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };

window.addEventListener('error', function (e) {
  var t = document.getElementById('loadTxt');
  if (t) t.textContent = 'خطأ: ' + (e.message || '');
});

/* ================= layout ================= */
var S = {
  xWall: 10.5, zBack: 34, zFar: -34,
  trench: 3.7, ceil: 4.4,
  hallZ0: 18, bridgeZ0: 14, platZ1: 14
};

/* ================= renderer ================= */
var canvas = document.getElementById('view');
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.85));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.97;
renderer.shadowMap.enabled = false;

var scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0d11);
scene.fog = new THREE.Fog(0x0a0e13, 24, 58);

var camera = new THREE.PerspectiveCamera(70, 1, 0.08, 120);
var CAM = { yaw: 0, dist: 3.9, height: 1.95, pos: new THREE.Vector3(), look: new THREE.Vector3() };

/* ================= textures ================= */
function tex(w, h, draw, rx, ry, srgb) {
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  var g = c.getContext('2d'); draw(g, w, h);
  var t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx || 1, ry || 1);
  t.anisotropy = 4;
  if (srgb !== false) t.encoding = THREE.sRGBEncoding;
  return t;
}
function noise(g, w, h, n, a, light) {
  for (var i = 0; i < n; i++) {
    var x = Math.random() * w, y = Math.random() * h, r = Math.random() * 1.6 + 0.3;
    g.fillStyle = 'rgba(' + (light ? '255,255,255,' : '0,0,0,') + (Math.random() * a) + ')';
    g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
}
var TX = {};
/* polished terrazzo floor */
TX.floor = tex(1024, 1024, function (g, w, h) {
  var N = 4, s = w / N;
  g.fillStyle = '#6f6c66'; g.fillRect(0, 0, w, h);
  for (var ty = 0; ty < N; ty++) for (var tx = 0; tx < N; tx++) {
    var base = 148 + ri(-9, 9);
    g.fillStyle = 'rgb(' + base + ',' + (base - 5) + ',' + (base - 14) + ')';
    g.fillRect(tx * s + 3, ty * s + 3, s - 6, s - 6);
    for (var i = 0; i < 430; i++) {
      var x = tx * s + rnd(5, s - 5), y = ty * s + rnd(5, s - 5);
      var c = ['#8b8880', '#a19d94', '#6b6863', '#b0aca2', '#5c5952'][ri(0, 4)];
      g.fillStyle = c; g.globalAlpha = rnd(0.18, 0.6);
      g.beginPath(); g.arc(x, y, rnd(0.9, 3.4), 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
    var grd = g.createLinearGradient(tx * s, ty * s, tx * s + s, ty * s + s);
    grd.addColorStop(0, 'rgba(255,255,255,.09)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0)');
    grd.addColorStop(1, 'rgba(0,0,0,.07)');
    g.fillStyle = grd; g.fillRect(tx * s + 3, ty * s + 3, s - 6, s - 6);
    g.strokeStyle = 'rgba(58,56,52,.85)'; g.lineWidth = 5;
    g.strokeRect(tx * s + 3, ty * s + 3, s - 6, s - 6);
  }
  for (var k = 0; k < 130; k++) {
    g.globalAlpha = rnd(0.03, 0.1); g.fillStyle = Math.random() < 0.6 ? '#3a3833' : '#ffffff';
    g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(10, 80), rnd(5, 26), rnd(0, 3), 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}, 1, 1);
TX.floorRough = tex(512, 512, function (g, w, h) {
  var N = 4, s = w / N;
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, w, h);
  for (var ty = 0; ty < N; ty++) for (var tx = 0; tx < N; tx++) {
    var v = 76 + ri(-14, 16);
    g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
    g.fillRect(tx * s + 2, ty * s + 2, s - 4, s - 4);
  }
  for (var i = 0; i < 80; i++) {
    g.globalAlpha = rnd(0.06, 0.22);
    g.fillStyle = Math.random() < 0.5 ? '#f0f0f0' : '#2a2a2a';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, rnd(12, 90), 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}, 1, 1, false);
/* glazed wall tiles */
TX.wall = tex(1024, 1024, function (g, w, h) {
  var N = 8, s = w / N;
  g.fillStyle = '#6d6a62'; g.fillRect(0, 0, w, h);
  for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
    var v = 222 + ri(-10, 8);
    g.fillStyle = 'rgb(' + v + ',' + (v - 5) + ',' + (v - 16) + ')';
    g.fillRect(x * s + 4, y * s + 4, s - 8, s - 8);
    var grd = g.createLinearGradient(x * s, y * s, x * s + s * 0.7, y * s + s * 0.7);
    grd.addColorStop(0, 'rgba(255,255,255,.26)');
    grd.addColorStop(0.6, 'rgba(255,255,255,.02)');
    grd.addColorStop(1, 'rgba(0,0,0,.05)');
    g.fillStyle = grd; g.fillRect(x * s + 4, y * s + 4, s - 8, s - 8);
  }
  noise(g, w, h, 1800, 0.05, false);
  for (var i = 0; i < 46; i++) {
    g.globalAlpha = rnd(0.03, 0.08); g.fillStyle = '#4b463c';
    g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(24, 110), rnd(12, 50), rnd(0, 3), 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}, 1, 1);
/* ceiling panels */
TX.ceil = tex(512, 512, function (g, w, h) {
  var N = 4, s = w / N;
  g.fillStyle = '#8f949a'; g.fillRect(0, 0, w, h);
  for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
    var v = 208 + ri(-8, 6);
    g.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 4) + ')';
    g.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
    g.fillStyle = 'rgba(0,0,0,.05)';
    for (var d = 0; d < 26; d++) g.fillRect(x * s + rnd(4, s - 6), y * s + rnd(4, s - 6), rnd(1, 3), rnd(1, 3));
  }
  noise(g, w, h, 900, 0.07, false);
  for (var i = 0; i < 14; i++) {
    g.globalAlpha = rnd(0.04, 0.12); g.fillStyle = '#6b6255';
    g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(20, 70), rnd(14, 40), 0, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}, 1, 1);
/* tactile yellow strip */
TX.tactile = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#e8b21e'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#c9960f';
  for (var y = 0; y < 6; y++) for (var x = 0; x < 6; x++) {
    g.beginPath(); g.arc(10 + x * 21, 10 + y * 21, 5.4, 0, 6.283); g.fill();
  }
  noise(g, w, h, 300, 0.18, false);
}, 1, 1);
/* concrete */
TX.conc = tex(512, 512, function (g, w, h) {
  g.fillStyle = '#6b6963'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 5200, 0.2, false); noise(g, w, h, 1800, 0.1, true);
  for (var i = 0; i < 26; i++) {
    g.globalAlpha = rnd(0.04, 0.12); g.fillStyle = Math.random() < 0.5 ? '#3b3a36' : '#8a8880';
    g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(20, 120), rnd(10, 60), rnd(0, 3), 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}, 1, 1);
/* dirt patch (alpha) */
TX.dirt = tex(128, 128, function (g, w, h) {
  g.clearRect(0, 0, w, h);
  for (var i = 0; i < 90; i++) {
    var x = 64 + rnd(-34, 34), y = 64 + rnd(-30, 30), r = rnd(4, 15);
    var grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(52,44,34,.55)');
    grd.addColorStop(1, 'rgba(52,44,34,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  }
}, 1, 1);
/* paper scrap */
TX.paper = tex(64, 64, function (g, w, h) {
  g.clearRect(0, 0, w, h); g.fillStyle = '#efe9da';
  g.beginPath(); g.moveTo(8, 18); g.lineTo(54, 10); g.lineTo(58, 46); g.lineTo(12, 54); g.closePath(); g.fill();
  g.fillStyle = '#c9c2b1'; g.fillRect(16, 22, 30, 3); g.fillRect(18, 30, 24, 3);
}, 1, 1);

/* soft contact shadow under props */
TX.shadow = tex(128, 128, function (g, w, h) {
  var grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,.85)');
  grd.addColorStop(0.55, 'rgba(0,0,0,.4)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}, 1, 1);
/* soft light pool cast on the floor */
TX.pool = tex(256, 256, function (g, w, h) {
  var grd = g.createRadialGradient(128, 128, 4, 128, 128, 126);
  grd.addColorStop(0, 'rgba(255,246,228,.95)');
  grd.addColorStop(0.45, 'rgba(255,240,214,.30)');
  grd.addColorStop(1, 'rgba(255,238,210,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}, 1, 1);
/* marble cladding for the pillars */
TX.marble = tex(512, 512, function (g, w, h) {
  g.fillStyle = '#cfc9bd'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 60; i++) {
    g.strokeStyle = 'rgba(' + ri(120, 160) + ',' + ri(115, 150) + ',' + ri(105, 140) + ',' + rnd(0.08, 0.3).toFixed(2) + ')';
    g.lineWidth = rnd(0.6, 3);
    g.beginPath();
    var x = Math.random() * w, y = Math.random() * h;
    g.moveTo(x, y);
    for (var k = 0; k < 5; k++) { x += rnd(-70, 70); y += rnd(-70, 70); g.lineTo(x, y); }
    g.stroke();
  }
  noise(g, w, h, 1600, 0.06, false);
  g.strokeStyle = 'rgba(70,66,60,.5)'; g.lineWidth = 4;
  g.strokeRect(2, 2, w - 4, h - 4);
  g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
}, 1, 1);
/* long station name band that runs along the walls */
function makeBand(name, sub, line) {
  return tex(1280, 160, function (g, w, h) {
    g.fillStyle = '#0d3a6b'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 12, w, h - 24);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9);
    g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '800 130px system-ui,Tahoma,Arial';
    g.fillText(name, w / 2 + 150, h / 2 - 10);
    g.font = '700 46px system-ui,Tahoma,Arial'; g.fillStyle = '#bcd4ee';
    g.fillText(sub, w / 2 + 150, h / 2 + 80);
    g.fillStyle = '#d33a2c'; g.beginPath(); g.arc(190, h / 2, 84, 0, 6.283); g.fill();
    g.fillStyle = '#fff'; g.font = '800 104px system-ui,Tahoma,Arial'; g.fillText(String(line || 1), 190, h / 2 + 6);
    g.fillStyle = '#f2c14e'; g.font = '800 96px system-ui,Tahoma,Arial';
    g.fillText('→', w - 150, h / 2 + 2);
  }, 1, 1);
}
TX.band = makeBand('السادات', 'Sadat', 1);
/* hanging direction signs */
TX.dir = tex(1024, 256, function (g, w, h) {
  g.fillStyle = '#12305a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '800 100px system-ui,Tahoma,Arial';
  g.fillText('المنيب', w * 0.6, h * 0.38);
  g.fillStyle = '#cfe2f7'; g.font = '700 42px system-ui,Tahoma,Arial';
  g.fillText('El Mounib', w * 0.6, h * 0.73);
  g.fillStyle = '#ffd24a'; g.font = '800 130px system-ui,Tahoma,Arial';
  g.fillText('←', w * 0.13, h * 0.52);
}, 1, 1);
TX.dir2 = tex(1024, 256, function (g, w, h) {
  g.fillStyle = '#12305a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 8); g.fillRect(0, h - 8, w, 8);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '800 100px system-ui,Tahoma,Arial';
  g.fillText('الشهداء', w * 0.6, h * 0.38);
  g.fillStyle = '#cfe2f7'; g.font = '700 42px system-ui,Tahoma,Arial';
  g.fillText('El Shohada', w * 0.6, h * 0.73);
  g.fillStyle = '#ffd24a'; g.font = '800 130px system-ui,Tahoma,Arial';
  g.fillText('→', w * 0.13, h * 0.52);
}, 1, 1);
/* big hall board over the ticket windows */
TX.metroBoard = tex(1024, 320, function (g, w, h) {
  g.fillStyle = '#0d3a6b'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 12, w, h - 24);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '900 118px system-ui,Tahoma,Arial';
  g.fillText('مترو القاهرة', w / 2 + 90, h / 2 - 18);
  g.fillStyle = '#bcd4ee'; g.font = '700 46px system-ui,Tahoma,Arial';
  g.fillText('CAIRO METRO', w / 2 + 90, h / 2 + 70);
  g.fillStyle = '#d33a2c'; g.beginPath(); g.arc(150, h / 2, 78, 0, 6.283); g.fill();
  g.fillStyle = '#fff'; g.font = '800 74px system-ui,Tahoma,Arial'; g.fillText('M', 150, h / 2 + 4);
}, 1, 1);

function textBoard(w, h, bg, fg, lines, sub) {
  return tex(w, h, function (g) {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var n = lines.length, fs = Math.min(h / (n + 0.9), w / 8);
    for (var i = 0; i < n; i++) {
      g.fillStyle = fg;
      g.font = '800 ' + Math.round(fs) + 'px system-ui,Tahoma,Arial';
      g.fillText(lines[i], w / 2, h / 2 + (i - (n - 1) / 2) * fs * 1.15);
    }
    if (sub) {
      g.font = '700 ' + Math.round(fs * 0.36) + 'px system-ui,Tahoma,Arial';
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.fillText(sub, w / 2, h - fs * 0.42);
    }
  }, 1, 1);
}
/* station name board */
function makeStationSign(name, sub) {
  return tex(1024, 320, function (g, w, h) {
    g.fillStyle = '#0f3f75'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
    g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; g.font = '800 108px system-ui,Tahoma,Arial';
    g.fillText(name, w / 2 + 60, h / 2 - 6);
    g.font = '700 36px system-ui,Tahoma,Arial'; g.fillStyle = '#bcd4ee';
    g.fillText(sub || '', w / 2 + 60, h / 2 + 84);
    g.fillStyle = '#d33a2c'; g.beginPath(); g.arc(150, h / 2, 74, 0, 6.283); g.fill();
    g.fillStyle = '#fff'; g.font = '800 92px system-ui,Tahoma,Arial'; g.fillText('1', 150, h / 2 + 4);
  }, 1, 1);
}
TX.stationSign = tex(768, 240, function (g, w, h) {
  g.fillStyle = '#0f3f75'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '800 120px system-ui,Tahoma,Arial';
  g.fillText('السادات', w / 2 + 60, h / 2 - 6);
  g.font = '700 40px system-ui,Tahoma,Arial'; g.fillStyle = '#bcd4ee';
  g.fillText('Sadat', w / 2 + 60, h / 2 + 86);
  /* line badge */
  g.fillStyle = '#d33a2c'; g.beginPath(); g.arc(150, h / 2, 74, 0, 6.283); g.fill();
  g.fillStyle = '#fff'; g.font = '800 92px system-ui,Tahoma,Arial'; g.fillText('1', 150, h / 2 + 4);
}, 1, 1);
TX.exitSign = tex(512, 200, function (g, w, h) {
  g.fillStyle = '#0a7a44'; g.fillRect(0, 0, w, h);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '800 96px system-ui,Tahoma,Arial';
  g.fillText('خروج  ↗', w / 2, h / 2);
}, 1, 1);
TX.ticketSign = tex(512, 190, function (g, w, h) {
  g.fillStyle = '#123a63'; g.fillRect(0, 0, w, h);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffd27a'; g.font = '800 74px system-ui,Tahoma,Arial';
  g.fillText('شباك التذاكر', w / 2, h / 2);
}, 1, 1);
TX.platSign = tex(512, 190, function (g, w, h) {
  g.fillStyle = '#12253a'; g.fillRect(0, 0, w, h);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#e9eef4'; g.font = '800 70px system-ui,Tahoma,Arial';
  g.fillText('رصيف 1', w / 2 - 70, h / 2);
  g.fillStyle = '#ffd27a'; g.font = '800 62px system-ui,Tahoma,Arial';
  g.fillText('←', w - 90, h / 2);
}, 1, 1);
/* ads */
function adTexture(bg1, bg2, head, sub, foot) {
  return tex(320, 400, function (g, w, h) {
    var grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, bg1); grd.addColorStop(1, bg2);
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.13; g.fillStyle = '#fff';
    g.beginPath(); g.arc(w * 0.78, h * 0.24, 130, 0, 6.283); g.fill();
    g.beginPath(); g.arc(w * 0.18, h * 0.82, 90, 0, 6.283); g.fill();
    g.globalAlpha = 1;
    g.direction = 'rtl'; g.textAlign = 'center';
    g.fillStyle = '#fff'; g.font = '900 84px system-ui,Tahoma,Arial';
    g.fillText(head, w / 2, h * 0.46);
    g.font = '700 44px system-ui,Tahoma,Arial'; g.fillStyle = 'rgba(255,255,255,.92)';
    g.fillText(sub, w / 2, h * 0.58);
    g.font = '700 34px system-ui,Tahoma,Arial'; g.fillStyle = 'rgba(255,255,255,.7)';
    g.fillText(foot, w / 2, h * 0.9);
  }, 1, 1);
}
TX.ads = [
  adTexture('#1b5e8a', '#0d2f47', 'نور', 'خط إنترنت أسرع', 'نور للاتصالات'),
  adTexture('#8a3b1b', '#3f1708', 'شاي الأصيل', 'كوباية تنقّي يومك', 'الأصيل'),
  adTexture('#1f6b4a', '#0b2d1f', 'صفا', 'مياه معدنية طبيعية', 'صفا'),
  adTexture('#4a2a7a', '#1d0f33', 'سمارت', 'موبايلات بالتقسيط', 'سمارت ستورز'),
  adTexture('#7a1f2e', '#33080f', 'بنك النيل', 'حساب توفير للشباب', 'بنك النيل'),
  adTexture('#26536b', '#0c1e28', 'مطاعم الشرق', 'فول وطعمية 24 ساعة', 'الشرق')
];
/* train livery */
TX.train = tex(1024, 512, function (g, w, h) {
  g.fillStyle = '#e9ecef'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1d4f8f'; g.fillRect(0, h * 0.58, w, h * 0.20);
  g.fillStyle = '#c8342a'; g.fillRect(0, h * 0.78, w, h * 0.05);
  g.fillStyle = '#b9bfc6'; g.fillRect(0, h * 0.83, w, h * 0.17);
  g.fillStyle = 'rgba(0,0,0,.10)';
  for (var i = 0; i < 30; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 40);
}, 4, 1);
TX.trainDoor = tex(256, 512, function (g, w, h) {
  g.fillStyle = '#dfe3e7'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1d4f8f'; g.fillRect(0, h * 0.58, w, h * 0.20);
  g.fillStyle = '#c8342a'; g.fillRect(0, h * 0.78, w, h * 0.05);
  g.fillStyle = '#2b3138'; g.fillRect(w * 0.1, h * 0.10, w * 0.8, h * 0.40);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(w * 0.12, h * 0.12, w * 0.76, h * 0.10);
  g.strokeStyle = '#9aa2ab'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4);
}, 1, 1);
/* machine front */
TX.machine = tex(256, 384, function (g, w, h) {
  g.fillStyle = '#22518a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#16345a'; g.fillRect(0, 0, w, h * 0.16);
  g.fillStyle = '#0d1b2a'; g.fillRect(w * 0.12, h * 0.22, w * 0.76, h * 0.26);
  g.fillStyle = '#2fa36b'; g.fillRect(w * 0.16, h * 0.25, w * 0.68, h * 0.20);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '800 26px system-ui,Tahoma,Arial';
  g.fillText('مكنة تذاكر', w / 2, h * 0.09);
  g.fillStyle = '#ffd27a'; g.font = '800 20px system-ui,Tahoma,Arial';
  g.fillText('تذكرة 8 جنيه', w / 2, h * 0.58);
  g.fillStyle = '#c9d3dd'; g.fillRect(w * 0.2, h * 0.64, w * 0.6, h * 0.04);
  g.fillStyle = '#0a1520'; g.fillRect(w * 0.22, h * 0.72, w * 0.56, h * 0.10);
  g.fillStyle = '#8f9aa6'; g.fillRect(w * 0.3, h * 0.86, w * 0.4, h * 0.05);
}, 1, 1);
TX.machineErr = tex(256, 384, function (g, w, h) {
  g.fillStyle = '#22518a'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#16345a'; g.fillRect(0, 0, w, h * 0.16);
  g.fillStyle = '#0d1b2a'; g.fillRect(w * 0.12, h * 0.22, w * 0.76, h * 0.26);
  g.fillStyle = '#a82b22'; g.fillRect(w * 0.16, h * 0.25, w * 0.68, h * 0.20);
  g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#fff'; g.font = '800 26px system-ui,Tahoma,Arial';
  g.fillText('مكنة تذاكر', w / 2, h * 0.09);
  g.fillStyle = '#fff'; g.font = '800 30px system-ui,Tahoma,Arial';
  g.fillText('! عطلان', w / 2, h * 0.345);
  g.fillStyle = '#ffd27a'; g.font = '800 20px system-ui,Tahoma,Arial';
  g.fillText('تذكرة 8 جنيه', w / 2, h * 0.58);
  g.fillStyle = '#0a1520'; g.fillRect(w * 0.22, h * 0.72, w * 0.56, h * 0.10);
  g.fillStyle = '#8f9aa6'; g.fillRect(w * 0.3, h * 0.86, w * 0.4, h * 0.05);
}, 1, 1);
/* task icons */
function iconTex(ch, color) {
  return tex(128, 128, function (g, w, h) {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.arc(w / 2, h / 2, 52, 0, 6.283);
    g.fillStyle = 'rgba(8,12,18,.82)'; g.fill();
    g.lineWidth = 7; g.strokeStyle = color; g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '64px system-ui,Tahoma,Arial';
    g.fillText(ch, w / 2, h / 2 + 3);
  }, 1, 1);
}
TX.icBroom = iconTex('🧹', '#ffc861');
TX.icFix = iconTex('🔧', '#ff9d5c');
TX.icHelp = iconTex('❓', '#7fd6ff');
TX.icTrain = iconTex('🚆', '#ffd98a');

/* ================= materials ================= */
var M = {};
M.floor = new THREE.MeshStandardMaterial({ map: TX.floor, roughness: 0.44, metalness: 0.10, color: 0xa9a7a0 });
M.floor.map.repeat.set(7, 34);
M.wall = new THREE.MeshStandardMaterial({ map: TX.wall, roughness: 0.62, metalness: 0.02, color: 0x9b988e });
M.wall.map.repeat.set(8, 2);
M.ceil = new THREE.MeshStandardMaterial({ map: TX.ceil, roughness: 0.85, metalness: 0.02, color: 0xb6bcc2 });
M.ceil.map.repeat.set(10, 30);
M.conc = new THREE.MeshStandardMaterial({ map: TX.conc, roughness: 0.9, metalness: 0.02, color: 0x8a8880 });
M.steel = new THREE.MeshStandardMaterial({ color: 0x6b727a, roughness: 0.48, metalness: 0.55 });
M.darkSteel = new THREE.MeshStandardMaterial({ color: 0x3b434c, roughness: 0.45, metalness: 0.7 });
M.rail = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, roughness: 0.18, metalness: 0.95 });
M.rust = new THREE.MeshStandardMaterial({ color: 0x5a463a, roughness: 0.85, metalness: 0.3 });
M.glass = new THREE.MeshStandardMaterial({ color: 0xaecfe0, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.22 });
M.black = new THREE.MeshStandardMaterial({ color: 0x14171b, roughness: 0.8 });
M.yellow = new THREE.MeshStandardMaterial({ map: TX.tactile, roughness: 0.75, color: 0xffffff });
M.white = new THREE.MeshStandardMaterial({ color: 0xdfe4e8, roughness: 0.6 });
M.lightPanel = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4de, emissiveIntensity: 0.95, roughness: 0.4 });
M.signBoard = new THREE.MeshStandardMaterial({ map: TX.stationSign, emissive: 0xffffff, emissiveMap: TX.stationSign, emissiveIntensity: 0.35, roughness: 0.6 });
M.exit = new THREE.MeshStandardMaterial({ map: TX.exitSign, emissive: 0xffffff, emissiveMap: TX.exitSign, emissiveIntensity: 0.5, roughness: 0.6 });
M.ticketSign = new THREE.MeshStandardMaterial({ map: TX.ticketSign, emissive: 0xffffff, emissiveMap: TX.ticketSign, emissiveIntensity: 0.4, roughness: 0.6 });
M.platSign = new THREE.MeshStandardMaterial({ map: TX.platSign, emissive: 0xffffff, emissiveMap: TX.platSign, emissiveIntensity: 0.4, roughness: 0.6 });
M.trainBody = new THREE.MeshStandardMaterial({ map: TX.train, roughness: 0.36, metalness: 0.35 });
M.trainDoor = new THREE.MeshStandardMaterial({ map: TX.trainDoor, roughness: 0.4, metalness: 0.3 });
M.trainGlass = new THREE.MeshStandardMaterial({ color: 0x1b2733, roughness: 0.1, metalness: 0.5, emissive: 0x2b3f52, emissiveIntensity: 0.35 });
M.machine = new THREE.MeshStandardMaterial({ map: TX.machine, roughness: 0.42, metalness: 0.35, emissive: 0x0a1622, emissiveIntensity: 0.4 });
M.machineErr = new THREE.MeshStandardMaterial({ map: TX.machineErr, roughness: 0.42, metalness: 0.35, emissive: 0xff3020, emissiveIntensity: 0.18 });
M.ad = [];
for (var ai = 0; ai < TX.ads.length; ai++) {
  M.ad.push(new THREE.MeshStandardMaterial({ map: TX.ads[ai], roughness: 0.55, metalness: 0.05, emissive: 0xffffff, emissiveMap: TX.ads[ai], emissiveIntensity: 0.18 }));
}
M.dirt = new THREE.MeshBasicMaterial({ map: TX.dirt, transparent: true, depthWrite: false, opacity: 0.95 });
M.paper = new THREE.MeshBasicMaterial({ map: TX.paper, transparent: true, depthWrite: false, opacity: 0.9 });
M.shadow = new THREE.MeshBasicMaterial({ map: TX.shadow, transparent: true, opacity: 0.5, depthWrite: false });
M.pool = new THREE.MeshBasicMaterial({ map: TX.pool, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false });
M.marble = new THREE.MeshStandardMaterial({ map: TX.marble, roughness: 0.34, metalness: 0.06, color: 0xd2cdc1 });
M.band = new THREE.MeshStandardMaterial({ map: TX.band, emissive: 0xffffff, emissiveMap: TX.band, emissiveIntensity: 0.3, roughness: 0.5, metalness: 0.0 });
M.dir = new THREE.MeshStandardMaterial({ map: TX.dir, emissive: 0xffffff, emissiveMap: TX.dir, emissiveIntensity: 0.35, roughness: 0.55 });
M.dir2 = new THREE.MeshStandardMaterial({ map: TX.dir2, emissive: 0xffffff, emissiveMap: TX.dir2, emissiveIntensity: 0.35, roughness: 0.55 });
M.metroBoard = new THREE.MeshStandardMaterial({ map: TX.metroBoard, emissive: 0xffffff, emissiveMap: TX.metroBoard, emissiveIntensity: 0.3, roughness: 0.55 });
M.duct = new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.5, metalness: 0.65 });
M.greenLight = new THREE.MeshStandardMaterial({ color: 0x1c5c3a, emissive: 0x38e08a, emissiveIntensity: 1.4, roughness: 0.5 });


/* ================= helpers ================= */
var SOLIDS = [];
var SKIN = { wall: [], floor: [], ceil: [] };
function solid(x0, x1, z0, z1) { SOLIDS.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) }); }
function box(w, h, d, m, x, y, z, ry) {
  var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  if (ry) mesh.rotation.y = ry;
  scene.add(mesh);
  return mesh;
}
function plane(w, h, m, x, y, z, rx, ry, rz) {
  var mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx || 0, ry || 0, rz || 0);
  scene.add(mesh);
  return mesh;
}
function rep(t, x, y) { var c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); return c; }

/* ================= station ================= */
var LIGHTS = {};
function buildStation() {
  /* ---- floors ---- */
  function slab(x0, x1, z0, z1, m) {
    var w = x1 - x0, d = z1 - z0;
    var f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), m);
    f.position.set((x0 + x1) / 2, -0.2, (z0 + z1) / 2);
    scene.add(f);
    return f;
  }
  var floorMat = new THREE.MeshStandardMaterial({ map: rep(TX.floor, 4, 27), roughnessMap: rep(TX.floorRough, 4, 27), roughness: 1.0, metalness: 0.05, color: 0x6d6f6d, envMapIntensity: 0.85 });
  SKIN.floor.push(floorMat);
  var hallMat = new THREE.MeshStandardMaterial({ map: rep(TX.floor, 12, 9), roughnessMap: rep(TX.floorRough, 12, 9), roughness: 1.0, metalness: 0.05, color: 0x6d6f6d, envMapIntensity: 0.85 });
  SKIN.floor.push(hallMat);
  slab(S.trench, S.xWall, S.zFar, S.platZ1, floorMat);      /* right platform */
  slab(-S.xWall, -S.trench, S.zFar, S.platZ1, floorMat);    /* left platform */
  slab(-S.xWall, S.xWall, S.bridgeZ0, S.hallZ0, hallMat);   /* bridge */
  slab(-S.xWall, S.xWall, S.hallZ0, S.zBack, hallMat);      /* hall */

  /* ---- trench ---- */
  var bedMat = new THREE.MeshStandardMaterial({ map: rep(TX.conc, 4, 24), roughness: 0.95, color: 0x6b6963 });
  var bed = new THREE.Mesh(new THREE.BoxGeometry(S.trench * 2, 0.3, S.zBack - S.zFar), bedMat);
  bed.position.set(0, -1.42, (S.zFar + S.zBack) / 2); scene.add(bed);
  /* trench side walls */
  [-S.trench, S.trench].forEach(function (x) {
    var w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, S.zBack - S.zFar), M.conc);
    w.position.set(x + (x > 0 ? 0.15 : -0.15), -0.75, (S.zFar + S.zBack) / 2); scene.add(w);
  });
  /* sleepers + rails */
  var sleeperGeo = new THREE.BoxGeometry(3.0, 0.12, 0.26);
  var sleeperMat = new THREE.MeshStandardMaterial({ color: 0x4a4239, roughness: 0.95 });
  var count = Math.floor((S.zBack - S.zFar) / 0.75);
  var inst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, count * 2);
  var mtx = new THREE.Matrix4(); var idx = 0;
  for (var t = 0; t < 2; t++) {
    var cx = t === 0 ? -1.85 : 1.85;
    for (var i = 0; i < count; i++) {
      mtx.makeTranslation(cx, -1.24, S.zFar + i * 0.75);
      inst.setMatrixAt(idx++, mtx);
    }
  }
  inst.instanceMatrix.needsUpdate = true; scene.add(inst);
  for (var t2 = 0; t2 < 2; t2++) {
    var cx2 = t2 === 0 ? -1.85 : 1.85;
    [-0.72, 0.72].forEach(function (o) {
      var r = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, S.zBack - S.zFar), M.rail);
      r.position.set(cx2 + o, -1.08, (S.zFar + S.zBack) / 2); scene.add(r);
    });
    /* third rail */
    var tr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, S.zBack - S.zFar), M.rust);
    tr.position.set(cx2 + (t2 === 0 ? 1.28 : -1.28), -0.95, (S.zFar + S.zBack) / 2); scene.add(tr);
  }

  /* ---- platform edges ---- */
  [S.trench, -S.trench].forEach(function (x) {
    var sgn = x > 0 ? 1 : -1;
    var tacLen = S.platZ1 - S.zFar;
    var tac = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, tacLen), new THREE.MeshStandardMaterial({ map: rep(TX.tactile, 1, Math.max(8, Math.round(tacLen / 1.6))), roughness: 0.8 }));
    tac.position.set(x - sgn * 0.34, 0.03, (S.zFar + S.platZ1) / 2); scene.add(tac);
    var lip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, S.platZ1 - S.zFar), M.white);
    lip.position.set(x - sgn * 0.02, 0.0, (S.zFar + S.platZ1) / 2); scene.add(lip);
    /* stop the player from stepping onto the tracks */
    solid(x - sgn * 0.52, x + sgn * 0.2, S.zFar, S.platZ1);
  });

  /* ---- side walls ---- */
  function sideWall(x) {
    var wm = new THREE.MeshStandardMaterial({ map: rep(TX.wall, 26, 3), roughness: 0.32, metalness: 0.04, color: 0x8d8a81, envMapIntensity: 0.35 });
    SKIN.wall.push(wm);
    var w = new THREE.Mesh(new THREE.BoxGeometry(0.4, S.ceil + 1.2, S.zBack - S.zFar), wm);
    w.position.set(x + (x > 0 ? 0.2 : -0.2), (S.ceil) / 2, (S.zFar + S.zBack) / 2);
    scene.add(w);
    solid(x + (x > 0 ? 0 : -0.5), x + (x > 0 ? 0.5 : 0), S.zFar, S.zBack);
    /* blue band */
    var band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, S.zBack - S.zFar), new THREE.MeshStandardMaterial({ color: 0x0d3057, roughness: 0.82, metalness: 0.0 }));
    band.position.set(x - (x > 0 ? 0.22 : -0.22), 2.15, (S.zFar + S.zBack) / 2); scene.add(band);
    var skirt = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.7, S.zBack - S.zFar), new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.7 }));
    skirt.position.set(x - (x > 0 ? 0.22 : -0.22), 0.35, (S.zFar + S.zBack) / 2); scene.add(skirt);
    var redline = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, S.zBack - S.zFar), new THREE.MeshStandardMaterial({ color: 0xa8322a, roughness: 0.55 }));
    redline.position.set(x - (x > 0 ? 0.22 : -0.22), 1.86, (S.zFar + S.zBack) / 2); scene.add(redline);
  }
  sideWall(S.xWall); sideWall(-S.xWall);

  /* ---- back wall of the hall (ticket windows) ---- */
  var bwm = new THREE.MeshStandardMaterial({ map: rep(TX.wall, 28, 3), roughness: 0.32, metalness: 0.04, color: 0x8d8a81, envMapIntensity: 0.35 });
  SKIN.wall.push(bwm);
  var bw = new THREE.Mesh(new THREE.BoxGeometry(S.xWall * 2, S.ceil + 1.2, 0.4), bwm);
  bw.position.set(0, S.ceil / 2, S.zBack + 0.2); scene.add(bw);
  solid(-S.xWall, S.xWall, S.zBack, S.zBack + 0.6);

  /* ---- ceiling ---- */
  var ceil = new THREE.Mesh(new THREE.BoxGeometry(S.xWall * 2, 0.3, S.zBack - S.zFar), new THREE.MeshStandardMaterial({ map: rep(TX.ceil, 14, 40), roughness: 0.9, color: 0x51565c }));
  ceil.position.set(0, S.ceil, (S.zFar + S.zBack) / 2); scene.add(ceil);
  /* light strips */
  var stripMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e2, emissiveIntensity: 1.15, roughness: 0.35 });
  var stripA = [], stripB = [];
  for (var zz = S.zFar + 4; zz < S.zBack - 2; zz += 6) {
    [-7.4, -5.2, 5.2, 7.4].forEach(function (x) { stripA.push([x, zz]); });
  }
  for (var zh = S.hallZ0 + 3; zh < S.zBack - 1; zh += 5.5) {
    [-4.6, 0, 4.6].forEach(function (x) { stripB.push([x, zh]); });
  }
  LIGHTSTRIPS = stripA.map(function (q) { return [q[0], q[1], 1.5]; }).concat(stripB.map(function (q) { return [q[0], q[1], 2.4]; }));
  [[stripA, 1.5], [stripB, 2.4]].forEach(function (set) {
    var arr = set[0], len = set[1];
    var im = new THREE.InstancedMesh(new THREE.BoxGeometry(len, 0.08, 0.5), stripMat, arr.length);
    var m4 = new THREE.Matrix4();
    for (var i2 = 0; i2 < arr.length; i2++) { m4.makeTranslation(arr[i2][0], S.ceil - 0.18, arr[i2][1]); im.setMatrixAt(i2, m4); }
    im.instanceMatrix.needsUpdate = true; scene.add(im);
  });

  /* ---- pillars ---- */
  var pillarGeo = new THREE.BoxGeometry(0.62, S.ceil, 0.62);
  var pillarMat = new THREE.MeshStandardMaterial({ map: rep(TX.marble, 1, 2), roughness: 0.46, metalness: 0.05, color: 0x9b978d, envMapIntensity: 0.4 });
  var pillarSpots = [];
  for (var pz = S.zFar + 5; pz < S.zBack - 3; pz += 6) {
    [5.9, -5.9].forEach(function (x) {
      pillarSpots.push([x, pz]);
      solid(x - 0.42, x + 0.42, pz - 0.42, pz + 0.42);
    });
  }
  var pInst2 = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarSpots.length);
  var bInst2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.78, 0.5, 0.78), M.darkSteel, pillarSpots.length);
  var im4 = new THREE.Matrix4();
  for (var ps = 0; ps < pillarSpots.length; ps++) {
    im4.makeTranslation(pillarSpots[ps][0], S.ceil / 2, pillarSpots[ps][1]); pInst2.setMatrixAt(ps, im4);
    im4.makeTranslation(pillarSpots[ps][0], 0.25, pillarSpots[ps][1]); bInst2.setMatrixAt(ps, im4);
  }
  pInst2.instanceMatrix.needsUpdate = true; bInst2.instanceMatrix.needsUpdate = true;
  scene.add(pInst2); scene.add(bInst2);

  /* ---- hanging signs ---- */
  function hangSign(mat, w, h, x, y, z, ry) {
    var mFront = mat.clone(); mFront.side = THREE.FrontSide; mFront.needsUpdate = true;
    var mBack = mat.clone(); mBack.side = THREE.FrontSide; mBack.needsUpdate = true;
    var s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mFront);
    s.position.set(x, y, z); s.rotation.y = ry || 0; scene.add(s);
    var back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mBack);
    back.position.set(x - Math.sin(ry || 0) * 0.02, y, z - Math.cos(ry || 0) * 0.02);
    back.rotation.y = (ry || 0) + Math.PI; scene.add(back);
    var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, S.ceil - y - h / 2, 6), M.darkSteel);
    rod.position.set(x, y + h / 2 + (S.ceil - y - h / 2) / 2, z); scene.add(rod);
    return s;
  }
  hangSign(M.signBoard, 2.3, 0.74, 7.0, 3.05, -6, Math.PI / 2);
  hangSign(M.signBoard, 2.3, 0.74, -7.0, 3.05, -6, -Math.PI / 2);
  hangSign(M.platSign, 1.6, 0.6, 6.6, 2.95, 6, Math.PI / 2);
  hangSign(M.platSign, 1.6, 0.6, -6.6, 2.95, 6, -Math.PI / 2);
  hangSign(M.exit, 1.3, 0.5, 0, 2.95, S.hallZ0 + 1.5, 0);
  hangSign(M.ticketSign, 1.45, 0.54, -4.0, 2.95, S.hallZ0 + 6, 0);

  /* ---- ad frames on the side walls ---- */
  function ad(x, z, ry, i) {
    var frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.66, 1.3), M.darkSteel);
    frame.position.set(x, 2.05, z); frame.rotation.y = ry; scene.add(frame);
    var a = plane(1.2, 1.56, M.ad[i % M.ad.length], x - (x > 0 ? 0.07 : -0.07), 2.05, z, 0, x > 0 ? -Math.PI / 2 : Math.PI / 2, 0);
    a.material = M.ad[i % M.ad.length];
    return a;
  }
  for (var az = S.zFar + 8; az < S.platZ1 - 1; az += 7) {
    ad(S.xWall - 0.16, az, Math.PI / 2, Math.floor((az + 40) / 7));
    ad(-S.xWall + 0.16, az, -Math.PI / 2, Math.floor((az + 43) / 7));
  }
  for (var ahz = S.hallZ0 + 3; ahz < S.zBack - 2; ahz += 6) {
    ad(S.xWall - 0.16, ahz, Math.PI / 2, Math.floor((ahz + 11) / 6));
    ad(-S.xWall + 0.16, ahz, -Math.PI / 2, Math.floor((ahz + 13) / 6));
  }

  /* ---- tunnels ---- */
  /* far tunnel portal: an arch over the tracks only */
  var arch = new THREE.Mesh(new THREE.BoxGeometry(S.trench * 2 + 1.4, S.ceil, 0.6), M.conc);
  arch.position.set(0, S.ceil / 2 - 0.2, S.zFar - 0.3); scene.add(arch);
  var hole = new THREE.Mesh(new THREE.BoxGeometry(S.trench * 2 - 0.2, 3.9, 0.2), new THREE.MeshBasicMaterial({ color: 0x04060a }));
  hole.position.set(0, 1.45, S.zFar + 0.02); scene.add(hole);
  /* bridge beam over the tracks */
  var fascia = new THREE.Mesh(new THREE.BoxGeometry(S.trench * 2 + 1.2, 0.7, 0.4), M.conc);
  fascia.position.set(0, S.ceil - 0.35, S.bridgeZ0 + 0.2); scene.add(fascia);

  /* ---- no railing across the platform (stairs keep theirs) ---- */

  /* ---- ticket machines (hall, right wall) ---- */
  window.MACHINES = [];
  for (var mi = 0; mi < 4; mi++) {
    var mz = S.hallZ0 + 3.6 + mi * 2.4;
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.75, 1.0), M.darkSteel);
    body.position.set(S.xWall - 0.62, 0.88, mz); scene.add(body);
    var front = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.6), M.machine);
    front.position.set(S.xWall - 1.02, 0.9, mz); front.rotation.y = -Math.PI / 2; scene.add(front);
    var top = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 1.08), M.steel);
    top.position.set(S.xWall - 0.62, 1.78, mz); scene.add(top);
    solid(S.xWall - 1.05, S.xWall, mz - 0.55, mz + 0.55);
    window.MACHINES.push({ mesh: front, x: S.xWall - 1.35, z: mz, broken: false, cool: 0 });
  }

  /* ---- ticket windows (back wall) ---- */
  for (var wi = 0; wi < 3; wi++) {
    var wx = -6.6 + wi * 2.3;
    var counter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.05, 0.7), new THREE.MeshStandardMaterial({ color: 0x7d8791, roughness: 0.5, metalness: 0.35 }));
    counter.position.set(wx, 0.52, S.zBack - 0.55); scene.add(counter);
    var glass = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 0.06), M.glass);
    glass.position.set(wx, 1.65, S.zBack - 0.72); scene.add(glass);
    var sign = plane(1.1, 0.4, M.ticketSign, wx, 2.6, S.zBack - 0.72, 0, 0, 0);
    sign.material = M.ticketSign;
    solid(wx - 1.0, wx + 1.0, S.zBack - 0.95, S.zBack);
  }

  /* ---- gates (hall) ---- */
  window.GATES = [];
  for (var gi = 0; gi < 5; gi++) {
    var gx = -5.0 + gi * 2.0;
    var ped = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.06, 1.5), M.steel);
    ped.position.set(gx, 0.53, S.hallZ0 + 6.5); scene.add(ped);
    var cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.10, 1.56), new THREE.MeshStandardMaterial({ color: 0x1c1f23, roughness: 0.95 }));
    cap.position.set(gx, 1.11, S.hallZ0 + 6.5); scene.add(cap);
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.16), new THREE.MeshStandardMaterial({ color: 0xffc861, roughness: 0.6 }));
    stripe.position.set(gx, 1.05, S.hallZ0 + 5.9); scene.add(stripe);
    var plate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.9), new THREE.MeshStandardMaterial({ color: 0x39414a, roughness: 0.5, metalness: 0.4 }));
    plate.position.set(gx + 0.26, 0.6, S.hallZ0 + 6.5); scene.add(plate);
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: 0x2fa36b, emissive: 0x2fa36b, emissiveIntensity: 1.6 }));
    lamp.position.set(gx, 1.15, S.hallZ0 + 5.8); scene.add(lamp);
    solid(gx - 0.3, gx + 0.3, S.hallZ0 + 5.75, S.hallZ0 + 7.25);
    var reader = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.22), M.black);
    reader.position.set(gx, 1.13, S.hallZ0 + 5.95); scene.add(reader);
    window.GATES.push(lamp);
  }
  /* glass flaps inside the aisles */
  for (var fi = 0; fi < 4; fi++) {
    var ax = -5.0 + fi * 2.0 + 1.0;
    [-1, 1].forEach(function (sd) {
      var flap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.34, 0.035), M.glass);
      flap.position.set(ax + sd * 0.37, 0.8, S.hallZ0 + 6.5); scene.add(flap);
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.4), M.steel);
      arm.position.set(ax + sd * 0.72, 0.8, S.hallZ0 + 6.5); scene.add(arm);
    });
  }
  /* small green LED strip over the gate row */
  var gs = plane(1.1, 0.16, new THREE.MeshStandardMaterial({ color: 0x0d2b1c, emissive: 0x2fd67a, emissiveIntensity: 1.1, roughness: 0.4 }), 0, 1.28, S.hallZ0 + 6.5, 0, Math.PI, 0);
  gs.material.side = THREE.DoubleSide;

  /* ---- gate area dressing ---- */
  /* posters on the hall walls near the gates */
  [M.ad[0], M.ad[3]].forEach(function (mm, i) {
    var pp = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.6), mm);
    pp.position.set(-10.3, 2.0, S.hallZ0 + 9.5 + i * 3.4); pp.rotation.y = Math.PI / 2; scene.add(pp);
    var pq = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.6), M.ad[(i + 2) % M.ad.length]);
    pq.position.set(10.3, 2.0, S.hallZ0 + 9.5 + i * 3.4); pq.rotation.y = -Math.PI / 2; scene.add(pq);
  });
  /* floor sign + queue barrier near the gates */
  var aFrame = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0xf0c53a, roughness: 0.7 }));
  aFrame.position.set(-2.6, 0.45, S.hallZ0 + 5.2); aFrame.rotation.x = -0.16; scene.add(aFrame);
  var qb = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 0.05), new THREE.MeshStandardMaterial({ color: 0x8a2b22, roughness: 0.8 }));
  qb.position.set(-3.6, 0.95, S.hallZ0 + 4.6); scene.add(qb);
  [-5.1, -2.1].forEach(function (qx) {
    var qp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), M.steel);
    qp.position.set(qx, 0.48, S.hallZ0 + 4.6); scene.add(qp);
  });
  /* ---- benches, bins ---- */
  for (var bz = S.hallZ0 + 3; bz < S.zBack - 3; bz += 5) {
    [-8.6, 8.6].forEach(function (x) {
      var seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 2.4), new THREE.MeshStandardMaterial({ color: 0x5c6b78, roughness: 0.6, metalness: 0.3 }));
      seat.position.set(x, 0.46, bz); scene.add(seat);
      var back = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 2.4), new THREE.MeshStandardMaterial({ color: 0x5c6b78, roughness: 0.6, metalness: 0.3 }));
      back.position.set(x + (x > 0 ? 0.24 : -0.24), 0.72, bz); scene.add(back);
      solid(x - 0.35, x + 0.35, bz - 1.2, bz + 1.2);
    });
  }
  [[7.6, 22.5], [-7.6, 26.5], [8.2, 9]].forEach(function (p) {
    var bin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.78, 12), M.darkSteel);
    bin.position.set(p[0], 0.39, p[1]); scene.add(bin);
    solid(p[0] - 0.3, p[0] + 0.3, p[1] - 0.3, p[1] + 0.3);
  });

  /* ---- stairs at the back of the hall ---- */
  var stairX0 = 2.2, stairX1 = 7.0, steps = 9, sw = stairX1 - stairX0;
  for (var si = 0; si < steps; si++) {
    var st = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.17, 0.34), M.conc);
    st.position.set((stairX0 + stairX1) / 2, 0.085 + si * 0.17, S.zBack - 0.9 - si * 0.34);
    scene.add(st);
  }
  /* daylight from the street above the stairs */
  var dayPanel = new THREE.Mesh(new THREE.PlaneGeometry(sw + 1.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xcfe4f7 }));
  dayPanel.position.set((stairX0 + stairX1) / 2, 2.9, S.zBack - 0.35); scene.add(dayPanel);
  LIGHTS.dayPanel = dayPanel;
  var stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, steps * 0.34), M.steel);
  stairRail.position.set(stairX0 + 0.1, 0.9, S.zBack - 0.9 - steps * 0.17); scene.add(stairRail);
  var stairRail2 = stairRail.clone(); stairRail2.position.x = stairX1 - 0.1; scene.add(stairRail2);
  /* rope barrier at the bottom of the stairs */
  var belt = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.07, 0.05), new THREE.MeshStandardMaterial({ color: 0xc8342a, roughness: 0.7 }));
  belt.position.set((stairX0 + stairX1) / 2, 0.92, S.zBack - 1.0); scene.add(belt);
  [stairX0 + 0.1, stairX1 - 0.1].forEach(function (x) {
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), M.steel);
    post.position.set(x, 0.48, S.zBack - 1.0); scene.add(post);
  });
  var closed = plane(1.5, 0.5, new THREE.MeshStandardMaterial({ map: textBoard(512, 170, '#7a1f2e', '#fff', ['مقفول مؤقتاً']), roughness: 0.6 }), (stairX0 + stairX1) / 2, 1.5, S.zBack - 1.0, 0, 0, 0);
  closed.material.side = THREE.DoubleSide;
  solid(stairX0 - 0.2, stairX1 + 0.2, S.zBack - 1.3, S.zBack);

  /* ---- wall clock + cctv + fire hose ---- */
  var clockFace = tex(256, 256, function (g, w, h) {
    g.fillStyle = '#f4f6f8'; g.beginPath(); g.arc(128, 128, 120, 0, 6.283); g.fill();
    g.strokeStyle = '#26303a'; g.lineWidth = 8; g.stroke();
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * 6.283;
      g.beginPath(); g.moveTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96);
      g.lineTo(128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108); g.stroke();
    }
    g.strokeStyle = '#111'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 60, 128 - 34); g.stroke();
    g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 20, 128 - 84); g.stroke();
  }, 1, 1);
  var clock = plane(0.8, 0.8, new THREE.MeshStandardMaterial({ map: clockFace, roughness: 0.5 }), 0.2, 3.3, S.zBack - 0.06, 0, Math.PI, 0);
  clock.material.side = THREE.DoubleSide;
  var cctv = box(0.16, 0.16, 0.4, M.white, -8.8, 3.5, S.hallZ0 + 2);
  cctv.rotation.x = 0.4;

  /* ---- lights ---- */
  var amb = new THREE.AmbientLight(0x9db0c4, 0.10); scene.add(amb); LIGHTS.amb = amb;
  var hemi = new THREE.HemisphereLight(0xd6e4f4, 0x221e18, 0.14); scene.add(hemi); LIGHTS.hemi = hemi;
  LIGHTS.p = [];
  var lside = 1;
  for (var lz = S.zFar + 8; lz < S.zBack; lz += 26) {
    var l = new THREE.PointLight(0xffeed4, 2.1, 20, 1.6);
    l.position.set(lz < S.platZ1 ? lside * 6.4 : 0, S.ceil - 0.35, lz);
    lside = -lside;
    scene.add(l); LIGHTS.p.push(l);
  }
  var fill = new THREE.PointLight(0xfff2e6, 2.4, 8.0, 1.7);
  fill.position.set(0, 2.2, 0); scene.add(fill); LIGHTS.fill = fill;
  window.__LIGHTS = LIGHTS; window.__SCENE = scene; window.__RENDERER = renderer;
  var dayLight = new THREE.DirectionalLight(0xcfe4f7, 0.5);
  dayLight.position.set(4.6, 6, S.zBack + 2); dayLight.target.position.set(4.6, 0, S.zBack - 4);
  scene.add(dayLight); scene.add(dayLight.target); LIGHTS.day = dayLight;

  /* ---- platform-level clutter ---- */
  var paperGeo = new THREE.PlaneGeometry(0.22, 0.22);
  var pInst = new THREE.InstancedMesh(paperGeo, M.paper, 26);
  var pm4 = new THREE.Matrix4(), pq = new THREE.Quaternion(), pe = new THREE.Euler(), pv = new THREE.Vector3(), psc = new THREE.Vector3(1, 1, 1);
  for (var pi = 0; pi < 26; pi++) {
    var side = Math.random() < 0.5 ? 1 : -1;
    pv.set(side * rnd(4.2, 9.8), 0.012, rnd(S.zFar + 3, S.zBack - 3));
    pe.set(-Math.PI / 2, 0, rnd(0, 6.28)); pq.setFromEuler(pe);
    pm4.compose(pv, pq, psc); pInst.setMatrixAt(pi, pm4);
  }
  pInst.instanceMatrix.needsUpdate = true; scene.add(pInst);
  dressStation();
}


/* ---- extra dressing that sells the Cairo-metro look (flat against walls or overhead: no new collision) ---- */
var LIGHTSTRIPS = [];
function dressStation() {
  /* station name bands running along both side walls */
  for (var z = S.zFar + 10; z < S.zBack - 6; z += 15) {
    [1, -1].forEach(function (sd) {
      var b = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.8), M.band);
      b.position.set(sd * (S.xWall - 0.04), 3.3, z);
      b.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(b);
    });
  }
  /* hall board over the ticket windows */
  var mb = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), M.metroBoard);
  mb.position.set(0.4, 3.3, S.zBack - 0.06); mb.rotation.y = Math.PI; scene.add(mb);
  /* ceiling services */
  var len = S.zBack - S.zFar, midZ = (S.zFar + S.zBack) / 2;
  [-3.0, 3.0].forEach(function (x) {
    var tray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, len), M.steel);
    tray.position.set(x, S.ceil - 0.44, midZ); scene.add(tray);
  });
  var duct = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, len, 8), M.duct);
  duct.rotation.x = Math.PI / 2; duct.position.set(-2.7, S.ceil - 0.3, midZ); scene.add(duct);
  var pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 6), M.rust);
  pipe.rotation.x = Math.PI / 2; pipe.position.set(2.6, S.ceil - 0.26, midZ); scene.add(pipe);
  /* direction signs over both platforms */
  [[6.6, 1], [-6.6, -1]].forEach(function (o) {
    var sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), o[1] > 0 ? M.dir : M.dir2);
    sg.position.set(o[0], 3.0, 2); sg.rotation.y = o[1] > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(sg);
    var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, S.ceil - 3.24, 6), M.darkSteel);
    rod.position.set(o[0], (S.ceil + 3.24) / 2, 2); scene.add(rod);
  });
  /* posters on the platform walls */
  for (var pz3 = S.zFar + 14; pz3 < S.platZ1 - 4; pz3 += 19) {
    [1, -1].forEach(function (sd) {
      var ad2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.32), M.ad[Math.abs(Math.round(pz3)) % M.ad.length]);
      ad2.position.set(sd * (S.xWall - 0.05), 1.62, pz3);
      ad2.rotation.y = sd > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(ad2);
    });
  }
  /* small green exit lights */
  [[9.9, 20.5, -Math.PI / 2], [-9.9, 20.5, Math.PI / 2], [4.6, 33.4, Math.PI], [-4.6, 33.4, Math.PI]].forEach(function (e) {
    var p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.26), M.greenLight);
    p2.position.set(e[0], 3.1, e[1]); p2.rotation.y = e[2]; scene.add(p2);
  });
  /* soft light pools on the floor under the ceiling fixtures */
  var inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.8, 1.9), M.pool, LIGHTSTRIPS.length);
  var m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  var v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  for (var i = 0; i < LIGHTSTRIPS.length; i++) {
    v.set(LIGHTSTRIPS[i][0], 0.03, LIGHTSTRIPS[i][1]);
    m4.compose(v, q, sc); inst.setMatrixAt(i, m4);
  }
  inst.instanceMatrix.needsUpdate = true; scene.add(inst);
  /* soft contact shadows so props and pillars sit on the floor */
  var spots = [];
  for (var pz2 = S.zFar + 5; pz2 < S.zBack - 3; pz2 += 6) { spots.push([5.9, pz2, 1.5]); spots.push([-5.9, pz2, 1.5]); }
  for (var mi2 = 0; mi2 < 4; mi2++) spots.push([S.xWall - 0.72, S.hallZ0 + 3.6 + mi2 * 2.4, 1.6]);
  for (var gi2 = 0; gi2 < 5; gi2++) spots.push([-5.0 + gi2 * 2.0, S.hallZ0 + 6.5, 1.7]);
  for (var bz2 = S.hallZ0 + 3; bz2 < S.zBack - 3; bz2 += 5) { spots.push([-8.6, bz2, 2.6]); spots.push([8.6, bz2, 2.6]); }
  [[7.6, 22.5, 0.9], [-7.6, 26.5, 0.9], [8.2, 9, 0.9]].forEach(function (b) { spots.push([b[0], b[1], b[2]]); });
  for (var wi2 = 0; wi2 < 3; wi2++) spots.push([-6.6 + wi2 * 2.3, S.zBack - 0.6, 2.2]);
  var sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), M.shadow, spots.length);
  var sm4 = new THREE.Matrix4(), sq = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  var sv = new THREE.Vector3(), ss = new THREE.Vector3();
  for (var si2 = 0; si2 < spots.length; si2++) {
    sv.set(spots[si2][0], 0.02, spots[si2][1]);
    ss.set(spots[si2][2], spots[si2][2], 1);
    sm4.compose(sv, sq, ss); sh.setMatrixAt(si2, sm4);
  }
  sh.instanceMatrix.needsUpdate = true; scene.add(sh);
}

/* ================= characters ================= */
var ASSET = 'assets/';
var CHAR_FILES = [ASSET + 'ped1.glb', ASSET + 'ped2.glb', ASSET + 'ped3.glb'];
var FEMALE = {};
var CHAR = [];
var gltfLoader = new THREE.GLTFLoader();
var MODEL_FLIP = 0;

function loadEnv() {
  return new Promise(function (res) {
    /* no image-based lighting on a phone: the HDR cost a 512KB download plus a
       cubemap fetch on every fragment. Plain lights + emissive give the same read. */
    scene.environment = null;
    res();
  });
}

function loadCharacters(progress) {
  var done = 0;
  return Promise.all(CHAR_FILES.map(function (f, i) {
    return fetch(f).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      return new Promise(function (res) {
        gltfLoader.parse(b, '', function (gltf) {
          var root = gltf.scene;
          root.updateMatrixWorld(true);
          var bb = new THREE.Box3().setFromObject(root);
          var size = new THREE.Vector3(); bb.getSize(size);
          var clips = {};
          (gltf.animations || []).forEach(function (c) {
            var k = (c.name || '').toLowerCase();
            clips[k] = c;
            if (k === 'walking') clips.walk = clips.walk || c;
            if (k === 'running' || k === 'jog') clips.run = clips.run || c;
            if (k === 'stand' || k === 'standing') clips.idle = clips.idle || c;
          });
          var prefix = '';
          root.traverse(function (o) { if (o.isBone && /^mixamorig:/.test(o.name)) prefix = 'mixamorig'; });
          CHAR[i] = { root: root, scale: 1.75 / 1.70, sizeY: (size.y || 1.7), bb: bb, clips: clips, prefix: prefix };
          done++; if (progress) progress(done / CHAR_FILES.length); res();
        }, function () { done++; if (progress) progress(done / CHAR_FILES.length); res(); });
      });
    }).catch(function () { done++; if (progress) progress(done / CHAR_FILES.length); });
  }));
}

/* models that ship without walk/run borrow the shared clips; track names get the model's bone prefix */
function renameClip(clip, pre) {
  var c = clip.clone();
  /* only rotations transfer between rigs: position/scale tracks carry the source model's
     units and would drag the borrowed rig far from its own rest pose */
  c.tracks = c.tracks.filter(function (tr) { return !/\.(position|scale)$/.test(tr.name); });
  c.tracks.forEach(function (tr) { tr.name = pre + tr.name; });
  return c;
}
function borrowClips() {
  var src = CHAR[0];
  if (!src || !src.clips.walk) return;
  for (var i = 0; i < CHAR.length; i++) {
    var t = CHAR[i];
    if (!t || t.clips.walk) continue;
    var pre = t.prefix || '';
    t.clips.walk = renameClip(src.clips.walk, pre);
    if (src.clips.run) t.clips.run = renameClip(src.clips.run, pre);
  }
}

function parallelTraverse(a, b, cb) {
  cb(a, b);
  for (var i = 0; i < a.children.length; i++) parallelTraverse(a.children[i], b.children[i], cb);
}
function cloneSkinned(source) {
  var srcLookup = new Map(), cloneLookup = new Map();
  var clone = source.clone(true);
  parallelTraverse(source, clone, function (a, b) { srcLookup.set(b, a); cloneLookup.set(a, b); });
  clone.traverse(function (node) {
    if (!node.isSkinnedMesh) return;
    var src = srcLookup.get(node);
    if (!src || !src.skeleton) return;
    node.skeleton = src.skeleton.clone();
    node.bindMatrix.copy(src.bindMatrix);
    node.skeleton.bones = src.skeleton.bones.map(function (bn) { return cloneLookup.get(bn) || bn; });
    node.bind(node.skeleton, node.bindMatrix);
  });
  return clone;
}

var SKIN_TINT = null;
function recolorVertexColors(root, look) {
  var hue = (PALETTE[look % PALETTE.length] + (look % 3) * 0.03) % 1;
  root.traverse(function (o) {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    if (!o.geometry || !o.geometry.attributes || !o.geometry.attributes.color) return;
    o.geometry = o.geometry.clone();
    var col = o.geometry.attributes.color, n = col.count, v = new THREE.Color();
    for (var i = 0; i < n; i++) {
      v.setRGB(col.getX(i), col.getY(i), col.getZ(i));
      var hsl = {}; v.getHSL(hsl);
      var skin = hsl.h > 0.02 && hsl.h < 0.12 && hsl.l > 0.28 && hsl.s > 0.1 && hsl.s < 0.7;
      if (skin) continue;
      var nh = hsl.h, ns = hsl.s;
      if (hsl.s < 0.3 || hsl.l > 0.72) { nh = hue; ns = 0.35 + 0.25 * hsl.l; }
      else { nh = (hsl.h + hue * 0.25) % 1; ns = Math.min(1, hsl.s * 1.25); }
      v.setHSL(nh, ns, hsl.l);
      col.setXYZ(i, v.r, v.g, v.b);
    }
    col.needsUpdate = true;
  });
}
/* per-person looks: hue/brightness variants of the model texture, skin pixels preserved */
var LOOKS = [];
var PALETTE = [0.58, 0.03, 0.32, 0.11, 0.75, 0.45]; /* blue, red, purple, orange, green, teal */
var LOOK_CACHE = {};
function rgb2hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), h = 0, s = 0, l = (mx + mn) / 2;
  var d = mx - mn;
  if (d) {
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (mx === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h, s, l];
}
function hsl2rgb(h, s, l) {
  if (s === 0) return [l * 255, l * 255, l * 255];
  var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  var f = function (t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
function lookTexture(baseMap, look) {
  var key = baseMap.uuid + '|' + look;
  if (LOOK_CACHE[key]) return LOOK_CACHE[key];
  var img = baseMap.image;
  if (!img || !img.width) return baseMap;
  var cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  var cx = cv.getContext('2d');
  cx.drawImage(img, 0, 0);
  var data = cx.getImageData(0, 0, cv.width, cv.height), px = data.data;
  var hue = (look % 6) * 0.06, sat = [0.95, 1.08, 0.85, 1.0, 1.02, 0.9][look % 6], bri = [1.0, 0.9, 1.05, 0.95, 1.0, 0.97][look % 6];
  for (var i = 0; i < px.length; i += 4) {
    var r = px[i], g = px[i + 1], b = px[i + 2];
    var hsl = rgb2hsl(r, g, b);
    /* skip skin: warm, light, low-contrast pixels stay as they are */
    var skin = hsl[0] > 0.02 && hsl[0] < 0.11 && hsl[2] > 0.28 && hsl[1] > 0.12 && hsl[1] < 0.62;
    if (skin) continue;
    var hh = (hsl[0] + hue) % 1, ss = Math.min(0.55, hsl[1] * sat);
    /* grey / washed pixels (like the player's grey tee) get a real colour instead */
    if (ss < 0.16) { hh = (PALETTE[look % PALETTE.length] + (hsl[0] - 0.5) * 0.02 + 1) % 1; ss = 0.28 + 0.16 * hsl[2]; }
    var out = hsl2rgb(hh, ss, Math.min(0.7, hsl[2] * bri));
    px[i] = out[0]; px[i + 1] = out[1]; px[i + 2] = out[2];
  }
  cx.putImageData(data, 0, 0);
  var tex = new THREE.CanvasTexture(cv);
  tex.flipY = baseMap.flipY; tex.encoding = baseMap.encoding;
  LOOK_CACHE[key] = tex;
  return tex;
}

/* ---- stand pose -----------------------------------------------------------
   The models carry walk + run only: standing meant freezing the walk clip, and
   any frozen frame is a stride. So build a real standing clip per model: sample
   the walk at its two passing poses (the frames where the two feet are closest
   together, half a cycle apart) and average them. The result is symmetric, feet
   together under the body, both feet on the floor. */
function trackSample(tr, t) {
  var times = tr.times, vals = tr.values, n = times.length;
  var stride = vals.length / n, i = 0;
  while (i < n - 2 && times[i + 1] < t) i++;
  var j = Math.min(i + 1, n - 1);
  var t0 = times[i], t1 = times[j];
  var f = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 0;
  var out;
  if (tr instanceof THREE.QuaternionKeyframeTrack) {
    out = new Array(4);
    THREE.Quaternion.slerpFlat(out, 0, vals, i * 4, vals, j * 4, f);
  } else {
    out = new Array(stride);
    for (var k = 0; k < stride; k++) out[k] = vals[i * stride + k] + (vals[j * stride + k] - vals[i * stride + k]) * f;
  }
  return out;
}
function findPassT(root, clip) {
  var L = null, R = null;
  root.traverse(function (o) {
    var nm = o.name || '';
    if (!L && /^LeftToe/i.test(nm)) L = o;
    if (!R && /^RightToe/i.test(nm)) R = o;
  });
  if (!L || !R) return 0;
  var m = new THREE.AnimationMixer(root), a = m.clipAction(clip);
  a.play(); a.weight = 1;
  var dur = clip.duration || 1, best = 0, bestD = 1e9;
  var p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
  for (var i = 0; i < 40; i++) {
    var t = dur * i / 40;
    m.setTime(t);
    root.updateMatrixWorld(true);
    L.getWorldPosition(p1); R.getWorldPosition(p2);
    var d = Math.hypot(p1.x - p2.x, p1.z - p2.z);
    if (d < bestD) { bestD = d; best = t; }
  }
  a.stop();
  return best;
}
function buildStandClip(root, clip) {
  if (!clip || !clip.tracks || !clip.tracks.length) return null;
  var dur = clip.duration || 1;
  var t1 = findPassT(root, clip), t2 = (t1 + dur * 0.5) % dur;
  var tracks = [];
  for (var i = 0; i < clip.tracks.length; i++) {
    var tr = clip.tracks[i];
    var a = trackSample(tr, t1), b = trackSample(tr, t2), mix;
    if (tr instanceof THREE.QuaternionKeyframeTrack) {
      mix = new Array(4);
      THREE.Quaternion.slerpFlat(mix, 0, a, 0, b, 0, 0.5);
    } else {
      mix = [];
      for (var k = 0; k < a.length; k++) mix[k] = (a[k] + b[k]) * 0.5;
    }
    var Ctor = tr.constructor;
    tracks.push(new Ctor(tr.name, [0, 1], mix.concat(mix)));
  }
  return new THREE.AnimationClip('stand', 1, tracks);
}

function makeChar(idx, height, tint, look) {
  var tpl = CHAR[idx % CHAR.length];
  if (!tpl) return null;
  var root = cloneSkinned(tpl.root);
  var s = (height || 1.75) / 1.70;
  root.scale.setScalar(s);
  root.position.y = 0;
  /* some models (Mixamo exports) carry a skeleton that sits far below the origin and is
     scaled differently from the mesh: measure the bones and fit the model to the ground */
  (function () {
    var v = new THREE.Vector3(), mn = Infinity, mx = -Infinity;
    root.updateMatrixWorld(true);
    root.traverse(function (o) { if (o.isBone) { v.setFromMatrixPosition(o.matrixWorld); if (v.y < mn) mn = v.y; if (v.y > mx) mx = v.y; } });
    if (!isFinite(mn) || !isFinite(mx)) return;
    if (window.__MTDBG) console.log('charfit', idx, 'mn', mn.toFixed(2), 'mx', mx.toFixed(2));
    if (mn > -0.5) return;
    var span = mx - mn;
    if (span < 0.3) return;
    s *= (height || 1.75) / (span * 1.06);
    root.scale.setScalar(s);
    root.updateMatrixWorld(true);
    mn = Infinity;
    root.traverse(function (o) { if (o.isBone) { v.setFromMatrixPosition(o.matrixWorld); if (v.y < mn) mn = v.y; } });
    if (isFinite(mn)) root.position.y = -mn;
  })();
  root.traverse(function (o) {
    if (o.isMesh || o.isSkinnedMesh) {
      o.frustumCulled = false;
      if (o.material) {
        o.material = o.material.clone();
        if (look !== undefined && look !== null && o.material.map) {
          var lt = lookTexture(o.material.map, look);
          if (lt !== o.material.map) { o.material.map = lt; o.material.needsUpdate = true; }
        }
        /* keep people readable in the dark station: self-lit by a slice of their own
           texture (keeps colour and detail instead of a black silhouette) + more env */
        /* people: matte, no metal, and a small constant lift from their own texture so
           faces never crush to black in the dim station. Tuned against a pixel histogram. */
        o.material.envMapIntensity = 0.25;
        o.material.roughness = 0.88;
        o.material.metalness = 0.0;
        if (o.material.map) {
          o.material.map.encoding = THREE.sRGBEncoding;
          o.material.emissive = new THREE.Color(0xffffff);
          o.material.emissiveMap = o.material.map;
          o.material.emissiveIntensity = 0.16;
        } else {
          o.material.emissive = new THREE.Color(0x121110);
          o.material.emissiveIntensity = 1;
        }
        /* lift the whole texture a third: the station is dim, the models are dark,
           and this raises skin and clothes evenly without the flat look of emissive */
        o.material.color.multiplyScalar(1.35);
        if (tint) o.material.color.multiply(tint);
      }
    }
  });
  if (look !== undefined && look !== null) recolorVertexColors(root, look);
  if (window.__MTDBG) {
    window.__CH = window.__CH || [];
    root.traverse(function (o) { if ((o.isMesh || o.isSkinnedMesh) && o.material && window.__CH.indexOf(o.material) < 0) window.__CH.push(o.material); });
  }
  var mixer = new THREE.AnimationMixer(root);
  var walkA = null, runA = null, idleA = null;
  if (tpl.clips.walk) { walkA = mixer.clipAction(tpl.clips.walk); walkA.play(); walkA.time = Math.random() * 0.8; walkA.weight = 1; }
  if (tpl.clips.run) { runA = mixer.clipAction(tpl.clips.run); runA.play(); runA.weight = 0; }
  if (tpl.clips.idle) { idleA = mixer.clipAction(tpl.clips.idle); idleA.play(); idleA.weight = 0; }
  /* find the passing pose: the frame where the hips are highest, i.e. both feet
     under the body. Standing characters freeze there instead of mid-stride. */
  var passT = 0;
  try {
    var wcl = tpl.clips.walk;
    if (wcl && wcl.tracks) {
      for (var ti = 0; ti < wcl.tracks.length; ti++) {
        var tr = wcl.tracks[ti];
        if (!/Hips\.position$/.test(tr.name) || !tr.values || tr.values.length < 6) continue;
        var bestI = 0, bestV = -1e9;
        for (var k = 1; k < tr.values.length; k += 3) {
          if (tr.values[k] > bestV) { bestV = tr.values[k]; bestI = (k - 1) / 3; }
        }
        passT = wcl.times[bestI] || 0;
      }
    }
  } catch (e) { passT = 0; }
  /* ---- standing pose ----
     the models ship with walk + run only, so a standing person is a frozen walk
     frame. Freezing anywhere in the cycle leaves a stride; instead build a real
     stand clip: blend the two passing poses (feet closest together, half a cycle
     apart) into one static pose with the feet together under the body. */
  var standA = null;
  try {
    var scl = buildStandClip(root, tpl.clips.walk);
    if (scl) { standA = mixer.clipAction(scl); standA.play(); standA.weight = 0; }
  } catch (e) { standA = null; }
  return { root: root, mixer: mixer, walk: walkA, run: runA, idle: idleA, stand: standA, height: height || 1.75, runB: 0,
           walkDur: tpl.clips.walk ? tpl.clips.walk.duration : 1, passT: passT };
}
function setCharSpeed(c, speed) {
  var still = speed < 0.18;
  var runB = clamp((speed - 2.6) / 1.6, 0, 1);
  c.runB = runB;
  if (still) {
    /* standing: the built stand pose, else an idle clip, else hold the passing frame */
    if (!c.stillNow) {
      c.stillNow = true;
      if (c.stand) { c.stand.paused = false; c.stand.reset(); c.stand.weight = 1; c.stand.play(); c.stand.fadeIn(0.22); if (c.walk) { c.walk.weight = 1; c.walk.fadeOut(0.22); } }
      else if (c.idle) { c.idle.paused = false; c.idle.weight = 1; if (c.walk) { c.walk.paused = true; c.walk.weight = 0; } }
      else if (c.walk) { c.walk.paused = true; c.walk.weight = 1; c.walk.time = c.passT || 0; }
      if (c.run) { c.run.paused = true; c.run.weight = 0; }
    }
    return;
  }
  if (c.stillNow !== false) {
    c.stillNow = false;
    if (c.stand) c.stand.fadeOut(0.18);
    if (c.walk) c.walk.stopFading();
    if (c.run) c.run.stopFading();
  }
  if (c.idle) c.idle.weight = 0;
  if (c.walk) {
    c.walk.paused = false;
    c.walk.weight = 1 - runB;
    c.walk.timeScale = clamp(speed / 1.55, 0.55, 1.45);
  }
  if (c.run) {
    c.run.paused = false;
    c.run.weight = runB;
    c.run.timeScale = clamp(speed / 4.1, 0.7, 1.35);
  }
}
var SHADOW_TEX = tex(64, 64, function (g, w, h) {
  var grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
}, 1, 1);
function blobShadow(size) {
  var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: SHADOW_TEX, transparent: true, depthWrite: false, opacity: 0.85 }));
  m.scale.set(size, size * 0.62, 1); m.position.y = 0.02;
  return m;
}

/* ================= player ================= */
var player = {
  pos: new THREE.Vector3(0, 0, 28.5), yaw: 0, speed: 0, char: null,
  group: new THREE.Group(), run: false, busy: false
};
scene.add(player.group);
player.group.add(blobShadow(1.5));

function faceDir(obj, dx, dz) { obj.rotation.y = Math.atan2(dx, dz) + MODEL_FLIP; }

function attachPlayerModel(idx, tint) {
  var c = makeChar(idx, 1.78, tint);
  if (!c) return;
  if (player.char) player.group.remove(player.char.root);
  player.char = c;
  player.group.add(c.root);
  c.root.rotation.y = MODEL_FLIP;
}

/* ================= input ================= */
var IN = { jx: 0, jy: 0, run: false, drag: false, lastX: 0, lastY: 0, actDown: false };
var stickEl = $('#stick'), knobEl = $('#knob');
var stickTouch = null;

function stickSet(cx, cy, tx, ty) {
  var dx = tx - cx, dy = ty - cy;
  var max = 44, len = Math.hypot(dx, dy);
  if (len > max) { dx = dx / len * max; dy = dy / len * max; len = max; }
  knobEl.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  IN.jx = dx / max; IN.jy = -dy / max;
}
function stickReset() {
  knobEl.style.transform = 'translate(0,0)';
  IN.jx = 0; IN.jy = 0; stickTouch = null;
}
function bindStick() {
  var rect = function () { return stickEl.getBoundingClientRect(); };
  stickEl.addEventListener('pointerdown', function (e) {
    e.preventDefault(); stickTouch = e.pointerId;
    var r = rect(); stickSet(r.left + r.width / 2, r.top + r.height / 2, e.clientX, e.clientY);
  });
  window.addEventListener('pointermove', function (e) {
    if (stickTouch !== e.pointerId) return;
    var r = rect(); stickSet(r.left + r.width / 2, r.top + r.height / 2, e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', function (e) { if (stickTouch === e.pointerId || stickTouch === null) stickReset(); });
  window.addEventListener('pointercancel', function (e) { if (stickTouch === e.pointerId || stickTouch === null) stickReset(); });
  /* extra safety for mobile browsers that drop the pointerup */
  window.addEventListener('touchend', function () { stickReset(); }, { passive: true });
  window.addEventListener('touchcancel', function () { stickReset(); }, { passive: true });
  window.addEventListener('mouseup', function () { stickReset(); });
  window.addEventListener('blur', function () { stickReset(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stickReset(); });
}
function bindButtons() {
  var run = $('#btnRun');
  run.addEventListener('pointerdown', function (e) { e.preventDefault(); IN.run = true; run.classList.add('on'); });
  var off = function () { IN.run = false; run.classList.remove('on'); };
  run.addEventListener('pointerup', off); run.addEventListener('pointerleave', off); run.addEventListener('pointercancel', off);

  var act = $('#btnAct');
  act.addEventListener('pointerdown', function (e) { e.preventDefault(); IN.actDown = true; });
  act.addEventListener('pointerup', function () { IN.actDown = false; });
  act.addEventListener('pointerleave', function () { IN.actDown = false; });

  /* camera drag on the canvas */
  canvas.addEventListener('pointerdown', function (e) {
    IN.drag = true; IN.lastX = e.clientX; IN.lastY = e.clientY;
  });
  window.addEventListener('pointermove', function (e) {
    if (!IN.drag) return;
    var dx = e.clientX - IN.lastX, dy = e.clientY - IN.lastY;
    IN.lastX = e.clientX; IN.lastY = e.clientY;
    CAM.yaw -= dx * 0.006;
    CAM.height = clamp(CAM.height + dy * 0.012, 0.9, 4.2);
  });
  window.addEventListener('pointerup', function () { IN.drag = false; });
  window.addEventListener('pointercancel', function () { IN.drag = false; });
}

/* ================= collision ================= */
function collide(pos, radius) {
  for (var i = 0; i < SOLIDS.length; i++) {
    var b = SOLIDS[i];
    var cx = clamp(pos.x, b.x0, b.x1), cz = clamp(pos.z, b.z0, b.z1);
    var dx = pos.x - cx, dz = pos.z - cz;
    var d2 = dx * dx + dz * dz;
    if (d2 > radius * radius) continue;
    if (d2 > 1e-6) {
      var d = Math.sqrt(d2);
      pos.x += dx / d * (radius - d);
      pos.z += dz / d * (radius - d);
    } else {
      var pxl = pos.x - b.x0, pxr = b.x1 - pos.x, pzl = pos.z - b.z0, pzr = b.z1 - pos.z;
      var m = Math.min(pxl, pxr, pzl, pzr);
      if (m === pxl) pos.x = b.x0 - radius;
      else if (m === pxr) pos.x = b.x1 + radius;
      else if (m === pzl) pos.z = b.z0 - radius;
      else pos.z = b.z1 + radius;
    }
  }
  pos.x = clamp(pos.x, -S.xWall + 0.45, S.xWall - 0.45);
  pos.z = clamp(pos.z, S.zFar + 0.8, S.zBack - 1.0);
}

/* ================= player update ================= */
var _dir = new THREE.Vector3();
function updatePlayer(dt) {
  /* safety: no finger on the stick means no input at all */
  if (stickTouch === null) { IN.jx = 0; IN.jy = 0; }
  var mag = Math.min(1, Math.hypot(IN.jx, IN.jy));
  var running = IN.run && mag > 0.15;
  var tired = G.energy < 25 ? 0.65 : G.energy < 55 ? 0.85 : 1;
  var maxSpeed = (running ? 4.7 : 2.35) * tired;
  var target = mag * maxSpeed;
  player.speed = mag < 0.06 ? 0 : lerp(player.speed, target, 1 - Math.pow(0.0006, dt));
  if (mag > 0.06) {
    var fx = -Math.sin(CAM.yaw), fz = -Math.cos(CAM.yaw);
    var rx = Math.cos(CAM.yaw), rz = -Math.sin(CAM.yaw);
    _dir.set(fx * IN.jy + rx * IN.jx, 0, fz * IN.jy + rz * IN.jx).normalize();
    player.pos.x += _dir.x * player.speed * dt;
    player.pos.z += _dir.z * player.speed * dt;
    var targetYaw = Math.atan2(_dir.x, _dir.z);
    var dy = ((targetYaw - player.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    player.yaw += dy * Math.min(1, dt * 12);
  }
  collide(player.pos, 0.34);
  player.group.position.copy(player.pos);
  player.group.rotation.y = player.yaw;
  if (player.char) {
    player.char.root.rotation.y = MODEL_FLIP;
    setCharSpeed(player.char, player.speed);
    player.char.mixer.update(dt);
  }
}

/* ================= camera ================= */
var _camTarget = new THREE.Vector3();
function updateCamera(dt, snap) {
  if (CAM.free) return;
  _camTarget.set(player.pos.x, player.pos.y + 1.22, player.pos.z);
  var cx = _camTarget.x + Math.sin(CAM.yaw) * CAM.dist;
  var cz = _camTarget.z + Math.cos(CAM.yaw) * CAM.dist;
  var cy = _camTarget.y + CAM.height;
  cx = clamp(cx, -S.xWall + 0.7, S.xWall - 0.7);
  cz = clamp(cz, S.zFar + 1.0, S.zBack - 0.8);
  cy = clamp(cy, 0.7, S.ceil - 0.5);
  if (snap) camera.position.set(cx, cy, cz);
  else camera.position.lerp(new THREE.Vector3(cx, cy, cz), 1 - Math.pow(0.0009, dt));
  camera.lookAt(_camTarget);
}

/* ================= trains ================= */
var TRAINS = [];
/* ================= Cairo-metro rolling stock ================= */
TX.trainSide = tex(2048, 384, function (g, w, h) {
  var grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f7f9fb'); grad.addColorStop(0.5, '#e8ecef'); grad.addColorStop(0.85, '#ccd2d8');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  /* blue band that carries the windows */
  g.fillStyle = '#123f6d'; g.fillRect(0, 92, w, 198);
  /* red stripe under the windows */
  g.fillStyle = '#ad2f27'; g.fillRect(0, 292, w, 24);
  /* skirt */
  g.fillStyle = '#262c32'; g.fillRect(0, 330, w, 54);
  /* windows */
  var n = 8, pad = 44, cell = (w - pad * 2) / n;
  for (var i = 0; i < n; i++) {
    var x = pad + i * cell + 13, ww = cell - 26;
    var grd = g.createLinearGradient(x, 108, x, 272);
    grd.addColorStop(0, '#2f5875'); grd.addColorStop(0.5, '#16293a'); grd.addColorStop(1, '#0d1720');
    g.fillStyle = grd; g.fillRect(x, 108, ww, 164);
    g.fillStyle = 'rgba(255,226,175,.40)'; g.fillRect(x + 6, 120, ww - 12, 12);
    g.fillStyle = 'rgba(255,226,175,.14)'; g.fillRect(x + 6, 196, ww - 12, 30);
    g.fillStyle = 'rgba(10,16,22,.6)';
    for (var k = 0; k < 3; k++) {
      var px2 = x + 14 + k * (ww - 26) / 2.1;
      g.beginPath(); g.arc(px2, 214, 10, 0, 6.283); g.fill();
      g.fillRect(px2 - 12, 224, 24, 34);
    }
    g.strokeStyle = '#0a131c'; g.lineWidth = 5; g.strokeRect(x, 108, ww, 164);
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2; g.strokeRect(x + 4, 112, ww - 8, 156);
  }
  /* panel seams */
  g.strokeStyle = 'rgba(96,106,116,.30)'; g.lineWidth = 2;
  for (var s2 = 0; s2 < 12; s2++) { g.beginPath(); g.moveTo(s2 * w / 12, 0); g.lineTo(s2 * w / 12, h); g.stroke(); }
  /* brake dust and grime near the bottom */
  for (var d2 = 0; d2 < 110; d2++) {
    g.globalAlpha = rnd(0.03, 0.12); g.fillStyle = Math.random() < 0.6 ? '#3a3a36' : '#8a8073';
    g.beginPath(); g.ellipse(Math.random() * w, rnd(250, 336), rnd(10, 60), rnd(4, 16), 0, 0, 6.283); g.fill();
  }
  g.globalAlpha = 1;
}, 1, 1);
TX.trainDoor = tex(256, 512, function (g, w, h) {
  var grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f6f8fa'); grad.addColorStop(0.6, '#e6ebef'); grad.addColorStop(1, '#ccd2d8');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  /* window */
  g.fillStyle = '#132534'; g.fillRect(w * 0.13, h * 0.09, w * 0.74, h * 0.55);
  var gg = g.createLinearGradient(0, h * 0.09, 0, h * 0.64);
  gg.addColorStop(0, 'rgba(110,165,200,.5)'); gg.addColorStop(0.5, 'rgba(20,40,60,.22)'); gg.addColorStop(1, 'rgba(10,20,30,.1)');
  g.fillStyle = gg; g.fillRect(w * 0.13, h * 0.09, w * 0.74, h * 0.55);
  g.fillStyle = 'rgba(255,226,175,.34)'; g.fillRect(w * 0.15, h * 0.13, w * 0.70, h * 0.05);
  g.strokeStyle = '#0a131c'; g.lineWidth = 7; g.strokeRect(w * 0.13, h * 0.09, w * 0.74, h * 0.55);
  /* bands to line up with the body */
  g.fillStyle = '#ad2f27'; g.fillRect(0, h * 0.655, w, h * 0.05);
  g.fillStyle = '#123f6d'; g.fillRect(0, h * 0.705, w, h * 0.16);
  /* rubber seals */
  g.fillStyle = '#1d2329'; g.fillRect(0, 0, w, 7); g.fillRect(0, h - 7, w, 7);
  g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h);
  noise(g, w, h, 600, 0.06, false);
}, 1, 1);
TX.trainFront = tex(512, 512, function (g, w, h) {
  var grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#f8fafb'); grad.addColorStop(0.6, '#e9edf1'); grad.addColorStop(1, '#cfd5da');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  /* windscreen */
  g.fillStyle = '#11161b'; g.fillRect(52, 74, 408, 232);
  var gl = g.createLinearGradient(52, 74, 460, 306);
  gl.addColorStop(0, '#33566f'); gl.addColorStop(0.45, '#16293a'); gl.addColorStop(1, '#0c151d');
  g.fillStyle = gl; g.fillRect(60, 82, 392, 216);
  g.fillStyle = 'rgba(255,255,255,.10)';
  g.beginPath(); g.moveTo(70, 300); g.lineTo(200, 82); g.lineTo(280, 82); g.lineTo(150, 300); g.closePath(); g.fill();
  /* blue band + red stripe at the bottom, matching the sides */
  g.fillStyle = '#123f6d'; g.fillRect(0, 398, w, 62);
  g.fillStyle = '#ad2f27'; g.fillRect(0, 366, w, 26);
  g.fillStyle = '#262c32'; g.fillRect(0, 460, w, 52);
  /* headlight recesses */
  [-1, 1].forEach(function (sx) {
    g.fillStyle = '#1a1f25'; g.beginPath(); g.arc(256 + sx * 150, 330, 34, 0, 6.283); g.fill();
    g.fillStyle = '#f6efdc'; g.beginPath(); g.arc(256 + sx * 150, 330, 26, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(256 + sx * 150, 330, 14, 0, 6.283); g.fill();
  });
  noise(g, w, h, 400, 0.04, false);
}, 1, 1);
M.trainWhite = new THREE.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.38, metalness: 0.2 });
M.trainFront = new THREE.MeshStandardMaterial({ map: TX.trainFront, roughness: 0.34, metalness: 0.22 });
M.trainSide = new THREE.MeshStandardMaterial({ map: TX.trainSide, roughness: 0.34, metalness: 0.22, color: 0xf0f3f5 });
M.trainDoor = new THREE.MeshStandardMaterial({ map: TX.trainDoor, roughness: 0.36, metalness: 0.2 });
M.trainRoof = new THREE.MeshStandardMaterial({ color: 0xb4bbc2, roughness: 0.6, metalness: 0.35 });
M.trainUnder = new THREE.MeshStandardMaterial({ color: 0x1d2228, roughness: 0.85, metalness: 0.25 });
M.trainWheel = new THREE.MeshStandardMaterial({ color: 0x40464c, roughness: 0.45, metalness: 0.8 });
M.trainGlow = new THREE.MeshBasicMaterial({ color: 0xffe4b4 });
M.trainWinGlass = new THREE.MeshStandardMaterial({ color: 0x1a3243, roughness: 0.08, metalness: 0.55, transparent: true, opacity: 0.82 });
M.trainHead = new THREE.MeshBasicMaterial({ color: 0xfff6df });

function buildTrain(side) {
  var g = new THREE.Group();
  var cars = [];
  var f = side < 0 ? -1 : 1;
  var wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.14, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  var wheelSpots = [];
  for (var ci = 0; ci < 2; ci++) {
    var car = new THREE.Group();
    car.position.z = (ci === 0 ? -6.9 : 6.9);
    /* body */
    var body = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.9, 13.4), M.trainSide);
    body.position.y = 1.6; car.add(body);
    /* roof: flat centre panel + two chamfers */
    var roofC = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.1, 13.4), M.trainRoof);
    roofC.position.y = 3.10; car.add(roofC);
    [-1, 1].forEach(function (sx) {
      var ch = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 13.4), M.trainRoof);
      ch.position.set(sx * 1.16, 3.03, 0); ch.rotation.z = sx * 0.44; car.add(ch);
    });
    /* underframe skirt */
    var skirt = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.42, 13.2), M.trainUnder);
    skirt.position.y = 0.06; car.add(skirt);
    /* doors + lit doorway behind them */
    [-3.35, 3.35].forEach(function (dz) {
      [1, -1].forEach(function (sx) {
        var d = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.1, 1.32), M.trainDoor);
        d.position.set(sx * 1.462, 1.28, dz);
        car.add(d);
        [-1, 1].forEach(function (dz2) {
          var fr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.08), M.trainUnder);
          fr.position.set(sx * 1.45, 1.28, dz + dz2 * 0.7); car.add(fr);
        });
        car.userData.doors = car.userData.doors || [];
        car.userData.doors.push({ mesh: d, z: dz, sx: sx });
        var hole = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 2.04), M.trainGlow);
        hole.position.set(sx * 1.44, 1.28, dz);
        hole.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
        car.add(hole);
      });
    });
    /* interior that shows through the doorways */
    var floor = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.08, 12.8), new THREE.MeshStandardMaterial({ color: 0x6b7176, roughness: 0.9 }));
    floor.position.y = 0.62; car.add(floor);
    var lamp = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 12.2), M.trainGlow);
    lamp.position.y = 2.9; car.add(lamp);
    [-1, 1].forEach(function (sx) {
      var bench = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 11.8), new THREE.MeshStandardMaterial({ color: 0x2c5a73, roughness: 0.85 }));
      bench.position.set(sx * 0.98, 0.88, 0); car.add(bench);
    });
    /* bogies + wheels */
    [-4.4, 4.4].forEach(function (bz) {
      var frame = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.4, 2.5), M.trainUnder);
      frame.position.set(0, -0.28, bz); car.add(frame);
      [-0.9, 0.9].forEach(function (az) {
        [-0.78, 0.78].forEach(function (wx) { wheelSpots.push([wx, -0.64, car.position.z + bz + az]); });
      });
    });
    g.add(car); cars.push(car);
  }
  /* all wheels in one instanced draw call */
  var wInst = new THREE.InstancedMesh(wheelGeo, M.trainWheel, wheelSpots.length);
  var wm = new THREE.Matrix4();
  for (var wi = 0; wi < wheelSpots.length; wi++) {
    wm.makeTranslation(wheelSpots[wi][0], wheelSpots[wi][1], wheelSpots[wi][2]);
    wInst.setMatrixAt(wi, wm);
  }
  wInst.instanceMatrix.needsUpdate = true; g.add(wInst);
  /* pantograph on the rear car roof */
  var pz0 = -6.9;
  var pBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 1.6), M.trainUnder);
  pBase.position.set(0, 3.18, pz0); g.add(pBase);
  [-1, 1].forEach(function (sx) {
    var arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.7), M.trainRoof);
    arm.position.set(sx * 0.5, 3.6, pz0 + 0.1); arm.rotation.x = sx * 0.55; g.add(arm);
  });
  var shoe = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.18), M.trainRoof);
  shoe.position.set(0, 3.98, pz0 - 0.35); g.add(shoe);
  /* cab end */
  var cab = new THREE.Group();
  cab.position.z = side < 0 ? -13.9 : 13.9;
  var front = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.9, 0.9), M.trainWhite);
  front.position.y = 1.6; cab.add(front);
  /* front face: windscreen, bands, headlight recesses */
  var face = new THREE.Mesh(new THREE.PlaneGeometry(2.86, 2.86), M.trainFront);
  face.position.set(0, 1.6, f * 0.456); face.rotation.y = f < 0 ? Math.PI : 0; cab.add(face);
  /* real glass over the screen area */
  var ws = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.16), M.trainWinGlass);
  ws.position.set(0, 2.12, f * 0.462); ws.rotation.y = f < 0 ? Math.PI : 0; cab.add(ws);
  /* destination box */
  var destBox = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.36, 0.1), new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.7 }));
  destBox.position.set(0, 2.8, f * 0.5); cab.add(destBox);
  var dest = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.3), new THREE.MeshBasicMaterial({ map: textBoard(512, 110, '#0b0f14', '#ffcf5a', ['حلوان']) }));
  dest.position.set(0, 2.8, f * 0.556); dest.rotation.y = f < 0 ? Math.PI : 0; cab.add(dest);
  /* headlights sit in the texture recesses; add a warm glow so they read at night */
  [-1, 1].forEach(function (sx) {
    var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.pool, color: 0xfff0c8, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(0.62, 0.62, 1); glow.position.set(sx * 0.98, 1.10, f * 0.52); cab.add(glow);
  });
  /* wipers */
  [-0.5, 0.5].forEach(function (sx) {
    var wp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.66, 0.03), M.trainUnder);
    wp.position.set(sx, 1.85, f * 0.475); wp.rotation.z = sx * 0.4; cab.add(wp);
  });
  /* coupler + skirt */
  var coup = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.5), M.trainUnder);
  coup.position.set(0, -0.36, f * 0.5); cab.add(coup);
  var fskirt = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.3, 0.24), M.trainUnder);
  fskirt.position.set(0, -0.1, f * 0.5); cab.add(fskirt);
  g.add(cab);
  /* plain end cap at the other end */
  var cap = new THREE.Mesh(new THREE.BoxGeometry(2.86, 2.86, 0.3), M.trainWhite);
  cap.position.set(0, 1.6, -f * 13.65); g.add(cap);
  g.position.set(side * 1.85, 0, side < 0 ? -70 : 70);
  g.visible = false;
  scene.add(g);
  var t = {
    group: g, side: side, state: 'away', timer: rnd(6, 12), z: side < 0 ? -70 : 70,
    cars: cars, open: 0
  };
  TRAINS.push(t);
  return t;
}

function trainDoorOpen(t, k) {
  t.open = k;
  for (var i = 0; i < t.cars.length; i++) {
    var car = t.cars[i], doors = car.userData.doors || [];
    for (var j = 0; j < doors.length; j++) {
      var d = doors[j];
      var off = k * 0.62 * (d.z > 0 ? 1 : -1);
      d.mesh.position.z = d.z + off;
    }
  }
}
function updateTrains(dt) {
  for (var i = 0; i < TRAINS.length; i++) {
    var t = TRAINS[i];
    if (t.state === 'away') {
      t.timer -= dt;
      if (t.timer <= 0 && !window.PAUSED) {
        t.state = 'arriving'; t.group.visible = true;
        t.z = t.side < 0 ? -70 : 70;
        Snd.train();
      }
    } else if (t.state === 'arriving') {
      var dir = t.side < 0 ? 1 : -1;
      t.z += dir * 11 * dt;
      if ((t.side < 0 && t.z >= 0) || (t.side > 0 && t.z <= 0)) {
        t.z = 0; t.state = 'dwell'; t.timer = 13.5;
        onTrainArrive(t);
      }
      t.group.position.z = t.z;
    } else if (t.state === 'dwell') {
      var k = clamp((13.5 - t.timer) / 1.2, 0, 1);
      var k2 = clamp((t.timer - 2.0) / 1.2, 0, 1);
      trainDoorOpen(t, Math.min(k, k2));
      t.timer -= dt;
      if (t.timer <= 0) { t.state = 'departing'; onTrainDepart(t); }
    } else if (t.state === 'departing') {
      var dir2 = t.side < 0 ? 1 : -1;
      t.z += dir2 * 13 * dt;
      t.group.position.z = t.z;
      if (Math.abs(t.z) > 72) {
        t.state = 'away'; t.group.visible = false; t.timer = rnd(14, 26);
      }
    }
  }
}

/* ================= state ================= */
var G = {
  money: 0, day: 1, hour: 6.0, dayStartMoney: 0, tasksDone: 0, dayTasks: 0,
  broom: 0, kit: 0, clothes: 0, earned: 0, running: false, started: false,
  station: 0, unlocked: [1, 0, 0, 0], owned: {}, energy: 100
};
var SAVE_KEY = 'metro_worker_v1';

/* ================= passengers ================= */
var NPCS = [];
var NPC_MAX = 5;
var DOOR_Z = [-10.25, -3.55, 3.55, 10.25];

var LAST_LOOKS = [];
function pickLook(model, x, z) {
  var taken = {};
  LAST_LOOKS.forEach(function (l) { taken[l] = 1; });
  for (var i = 0; i < NPCS.length; i++) {
    var n = NPCS[i];
    if (n.look === undefined) continue;
    if (Math.abs(n.pos.x - x) < 3.2 && Math.abs(n.pos.z - z) < 3.2) taken[n.look] = 1;
  }
  var free = [];
  for (var k = 0; k < 6; k++) if (!taken[k]) free.push(k);
  var look = free.length ? free[ri(0, free.length - 1)] : ri(0, 5);
  LAST_LOOKS.push(look);
  if (LAST_LOOKS.length > 3) LAST_LOOKS.shift();
  return look;
}
function spawnNPC(o) {
  var model = o.model === undefined ? ri(0, CHAR.length - 1) : o.model;
  var look = pickLook(model, o.x, o.z);
  var c = makeChar(model, o.kid ? 1.18 : (FEMALE[model] ? rnd(1.52, 1.72) : rnd(1.55, 1.9)), null, look);
  if (c) {
    /* different builds: some slimmer, some broader */
    var w = [1.0, 0.9, 1.08, 0.95, 1.04, 0.92][look];
    c.root.scale.x *= w; c.root.scale.z *= w;
  }
  if (!c) return null;
  var g = new THREE.Group();
  g.add(c.root); g.add(blobShadow(1.25));
  g.position.set(o.x, 0, o.z);
  scene.add(g);
  var n = {
    char: c, group: g, pos: new THREE.Vector3(o.x, 0, o.z), yaw: rnd(0, 6.28), speed: 0,
    path: o.path || [], state: o.path && o.path.length ? 'walk' : 'stand', timer: 0,
    kind: o.kind || 'pax', side: o.side || 0, standAt: o.standAt !== false, walkSpeed: o.speed || 1.25,
    task: null, look: look, model: model
  };
  NPCS.push(n);
  /* perf: keep the crowd small — drop standing people first, then walkers */
  var over = NPCS.length - NPC_MAX;
  for (var pass = 0; pass < 2 && over > 0; pass++) {
    for (var i = 0; i < NPCS.length && over > 0; i++) {
      var cand = NPCS[i];
      if (cand.kind === 'help' || cand.kind === 'emp') continue;
      if (pass === 0 && cand.state !== 'stand') continue;
      scene.remove(cand.group); NPCS.splice(i, 1); over--; i--;
    }
  }
  return n;
}

function stairPath(x, z) {
  return [{ x: x, z: 13.2 }, { x: x * 0.45, z: 16.2 }, { x: 1.0, z: 22.5 }, { x: 4.6, z: 32.2 }];
}

function spawnAlighting(t) {
  var n = Math.max(2, Math.round(ri(4, 6) * STATIONS[G.station].crowd));
  for (var i = 0; i < n; i++) {
    var dz = pick(DOOR_Z) + rnd(-0.7, 0.7);
    var px = t.side < 0 ? -4.5 : 4.5;
    var lane = t.side < 0 ? -5.6 : 5.6;
    spawnNPC({
      x: px, z: dz, kid: Math.random() < 0.15, side: t.side,
      path: [{ x: lane, z: dz + rnd(-0.5, 0.5) }, { x: lane, z: 13.4 }, { x: lane * 0.28, z: 16.4 },
             { x: 1.0, z: 22.6 }, { x: 4.4, z: 31.8 }]
    });
  }
  /* a couple of people who walk in to wait for the next train */
  for (var j = 0; j < 2; j++) {
    var side = Math.random() < 0.5 ? -1 : 1;
    var wx = side < 0 ? -5.4 : 5.4;
    var wz = pick(DOOR_Z) + rnd(-1.4, 1.4);
    spawnNPC({
      x: 0.6, z: 19.5, side: side, speed: 1.15,
      path: [{ x: side * 1.6, z: 16.4 }, { x: wx, z: 13.6 }, { x: wx, z: wz }]
    });
  }
}
function onTrainArrive(t) {
  spawnAlighting(t);
  for (var i = 0; i < NPCS.length; i++) {
    var n = NPCS[i];
    if (n.kind === 'pax' && n.state === 'stand' && n.side === t.side) {
      n.path = [{ x: t.side * 3.35, z: n.pos.z }, { x: t.side * 1.9, z: n.pos.z }];
      n.state = 'walk'; n.boarding = true;
    }
  }
}
function onTrainDepart(t) {}

function updateNPCs(dt) {
  for (var i = NPCS.length - 1; i >= 0; i--) {
    var n = NPCS[i];
    if (n.state === 'gone') { scene.remove(n.group); NPCS.splice(i, 1); continue; }
    if (n.state === 'walk') {
      var tgt = n.path[0];
      if (!tgt) { n.state = n.standAt ? 'stand' : 'gone'; continue; }
      var dx = tgt.x - n.pos.x, dz = tgt.z - n.pos.z;
      var d = Math.hypot(dx, dz);
      if (d < 0.22) { n.path.shift(); continue; }
      n.speed = lerp(n.speed, n.walkSpeed, 1 - Math.pow(0.002, dt));
      n.pos.x += dx / d * n.speed * dt;
      n.pos.z += dz / d * n.speed * dt;
      var ty = Math.atan2(dx, dz);
      var dy = ((ty - n.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      n.yaw += dy * Math.min(1, dt * 6);
      if (n.boarding && d < 0.6) n.state = 'gone';
    } else {
      n.speed = lerp(n.speed, 0, 1 - Math.pow(0.02, dt));
      if (n.speed < 0.05) n.speed = 0;
      n.timer += dt;
      /* nobody stands on the platform forever: after a while they walk out */
      if (n.kind === 'pax' && n.standAt && n.timer > 16 && Math.random() < dt * 0.4) {
        n.path = stairPath(n.pos.x, n.pos.z);
        n.standAt = false; n.state = 'walk'; n.timer = 0;
      }
    }
    n.group.position.copy(n.pos);
    n.group.rotation.y = n.yaw;
    /* perf: hide + skip animation for anyone far from the player */
    var ndist = Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z);
    var nvis = ndist < 24;
    n.group.visible = nvis;
    if (n.char && nvis) {
      n.char.root.rotation.y = MODEL_FLIP;
      setCharSpeed(n.char, n.speed);
      n.char.mixer.update(dt);
    }
  }
}

/* ================= tasks ================= */
var TASKS = [];
var HELP_LINES = [
  { q: 'فين شباك التذاكر؟', a: ['آخر الصالة على الشمال', 'على الرصيف', 'الدور اللي فوق'], c: 0 },
  { q: 'عايز أروح رصيف 2، أطلع منين؟', a: ['من البوابة اللي قدامك على طول', 'من السلالم اللي في نص الصالة', 'من نفق القطر'], c: 0 },
  { q: 'القطر بيروح حلوان منين؟', a: ['من الرصيف التاني', 'من الرصيف اللي جنبك', 'مفيش قطر لحلوان'], c: 1 },
  { q: 'مكنة التذاكر فين؟', a: ['على الحيطة اليمين جنب البوابة', 'جوه القطر', 'على القضبان'], c: 0 },
  { q: 'التذكرة بتخلص فين؟', a: ['عند البوابة', 'في الكشك', 'مش بتخلص'], c: 0 },
  { q: 'فين الخروج؟', a: ['السلالم اللي ورا شباك التذاكر', 'من نفق القطر', 'من البوابة على الرصيف'], c: 0 }
];

function solidAt(x, z, pad) {
  for (var i = 0; i < SOLIDS.length; i++) {
    var b = SOLIDS[i];
    if (x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return true;
  }
  return false;
}
function freeSpot() {
  for (var i = 0; i < 60; i++) {
    var area = Math.random();
    var x, z;
    if (area < 0.34) { x = rnd(-9.4, -4.3); z = rnd(S.zFar + 3, 12.5); }
    else if (area < 0.68) { x = rnd(4.3, 9.4); z = rnd(S.zFar + 3, 12.5); }
    else { x = rnd(-9.2, 9.2); z = rnd(19.2, 32.6); }
    if (solidAt(x, z, 0.9)) continue;
    if (Math.hypot(x - player.pos.x, z - player.pos.z) < 4) continue;
    return { x: x, z: z };
  }
  return { x: rnd(-8, 8), z: rnd(20, 31) };
}

function makeMarker(tx, icon) {
  var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: icon, transparent: true, depthTest: false, depthWrite: false }));
  m.scale.set(0.62, 0.62, 1);
  m.position.set(tx.x, 1.75, tx.z);
  m.renderOrder = 10;
  scene.add(m);
  return m;
}

function addDirt() {
  var p = freeSpot();
  var mat = M.dirt.clone();
  mat.map = TX.dirt.clone(); mat.map.needsUpdate = true;
  mat.rotation = rnd(0, 6.28);
  var d = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), mat);
  d.rotation.set(-Math.PI / 2, 0, rnd(0, 6.28));
  d.position.set(p.x, 0.016, p.z);
  scene.add(d);
  var t = { type: 'dirt', x: p.x, z: p.z, mesh: d, marker: makeMarker(p, TX.icBroom), label: 'نضّف الأرضية', reward: 8 };
  TASKS.push(t);
  return t;
}
function addFix() {
  var free = window.MACHINES.filter(function (m) { return !m.broken; });
  if (!free.length) return null;
  var m = pick(free);
  m.broken = true; m.mesh.material = M.machineErr;
  var t = { type: 'fix', x: m.x, z: m.z, machine: m, marker: makeMarker({ x: m.x, z: m.z }, TX.icFix), label: 'صلّح مكنة التذاكر', reward: 14 };
  t.marker.position.y = 2.15;
  TASKS.push(t);
  return t;
}
function addHelp() {
  var p = freeSpot();
  var n = spawnNPC({ x: p.x, z: p.z, kind: 'help', side: 0, model: ri(0, 2) });
  if (!n) return null;
  var line = pick(HELP_LINES);
  var t = {
    type: 'help', x: p.x, z: p.z, npc: n, data: line,
    marker: makeMarker({ x: p.x, z: p.z }, TX.icHelp), label: 'ساعد الراكب', reward: 12
  };
  n.task = t;
  TASKS.push(t);
  return t;
}
function removeTask(t) {
  var i = TASKS.indexOf(t);
  if (i >= 0) TASKS.splice(i, 1);
  if (t.marker) scene.remove(t.marker);
  if (t.mesh) scene.remove(t.mesh);
  if (t.type === 'fix' && t.machine) { t.machine.broken = false; t.machine.mesh.material = M.machine; }
  if (t.type === 'help' && t.npc) {
    var n = t.npc;
    n.kind = 'pax';
    n.path = [{ x: 1.0, z: 24 }, { x: 4.5, z: 31.6 }];
    n.state = 'walk'; n.standAt = false; n.task = null;
  }
}
function taskTarget() { return Math.min(8, 2 + G.day); }
var spawnTimer = 4;
function updateTasks(dt) {
  spawnTimer -= dt;
  if (spawnTimer <= 0 && TASKS.length < taskTarget()) {
    spawnTimer = rnd(4, 8);
    var r = Math.random();
    if (r < 0.42) addDirt();
    else if (r < 0.74) addFix();
    else addHelp();
  }
  var t = performance.now() / 1000;
  for (var i = 0; i < TASKS.length; i++) {
    var k = TASKS[i];
    if (k.marker) {
      k.marker.position.y = (k.type === 'fix' ? 2.15 : 1.75) + Math.sin(t * 2 + i) * 0.07;
      var s = 0.6 + Math.sin(t * 3 + i) * 0.03;
      k.marker.scale.set(s, s, 1);
    }
  }
}

/* ================= interaction ================= */
var act = { task: null, timer: 0, dur: 0 };
function nearestTask() {
  var best = null, bd = 2.1;
  for (var i = 0; i < TASKS.length; i++) {
    var k = TASKS[i];
    var d = Math.hypot(k.x - player.pos.x, k.z - player.pos.z);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
function tryInteract() {
  if (act.task) return;
  if ($('#dlg').classList.contains('on')) return;
  if (MODE === 'cab') return;
  if (REST) {
    if (Math.hypot(REST.bed.x - player.pos.x, REST.bed.z - player.pos.z) < 2.0) { sleepInBed(); return; }
    if (Math.hypot(REST.wardrobe.x - player.pos.x, REST.wardrobe.z - player.pos.z) < 1.8) { openShop(); return; }
    if (Math.hypot(REST.food.x - player.pos.x, REST.food.z - player.pos.z) < 1.8) { eatFood(); return; }
  }
  var ct = cabAvailable();
  if (ct) {
    var cp2 = cabPos(ct);
    if (Math.hypot(cp2.x - player.pos.x, cp2.z - player.pos.z) < 4.0) { enterCab(ct); return; }
  }
  var k = nearestTask();
  if (!k) { toast('مفيش حاجة قريبة منك'); return; }
  if (k.type === 'help') { openDialog(k); return; }
  act.task = k; act.timer = 0;
  act.dur = (k.type === 'dirt' ? [2.8, 2.1, 1.6, 1.2] : [4.6, 3.5, 2.6, 2.0])[k.type === 'dirt' ? G.broom : G.kit];
  player.busy = true;
  $('#prog').style.display = 'block';
  if (k.type === 'dirt') Snd.sweep(); else Snd.fix();
}
function updateAction(dt) {
  if (!act.task) return;
  if (Math.hypot(IN.jx, IN.jy) > 0.12) { cancelAction(); return; }
  act.timer += dt;
  var p = clamp(act.timer / act.dur, 0, 1);
  $('#progFill').style.width = (p * 100) + '%';
  if (p >= 1) {
    var k = act.task;
    var reward = k.reward;
    removeTask(k);
    act.task = null; player.busy = false;
    $('#prog').style.display = 'none'; $('#progFill').style.width = '0%';
    earn(reward);
    toast('تمام! +' + reward + ' جنيه', '#7ee0a3');
    Snd.coin();
  }
}
function cancelAction() {
  act.task = null; player.busy = false;
  $('#prog').style.display = 'none'; $('#progFill').style.width = '0%';
  toast('سِبت الشغل في نصه', '#ffb0a6');
}

/* ================= dialogue ================= */
var DLG = { task: null };
function openDialog(t) {
  DLG.task = t;
  $('#dlgText').textContent = t.data.q;
  var box = $('#dlgAns');
  box.innerHTML = '';
  t.data.a.forEach(function (txt, i) {
    var b = document.createElement('button');
    b.textContent = txt;
    b.addEventListener('click', function () { answerDlg(i); });
    box.appendChild(b);
  });
  $('#dlg').classList.add('on');
}
function answerDlg(i) {
  var t = DLG.task;
  $('#dlg').classList.remove('on');
  if (!t) return;
  if (i === t.data.c) {
    var reward = t.reward;
    removeTask(t);
    earn(reward);
    toast('ساعدته ووصل مكانه +' + reward + ' جنيه', '#7ee0a3');
    Snd.coin();
  } else {
    toast('الراجل مشي وهو لسه تايه', '#ffb0a6');
    Snd.bad();
  }
  DLG.task = null;
}

/* ================= audio ================= */
var AC = null;
var Snd = {
  init: function () {
    if (AC) return;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
    if (!AC) return;
    /* station hum */
    try {
      var buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * 0.35;
      var src = AC.createBufferSource(); src.buffer = buf; src.loop = true;
      var f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340;
      var g = AC.createGain(); g.gain.value = 0.035;
      src.connect(f); f.connect(g); g.connect(AC.destination); src.start();
      Snd.hum = g;
    } catch (e) {}
  },
  tone: function (freq, dur, vol, type) {
    if (!AC) return;
    try {
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.value = vol || 0.12;
      g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
      o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
    } catch (e) {}
  },
  noise: function (dur, freq, vol, q) {
    if (!AC) return;
    try {
      var n = AC.createBufferSource();
      var buf = AC.createBuffer(1, Math.floor(AC.sampleRate * dur), AC.sampleRate);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 1.6);
      n.buffer = buf;
      var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
      var g = AC.createGain(); g.gain.value = vol || 0.14;
      n.connect(f); f.connect(g); g.connect(AC.destination); n.start();
    } catch (e) {}
  },
  train: function () { Snd.noise(2.6, 180, 0.16, 0.7); Snd.tone(58, 1.6, 0.06, 'sawtooth'); },
  sweep: function () { Snd.noise(0.5, 1500, 0.10, 1.2); },
  fix: function () { Snd.tone(320, 0.09, 0.1, 'square'); setTimeout(function () { Snd.tone(220, 0.12, 0.09, 'square'); }, 120); },
  coin: function () { Snd.tone(880, 0.09, 0.12); setTimeout(function () { Snd.tone(1320, 0.11, 0.1); }, 80); },
  bad: function () { Snd.tone(150, 0.22, 0.14, 'sawtooth'); },
  horn: function () {
    Snd.tone(220, 0.55, 0.10, 'sawtooth');
    setTimeout(function () { Snd.tone(277, 0.5, 0.09, 'sawtooth'); }, 60);
  }
};


/* ================= emergencies ================= */
var EM = { active: null, next: 50, rep: 100 };
var EM_ON = true;
TX.icAlert = iconTex('⚠️', '#ff4438');
var EM_TYPES = [
  { k: 'fire', icon: '🔥', name: 'مكنة تذاكر ولعت', reward: 50, dur: 1 },
  { k: 'flood', icon: '💧', name: 'ماسورة مية انفجرت وغرقت الأرض', reward: 40, dur: 1 },
  { k: 'fall', icon: '⚠️', name: 'واحد واقع جنب القضبان', reward: 55, dur: 1 },
  { k: 'train', icon: '🚆', name: 'قطر عطلان على الرصيف', reward: 60, dur: 1 }
];
function emSpots() {
  return [
    { x: -6.4, z: -6, label: 'الرصيف الشمال' }, { x: -6.4, z: 6, label: 'الرصيف الشمال' },
    { x: 6.4, z: -10, label: 'الرصيف اليمين' }, { x: 6.4, z: 4, label: 'الرصيف اليمين' },
    { x: -7.8, z: 22, label: 'الصالة' }, { x: 7.4, z: 30, label: 'الصالة' },
    { x: -4.6, z: 25.5, label: 'جنب البوابات' }, { x: 4.8, z: 21, label: 'الصالة' }
  ];
}
function spawnEmergency() {
  if (EM.active) return;
  var t = pick(EM_TYPES);
  var spot = pick(emSpots());
  if (t.k === 'fire') {
    var m = pick(window.MACHINES);
    spot = { x: m.x + 1.0, z: m.z, label: 'عند مكن التذاكر' };
  }
  var marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.icAlert, transparent: true, depthTest: false, depthWrite: false }));
  marker.scale.set(0.9, 0.9, 1); marker.position.set(spot.x, 2.4, spot.z); marker.renderOrder = 12;
  scene.add(marker);
  var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.icAlert, color: 0xff2a1a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(2.2, 2.2, 1); glow.position.set(spot.x, 0.6, spot.z);
  scene.add(glow);
  var prop = null;
  if (t.k === 'fire') {
    prop = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.85 }));
    prop.position.set(spot.x, 0.5, spot.z); scene.add(prop);
  } else if (t.k === 'flood') {
    prop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshStandardMaterial({ color: 0x2b3a44, roughness: 0.08, metalness: 0.5, transparent: true, opacity: 0.75 }));
    prop.rotation.x = -Math.PI / 2; prop.position.set(spot.x, 0.02, spot.z); scene.add(prop);
  } else if (t.k === 'train') {
    prop = new THREE.PointLight(0xff3020, 3, 9, 1.4);
    prop.position.set(spot.x, 1.6, spot.z); scene.add(prop);
  }
  var dur = Math.max(22, 44 - G.day * 2);
  EM.active = { type: t, x: spot.x, z: spot.z, label: spot.label, marker: marker, glow: glow, prop: prop, dur: dur, left: dur, prog: 0 };
  $('#emBar').classList.add('on');
  $('#emIcon').textContent = t.icon;
  $('#emTxt').textContent = t.name + ' — ' + spot.label;
  toast('⚠️ ' + t.name, '#ff8a80');
  Snd.bad();
}
function emClear() {
  var a = EM.active;
  if (!a) return;
  scene.remove(a.marker); scene.remove(a.glow);
  if (a.prop) scene.remove(a.prop);
  EM.active = null;
  $('#emBar').classList.remove('on');
  $('#emProg').style.width = '0%';
  EM.next = rnd(45, 75) - Math.min(20, G.day * 2);
}
function emFinish(ok) {
  var a = EM.active;
  if (!a) return;
  if (ok) {
    var pay = a.type.reward + G.day * 5;
    earn(pay);
    EM.rep = Math.min(100, EM.rep + 2);
    toast('اتصلحت في الوقت! +' + pay + ' جنيه', '#7ee0a3');
    Snd.coin();
  } else {
    G.money = Math.max(0, G.money - 25);
    EM.rep = Math.max(0, EM.rep - 6);
    toast('الوقت خلص — غرامة ٢٥ جنيه والسمعة قلت', '#ff8a80');
    Snd.bad();
  }
  emClear(); hud(); saveGame();
}
function updateEmergency(dt) {
  if (!EM_ON || !G.running) return;
  if (!EM.active) {
    EM.next -= dt;
    if (EM.next <= 0) spawnEmergency();
    return;
  }
  var a = EM.active;
  a.left -= dt;
  var near = Math.hypot(a.x - player.pos.x, a.z - player.pos.z) < 2.3;
  if (near && IN.actDown) a.prog += dt / Math.max(3.2, 5.2 - G.kit * 0.6);
  else a.prog = Math.max(0, a.prog - dt * 0.45);
  $('#emTime').textContent = Math.ceil(a.left);
  $('#emProg').style.width = Math.min(100, a.prog * 100) + '%';
  var p = 1 + Math.sin(performance.now() / 180) * 0.08;
  a.marker.scale.set(0.9 * p, 0.9 * p, 1);
  if (a.prop && a.prop.isLight) a.prop.intensity = 2 + Math.sin(performance.now() / 120) * 1.5;
  if (a.prog >= 1) emFinish(true);
  else if (a.left <= 0) emFinish(false);
}

/* ================= hud ================= */
function earn(n) {
  n = Math.round(n * STATIONS[G.station].pay);
  G.money += n; G.earned += n; G.tasksDone++; G.dayTasks++;
  hud(); saveGame();
}
function toast(txt, color) {
  var el = $('#toast');
  el.textContent = txt;
  el.style.color = color || '#fff';
  el.style.opacity = 1; el.style.transform = 'translate(-50%,-50%) scale(1.04)';
  clearTimeout(el._t);
  el._t = setTimeout(function () { el.style.opacity = 0; el.style.transform = 'translate(-50%,-50%) scale(.94)'; }, 1200);
}
function hud() {
  $('#money').textContent = G.money;
  $('#dayNum').textContent = G.day;
  $('#taskNum').textContent = TASKS.length;
  var rp = $('#repNum'); if (rp) rp.textContent = Math.round(EM.rep);
  var h = Math.floor(G.hour), m = Math.floor((G.hour - h) * 60);
  var ap = h >= 12 ? 'م' : 'ص';
  var h12 = h % 12; if (h12 === 0) h12 = 12;
  $('#clock').textContent = h12 + ':' + (m < 10 ? '0' : '') + m;
  $('#ampm').textContent = ap;
}
function updateCompass() {
  if (EM.active) {
    var ex = EM.active.x - player.pos.x, ez = EM.active.z - player.pos.z;
    var eb = Math.atan2(ex, ez);
    var ef = new THREE.Vector3(); camera.getWorldDirection(ef);
    var eh = Math.atan2(ef.x, ef.z);
    $('#compArrow').style.transform = 'rotate(' + ((eh - eb) * 180 / Math.PI).toFixed(0) + 'deg)';
    $('#compTxt').innerHTML = '🚨 ' + EM.active.type.name + ' <b>' + Math.round(Math.hypot(ex, ez)) + 'م</b>';
    return;
  }
  if (!TASKS.length) { $('#compTxt').innerHTML = 'مفيش مهام دلوقتي'; $('#compArrow').style.transform = 'rotate(0deg)'; return; }
  var best = null, bd = 1e9;
  for (var i = 0; i < TASKS.length; i++) {
    var d = Math.hypot(TASKS[i].x - player.pos.x, TASKS[i].z - player.pos.z);
    if (d < bd) { bd = d; best = TASKS[i]; }
  }
  var dx = best.x - player.pos.x, dz = best.z - player.pos.z;
  var bearing = Math.atan2(dx, dz);
  var f = new THREE.Vector3(); camera.getWorldDirection(f);
  var heading = Math.atan2(f.x, f.z);
  var rel = (heading - bearing) * 180 / Math.PI;
  $('#compArrow').style.transform = 'rotate(' + rel.toFixed(0) + 'deg)';
  var name = best.type === 'dirt' ? 'تنضيف' : best.type === 'fix' ? 'مكنة عطلانة' : 'راكب تايه';
  $('#compTxt').innerHTML = name + ' <b>' + Math.round(bd) + 'م</b>';
}

/* ================= lighting by hour ================= */
function updateLighting() {
  var h = G.hour;
  var dayK = clamp((h - 5.8) / 1.6, 0, 1) * clamp((20.4 - h) / 1.8, 0, 1);
  var duskK = clamp((h - 18) / 2, 0, 1) * clamp((21 - h) / 1.5, 0, 1);
  LIGHTS.amb.intensity = 0.07 + dayK * 0.12;
  LIGHTS.hemi.intensity = 0.10 + dayK * 0.14;
  LIGHTS.day.intensity = 0.03 + dayK * 0.55;
  var c = new THREE.Color(0xcfe4f7).lerp(new THREE.Color(0xff9d55), duskK * 0.85);
  c.lerp(new THREE.Color(0x18222e), 1 - dayK - duskK * 0.4);
  LIGHTS.dayPanel.material.color.copy(c);
  LIGHTS.day.color.copy(c);
  for (var i = 0; i < LIGHTS.p.length; i++) LIGHTS.p[i].intensity = 1.9 + (1 - dayK) * 0.9;
}



/* ================= stations, rest room, expansion ================= */
var STATIONS = [
  { id: 'sadat', name: 'السادات', sub: 'Sadat', price: 0, wall: 0x94918a, floor: 0x7d7b74, crowd: 1.0, pay: 1.0 },
  { id: 'souq', name: 'السوق', sub: 'El Souq', price: 150, wall: 0xa89078, floor: 0x877f72, crowd: 1.4, pay: 1.2 },
  { id: 'univ', name: 'الجامعة', sub: 'University', price: 300, wall: 0x8f9ea8, floor: 0x7b8088, crowd: 1.7, pay: 1.35 },
  { id: 'airport', name: 'المطار', sub: 'Airport', price: 600, wall: 0xa9a4b6, floor: 0x8b8790, crowd: 2.0, pay: 1.5 }
];
var EXPANSION = [
  { k: 'food', icon: '🍽', name: 'محل أكل', price: 250, income: 25 },
  { k: 'kiosk', icon: '📰', name: 'كشك جرايد', price: 120, income: 12 },
  { k: 'wc', icon: '🚻', name: 'حمامات', price: 90, income: 6 },
  { k: 'platform', icon: '🚉', name: 'رصيف جديد', price: 400, income: 0 }
];
function applyStation(i) {
  G.station = i;
  var st = STATIONS[i];
  for (var a = 0; a < SKIN.wall.length; a++) SKIN.wall[a].color.setHex(st.wall);
  for (var b = 0; b < SKIN.floor.length; b++) SKIN.floor[b].color.setHex(st.floor);
  var tx = makeStationSign(st.name, st.sub);
  M.signBoard.map = tx; M.signBoard.emissiveMap = tx; M.signBoard.needsUpdate = true;
  var bt = makeBand(st.name, st.sub, 1);
  M.band.map = bt; M.band.emissiveMap = bt; M.band.needsUpdate = true;
  hud(); saveGame();
}
function travelTo(i) {
  if (!G.unlocked[i]) return;
  applyStation(i);
  player.pos.set(0, 0, 27); player.speed = 0;
  updateCamera(0, true);
  clearTasks(); emClear();
  for (var t = 0; t < Math.min(4, taskTarget()); t++) {
    var r = Math.random();
    if (r < 0.5) addDirt(); else if (r < 0.8) addFix(); else addHelp();
  }
  toast('وصلت محطة ' + STATIONS[i].name, '#9fd0ff');
  Snd.coin();
}

/* ---- rest room ---- */
var REST = null;
function buildRestRoom() {
  var g = new THREE.Group();
  var wallM = new THREE.MeshStandardMaterial({ map: rep(TX.wall, 4, 2), roughness: 0.7, color: 0xa78a6b });
  var x0 = -S.xWall + 0.1, x1 = -7.3, z0 = S.hallZ0 + 0.4, z1 = S.hallZ0 + 4.6;
  var wA = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, z1 - z0), wallM);
  wA.position.set(x1, 1.5, (z0 + z1) / 2); g.add(wA);
  var wB = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 3.0, 0.2), wallM);
  wB.position.set((x0 + x1) / 2, 1.5, z1); g.add(wB);
  var doorGap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.0, 1.3), wallM);
  doorGap.position.set(x1, 1.5, z1 - 0.9); g.add(doorGap);
  var ceil = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.15, z1 - z0), new THREE.MeshStandardMaterial({ color: 0x6b7076, roughness: 0.9 }));
  ceil.position.set((x0 + x1) / 2, 2.9, (z0 + z1) / 2); g.add(ceil);
  /* bed */
  var bed = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.42, 2.0), new THREE.MeshStandardMaterial({ color: 0x4a5560, roughness: 0.8 }));
  bed.position.set(x0 + 0.8, 0.21, z0 + 1.3); g.add(bed);
  var mat = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.12, 1.9), new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.9 }));
  mat.position.set(x0 + 0.8, 0.48, z0 + 1.3); g.add(mat);
  var pil = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.34), new THREE.MeshStandardMaterial({ color: 0xf0f2f4, roughness: 0.9 }));
  pil.position.set(x0 + 0.8, 0.56, z0 + 0.55); g.add(pil);
  /* wardrobe */
  var wr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.55), new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.75 }));
  wr.position.set(x0 + 0.7, 1.0, z1 - 0.5); g.add(wr);
  /* table + food */
  var tb = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0x8a6b45, roughness: 0.7 }));
  tb.position.set(x0 + 1.9, 0.75, z1 - 0.7); g.add(tb);
  var leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 8), M.darkSteel);
  leg.position.set(x0 + 1.9, 0.37, z1 - 0.7); g.add(leg);
  var plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 12), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 }));
  plate.position.set(x0 + 1.9, 0.8, z1 - 0.7); g.add(plate);
  var lamp = new THREE.PointLight(0xffc98d, 2.6, 8, 1.3);
  lamp.position.set((x0 + x1) / 2, 2.6, (z0 + z1) / 2); g.add(lamp);
  /* rug */
  var rug = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshStandardMaterial({ color: 0x7d3f38, roughness: 0.95 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(x0 + 1.5, 0.012, z0 + 1.6); g.add(rug);
  /* poster + shelf + sconce */
  var poster = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.62), new THREE.MeshStandardMaterial({ map: textBoard(256, 176, '#123a5c', '#d8ecff', ['مترو القاهرة', 'استراحة العمال']), emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.8 }));
  poster.position.set(x0 + 0.06, 1.95, z0 + 1.9); poster.rotation.y = Math.PI / 2; g.add(poster);
  var shelf = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 1.1), new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.8 }));
  shelf.position.set(x0 + 0.16, 1.45, z0 + 2.6); g.add(shelf);
  var jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0x2f5f4a, roughness: 0.5 }));
  jar.position.set(x0 + 0.16, 1.58, z0 + 2.3); g.add(jar);
  var sconce = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffe9c4, emissive: 0xffcf8a, emissiveIntensity: 1.1, roughness: 0.6 }));
  sconce.position.set(x0 + 0.12, 2.2, z0 + 1.9); g.add(sconce);
  scene.add(g);
  solid(x1 - 0.15, x1 + 0.15, z0, z1 - 1.55);
  solid(x0, x1, z1 - 0.1, z1 + 0.1);
  REST = { bed: { x: x0 + 0.8, z: z0 + 1.3 }, wardrobe: { x: x0 + 0.7, z: z1 - 0.9 }, food: { x: x0 + 1.9, z: z1 - 0.7 } };
}

/* ---- expansion props ---- */
function buildExpansion(kind) {
  if (kind === 'food') {
    var c = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 1.0), new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: 0.7 }));
    c.position.set(9.0, 0.52, 27.5); scene.add(c);
    var aw = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.4), new THREE.MeshStandardMaterial({ color: 0xd9a12a, roughness: 0.8 }));
    aw.position.set(9.0, 2.35, 27.5); scene.add(aw);
    var sg = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.6), new THREE.MeshStandardMaterial({ map: textBoard(512, 140, '#7a3a12', '#ffe0a0', ['محل أكل']), emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6 }));
    sg.position.set(9.0, 2.75, 27.5); sg.rotation.y = -Math.PI / 2; scene.add(sg);
    solid(8.4, 9.9, 26.9, 28.1);
  } else if (kind === 'kiosk') {
    var k = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 1.2), new THREE.MeshStandardMaterial({ color: 0x2f5d7a, roughness: 0.6 }));
    k.position.set(-9.4, 1.05, 27.0); scene.add(k);
    var ks = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.45), new THREE.MeshStandardMaterial({ map: textBoard(512, 150, '#123a63', '#ffd27a', ['كشك جرايد']), emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6 }));
    ks.position.set(-8.58, 1.85, 27.0); ks.rotation.y = Math.PI / 2; scene.add(ks);
    solid(-10.2, -8.6, 26.3, 27.7);
  } else if (kind === 'wc') {
    var d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.2, 1.1), new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.6 }));
    d.position.set(-10.3, 1.1, 23.5); scene.add(d);
    var ws = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.4), new THREE.MeshStandardMaterial({ map: textBoard(512, 180, '#123a63', '#ffffff', ['حمامات']), emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6 }));
    ws.position.set(-10.22, 2.1, 23.5); ws.rotation.y = Math.PI / 2; scene.add(ws);
  } else if (kind === 'platform') {
    var deck = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.25, 4.2), new THREE.MeshStandardMaterial({ map: rep(TX.floor, 4, 2), roughness: 0.45, color: 0x8a8880 }));
    deck.position.set(5.5, 0.12, 31.6); scene.add(deck);
    var edge = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.06, 0.5), new THREE.MeshStandardMaterial({ map: rep(TX.tactile, 6, 1), roughness: 0.8 }));
    edge.position.set(5.5, 0.26, 29.6); scene.add(edge);
    var ps = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), new THREE.MeshStandardMaterial({ map: textBoard(512, 170, '#12253a', '#ffd27a', ['رصيف 3']), emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.6 }));
    ps.position.set(5.5, 2.3, 29.4); ps.rotation.y = Math.PI; scene.add(ps);
    for (var b = 0; b < 3; b++) {
      var bn = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.5), new THREE.MeshStandardMaterial({ color: 0x5c6b78, roughness: 0.6 }));
      bn.position.set(4.2 + b * 2.2, 0.65, 33.2); scene.add(bn);
    }
  }
}
function buyExpansion(k) {
  var d = null;
  for (var i = 0; i < EXPANSION.length; i++) if (EXPANSION[i].k === k) d = EXPANSION[i];
  if (!d || G.owned[k]) return;
  if (G.money < d.price) { toast('معاكش فلوس كفاية', '#ffb0a6'); Snd.bad(); return; }
  G.money -= d.price; G.owned[k] = 1;
  buildExpansion(k);
  toast('اتفتح ' + d.name, '#7ee0a3'); Snd.coin();
  hud(); saveGame();
}

/* ---- energy ---- */
function updateEnergy(dt) {
  if (!G.running) return;
  var drain = (player.speed > 0.2 ? 0.11 : 0.02) * dt * 10;
  G.energy = clamp(G.energy - drain, 0, 100);
  var eb = $('#energyBar');
  if (eb) {
    eb.style.width = G.energy + '%';
    eb.style.background = G.energy > 55 ? 'linear-gradient(90deg,#7ee0a3,#39b96f)' : G.energy > 25 ? 'linear-gradient(90deg,#ffd071,#e5a52c)' : 'linear-gradient(90deg,#ff8a7a,#d0453a)';
  }
}
function sleepInBed() {
  G.energy = 100;
  toast('نمات شوية… اليوم خلص', '#9fd0ff');
  endDay();
}
function eatFood() {
  if (G.money < 15) { toast('معاكش ١٥ جنيه', '#ffb0a6'); return; }
  G.money -= 15; G.energy = Math.min(100, G.energy + 40);
  toast('أكلت — طاقتك رجعت', '#7ee0a3'); Snd.coin(); hud(); saveGame();
}

/* ================= employees ================= */
var EMP = { cleaner: 0, clerk: 0, tech: 0 };
var EMPS = [];
var EMP_DEFS = [
  { k: 'cleaner', icon: '🧹', name: 'عامل نضافة', wage: 30, desc: 'بينضف الأرضية لوحده' },
  { k: 'clerk', icon: '🎫', name: 'موظف شباك', wage: 45, desc: 'بيبيع تذاكر ويجيب فلوس كل شوية' },
  { k: 'tech', icon: '🔧', name: 'فني تصليح', wage: 55, desc: 'بيصلح مكن التذاكر اللي تعطل' }
];
function spawnEmployee(kind) {
  var npc = spawnNPC({ x: kind === 'clerk' ? -5.6 : 1.5, z: kind === 'clerk' ? 31.5 : 22, kind: 'emp', side: 0, model: ri(0, 2) });
  if (!npc) return null;
  var e = { kind: kind, npc: npc, target: null, timer: 0, work: 0, pay: 0 };
  npc.emp = e;
  EMPS.push(e);
  return e;
}
function empTarget(e) {
  if (e.kind === 'clerk') return null;
  var want = e.kind === 'cleaner' ? 'dirt' : 'fix';
  var best = null, bd = 1e9;
  for (var i = 0; i < TASKS.length; i++) {
    var t = TASKS[i];
    if (t.type !== want) continue;
    var d = Math.hypot(t.x - e.npc.pos.x, t.z - e.npc.pos.z);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
function updateEmployees(dt) {
  for (var i = 0; i < EMPS.length; i++) {
    var e = EMPS[i], n = e.npc;
    if (!n || n.state === 'gone') continue;
    if (e.kind === 'clerk') {
      e.timer += dt;
      if (e.timer > 18) {
        e.timer = 0;
        G.money += 6; G.earned += 6;
        hud(); saveGame();
      }
      continue;
    }
    if (!e.target || TASKS.indexOf(e.target) < 0) { e.target = empTarget(e); e.work = 0; }
    if (!e.target) {
      n.path = []; n.state = 'stand';
      continue;
    }
    var dx = e.target.x - n.pos.x, dz = e.target.z - n.pos.z;
    var d = Math.hypot(dx, dz);
    if (d > 1.1) {
      n.state = 'walk';
      n.path = [{ x: e.target.x, z: e.target.z }];
      n.walkSpeed = 1.15;
    } else {
      n.state = 'stand'; n.path = [];
      n.speed = 0;
      e.work += dt;
      if (e.work > (e.kind === 'cleaner' ? 7 : 10)) {
        e.work = 0;
        var pay = e.target.reward;
        removeTask(e.target);
        e.target = null;
        G.money += Math.round(pay * 0.7); G.earned += Math.round(pay * 0.7);
        hud(); saveGame();
      }
    }
  }
}
function hireEmployee(kind) {
  if (EMP[kind]) { toast('عندك واحد بالوظيفة دي بالفعل', '#ffb0a6'); return; }
  EMP[kind] = 1;
  spawnEmployee(kind);
  toast('اتوظف ' + (kind === 'cleaner' ? 'عامل نضافة' : kind === 'clerk' ? 'موظف شباك' : 'فني تصليح'), '#7ee0a3');
  Snd.coin(); hud(); saveGame();
}
function fireEmployee(kind) {
  EMP[kind] = 0;
  for (var i = EMPS.length - 1; i >= 0; i--) {
    if (EMPS[i].kind === kind) {
      scene.remove(EMPS[i].npc.group);
      var ix = NPCS.indexOf(EMPS[i].npc);
      if (ix >= 0) NPCS.splice(ix, 1);
      EMPS.splice(i, 1);
    }
  }
  toast('اتفصل', '#ffd98a'); hud(); saveGame();
}
function payroll() {
  var total = 0;
  for (var i = 0; i < EMP_DEFS.length; i++) total += EMP[EMP_DEFS[i].k] ? EMP_DEFS[i].wage : 0;
  if (!total) return 0;
  var paid = Math.min(G.money, total);
  G.money -= paid;
  hud(); saveGame();
  toast(paid < total ? 'المرتبات ' + total + ' ج والمتاح ' + paid + ' بس' : 'اتخصم المرتبات ' + total + ' ج', paid < total ? '#ffb0a6' : '#ffd98a');
  return total;
}

/* ================= shop ================= */
var SHOP = [
  { key: 'broom', icon: '🧹', name: 'مكنسة أسرع', desc: 'بتخلّص تنضيف الأرضية بسرعة', prices: [40, 90, 160] },
  { key: 'kit', icon: '🧰', name: 'عدة تصليح أحسن', desc: 'تصلّح مكن التذاكر أسرع', prices: [50, 110, 190] },
  { key: 'clothes', icon: '👕', name: 'لبس جديد', desc: 'زي شغل جديد للعامل', prices: [30, 70, 120] }
];
function shopHtml() {
  var html = '';
  html += '<div class="ovHead" style="margin:4px 2px 6px"><h2 style="font-size:14px">👷 موظفين</h2></div>';
  EMP_DEFS.forEach(function (d) {
    var hired = !!EMP[d.k];
    html += '<div class="card"><div class="ic">' + d.icon + '</div><div class="txt"><b>' + d.name + '</b>' +
      '<small>' + d.desc + ' — مرتبه ' + d.wage + ' ج/يوم</small></div>' +
      '<button class="buy" data-emp="' + d.k + '" style="' + (hired ? 'background:#7a2a22;color:#ffd9d4' : '') + '">' +
      (hired ? 'افصل' : 'وظّف') + '</button></div>';
  });
  html += '<div class="ovHead" style="margin:12px 2px 6px"><h2 style="font-size:14px">🛠 التجهيزات</h2></div>';
  html += '<div class="ovHead" style="margin:12px 2px 6px"><h2 style="font-size:14px">🚉 المحطات</h2></div>';
  STATIONS.forEach(function (st, idx) {
    var un = G.unlocked[idx];
    var here = G.station === idx;
    html += '<div class="card"><div class="ic">🚉</div><div class="txt"><b>' + st.name + '</b>' +
      '<small>' + (un ? (here ? 'إنت واقف فيها دلوقتي' : 'مفتوحة — فلوس ×' + st.pay + ' وزحمة ×' + st.crowd) : 'مقفولة — ' + st.price + ' جنيه') + '</small></div>' +
      '<button class="buy" data-st="' + idx + '" ' + (here ? 'disabled' : '') + '>' +
      (un ? (here ? 'هنا' : 'روح') : st.price + ' ج') + '</button></div>';
  });
  html += '<div class="ovHead" style="margin:12px 2px 6px"><h2 style="font-size:14px">🏗 توسيع المحطة</h2></div>';
  EXPANSION.forEach(function (d) {
    var own = !!G.owned[d.k];
    html += '<div class="card"><div class="ic">' + d.icon + '</div><div class="txt"><b>' + d.name + '</b>' +
      '<small>' + (own ? 'متبني' : (d.income ? 'بيجيب ' + d.income + ' ج كل يوم' : 'قطر زيادة وناس أكتر')) + '</small></div>' +
      '<button class="buy" data-exp="' + d.k + '" ' + (own || G.money < d.price ? 'disabled' : '') + '>' +
      (own ? 'متبني' : d.price + ' ج') + '</button></div>';
  });
  html += '<div class="ovHead" style="margin:12px 2px 6px"><h2 style="font-size:14px">🛠 التجهيزات</h2></div>';
  SHOP.forEach(function (s) {
    var lvl = G[s.key];
    var max = s.prices.length;
    var price = lvl < max ? s.prices[lvl] : 0;
    var can = lvl < max && G.money >= price;
    var pips = '';
    for (var i = 0; i < max; i++) pips += '<i class="' + (i < lvl ? 'on' : '') + '"></i>';
    html += '<div class="card' + (lvl >= max ? ' max' : '') + '">' +
      '<div class="ic">' + s.icon + '</div>' +
      '<div class="txt"><b>' + s.name + '</b><small>' + s.desc + '</small><div class="lvl">' + pips + '</div></div>' +
      '<button class="buy" data-key="' + s.key + '" ' + (can ? '' : 'disabled') + '>' +
      (lvl >= max ? 'أعلى مستوى' : price + ' ج') + '</button></div>';
  });
  return html;
}
function openShop() {
  $('#shopList').innerHTML = shopHtml();
  $('#shop').classList.add('on');
  window.PAUSED = true;
  bindShopButtons();
}
function bindShopButtons() {
  var btns = $('#shopList').querySelectorAll('.buy');
  for (var i = 0; i < btns.length; i++) {
    (function (b) {
      b.addEventListener('click', function () {
        var ek = b.getAttribute('data-emp');
        if (ek) { if (EMP[ek]) fireEmployee(ek); else hireEmployee(ek); openShop(); return; }
        var sti = b.getAttribute('data-st');
        if (sti !== null) {
          var idx = +sti;
          if (!G.unlocked[idx]) {
            if (G.money < STATIONS[idx].price) { toast('معاكش فلوس كفاية', '#ffb0a6'); Snd.bad(); return; }
            G.money -= STATIONS[idx].price; G.unlocked[idx] = 1; Snd.coin();
            toast('اتفتحت محطة ' + STATIONS[idx].name, '#7ee0a3'); saveGame(); openShop(); return;
          }
          travelTo(idx); $('#shop').classList.remove('on'); window.PAUSED = false; return;
        }
        var exk = b.getAttribute('data-exp');
        if (exk) { buyExpansion(exk); openShop(); return; }
        buy(b.getAttribute('data-key'));
      });
    })(btns[i]);
  }
}
function buy(key) {
  var s = null;
  for (var i = 0; i < SHOP.length; i++) if (SHOP[i].key === key) s = SHOP[i];
  if (!s) return;
  var lvl = G[key];
  if (lvl >= s.prices.length) return;
  var price = s.prices[lvl];
  if (G.money < price) { toast('معاكش فلوس كفاية', '#ffb0a6'); Snd.bad(); return; }
  G.money -= price;
  G[key] = lvl + 1;
  Snd.coin();
  toast('اشتريت ' + s.name, '#7ee0a3');
  if (key === 'clothes') applyClothes();
  hud(); saveGame();
  $('#shopList').innerHTML = shopHtml();
  bindShopButtons();
}
function applyClothes() {
  var variants = [[0, null], [1, null], [2, null], [1, new THREE.Color(0xffb066)]];
  var v = variants[G.clothes % variants.length];
  attachPlayerModel(v[0], v[1]);
}

/* ================= save ================= */
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: G.day, money: G.money, hour: G.hour, broom: G.broom, kit: G.kit,
      clothes: G.clothes, tasksDone: G.tasksDone, trips: G.trips || 0, rep: EM.rep, emp: { cleaner: EMP.cleaner, clerk: EMP.clerk, tech: EMP.tech },
      station: G.station, unlocked: G.unlocked, owned: G.owned, energy: G.energy
    }));
  } catch (e) {}
}
function loadGame() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    var d = JSON.parse(raw);
    if (!d || typeof d.day !== 'number') return null;
    return d;
  } catch (e) { return null; }
}

/* ================= day cycle ================= */
var SEC_PER_HOUR = 26;
function updateClock(dt) {
  if (!G.running) return;
  G.hour += dt / SEC_PER_HOUR;
  if (G.hour >= 22) { G.hour = 22; endDay(); }
  updateLighting();
}
function endDay() {
  payroll();
  var inc = 0;
  for (var q = 0; q < EXPANSION.length; q++) if (G.owned[EXPANSION[q].k]) inc += EXPANSION[q].income;
  if (inc) { G.money += inc; G.earned += inc; toast('المحل والكشك جابوا ' + inc + ' ج النهارده', '#7ee0a3'); }
  G.running = false;
  window.PAUSED = true;
  $('#endTitle').textContent = 'خلص يوم ' + G.day;
  $('#endMsg').textContent = 'قفلت المحطة بعد يوم شغل. بكرة مهام أكتر ومحطة زحمة.';
  $('#stTasks').textContent = G.dayTasks;
  $('#stMoney').textContent = G.earned;
  $('#stTotal').textContent = G.money;
  $('#scrEnd').classList.add('on');
  saveGame();
}
function nextDay() {
  G.day++; G.hour = 6.0; G.earned = 0; G.dayTasks = 0;
  $('#scrEnd').classList.remove('on');
  window.PAUSED = false; G.running = true;
  clearTasks();
  emClear();
  for (var i = 0; i < Math.min(4, taskTarget()); i++) {
    var r = Math.random();
    if (r < 0.5) addDirt(); else if (r < 0.8) addFix(); else addHelp();
  }
  hud(); saveGame();
  toast('يوم ' + G.day + ' — يلا نشتغل', '#ffd98a');
}
function clearTasks() {
  for (var i = TASKS.length - 1; i >= 0; i--) removeTask(TASKS[i]);
  TASKS.length = 0;
  for (var j = NPCS.length - 1; j >= 0; j--) if (NPCS[j].kind === 'help') { scene.remove(NPCS[j].group); NPCS.splice(j, 1); }
  for (var k = 0; k < window.MACHINES.length; k++) {
    window.MACHINES[k].broken = false;
    window.MACHINES[k].mesh.material = M.machine;
  }
}

/* ================= prompts ================= */
var CAB_MARK = null;
function cabMarkerPos() {
  var t = cabAvailable();
  if (!t) return null;
  return { x: -2.6, y: 2.6, z: t.group.position.z - 12.5 };
}
function updatePrompt() {
  if (MODE === 'cab') { $('#prompt').style.opacity = 0; return; }
  if (REST && MODE === 'station') {
    var rr = [[REST.bed, '🛏 نام (يخلّص اليوم)'], [REST.wardrobe, '👕 غيّر لبسك'], [REST.food, '🍽 كل (15 ج)']];
    for (var ri2 = 0; ri2 < rr.length; ri2++) {
      if (Math.hypot(rr[ri2][0].x - player.pos.x, rr[ri2][0].z - player.pos.z) < 2.0) {
        $('#prompt').textContent = rr[ri2][1];
        $('#prompt').style.opacity = 1;
        $('#btnAct').classList.add('on');
        return;
      }
    }
  }
  var cp = cabMarkerPos();
  if (cp) {
    if (!CAB_MARK) {
      CAB_MARK = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.icTrain, transparent: true, depthTest: false, depthWrite: false }));
      CAB_MARK.scale.set(0.72, 0.72, 1); CAB_MARK.renderOrder = 11; scene.add(CAB_MARK);
    }
    CAB_MARK.visible = true;
    CAB_MARK.position.set(cp.x, cp.y + Math.sin(performance.now() / 420) * 0.06, cp.z);
    var dd = Math.hypot(cp.x - player.pos.x, cp.z - player.pos.z);
    if (dd < 3.8) {
      $('#prompt').textContent = '🚆 اركب كابينة السواق';
      $('#prompt').style.opacity = 1;
      $('#btnAct').classList.add('on');
      return;
    }
  } else if (CAB_MARK) CAB_MARK.visible = false;
  var k = act.task ? null : nearestTask();
  var el = $('#prompt');
  if (k) {
    el.textContent = (k.type === 'dirt' ? '🧹 ' : k.type === 'fix' ? '🔧 ' : '🙋 ') + k.label;
    el.style.opacity = 1;
    $('#btnAct').classList.add('on');
  } else {
    el.style.opacity = 0;
    $('#btnAct').classList.toggle('on', !!act.task);
  }
}

/* ================= loop ================= */
function resize() {
  var w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px';
  renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

var clock = new THREE.Clock();
var hudTick = 0;
var FPS = { frames: 0, t: 0, val: 0 };
function tickFps(dt) { FPS.frames++; FPS.t += dt; if (FPS.t >= 0.5) { FPS.val = Math.round(FPS.frames / FPS.t); FPS.frames = 0; FPS.t = 0; } }
function step(dt) {
  if (MODE === 'cab') {
    if (!window.PAUSED) {
      updateCab(dt);
      updateTrains(dt);
      updateNPCs(dt);
      updateTasks(dt);
      updateEmergency(dt);
      updateEnergy(dt);
      updateClock(dt);
    }
    hudTick += dt;
    if (hudTick > 0.25) { hudTick = 0; hud(); }
    return;
  }
  if (!window.PAUSED) {
    updatePlayer(dt);
    updateTrains(dt);
    updateNPCs(dt);
    updateTasks(dt);
    updateEmployees(dt);
    updateEmergency(dt);
    updateEnergy(dt);
    updateAction(dt);
    updateClock(dt);
  }
  updateCamera(dt);
  updatePrompt();
  if (LIGHTS.fill) LIGHTS.fill.position.set(player.pos.x, 2.25, player.pos.z);
  hudTick += dt;
  if (hudTick > 0.25) { hudTick = 0; hud(); updateCompass(); }
}
function loop() {
  requestAnimationFrame(loop);
  var dt = Math.min(clock.getDelta(), 0.05);
  tickFps(dt);
  step(dt);
  renderer.render(scene, camera);
}

/* ================= boot ================= */
function setLoad(p, t) {
  $('#loadBar').style.width = (p * 100) + '%';
  if (t) $('#loadTxt').textContent = t;
}
function startGame() {
  Snd.init();
  $('#scrStart').classList.remove('on');
  $('#scrHow').classList.remove('on');
  $('#scrEnd').classList.remove('on');
  window.PAUSED = false;
  G.running = true; G.started = true;
  player.pos.set(0, 0, 28.5); player.speed = 0; player.yaw = Math.PI;
  updateCamera(0, true);
  clearTasks();
  emClear();
  for (var i = 0; i < Math.min(4, taskTarget()); i++) {
    var r = Math.random();
    if (r < 0.5) addDirt(); else if (r < 0.8) addFix(); else addHelp();
  }
  hud();
  toast('يوم ' + G.day + ' — ابدأ نضّف وصلّح', '#ffd98a');
}
function boot() {
  resize();
  buildStation();
  buildRestRoom();
  buildTrain(-1); buildTrain(1);
  buildTunnel();
  for (var ci = 0; ci < TRAINS.length; ci++) buildCabInterior(TRAINS[ci]);
  bindStick(); bindButtons();
  var sv = loadGame();
  if (sv) {
    G.day = sv.day; G.money = sv.money || 0; G.hour = sv.hour || 6;
    G.broom = sv.broom || 0; G.kit = sv.kit || 0; G.clothes = sv.clothes || 0;
    G.tasksDone = sv.tasksDone || 0; G.trips = sv.trips || 0; if (typeof sv.rep === 'number') EM.rep = sv.rep;
    if (typeof sv.station === 'number') G.station = sv.station;
    if (sv.unlocked) G.unlocked = sv.unlocked;
    if (sv.owned) G.owned = sv.owned;
    if (typeof sv.energy === 'number') G.energy = sv.energy;
    if (sv.emp) { EMP.cleaner = sv.emp.cleaner ? 1 : 0; EMP.clerk = sv.emp.clerk ? 1 : 0; EMP.tech = sv.emp.tech ? 1 : 0; }
    $('#btnStart').textContent = 'كمّل من يوم ' + G.day;
  }
  setLoad(0.1, 'بنحمّل المحطة…');
  Promise.all([
    loadEnv(),
    loadCharacters(function (p) { setLoad(0.15 + p * 0.75, 'بنحمّل الناس… ' + Math.round(p * 100) + '%'); })
  ])
    .then(function () {
      borrowClips();
      applyClothes();
      for (var ek2 = 0; ek2 < EXPANSION.length; ek2++) if (G.owned[EXPANSION[ek2].k]) buildExpansion(EXPANSION[ek2].k);
      applyStation(G.station);
      if (EMP.cleaner) spawnEmployee('cleaner');
      if (EMP.clerk) spawnEmployee('clerk');
      if (EMP.tech) spawnEmployee('tech');
      /* keep the daylight HDRI from washing the station out */
      scene.traverse(function (o) {
        if (o.material && o.material.isMeshStandardMaterial) {
          if (o.material.metalness > 0.5) o.material.envMapIntensity = 0.6;
          else o.material.envMapIntensity = 0.26;
        }
      });
      updateCamera(0, true);
      updateLighting();
      hud();
      setLoad(1, 'جاهز');
      setTimeout(function () {
        $('#scrLoad').classList.remove('on');
        $('#scrStart').classList.add('on');
      }, 240);
    })
    .catch(function (e) {
      $('#loadTxt').textContent = 'مشكلة في التحميل: ' + e.message;
    });
}

/* ---- ui wiring ---- */
$('#btnStart').addEventListener('click', function () { startGame(); });
$('#btnHow').addEventListener('click', function () { $('#scrStart').classList.remove('on'); $('#scrHow').classList.add('on'); });
$('#btnHowGo').addEventListener('click', function () { startGame(); });
$('#btnNext').addEventListener('click', function () { nextDay(); });
$('#btnAct').addEventListener('click', function () { tryInteract(); });
$('#btnPhone').addEventListener('click', function () { openShop(); });
(function bindCabButtons() {
  var thr = $('#btnThr'), brk = $('#btnBrk');
  thr.addEventListener('pointerdown', function (e) { e.preventDefault(); CAB.thr = 1; });
  var thrOff = function () { CAB.thr = 0; };
  thr.addEventListener('pointerup', thrOff); thr.addEventListener('pointerleave', thrOff); thr.addEventListener('pointercancel', thrOff);
  brk.addEventListener('pointerdown', function (e) { e.preventDefault(); CAB.brk = 1; });
  var brkOff = function () { CAB.brk = 0; };
  brk.addEventListener('pointerup', brkOff); brk.addEventListener('pointerleave', brkOff); brk.addEventListener('pointercancel', brkOff);
  $('#btnHorn').addEventListener('click', function () { Snd.horn(); });
  $('#btnExitCab').addEventListener('click', function () { exitCab(); });
})();
$('#shopClose').addEventListener('click', function () { $('#shop').classList.remove('on'); window.PAUSED = false; });
$('#dlgClose').addEventListener('click', function () { $('#dlg').classList.remove('on'); DLG.task = null; });
(function fillHow() {
  var steps = [
    'العصاية على الشمال بتمشي بيها، وزرار <i>جري</i> بيمشيك أسرع.',
    'لما تقرب من أي مهمة، زرار <i>تفاعل</i> بينوّر — دوس عليه.',
    '<i>🧹 تنضيف</i> الأرضية، <i>🔧 تصليح</i> مكنة التذاكر، و<i>🙋 مساعدة</i> راكب تايه.',
    'كل مهمة بتخلصها بتاخد فلوس. الوقت بيمشي من الصبح لليل.',
    'لما القطر يقف على الرصيف، اركب <i>كابينة السواق</i> وسوقه للمحطة اللي بعدها: الإشارة الحمرا افرمل عندها، ووقّف على العلامة.',
    'في طوارئ بتحصل في المحطة — الحقها بسرعة قبل الوقت ما يخلص.',
    'لما اليوم يخلص، يوم جديد بيبدأ بمهام أكتر.',
    'افتح <i>📱 الموبايل</i> وتشتري مكنسة أسرع، عدة أحسن، ولبس جديد.'
  ];
  var html = '';
  steps.forEach(function (t, i) { html += '<div class="howRow"><b>' + (i + 1) + '</b><span>' + t + '</span></div>'; });
  $('#howList').innerHTML = html;
})();

/* ---- debug / screenshot hooks ---- */

/* ================= real-input play harness (mobile 390x844) ================= */
function runPlay() {
  var out = [];
  var log = function (k, v) { out.push(k + '=' + v); var d = document.getElementById('loadTxt'); if (d) { d.style.display = 'block'; d.textContent = 'PLAY ' + out.join(' | '); } };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var pe = function (el, type, x, y, id) {
    var r = (el.getBoundingClientRect ? el.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 });
    var cx = x === undefined ? r.left + r.width / 2 : x, cy = y === undefined ? r.top + r.height / 2 : y;
    el.dispatchEvent(new PointerEvent(type, { pointerId: id || 3, clientX: cx, clientY: cy, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true }));
  };
  (async function () {
    await sleep(1500);
    var st = document.getElementById('btnStart');
    st.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await sleep(1200);
    log('started', !!G.running);

    /* joystick: push up (forward) — real pointer events, frames advanced by the clock */
    var stick = document.getElementById('stick');
    var r0 = stick.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    var p0 = [player.pos.x, player.pos.z];
    pe(stick, 'pointerdown', cx, cy, 11);
    pe(window, 'pointermove', cx, cy - 46, 11);
    __MT.ff(1.0);
    log('walking', player.char.walk ? (!player.char.walk.paused) : 'noanim');
    log('walk_t', player.char.walk ? player.char.walk.time.toFixed(2) : '-');
    pe(window, 'pointerup', cx, cy - 46, 11);
    __MT.ff(1.5);
    log('stopped_anim', player.char.walk ? (player.char.walk.paused + '@' + player.char.walk.time.toFixed(2)) : 'noanim');
    var moved = Math.hypot(player.pos.x - p0[0], player.pos.z - p0[1]);
    log('joystick_moved', moved.toFixed(2));

    /* run button */
    var rb = document.getElementById('btnRun');
    pe(rb, 'pointerdown'); log('run_on', IN.run); pe(rb, 'pointerup'); log('run_off', IN.run);

    /* interact with a real task (hold) */
    var t = TASKS.filter(function (q) { return q.type === 'dirt'; })[0];
    if (t) {
      player.pos.set(t.x, 0, t.z + 0.9); updateCamera(0, true);
      var m0 = G.money;
      var ab = document.getElementById('btnAct');
      pe(ab, 'pointerdown');
      __MT.ff(6);
      pe(ab, 'pointerup');
      __MT.ff(0.4);
      log('task_paid', G.money - m0);
    } else log('task_paid', 'no-task');

    /* phone shop open + buy broom (real clicks on the real UI) */
    document.getElementById('btnPhone').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    log('shop_open', document.getElementById('shop').classList.contains('on'));
    G.money = 400; hud();
    var row = document.querySelector('#shopList button[data-key="broom"]') || document.querySelectorAll('#shopList button')[0];
    if (row) row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    log('broom_bought', G.broom);
    document.getElementById('shopClose').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    log('shop_closed', !document.getElementById('shop').classList.contains('on'));

    /* walk to the rest room bed and sleep through the real interact */
    player.pos.set(REST.bed.x + 0.7, 0, REST.bed.z); updateCamera(0, true);
    pe(document.getElementById('btnAct'), 'pointerdown');
    __MT.ff(2.5);
    pe(document.getElementById('btnAct'), 'pointerup');
    __MT.ff(1.0);
    log('sleep_end_screen', document.getElementById('scrEnd').classList.contains('on'));
    document.getElementById('btnNext').dispatchEvent(new MouseEvent('click', { bubbles: true }));
    __MT.ff(1.0);
    log('next_day', G.day);
    log('saved_day', JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').day);
    log('fps', FPS.val);
  })();
}

window.__MT = {
  start: function () { startGame(); },
  state: function () {
    var cs = null;
    if (player.char) {
      var bb = new THREE.Box3().setFromObject(player.char.root);
      var sz = new THREE.Vector3(); bb.getSize(sz);
      cs = { kids: player.char.root.children.length, size: [+sz.x.toFixed(2), +sz.y.toFixed(2), +sz.z.toFixed(2)],
             min: [+bb.min.x.toFixed(2), +bb.min.y.toFixed(2), +bb.min.z.toFixed(2)],
             vis: player.char.root.visible, sc: +player.char.root.scale.x.toFixed(4) };
    }
    return { npcPos: NPCS.slice(0, 6).map(function (n) { return [+n.pos.x.toFixed(1), +n.pos.z.toFixed(1), +(n.char ? n.char.height : 0).toFixed(2), n.look, n.kind]; }), money: G.money, day: G.day, hour: +G.hour.toFixed(2), tasks: TASKS.length, npcs: NPCS.length,
      pos: [+player.pos.x.toFixed(1), +player.pos.z.toFixed(1)], ready: !!player.char, char: cs,
      chars: CHAR.map(function (c) { return c ? +c.scale.toFixed(4) : null; }),
      machines: window.MACHINES.length, anim: player.char && player.char.walk ? { paused: player.char.walk.paused, t: +player.char.walk.time.toFixed(2), sp: +player.speed.toFixed(2), jx: +IN.jx.toFixed(2) } : null, parts: (function () { var a = []; if (CHAR[0]) CHAR[0].root.traverse(function (o) { if (o.isMesh || o.isSkinnedMesh) a.push((o.name || '?') + '|' + ((o.material && o.material.name) || '?') + '|' + (o.material && o.material.color ? o.material.color.getHexString() : '-')); }); return a; })(), clipNames: CHAR.map(function (c) { return c ? Object.keys(c.clips) : null; }), lights: (function () { var q = 0; scene.traverse(function (o) { if (o.isLight) q++; }); return q; })(), fps: FPS.val, tris: renderer.info.render.triangles, calls: renderer.info.render.calls };
  },
  teleport: function (x, z, yaw) { player.pos.set(x, 0, z); if (yaw !== undefined) CAM.yaw = yaw; updateCamera(0, true); },
  setHour: function (h) { G.hour = h; updateLighting(); hud(); },
  cam: function (yaw, dist, height) { if (yaw !== undefined) CAM.yaw = yaw; if (dist) CAM.dist = dist; if (height) CAM.height = height; updateCamera(0, true); },
  ff: function (sec) { var n = Math.min(1200, Math.round(sec / 0.033)); for (var i = 0; i < n; i++) step(0.033); renderer.render(scene, camera); },
  money: function (n) { G.money = n; hud(); },
  save: function () { saveGame(); return true; },
  play: function () { runPlay(); },
  crowd: function (n) {
    var c = 0;
    for (var i = 0; i < (n || 4); i++) {
      spawnNPC({ x: -6 + rnd(-1.6, 1.6), z: 4 + i * 2.4, kind: "pax", side: 0, model: i % CHAR.length });
      c++;
    }
    return c;
  },
  look: function (i) {
    var n = NPCS[i]; if (!n) return null;
    player.pos.set(n.pos.x, 0, n.pos.z + 2.9);
    CAM.yaw = 0; CAM.dist = 1.9; CAM.height = 0.35;
    updateCamera(0, true);
    return [+n.pos.x.toFixed(2), +n.pos.z.toFixed(2), n.look, n.char ? n.char.height : 0];
  },
  view: function (px, py, pz, tx, ty, tz) { CAM.free = true; camera.position.set(px, py, pz); camera.lookAt(new THREE.Vector3(tx, ty, tz)); return true; },
  unfree: function () { CAM.free = false; updateCamera(0, true); return true; },
  npc: function (i) {
    var n = NPCS[i]; if (!n) return null;
    return { pos: [+n.pos.x.toFixed(2), +n.pos.z.toFixed(2)], yaw: +n.yaw.toFixed(2), model: n.model,
      h: +(n.char && n.char.height || 0).toFixed(2), state: n.state, speed: +n.speed.toFixed(2),
      walk: n.char && n.char.walk ? { paused: n.char.walk.paused, t: +n.char.walk.time.toFixed(2), w: +n.char.walk.weight.toFixed(2) } : null,
      runw: n.char && n.char.run ? +n.char.run.weight.toFixed(2) : null,
      idle: n.char && n.char.idle ? { w: +n.char.idle.weight.toFixed(2), paused: n.char.idle.paused } : null,
      stand: n.char && n.char.stand ? +n.char.stand.weight.toFixed(2) : null };
  },
  charInfo: function (which) {
    var c = (which === -1 || which === undefined) ? (player.char ? player.char.root : null) : (NPCS[which] ? NPCS[which].char.root : null);
    if (!c) return null;
    c.updateMatrixWorld(true);
    var bb = new THREE.Box3().setFromObject(c), out = { bb: [+bb.min.x.toFixed(2), +bb.min.y.toFixed(2), +bb.min.z.toFixed(2), +bb.max.x.toFixed(2), +bb.max.y.toFixed(2), +bb.max.z.toFixed(2)], sc: +c.scale.x.toFixed(3), vis: c.visible, meshes: [] };
    c.traverse(function (o) { if (o.isMesh || o.isSkinnedMesh) out.meshes.push({ n: o.name, vis: o.visible, skin: !!o.isSkinnedMesh, mat: o.material && o.material.type, op: o.material && o.material.opacity, tr: o.material && o.material.transparent, side: o.material && o.material.side, col: o.material && o.material.color && o.material.color.getHexString(), map: !!(o.material && o.material.map), vc: !!(o.material && o.material.vertexColors) }); });
    return out;
  },
  add: function (m, kid, dx) { var n = spawnNPC({ x: player.pos.x + 1.4 + (dx || 0), z: player.pos.z - 2.4, kind: 'pax', side: 0, model: m, kid: !!kid }); return NPCS.length - 1; },
  boneInfo: function (i) {
    var n = NPCS[i]; if (!n || !n.char) return null;
    var root = n.char.root, out = { bones: 0, hips: null, head: null, meshes: [], minY: 999, maxY: -999 };
    root.updateMatrixWorld(true);
    var v = new THREE.Vector3();
    root.traverse(function (o) {
      if (o.isBone) {
        out.bones++;
        v.setFromMatrixPosition(o.matrixWorld);
        if (/Hips$/.test(o.name)) out.hips = [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];
        if (/Head$/.test(o.name)) out.head = [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)];
        if (v.y < out.minY) out.minY = +v.y.toFixed(2);
        if (v.y > out.maxY) out.maxY = +v.y.toFixed(2);
      }
      if (o.isSkinnedMesh) out.meshes.push({ n: o.name, vis: o.visible, sc: +o.getWorldScale(new THREE.Vector3()).x.toFixed(3) });
    });
    out.group = [+n.group.position.x.toFixed(2), +n.group.position.y.toFixed(2), +n.group.position.z.toFixed(2)];
    return out;
  },
  load: function () { return loadGame(); },
  spawn: function (type) { if (type === 'dirt') return addDirt(); if (type === 'fix') return addFix(); return addHelp(); },
  train: function (side) { var t = TRAINS[side < 0 ? 0 : 1]; t.state = 'arriving'; t.group.visible = true; t.z = side < 0 ? -30 : 30; },
  dialog: function () { var k = TASKS.filter(function (t) { return t.type === 'help'; })[0]; if (k) openDialog(k); return !!k; },
  shop: function () { openShop(); },
  nextDay: function () { endDay(); },
  cab: function () { var t = cabAvailable(); if (t) { enterCab(t); return true; } return false; },
  forceCab: function () { var t = TRAINS[0]; t.state = 'dwell'; t.group.visible = true; t.z = 0; t.group.position.z = 0; enterCab(t); return true; },
  drive: function (sec, thr, brk) {
    CAB.thr = thr ? 1 : 0; CAB.brk = brk ? 1 : 0;
    var n = Math.round(sec / 0.033);
    for (var i = 0; i < n; i++) updateCab(0.033);
    CAB.thr = 0; CAB.brk = 0;
    renderer.render(scene, camera);
    return { v: +CAB.v.toFixed(2), z: +CAB.train.group.position.z.toFixed(1), state: CAB.state };
  },
  exitCab: function () { exitCab(); },
  selftest: function () {
    var out = [];
    function log(k, v) { out.push(k + '=' + v); }
    try {
      startGame();
      log('started', G.running);
      log('tasks', TASKS.length);
      /* task interaction */
      var t = addDirt();
      player.pos.set(t.x + 0.4, 0, t.z + 0.4);
      var before = G.money;
      tryInteract();
      for (var i = 0; i < 130; i++) updateAction(0.033);
      log('dirt_money', G.money - before);
      log('tasks_after', TASKS.length);
      /* help dialog */
      var h = addHelp();
      if (h) {
        player.pos.set(h.x + 0.3, 0, h.z + 0.3);
        tryInteract();
        log('dlg_open', $('#dlg').classList.contains('on'));
        var b4 = G.money;
        answerDlg(h.data.c);
        log('help_money', G.money - b4);
      }
      /* cab */
      var ct = TRAINS[0];
      ct.state = 'dwell'; ct.group.visible = true; ct.z = 0; ct.group.position.z = 0;
      player.pos.set(-5.0, 0, -12.0);
      tryInteract();
      log('mode', MODE);
      var m0 = G.money;
      CAB.thr = 1;
      for (var j = 0; j < 420; j++) updateCab(0.033);
      CAB.thr = 0; CAB.brk = 1;
      for (var k = 0; k < 420; k++) updateCab(0.033);
      CAB.brk = 0;
      log('cab_state', CAB.state);
      log('cab_z', Math.round(ct.group.position.z));
      log('cab_money', G.money - m0);
      exitCab();
      log('mode_after_exit', MODE);
      log('saved', !!localStorage.getItem(SAVE_KEY));
      /* train arrival spawns passengers */
      var beforeN = NPCS.length;
      TRAINS[1].state = 'arriving'; TRAINS[1].group.visible = true; TRAINS[1].z = 12;
      for (var m = 0; m < 120; m++) updateTrains(0.033);
      for (var m2 = 0; m2 < 60; m2++) updateNPCs(0.033);
      log('train_state', TRAINS[1].state);
      log('pax', NPCS.length - beforeN);
      /* day end + next day */
      G.hour = 21.98;
      updateClock(0.6);
      log('end_shown', $('#scrEnd').classList.contains('on'));
      var d0 = G.day;
      nextDay();
      log('day_after', G.day - d0);
      log('tasks_new_day', TASKS.length);
      /* save roundtrip */
      saveGame();
      var sv = loadGame();
      log('save_day', sv && sv.day === G.day);
      log('save_money', sv && sv.money === G.money);
      /* employees */
      G.money = 500; hud();
      hireEmployee('cleaner');
      log('emp_hired', EMP.cleaner + '/' + EMPS.length);
      var d2 = addDirt();
      d2.x = EMPS[0].npc.pos.x + 0.5; d2.z = EMPS[0].npc.pos.z + 0.5;
      var m1 = G.money;
      for (var q1 = 0; q1 < 900; q1++) updateEmployees(0.033);
      log('emp_worked', (G.money - m1) > 0 && TASKS.indexOf(d2) < 0);
      /* expansion */
      buyExpansion('kiosk');
      log('exp_owned', !!G.owned.kiosk);
      /* stations */
      G.unlocked[1] = 1; travelTo(1);
      log('station', G.station + '/' + STATIONS[G.station].name);
      /* rest */
      G.energy = 20; eatFood();
      log('eat_energy', G.energy);
      G.hour = 12; sleepInBed();
      log('sleep_endday', $('#scrEnd').classList.contains('on'));
    } catch (e) { log('ERROR', e.message); }
    return out.join(' | ');
  },
  em: function () { spawnEmergency(); return !!EM.active; },
  emState: function () { return EM.active ? { t: EM.active.type.k, left: +EM.active.left.toFixed(1), prog: +EM.active.prog.toFixed(2), x: EM.active.x, z: EM.active.z } : null; },
  cabState: function () { return { mode: MODE, v: +CAB.v.toFixed(2), z: CAB.train ? +CAB.train.group.position.z.toFixed(1) : null, st: CAB.state, sig: SIGNALS.map(function (s) { return s.red ? 'R' : 'G'; }) }; }
};


/* ================= tunnel + next station ================= */
var MODE = 'station';
var TUN = { zStart: -34, zEnd: -280, platZ0: -206, platZ1: -164, stopCenter: -184, bufferZ: -262 };
var TUNNEL = new THREE.Group();
var SIGNALS = [];
var TUN_LIGHTS = [];

function buildTunnel() {
  var len = TUN.zStart - TUN.zEnd;
  var midZ = (TUN.zStart + TUN.zEnd) / 2;
  var conc = new THREE.MeshStandardMaterial({ map: rep(TX.conc, 8, 46), roughness: 0.95, color: 0x5f5d58 });
  var dark = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.9 });
  /* bed */
  var bed = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.3, len), conc);
  bed.position.set(0, -1.42, midZ); TUNNEL.add(bed);
  /* rails for both tracks */
  [-1.85, 1.85].forEach(function (cx) {
    [-0.72, 0.72].forEach(function (o) {
      var r = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, len), M.rail);
      r.position.set(cx + o, -1.08, midZ); TUNNEL.add(r);
    });
  });
  /* walls */
  function wallSeg(x, z0, z1) {
    var w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, Math.abs(z1 - z0)), conc);
    w.position.set(x, 0.9, (z0 + z1) / 2); TUNNEL.add(w);
  }
  wallSeg(4.0, TUN.zStart, TUN.zEnd);
  wallSeg(-4.0, TUN.zStart, TUN.platZ1);
  wallSeg(-4.0, TUN.platZ0, TUN.zEnd);
  /* ceiling */
  var ceil = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.3, len), dark);
  ceil.position.set(0, 3.4, midZ); TUNNEL.add(ceil);
  /* light strips */
  var stripMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0cc, emissiveIntensity: 1.6, roughness: 0.5 });
  for (var z = TUN.zStart - 6; z > TUN.zEnd; z -= 8) {
    var st = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.4), stripMat);
    st.position.set(0, 3.24, z); TUNNEL.add(st);
  }
  /* a few real lights so the tunnel is not pitch black */
  /* no point lights down the tunnel: the emissive strips carry it and the cab lamp
     lights the driver. Eight extra lights were costing every fragment in the game. */
  /* signals */
  var glowTex = tex(64, 64, function (g) {
    var grd = g.createRadialGradient(32, 32, 1, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,.95)'); grd.addColorStop(0.35, 'rgba(255,255,255,.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  }, 1, 1);
  [-62, -104, -146].forEach(function (sz) {
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 8), M.darkSteel);
    pole.position.set(-3.55, -0.1, sz); TUNNEL.add(pole);
    var boxM = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.3), M.black);
    boxM.position.set(-3.55, 2.5, sz); TUNNEL.add(boxM);
    var redM = new THREE.MeshStandardMaterial({ color: 0x5a1410, emissive: 0xff2a1a, emissiveIntensity: 0.0, roughness: 0.5 });
    var grnM = new THREE.MeshStandardMaterial({ color: 0x0f4a24, emissive: 0x2fd67a, emissiveIntensity: 0.0, roughness: 0.5 });
    var rl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), redM);
    rl.position.set(-3.55, 2.75, sz - 0.16); TUNNEL.add(rl);
    var gl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), grnM);
    gl.position.set(-3.55, 2.28, sz - 0.16); TUNNEL.add(gl);
    var rg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff3020, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    rg.scale.set(1.1, 1.1, 1); rg.position.set(-3.55, 2.75, sz - 0.2); TUNNEL.add(rg);
    var gg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x39ff8a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    gg.scale.set(1.1, 1.1, 1); gg.position.set(-3.55, 2.28, sz - 0.2); TUNNEL.add(gg);
    SIGNALS.push({ z: sz, red: false, checked: false, redMat: redM, grnMat: grnM, redGlow: rg, grnGlow: gg });
  });
  /* next station platform */
  var pz0 = TUN.platZ0, pz1 = TUN.platZ1;
  var platMat = new THREE.MeshStandardMaterial({ map: rep(TX.floor, 5, 8), roughness: 0.42, metalness: 0.12, color: 0xadaba3 });
  var plat = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, Math.abs(pz1 - pz0)), platMat);
  plat.position.set(-6.5, -0.2, (pz0 + pz1) / 2); TUNNEL.add(plat);
  var pwall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, Math.abs(pz1 - pz0)), new THREE.MeshStandardMaterial({ map: rep(TX.wall, 10, 2), roughness: 0.6, color: 0xb2afa5 }));
  pwall.position.set(-9.4, 1.0, (pz0 + pz1) / 2); TUNNEL.add(pwall);
  var pceil = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.3, Math.abs(pz1 - pz0)), dark);
  pceil.position.set(-6.5, 3.5, (pz0 + pz1) / 2); TUNNEL.add(pceil);
  var tac = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, Math.abs(pz1 - pz0)), new THREE.MeshStandardMaterial({ map: rep(TX.tactile, 1, 18), roughness: 0.8 }));
  tac.position.set(-3.95, 0.02, (pz0 + pz1) / 2); TUNNEL.add(tac);
  /* platform lights */
  for (var pzz = pz0 + 8; pzz < pz1; pzz += 22) {
    var st2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.4), stripMat);
    st2.position.set(-6.2, 3.35, pzz); TUNNEL.add(st2);
  }
  /* station name + stop mark */
  var nm = plane(3.0, 0.95, M.signBoard, -9.15, 2.5, (pz0 + pz1) / 2, 0, Math.PI / 2, 0);
  TUNNEL.remove(nm); scene.remove(nm);
  var nm2 = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.95), M.signBoard);
  nm2.position.set(-9.15, 2.5, (pz0 + pz1) / 2); nm2.rotation.y = Math.PI / 2; TUNNEL.add(nm2);
  var mark = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ color: 0xffd400, roughness: 0.7 }));
  mark.position.set(-3.55, 0.02, TUN.stopCenter); mark.rotation.x = -Math.PI / 2; TUNNEL.add(mark);
  /* approach signage so the station reads from the tunnel */
  var appr = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshStandardMaterial({ map: textBoard(512, 160, '#0f3f75', '#ffffff', ['المحطة الجاية', 'دار السلام']), emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.6 }));
  appr.position.set(-3.9, 2.7, TUN.platZ1 + 26); appr.rotation.y = Math.PI / 2; TUNNEL.add(appr);
  var stopSign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5), new THREE.MeshStandardMaterial({ map: textBoard(512, 180, '#7a1f2e', '#ffffff', ['قف هنا']), emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.6 }));
  stopSign.position.set(-3.9, 2.0, TUN.stopCenter); stopSign.rotation.y = Math.PI / 2; TUNNEL.add(stopSign);
  /* buffer stop at the end of the line */
  var buf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.5), new THREE.MeshStandardMaterial({ color: 0x9a2b22, roughness: 0.8 }));
  buf.position.set(-1.85, -0.5, TUN.bufferZ); TUNNEL.add(buf);
  var bufLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a1410, emissive: 0xff2a1a, emissiveIntensity: 1.2 }));
  bufLamp.position.set(-1.85, 0.5, TUN.bufferZ + 0.2); TUNNEL.add(bufLamp);
  /* end cap */
  var cap = new THREE.Mesh(new THREE.BoxGeometry(8.2, 5, 0.5), dark);
  cap.position.set(0, 0.9, TUN.zEnd - 0.2); TUNNEL.add(cap);
  TUNNEL.visible = false;
  scene.add(TUNNEL);
}

/* ================= cab interior ================= */
function buildCabInterior(t) {
  var g = new THREE.Group();
  var bodyMat = new THREE.MeshStandardMaterial({ color: 0x30363d, roughness: 0.6, metalness: 0.3 });
  var panelMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.75, metalness: 0.2 });
  /* floor + ceiling + side walls */
  var fl = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 2.6), panelMat); fl.position.set(0, 0.52, -12.9); g.add(fl);
  var ce = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 2.6), panelMat); ce.position.set(0, 3.06, -12.9); g.add(ce);
  [-1.22, 1.22].forEach(function (x) {
    var w = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 2.6), bodyMat);
    w.position.set(x, 1.74, -12.9); g.add(w);
  });
  /* dashboard */
  var dash = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.62, 0.5), panelMat);
  dash.position.set(0, 1.14, -13.72); g.add(dash);
  var dashTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.09, 0.64), bodyMat);
  dashTop.position.set(0, 1.47, -13.78); g.add(dashTop);
  /* thin front frame around the windscreen */
  var frT = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.14), bodyMat); frT.position.set(0, 3.0, -14.05); g.add(frT);
  [-1.15, 1.15].forEach(function (x) {
    var p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.7, 0.14), bodyMat);
    p.position.set(x, 2.0, -14.05); g.add(p);
  });
  /* windscreen */
  var ws = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.1), new THREE.MeshStandardMaterial({ color: 0x9fc3d8, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.4, side: THREE.DoubleSide }));
  ws.position.set(0, 2.15, -14.12); g.add(ws);
  /* speedo panel */
  var spTex = tex(256, 128, function (gg, w, h) {
    gg.fillStyle = '#07110c'; gg.fillRect(0, 0, w, h);
    gg.strokeStyle = '#1f5c3a'; gg.lineWidth = 3; gg.strokeRect(3, 3, w - 6, h - 6);
    gg.fillStyle = '#5ce89a'; gg.font = '800 34px monospace'; gg.textAlign = 'center';
    gg.fillText('READY', w / 2, h / 2 + 10);
  }, 1, 1);
  var sp = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.28), new THREE.MeshBasicMaterial({ map: spTex }));
  sp.position.set(-0.62, 1.62, -13.72); sp.rotation.x = -0.35; g.add(sp);
  /* levers */
  function lever(x, col) {
    var grp = new THREE.Group();
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x8b939b, roughness: 0.5, metalness: 0.7 }));
    grp.add(base);
    var knob = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, emissive: col, emissiveIntensity: 0.08 }));
    knob.position.y = 0.11; grp.add(knob);
    grp.position.set(x, 1.42, -13.62);
    g.add(grp);
    return grp;
  }
  var thrLever = lever(0.98, 0xffb347);
  var brkLever = lever(0.78, 0xd0453a);
  /* seat */
  var seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.52), new THREE.MeshStandardMaterial({ color: 0x232a31, roughness: 0.9 }));
  seat.position.set(0.55, 0.94, -12.55); g.add(seat);
  var back = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.12), new THREE.MeshStandardMaterial({ color: 0x232a31, roughness: 0.9 }));
  back.position.set(0.55, 1.28, -12.3); g.add(back);
  /* interior lamp */
  var lamp = new THREE.PointLight(0xffe9c6, 1.6, 4, 1.4);
  lamp.position.set(0, 2.8, -13.0); g.add(lamp);
  t.group.add(g);
  t.cab = { group: g, thrLever: thrLever, brkLever: brkLever };
}

/* ================= driving ================= */
var CAB = { train: null, v: 0, thr: 0, brk: 0, state: 'idle', msgT: 0 };

function cabAvailable() {
  for (var i = 0; i < TRAINS.length; i++) {
    var t = TRAINS[i];
    if (t.side < 0 && t.state === 'dwell') return t;
  }
  return null;
}
function cabPos(t) { return { x: -1.85, z: t.group.position.z - 13.9 }; }

function resetSignals() {
  for (var i = 0; i < SIGNALS.length; i++) {
    var sg = SIGNALS[i];
    sg.red = Math.random() < (i === SIGNALS.length - 1 ? 0.18 : 0.4);
    sg.checked = false;
    sg.redMat.emissiveIntensity = sg.red ? 2.2 : 0.0;
    sg.grnMat.emissiveIntensity = sg.red ? 0.0 : 1.8;
    sg.redGlow.material.opacity = sg.red ? 0.95 : 0;
    sg.grnGlow.material.opacity = sg.red ? 0 : 0.9;
  }
}
function cabMsg(txt, sec) {
  var el = $('#cabMsg');
  el.textContent = txt; el.classList.add('on');
  clearTimeout(el._t);
  el._t = setTimeout(function () { el.classList.remove('on'); }, (sec || 3) * 1000);
}
function enterCab(t) {
  if (MODE === 'cab' || !t) return;
  MODE = 'cab';
  CAB.train = t; CAB.v = 0; CAB.thr = 0; CAB.brk = 0; CAB.state = 'driving';
  t.state = 'manual';
  trainDoorOpen(t, 0);
  TUNNEL.visible = true;
  resetSignals();
  player.group.visible = false;
  $('#cabHud').classList.add('on');
  $('#stick').style.display = 'none'; $('#btnRun').style.display = 'none';
  $('#btnAct').style.display = 'none'; $('#compass').style.display = 'none';
  $('#prompt').style.opacity = 0; $('#hint').style.opacity = 0;
  cabMsg('دوس «بنزين» واطلع من المحطة. الإشارة الحمرا معناها افرمل واستنى.', 4.5);
  Snd.horn();
}
function exitCab() {
  if (MODE !== 'cab') return;
  var t = CAB.train;
  MODE = 'station';
  $('#cabHud').classList.remove('on');
  $('#stick').style.display = ''; $('#btnRun').style.display = '';
  $('#btnAct').style.display = ''; $('#compass').style.display = '';
  player.group.visible = true;
  if (t) {
    t.state = 'away'; t.group.visible = false; t.timer = rnd(10, 18);
    t.z = t.side < 0 ? -70 : 70; t.group.position.z = t.z;
  }
  CAB.train = null;
  player.pos.set(-5.4, 0, -12.5); player.speed = 0; player.yaw = 0; CAM.yaw = 0;
  updateCamera(0, true);
  TUNNEL.visible = false;
  saveGame();
}
function cabPenalty(amount, msg) {
  G.money = Math.max(0, G.money - amount);
  hud(); saveGame();
  toast(msg + ' −' + amount + ' جنيه', '#ff8a80');
  Snd.bad();
}
function cabSuccess() {
  CAB.state = 'done';
  var pay = 60;
  earn(pay);
  G.trips = (G.trips || 0) + 1;
  hud(); saveGame();
  toast('وقفة صح! +' + pay + ' جنيه', '#7ee0a3');
  cabMsg('وقفة ممتازة — الناس نزلت وركبت. تقدر تنزل ترجع شغلك في المحطة.', 6);
  Snd.coin();
  /* passengers at the next station */
  for (var i = 0; i < 3; i++) {
    spawnNPC({ x: -6.0, z: TUN.platZ0 + 8 + i * 6, kind: 'pax', side: 0, model: ri(0, 2) });
  }
}
function updateCab(dt) {
  var t = CAB.train;
  if (!t) return;
  if (CAB.state === 'driving') {
    var acc = 1.25 * CAB.thr - 2.6 * CAB.brk;
    CAB.v += acc * dt;
    if (CAB.thr < 0.05 && CAB.brk < 0.05) CAB.v -= CAB.v * 0.12 * dt;
    CAB.v = clamp(CAB.v, 0, 24);
    t.z -= CAB.v * dt;
    t.group.position.z = t.z;
  }
  var frontZ = t.z - 13.9;
  camera.position.set(t.group.position.x + 0.55, 1.75 + Math.sin(performance.now() / 240) * CAB.v * 0.0014, frontZ + 0.78);
  camera.lookAt(t.group.position.x + 0.42, 1.68, frontZ - 32);
  /* levers */
  if (t.cab) {
    t.cab.thrLever.rotation.x = -CAB.thr * 0.7;
    t.cab.brkLever.rotation.x = -CAB.brk * 0.7;
  }
  /* signals */
  for (var i = 0; i < SIGNALS.length; i++) {
    var sg = SIGNALS[i];
    if (!sg.checked && frontZ < sg.z) {
      sg.checked = true;
      if (sg.red && CAB.v > 1.2) cabPenalty(25, 'عديت الإشارة الحمرا');
      else if (sg.red) cabMsg('وقفت عند الإشارة الحمرا — تمام', 2.5);
    }
  }
  /* hud */
  var dist = t.z - TUN.stopCenter;
  $('#cabSpeed').textContent = Math.round(CAB.v * 3.6);
  $('#cabDist').textContent = dist > 0 ? Math.round(dist) : 'فاتت';
  $('#thrBar').style.width = (CAB.thr * 100) + '%';
  $('#brkBar').style.width = (CAB.brk * 100) + '%';
  var nxt = null;
  for (var j = 0; j < SIGNALS.length; j++) if (!SIGNALS[j].checked) { nxt = SIGNALS[j]; break; }
  var sigEl = $('#cabSignal');
  if (nxt) {
    sigEl.className = 'cbox' + (nxt.red ? ' red' : '');
    $('#cabSigTxt').textContent = nxt.red ? 'إشارة حمرا — افرمل' : 'إشارة خضرا';
  } else {
    sigEl.className = 'cbox';
    $('#cabSigTxt').textContent = 'الطريق فاضي';
  }
  /* stop logic */
  if (CAB.state === 'driving') {
    if (Math.abs(dist) <= 4.0 && CAB.v < 0.3) cabSuccess();
    else if (dist < -9) {
      CAB.state = 'done';
      cabPenalty(30, 'عديت الرصيف');
      cabMsg('عديت الرصيف. تقدر تنزل وتجرب تاني بعدين.', 5);
    } else if (t.z < -244) {
      CAB.state = 'done';
      CAB.v = 0;
      cabPenalty(50, 'خبطت في آخر الخط');
      cabMsg('خبطت في سد الخط. انزل وارجع شغلك.', 5);
    } else if (dist < 25 && dist > 0 && CAB.v > 9) {
      if (!CAB.warned) { CAB.warned = true; cabMsg('المحطة قربت — ابدأ تفرمل', 2.5); }
    }
  }
}

/* ---- url params for testing ---- */
function urlParams() {
  var q = {}, parts = (location.search || '').replace(/^\?/, '').split('&');
  for (var i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    var kv = parts[i].split('=');
    q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
  }
  return q;
}
var Q = urlParams();
boot();
loop();
var autoTries = 0;
var autoTimer = setInterval(function () {
  autoTries++;
  if (!Q.auto || G.started || autoTries > 150) { clearInterval(autoTimer); return; }
  if (!player.char || !$('#scrStart').classList.contains('on')) return;
  clearInterval(autoTimer);
  {
    startGame();
    if (Q.money) { G.money = +Q.money; hud(); }
    if (Q.hour) { G.hour = +Q.hour; updateLighting(); hud(); }
    if (Q.t) { var tp = Q.t.split(','); player.pos.set(+tp[0], 0, +tp[1]); updateCamera(0, true); }
    if (Q.cam) { var cp = Q.cam.split(','); CAM.yaw = +cp[0]; CAM.dist = +cp[1] || CAM.dist; CAM.height = +cp[2] || CAM.height; updateCamera(0, true); }
    if (Q.spawn) { for (var si = 0; si < +Q.spawn; si++) __MT.spawn(); }
    if (Q.train) __MT.train(+Q.train);
    if (Q.ff) __MT.ff(+Q.ff);
    if (Q.shop) __MT.shop();
    if (Q.dlg) __MT.dialog();
    if (Q.em) { __MT.em(); if (Q.emff) __MT.ff(+Q.emff); }
    if (Q.own) Q.own.split(',').forEach(function (k) { G.owned[k] = 1; buildExpansion(k); });
    if (Q.stat) { travelTo(+Q.stat); }
    if (Q.tun) TUNNEL.visible = true;
    if (Q.selftest) { var r = __MT.selftest(); var d = document.getElementById('loadTxt'); d.textContent = 'TEST ' + r; d.style.display='block'; }
    if (Q.cab) { __MT.forceCab(); if (Q.drive) __MT.drive(+Q.drive, true, false); if (Q.brake) __MT.drive(+Q.brake, false, true); }
    if (Q.crowd) __MT.crowd(+Q.crowd);
    if (Q.look !== undefined) { var lk = __MT.look(+Q.look); if (Q.dbg) { var dl = document.getElementById('loadTxt'); dl.textContent = 'LOOK ' + JSON.stringify(lk); } }
    if (Q.play) setTimeout(runPlay, 300);
    if (Q.dbg) setInterval(function () { var d = document.getElementById('loadTxt'); if (d) d.textContent = 'DBG ' + JSON.stringify(__MT.state()); }, 400);
  }
}, 150);
})();
