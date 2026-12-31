/* حارس البوابة 3D — MAZZIX engine build (stage A) */
(function () {
'use strict';
window.__ERR = '';
window.addEventListener('error', function (e) {
  window.__ERR = (e.message || '') + ' @' + (e.lineno || '');
  document.title = 'ERR ' + window.__ERR;
});
var $ = function (s) { return document.querySelector(s); };
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var rnd = function (a, b) { return a + Math.random() * (b - a); };
var ri = function (a, b) { return Math.floor(rnd(a, b + 1)); };
var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };

var canvas = $('#view');
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.5;
renderer.shadowMap.enabled = false;

var scene = new THREE.Scene();
scene.background = new THREE.Color(0x04070b);
scene.fog = new THREE.Fog(0x05080d, 5.5, 24);

var camera = new THREE.PerspectiveCamera(74, 1, 0.05, 120);
var CAM = { pos: new THREE.Vector3(0, 1.60, 0), look: new THREE.Vector3(0.0, 1.42, 2.60) };
function applyCam() { camera.position.copy(CAM.pos); camera.lookAt(CAM.look); }

/* ---------- نسيج من كانفس ---------- */
function tex(w, h, draw, rx, ry, srgb) {
  var c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (rx) t.repeat.set(rx, ry || rx);
  if (srgb !== false) t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
function noise(g, w, h, n, a, light) {
  for (var i = 0; i < n; i++) {
    var v = light ? 255 : 0;
    g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (Math.random() * a) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}
var TEX = {};
/* أسفلت بارد بخطوط رصيف */
TEX.asphalt = tex(256, 256, function (g, w, h) {
  g.fillStyle = '#191d22'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 3200; i++) {
    var s = 45 + Math.random() * 55 | 0;
    g.fillStyle = 'rgba(' + s + ',' + (s + 3) + ',' + (s + 7) + ',' + (0.12 + Math.random() * 0.3) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
  }
  for (var j = 0; j < 26; j++) {
    g.strokeStyle = 'rgba(10,12,15,.35)'; g.lineWidth = 1 + Math.random() * 2;
    g.beginPath(); var x = Math.random() * w, y = Math.random() * h;
    g.moveTo(x, y); g.lineTo(x + rnd(-40, 40), y + rnd(-40, 40)); g.stroke();
  }
}, 5, 8);
/* بلاط رصيف */
TEX.pave = tex(256, 256, function (g, w, h) {
  g.fillStyle = '#4a4640'; g.fillRect(0, 0, w, h);
  for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
    var v = 96 + Math.random() * 26 | 0;
    g.fillStyle = 'rgb(' + v + ',' + (v - 6) + ',' + (v - 14) + ')';
    g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
  }
  g.strokeStyle = 'rgba(28,26,24,.85)'; g.lineWidth = 2;
  for (var i = 0; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke();
    g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke();
  }
  noise(g, w, h, 700, 0.14);
}, 6, 2);
/* خرسانة الحيطة */
TEX.concrete = tex(256, 256, function (g, w, h) {
  g.fillStyle = '#6d6a63'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 1400; i++) {
    var v = 120 + Math.random() * 60 | 0;
    g.fillStyle = 'rgba(' + v + ',' + (v - 3) + ',' + (v - 9) + ',' + (0.06 + Math.random() * 0.2) + ')';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 9, 0, 6.3); g.fill();
  }
  /* بقع ووسخ */
  for (var j = 0; j < 22; j++) {
    g.fillStyle = 'rgba(60,56,50,' + (0.04 + Math.random() * 0.1) + ')';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 0, 6.3); g.fill();
  }
  noise(g, w, h, 1500, 0.12);
}, 3, 1.4);
/* حجر جيري للأعمدة */
TEX.stone = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#7d7970'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 900, 0.18);
}, 1, 2);
/* معدن مطلي */
TEX.metal = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#33383d'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 400; i++) {
    g.strokeStyle = 'rgba(150,160,170,' + (0.03 + Math.random() * 0.1) + ')'; g.lineWidth = Math.random() * 1.4;
    var y = Math.random() * h;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + rnd(-2, 2)); g.stroke();
  }
  noise(g, w, h, 500, 0.2, true);
}, 2, 2);
/* لوحة اسم الكومباوند */
TEX.compoundSign = tex(512, 160, function (g, w, h) {
  g.fillStyle = '#10161d'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#b99a5e'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14);
  g.fillStyle = '#e9dcc0'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 46px Tahoma,Arial';
  g.fillText('كومباوند النخيل', w / 2, 58);
  g.fillStyle = '#b99a5e'; g.font = 'bold 26px Tahoma,Arial';
  g.fillText('بوابة ٢ — أمن ٢٤ ساعة', w / 2, 112);
}, 1, 1);
/* لافتة الكشك اللي قصاد البوابة */
TEX.shopSign = tex(256, 128, function (g, w, h) {
  g.fillStyle = '#1b2a1c'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe07a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 38px Tahoma,Arial'; g.fillText('بقالة النور', w / 2, 46);
  g.fillStyle = '#9fd48a'; g.font = 'bold 22px Tahoma,Arial'; g.fillText('شغال لحد ٢ ص', w / 2, 92);
}, 1, 1);
/* ظل ناعم */
TEX.shadow = tex(64, 64, function (g, w, h) {
  var gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(0.55, 'rgba(0,0,0,.26)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, 1, 1, false);
/* هالة لمبة */
TEX.glow = tex(64, 64, function (g, w, h) {
  var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,226,170,.95)'); gr.addColorStop(0.28, 'rgba(255,198,110,.45)');
  gr.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, 1, 1, false);
/* نافذة مبنى مولّعة */
TEX.windows = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h);
  for (var y = 0; y < 4; y++) for (var x = 0; x < 3; x++) {
    var on = Math.random() < 0.45;
    g.fillStyle = on ? 'rgba(255,214,150,' + (0.5 + Math.random() * 0.45) + ')' : 'rgba(30,40,52,.7)';
    g.fillRect(x * 42 + 8, y * 32 + 7, 26, 18);
  }
}, 3, 3);

var MAT = {};
MAT.asphalt = new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: 0.62, metalness: 0.12, color: 0x353a40 });
MAT.pave = new THREE.MeshStandardMaterial({ map: TEX.pave, roughness: 0.9, metalness: 0.02, color: 0x403e3a });
MAT.curb = new THREE.MeshStandardMaterial({ color: 0x4c4a45, roughness: 0.9 });
MAT.concrete = new THREE.MeshStandardMaterial({ map: TEX.concrete, roughness: 0.94, metalness: 0.0, color: 0x332f29 });
MAT.stone = new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.88, color: 0x363128 });
MAT.metal = new THREE.MeshStandardMaterial({ map: TEX.metal, roughness: 0.5, metalness: 0.65, color: 0x9aa3ab });
MAT.darkMetal = new THREE.MeshStandardMaterial({ color: 0x22282e, roughness: 0.55, metalness: 0.5 });
MAT.gateGreen = new THREE.MeshStandardMaterial({ color: 0x1d3a2c, roughness: 0.5, metalness: 0.45 });
MAT.white = new THREE.MeshStandardMaterial({ color: 0x8e8a83, roughness: 0.6 });
MAT.red = new THREE.MeshStandardMaterial({ color: 0xb6382c, roughness: 0.55 });
MAT.bulb = new THREE.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffd28a, emissiveIntensity: 3.2, roughness: 0.4 });
MAT.sign = new THREE.MeshStandardMaterial({ map: TEX.compoundSign, roughness: 0.6, metalness: 0.1, emissive: 0xffffff, emissiveMap: TEX.compoundSign, emissiveIntensity: 0.45 });
MAT.shopSign = new THREE.MeshStandardMaterial({ map: TEX.shopSign, emissive: 0xffffff, emissiveMap: TEX.shopSign, emissiveIntensity: 0.7, roughness: 0.6 });
MAT.glass = new THREE.MeshStandardMaterial({ color: 0x9fc0d8, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.24 });
MAT.carBody = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, roughness: 0.32, metalness: 0.55 });
MAT.tire = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.95 });
MAT.wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 0.75 });
MAT.paper = new THREE.MeshStandardMaterial({ color: 0xf0e9d8, roughness: 0.95 });
MAT.windows = new THREE.MeshStandardMaterial({ map: TEX.windows, emissive: 0xffffff, emissiveMap: TEX.windows, emissiveIntensity: 0.38, roughness: 0.9 });

/* ---------- أصول حقيقية من محرك MAZZIX: خرائط PBR وبيئة ---------- */
var ASSET_TEX = {};
function loadAssets(progress) {
  var jobs = [];
  function tx(url, srgb, key) {
    return new Promise(function (res) {
      new THREE.TextureLoader().load(url, function (t) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        if (srgb) t.encoding = THREE.sRGBEncoding;
        ASSET_TEX[key] = t; res();
      }, undefined, function () { res(); });
    });
  }
  jobs.push(tx('assets/asp_d.jpg', true, 'aspD'));
  jobs.push(tx('assets/asp_n.jpg', false, 'aspN'));
  jobs.push(tx('assets/asp_r_s.jpg', false, 'aspR'));
  jobs.push(tx('assets/con_d_s.jpg', true, 'conD'));
  jobs.push(tx('assets/con_r_s.jpg', false, 'conR'));
  jobs.push(tx('assets/met_d_s.jpg', true, 'metD'));
  jobs.push(tx('assets/met_n_s.jpg', false, 'metN'));
  jobs.push(tx('assets/met_r_s.jpg', false, 'metR'));
  jobs.push(new Promise(function (res) {
    new THREE.RGBELoader().load('assets/env_small.hdr', function (hdr) {
      try {
        hdr.mapping = THREE.EquirectangularReflectionMapping;
        var pm = new THREE.PMREMGenerator(renderer);
        pm.compileEquirectangularShader();
        scene.environment = pm.fromEquirectangular(hdr).texture;
        pm.dispose();
      } catch (e) {}
      hdr.dispose();
      res();
    }, undefined, function () { res(); });
  }));
  var done = 0;
  return Promise.all(jobs.map(function (j) {
    return j.then(function () { done++; if (progress) progress(done / jobs.length); });
  }));
}
function rep(t, x, y) {
  if (!t) return null;
  var c = t.clone(); c.needsUpdate = true;
  c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y);
  return c;
}
function applyRealMaterials() {
  var T = ASSET_TEX;
  if (T.aspD) {
    MAT.asphalt.map = rep(T.aspD, 9, 5);
    MAT.asphalt.normalMap = rep(T.aspN, 9, 5);
    MAT.asphalt.roughnessMap = rep(T.aspR, 9, 5);
    MAT.asphalt.color.setHex(0xffffff);
    MAT.asphalt.roughness = 1.0; MAT.asphalt.metalness = 0.06;
    MAT.asphalt.normalScale = new THREE.Vector2(0.7, 0.7);
    MAT.asphalt.needsUpdate = true;
  }
  if (T.conD) {
    MAT.concrete.map = rep(T.conD, 3, 1.4);
    MAT.concrete.roughnessMap = rep(T.conR, 3, 1.4);
    MAT.concrete.color.setHex(0x8f867a);
    MAT.concrete.roughness = 1.0;
    MAT.concrete.needsUpdate = true;
    MAT.stone.map = rep(T.conD, 1, 2);
    MAT.stone.roughnessMap = rep(T.conR, 1, 2);
    MAT.stone.color.setHex(0x7d7468);
    MAT.stone.needsUpdate = true;
  }
  if (T.metD) {
    MAT.metal.map = rep(T.metD, 3, 3);
    MAT.metal.normalMap = rep(T.metN, 3, 3);
    MAT.metal.roughnessMap = rep(T.metR, 3, 3);
    MAT.metal.color.setHex(0x9aa3ab);
    MAT.metal.metalness = 0.85; MAT.metal.roughness = 1.0;
    MAT.metal.needsUpdate = true;
  }
  [MAT.asphalt, MAT.concrete, MAT.stone, MAT.metal, MAT.carBody, MAT.gateGreen, MAT.darkMetal].forEach(function (m) {
    if (m) m.envMapIntensity = 0.3;
  });
}

function box(w, h, d, m, x, y, z) {
  var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x || 0, y || 0, z || 0);
  return o;
}
function cyl(rt, rb, h, seg, m, x, y, z) {
  var o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 14), m);
  o.position.set(x || 0, y || 0, z || 0);
  return o;
}

/* ---------- إضاءة ليلية ---------- */
var hemi = new THREE.HemisphereLight(0x5d7096, 0x080a0d, 0.05); scene.add(hemi);
var moon = new THREE.DirectionalLight(0x8fa6c8, 0.045); moon.position.set(-6, 12, -4); scene.add(moon);

/* لمبة الصوديوم فوق البوابة — المصدر الأساسي */
var gateLamp = new THREE.PointLight(0xffc078, 18, 18, 2);
gateLamp.position.set(0.95, 4.3, 4.7); scene.add(gateLamp);
var gateSpot = new THREE.SpotLight(0xffd9a8, 60, 11, 0.3, 0.6, 1.8);
gateSpot.position.set(0.95, 4.25, 4.65);
gateSpot.target.position.set(0.05, 1.0, 3.2);
scene.add(gateSpot); scene.add(gateSpot.target);
var spill = new THREE.PointLight(0xffc08a, 3.4, 8, 2);
spill.position.set(0.4, 0.35, 3.6); scene.add(spill);
/* ملء خفيف على وش الزائر عشان تقرا وشه */
var faceFill = new THREE.PointLight(0xffe3c4, 4.6, 6.5, 2);
faceFill.position.set(0.6, 2.15, 4.2); scene.add(faceFill);
/* نور بارد من الشارع ورا الزائر بيفصله عن الخلفية */
var rimLight = new THREE.PointLight(0x7fa6d8, 4, 12, 2);
rimLight.position.set(-1.6, 3.0, 7.4); scene.add(rimLight);
/* نور بارد من كشك الأمن جوه الكومباوند */
var torchLight = new THREE.SpotLight(0xfff4dc, 0, 10, 0.24, 0.5, 1.4);
torchLight.position.set(0.15, 1.5, 0.2); torchLight.target.position.set(0, 1.1, 3.4);
scene.add(torchLight); scene.add(torchLight.target);
var boothLight = new THREE.PointLight(0xffdca8, 5, 8, 2);
boothLight.position.set(-1.75, 2.45, 1.6); scene.add(boothLight);
/* نور دافئ من البقالة عبر الشارع */
var shopLight = new THREE.PointLight(0xffd08a, 12, 14, 2);
shopLight.position.set(-3.2, 2.4, 12.6); scene.add(shopLight);

var world = new THREE.Group(); scene.add(world);
var PALMS = [];
var BG = { car: null, carX: 0, carDir: 1, nextCar: 2.5, peds: [], pedUsed: [], t: 0 };

/* ---------- بناء المشهد: شارع مصري قدام بوابة كومباوند بالليل ---------- */
/* المحور: الكاميرا عند z=0 بتبص ناحية +z. البوابة عند z=3.1 والشارع بعده. */
var GATE_Z = 2.6;
var OPEN_X0 = -0.62, OPEN_X1 = 0.62;   /* فتحة المشاة في الحيطة */

function buildGround() {
  var road = new THREE.Mesh(new THREE.PlaneGeometry(60, 26), MAT.asphalt);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 14); world.add(road);

  /* رصيف الكومباوند */
  var sw = box(40, 0.16, 1.4, MAT.pave, 0, 0.08, GATE_Z + 0.75); world.add(sw);
  world.add(box(40, 0.2, 0.16, MAT.curb, 0, 0.1, GATE_Z + 1.5));
  /* الرصيف اللي قصاد */
  var sw2 = box(40, 0.16, 1.5, MAT.pave, 0, 0.08, 12.05); world.add(sw2);
  world.add(box(40, 0.2, 0.16, MAT.curb, 0, 0.1, 11.3));
  /* خط منتصف الشارع */
  for (var x = -18; x < 18; x += 3.2) {
    var dash = box(1.6, 0.012, 0.14, new THREE.MeshStandardMaterial({ color: 0xc9c2a8, roughness: 0.8 }), x, 0.012, 7.4);
    world.add(dash);
  }
  /* أرضية الكومباوند جوه (تحت رجلين الحارس) */
  var inside = box(30, 0.14, GATE_Z + 0.1, MAT.pave, 0, 0.07, GATE_Z / 2 - 0.05);
  inside.material = new THREE.MeshStandardMaterial({ map: TEX.pave, roughness: 0.9, color: 0x8d8a84 });
  world.add(inside);
}

function buildWallAndGate() {
  var wallH = 2.9;
  world.add(box(12, wallH, 0.3, MAT.concrete, OPEN_X1 + 6.2, wallH / 2, GATE_Z));
  world.add(box(12, wallH, 0.3, MAT.concrete, OPEN_X0 - 6.2, wallH / 2, GATE_Z));
  world.add(box(12, 0.13, 0.44, MAT.stone, OPEN_X1 + 6.2, wallH + 0.06, GATE_Z));
  world.add(box(12, 0.13, 0.44, MAT.stone, OPEN_X0 - 6.2, wallH + 0.06, GATE_Z));
  /* أعمدة الفتحة */
  [OPEN_X0 - 0.17, OPEN_X1 + 0.17].forEach(function (x) {
    world.add(box(0.34, 3.45, 0.55, MAT.stone, x, 1.72, GATE_Z));
    world.add(box(0.46, 0.14, 0.66, MAT.stone, x, 3.5, GATE_Z));
  });
  /* لمبة حمرا صغيرة على كل عمود */
  [OPEN_X0 - 0.17, OPEN_X1 + 0.17].forEach(function (x) {
    var b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x4a1008, emissive: 0xff3a20, emissiveIntensity: 1.4 }));
    b.position.set(x, 3.6, GATE_Z - 0.1); world.add(b);
  });
  /* لوحة اسم الكومباوند فوق الفتحة */
  var sg = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.36), MAT.sign);
  sg.position.set(0, 2.95, GATE_Z - 0.21); sg.rotation.y = Math.PI; world.add(sg);

  /* بوابة سحاب: درفتين مزحلقتين على الجناب — الفتحة في النص مفتوحة */
  function leaf(x0, w) {
    var g = new THREE.Group();
    g.add(box(w, 0.08, 0.08, MAT.gateGreen, w / 2, 2.3, 0));
    g.add(box(w, 0.08, 0.08, MAT.gateGreen, w / 2, 0.35, 0));
    g.add(box(w, 0.06, 0.06, MAT.gateGreen, w / 2, 1.35, 0));
    var n = Math.round(w / 0.19);
    for (var i = 0; i <= n; i++) g.add(box(0.035, 2.05, 0.035, MAT.gateGreen, 0.04 + i * (w - 0.08) / n, 1.32, 0));
    g.position.set(x0, 0, GATE_Z - 0.26);
    world.add(g);
    return g;
  }
  leaf(OPEN_X1 + 0.02, 1.5);
  var lg = leaf(OPEN_X0 - 1.52, 1.5);

  /* بوم البوابة على جنب الفتحة */
  var barrier = new THREE.Group();
  barrier.add(box(0.24, 1.06, 0.24, MAT.white, 0, 0.53, 0));
  barrier.add(box(0.3, 0.16, 0.3, MAT.darkMetal, 0, 1.1, 0));
  var armPivot = new THREE.Group();
  armPivot.position.set(0, 1.06, 0);
  var arm = new THREE.Group();
  for (var k = 0; k < 8; k++) arm.add(box(0.46, 0.09, 0.09, k % 2 ? MAT.red : MAT.white, 0.23 + k * 0.46, 0, 0));
  armPivot.add(arm);
  barrier.add(armPivot);
  var statusLamp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x5c1512, emissive: 0xff2a1a, emissiveIntensity: 1.2, roughness: 0.4 }));
  statusLamp.position.set(0.13, 1.2, 0.13);
  barrier.add(statusLamp);
  barrier.position.set(0.62, 0, 2.1);
  world.add(barrier);
  BARRIER = { arm: armPivot, lamp: statusLamp };
}

/* كشك الأمن جوه الكومباوند على شمال الحارس */
function buildBooth() {
  var g = new THREE.Group();
  g.add(box(1.9, 2.5, 1.6, new THREE.MeshStandardMaterial({ color: 0xd8d6cf, roughness: 0.7 }), 0, 1.25, 0));
  g.add(box(2.0, 0.12, 1.7, MAT.stone, 0, 2.55, 0));
  /* شباك الكشك ناحية الشارع */
  var win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72), MAT.glass);
  win.position.set(0, 1.62, 0.81); g.add(win);
  g.add(box(1.25, 0.06, 0.06, MAT.darkMetal, 0, 1.24, 0.82));
  g.add(box(1.25, 0.06, 0.06, MAT.darkMetal, 0, 2.0, 0.82));
  /* لافتة الأمن */
  var s = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.3), new THREE.MeshStandardMaterial({
    color: 0x1b2530, roughness: 0.6, emissive: 0x223244, emissiveIntensity: 0.7
  }));
  s.position.set(0, 2.3, 0.82); g.add(s);
  g.position.set(-2.55, 0, 1.75);
  g.rotation.y = 0.16;
  world.add(g);
  /* مروحة/تكييف على الحيطة */
  world.add(box(0.62, 0.44, 0.3, MAT.white, -2.55, 3.0, GATE_Z + 0.2));
}

/* مكتب صغير على يمين الحارس عليه الورقة والكوباية والكشاف */
var DESK = { paper: null, mug: null, torch: null };
function buildDesk() {
  var g = new THREE.Group();
  g.add(box(0.62, 0.05, 0.46, MAT.wood, 0, 0.96, 0));
  g.add(box(0.05, 0.96, 0.05, MAT.darkMetal, 0.26, 0.48, -0.18));
  g.add(box(0.05, 0.96, 0.05, MAT.darkMetal, 0.26, 0.48, 0.18));
  g.add(box(0.05, 0.96, 0.05, MAT.darkMetal, -0.26, 0.48, -0.18));
  g.add(box(0.05, 0.96, 0.05, MAT.darkMetal, -0.26, 0.48, 0.18));
  /* الورقة */
  var paper = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.32), MAT.paper);
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = 0.12; paper.position.set(-0.06, 0.99, 0.02);
  g.add(paper); DESK.paper = paper;
  /* كوباية شاي */
  var mug = new THREE.Group();
  mug.add(cyl(0.035, 0.03, 0.085, 14, new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.35 }), 0, 0.042, 0));
  mug.add(cyl(0.032, 0.032, 0.006, 14, new THREE.MeshStandardMaterial({ color: 0x6b3a12, roughness: 0.4 }), 0, 0.082, 0));
  mug.position.set(0.16, 0.985, 0.09); g.add(mug); DESK.mug = mug;
  /* كشاف */
  var torch = new THREE.Group();
  torch.add(cyl(0.022, 0.028, 0.19, 12, MAT.darkMetal, 0, 0, 0));
  torch.rotation.z = Math.PI / 2; torch.position.set(0.1, 1.0, -0.11); g.add(torch);
  g.position.set(0.6, 0, 1.3);
  g.rotation.y = -0.55;
  g.scale.setScalar(0.92);
  world.add(g);
}

/* عمود نور الصوديوم فوق البوابة */
function buildLamps() {
  function lamp(x, z, h, flip) {
    var g = new THREE.Group();
    g.add(cyl(0.07, 0.09, h, 10, MAT.darkMetal, 0, h / 2, 0));
    var arm = box(1.15, 0.07, 0.07, MAT.darkMetal, flip ? -0.57 : 0.57, h - 0.05, 0);
    g.add(arm);
    var head = new THREE.Group();
    head.add(box(0.46, 0.13, 0.26, MAT.darkMetal, 0, 0, 0));
    var bulb = box(0.34, 0.05, 0.18, MAT.bulb, 0, -0.08, 0);
    head.add(bulb);
    head.position.set(flip ? -1.12 : 1.12, h - 0.08, 0);
    g.add(head);
    var spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, transparent: true, depthWrite: false, opacity: 0.85, color: 0xffc98a }));
    spr.scale.set(2.2, 2.2, 1); spr.position.set(head.position.x, h - 0.14, 0); g.add(spr);
    g.position.set(x, 0, z);
    world.add(g);
    return g;
  }
  lamp(2.05, 4.75, 4.35, true);
  lamp(-7.4, 10.4, 4.2, false);
}

/* نخلة */
function buildPalm(x, z) {
  var g = new THREE.Group();
  var trunk = cyl(0.13, 0.2, 4.4, 8, new THREE.MeshStandardMaterial({ color: 0x4b3a26, roughness: 0.95 }), 0, 2.2, 0);
  g.add(trunk);
  for (var i = 0; i < 9; i++) {
    var a = (i / 9) * Math.PI * 2;
    var frond = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1.9, 4, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x2c4426, roughness: 0.9, side: THREE.DoubleSide }));
    frond.position.set(Math.cos(a) * 0.62, 4.35 + Math.sin(i) * 0.1, Math.sin(a) * 0.62);
    frond.rotation.z = Math.cos(a) * 1.15; frond.rotation.x = -Math.sin(a) * 1.15;
    g.add(frond);
  }
  g.position.set(x, 0, z);
  world.add(g);
  PALMS.push(g);
}

/* عربية راكنة قصاد البوابة */
function buildCar(x, z, ry) {
  var g = new THREE.Group();
  g.add(box(1.78, 0.52, 3.9, MAT.carBody, 0, 0.62, 0));
  var cabin = box(1.6, 0.5, 1.95, MAT.carBody, 0, 1.08, -0.1); g.add(cabin);
  g.add(box(1.52, 0.36, 0.06, MAT.glass, 0, 1.12, 0.88));
  g.add(box(1.52, 0.36, 0.06, MAT.glass, 0, 1.12, -1.08));
  [[-0.86, 1.32], [0.86, 1.32], [-0.86, -1.32], [0.86, -1.32]].forEach(function (p) {
    var t = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 14), MAT.tire);
    t.rotation.z = Math.PI / 2; t.position.set(p[0], 0.31, p[1]); g.add(t);
  });
  g.add(box(0.42, 0.12, 0.06, new THREE.MeshStandardMaterial({ color: 0xffe9c0, emissive: 0xffd08a, emissiveIntensity: 0.6 }), -0.58, 0.66, 1.96));
  g.add(box(0.42, 0.12, 0.06, new THREE.MeshStandardMaterial({ color: 0xffe9c0, emissive: 0xffd08a, emissiveIntensity: 0.6 }), 0.58, 0.66, 1.96));
  g.position.set(x, 0, z); g.rotation.y = ry || 0;
  world.add(g);
}

/* بقالة قصاد البوابة + عمارات بعيدة */
function buildStreetSide() {
  var g = new THREE.Group();
  g.add(box(3.4, 2.9, 2.6, new THREE.MeshStandardMaterial({ color: 0x8b8579, roughness: 0.9 }), 0, 1.45, 0));
  var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), MAT.shopSign);
  sign.position.set(0, 2.15, 1.32); g.add(sign);
  /* فتحة البقالة مولّعة */
  var open = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.5), new THREE.MeshStandardMaterial({
    color: 0xffe0b0, emissive: 0xffcf8a, emissiveIntensity: 1.5, roughness: 0.9
  }));
  open.position.set(0, 0.85, 1.31); g.add(open);
  g.position.set(-3.4, 0, 12.9);
  g.rotation.y = Math.PI;
  world.add(g);

  /* عمارات على الجنبين */
  var facMat = new THREE.MeshStandardMaterial({ color: 0x3e3f42, roughness: 0.95 });
  [[6.5, 22, 8, 9], [-8.5, 23, 9, 11], [1.5, 26, 10, 8], [-16, 20, 8, 10], [13, 20, 9, 12]].forEach(function (b) {
    var m = box(b[2], b[3], 3.2, facMat, b[0], b[3] / 2, b[1]);
    world.add(m);
    var wm = new THREE.Mesh(new THREE.PlaneGeometry(b[2] * 0.86, b[3] * 0.8), MAT.windows);
    wm.position.set(b[0], b[3] * 0.52, b[1] - 1.62); wm.rotation.y = Math.PI; world.add(wm);
  });
  /* عمارة جوه الكومباوند ورا الحارس */
  var b1 = box(9, 9, 5, new THREE.MeshStandardMaterial({ color: 0x4a4842, roughness: 0.95 }), -5, 4.5, -5.5);
  world.add(b1);
  var w1 = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), MAT.windows);
  w1.position.set(-5, 4.6, -2.98); world.add(w1);
}

/* حياة في الشارع: عربية بتعدي + ناس ماشية على الرصيف البعيد + نخيل بيهز */
function buildStreetLife() {
  var car = new THREE.Group();
  car.add(box(1.74, 0.5, 3.8, MAT.carBody, 0, 0.6, 0));
  car.add(box(1.56, 0.46, 1.9, MAT.carBody, 0, 1.02, -0.1));
  car.add(box(1.46, 0.32, 0.05, MAT.glass, 0, 1.06, 0.86));
  car.add(box(1.46, 0.32, 0.05, MAT.glass, 0, 1.06, -1.06));
  [[-0.86, 1.3], [0.86, 1.3], [-0.86, -1.3], [0.86, -1.3]].forEach(function (pp) {
    var t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12), MAT.tire);
    t.rotation.z = Math.PI / 2; t.position.set(pp[0], 0.3, pp[1]); car.add(t);
  });
  var hl = new THREE.MeshStandardMaterial({ color: 0xfff6df, emissive: 0xffeec2, emissiveIntensity: 2.6, roughness: 0.4 });
  var tl = new THREE.MeshStandardMaterial({ color: 0xff6a55, emissive: 0xff3b25, emissiveIntensity: 1.8, roughness: 0.5 });
  car.add(box(0.34, 0.11, 0.05, hl, -0.56, 0.62, 1.92));
  car.add(box(0.34, 0.11, 0.05, hl, 0.56, 0.62, 1.92));
  car.add(box(0.3, 0.1, 0.05, tl, -0.56, 0.62, -1.9));
  car.add(box(0.3, 0.1, 0.05, tl, 0.56, 0.62, -1.9));
  car.visible = false;
  world.add(car);
  BG.car = car;
}
function updateStreet(dt) {
  BG.t += dt;
  /* عربية بتعدي */
  if (BG.car) {
    if (!BG.car.visible && BG.t > BG.nextCar) {
      BG.car.visible = true;
      BG.carX = BG.carDir > 0 ? -24 : 24;
      BG.nextCar = BG.t + rnd(9, 18);
    }
    if (BG.car.visible) {
      BG.carX += BG.carDir * dt * 6.0;
      BG.car.position.set(BG.carX, 0, 9.4);
      BG.car.rotation.y = BG.carDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      if ((BG.carDir > 0 && BG.carX > 24) || (BG.carDir < 0 && BG.carX < -24)) {
        BG.car.visible = false; BG.carDir *= -1;
      }
    }
  }
  /* الماشيين في الخلفية اتشالوا: كانوا بيبانوا كأنهم زوار */
  /* هزة النخل */
  for (var k = 0; k < PALMS.length; k++) {
    PALMS[k].rotation.z = Math.sin(BG.t * 0.55 + k * 1.7) * 0.012;
    PALMS[k].rotation.x = Math.sin(BG.t * 0.41 + k * 0.9) * 0.009;
  }
}

/* سماية فيها نجوم خفيفة */
function buildSky() {
  var g = new THREE.SphereGeometry(70, 24, 16);
  var m = new THREE.MeshBasicMaterial({ color: 0x0a1220, side: THREE.BackSide, fog: false });
  world.add(new THREE.Mesh(g, m));
  var pts = [];
  for (var i = 0; i < 220; i++) {
    var th = rnd(0, Math.PI * 2), ph = rnd(0.05, 0.62);
    var r = 62;
    pts.push(Math.cos(th) * Math.sin(ph) * r, Math.cos(ph) * r * 0.9 + 4, Math.sin(th) * Math.sin(ph) * r);
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  var stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfd9e6, size: 0.34, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.75 }));
  world.add(stars);
}

var GATE_LEAF = null, BARRIER = null;
buildGround();
buildWallAndGate();
buildBooth();
buildLamps();
buildPalm(-3.1, 7.6);
buildPalm(6.9, 8.6);
buildCar(3.4, 10.4, 0.05);
buildCar(-6.4, 9.7, Math.PI - 0.05);
buildStreetSide();
buildStreetLife();
buildSky();

/* ---------- كشف السكان ---------- */
function hhmmToMin(t) { var a = t.split(':'); return parseInt(a[0], 10) * 60 + parseInt(a[1], 10); }
function minTo12(m) {
  m = ((m % 1440) + 1440) % 1440;
  var h = Math.floor(m / 60), mm = m % 60, h12 = h % 12; if (h12 === 0) h12 = 12;
  return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h >= 12 ? 'م' : 'ص');
}
function inWindow(nowMin, fromMin, toMin) {
  if (fromMin <= toMin) return nowMin >= fromMin && nowMin <= toMin;
  return nowMin >= fromMin || nowMin <= toMin;   /* بيعدي نص الليل */
}
var RESIDENTS = [
  { f: 1, name: 'سمير فؤاد', from: '19:00', to: '23:30' },
  { f: 2, name: 'هالة منير', from: '19:00', to: '22:40' },
  { f: 3, name: 'كريم شوقي', from: '20:00', to: '01:30' },
  { f: 4, name: 'نهى سالم', from: '19:00', to: '23:00' },
  { f: 5, name: 'مصطفى كامل', from: '20:30', to: '02:00' },
  { f: 6, name: 'أمينة صبري', from: '19:00', to: '22:20' },
  { f: 7, name: 'طارق حسين', from: '21:00', to: '01:00' },
  { f: 8, name: 'داليا فتحي', from: '19:00', to: '23:10' },
  { f: 9, name: 'محمود عبد الحميد', from: '20:00', to: '02:30' },
  { f: 10, name: 'سلمى رشدي', from: '19:00', to: '23:20' },
  { f: 11, name: 'عمرو الجندي', from: '21:30', to: '02:00' },
  { f: 12, name: 'فاطمة الزهراء', from: '19:00', to: '22:50' }
];
var STRANGERS = ['وليد النجار', 'شعبان مرزوق', 'عاطف السيد', 'جمال الحلواني', 'رجب سعيد', 'عبده الشرقاوي',
  'هشام لطفي', 'سامح رمضان', 'أيمن غانم', 'مروان عادل', 'إسلام فتحي', 'أشرف نبيل', 'باسم حمدي',
  'تامر سليمان', 'حسن الديب', 'خميس عبده', 'رامي زهران', 'زياد منصور', 'سيف العشري', 'عماد رشاد'];
var PURPOSES = ['زيارة', 'توصيل', 'صيانة', 'أهل', 'بريد', 'ضيف بموعد'];
var BANNED = ['عصام الشامي', 'بلال عبد الغني', 'سيد القط'];

var G = {
  shift: 1, money: 0, hearts: 5, running: false, waiting: null, leaving: [],
  leftInShift: 0, ok: 0, bad: 0, dayOk: 0, dayBad: 0, dayMoney: 0,
  spawnTimer: 0, hintTimer: 0, gateT: 0, gateOpen: false, sheetOpen: false, busy: false,
  up: { heart: 0, patience: 0, pay: 0 }, torch: false
};
var SHOP = [
  { id: 'heart', nm: 'قلب زيادة', ds: 'قلب سادس دائم في كل الشيفتات', price: 120, max: 1 },
  { id: 'patience', nm: 'صبر أطول', ds: 'الزائر يستنى 3 ثواني زيادة', price: 90, max: 2 },
  { id: 'pay', nm: 'كوباية شاي', ds: '+2 جنيه على كل قرار صح', price: 150, max: 2 }
];
function heartsMax() { return 5 + (G.up.heart || 0); }

/* ورقة السكان على الشاشة */
function buildSheet() {
  var body = $('#sheetBody');
  var html = '';
  RESIDENTS.forEach(function (r) {
    html += '<tr data-flat="' + r.f + '"><td class="fl">' + r.f + '</td><td>' + r.name + '</td>' +
      '<td class="tm">' + minTo12(hhmmToMin(r.from)) + ' — ' + minTo12(hhmmToMin(r.to)) + '</td></tr>';
  });
  body.innerHTML = html;
}
function renderBanned() {
  var box = document.getElementById('bannedBox');
  if (!box) return;
  if (G.shift < 2) { box.style.display = 'none'; return; }
  box.style.display = 'block';
  document.getElementById('bannedNames').innerHTML = BANNED.map(function (n) { return '<span>' + n + '</span>'; }).join('');
}
function markSheet(flat) {
  var rows = document.querySelectorAll('#paper tr');
  for (var i = 0; i < rows.length; i++) rows[i].classList.remove('me');
  if (flat) {
    var tr = document.querySelector('#paper tr[data-flat="' + flat + '"]');
    if (tr) tr.classList.add('me');
  }
}
function openSheet() {
  G.sheetOpen = true;
  renderBanned();
  $('#sheet').classList.add('on');
  if (G.waiting) markSheet(G.waiting.data && G.waiting.data.claimFlat);
}
function renderShop() {
  var list = document.getElementById('shopList');
  if (!list) return;
  document.getElementById('shopMoney').textContent = G.money;
  list.innerHTML = SHOP.map(function (it) {
    var owned = (G.up[it.id] || 0) >= it.max;
    var afford = G.money >= it.price;
    var btn = owned
      ? '<span class="owned">اتعمل ✓</span>'
      : '<button class="buy" data-buy="' + it.id + '"' + (afford ? '' : ' disabled') + '>' + it.price + ' جنيه</button>';
    return '<div class="shopRow"><div class="txt"><div class="nm">' + it.nm + '</div><div class="ds">' + it.ds + '</div></div>' + btn + '</div>';
  }).join('');
}
function buyItem(id) {
  var it = null;
  for (var i = 0; i < SHOP.length; i++) if (SHOP[i].id === id) it = SHOP[i];
  if (!it) return;
  if ((G.up[id] || 0) >= it.max || G.money < it.price) return;
  G.money -= it.price; G.up[id] = (G.up[id] || 0) + 1;
  writeSave(); renderShop(); hud();
  showToast('اشتريت ' + it.nm, '#ffd21e');
}
function setTorch(on) {
  G.torch = on;
  var b = document.getElementById('btnTorch');
  if (b) b.classList.toggle('on', on);
  if (torchLight) torchLight.intensity = on ? 9 : 0;
}
function searchBag() {
  var v = G.waiting;
  if (!v) return;
  v.data.bagOpen = true;
  beep(520, 0.08, 0.12);
  bubbleFor = null;
  if (v.data.kind === 'contraband') showToast('لقيت ' + v.data.bag + ' في الشنطة', '#ff8a72');
  else showToast('الشنطة نضيفة', '#6ee7a0');
}
function askBadge() {
  var v = G.waiting;
  if (!v) return;
  if (!v.data.revealed) {
    v.data.revealed = true;
    beep(660, 0.07, 0.12);
    showToast('خدت البطاقة', '#ffd21e');
  }
  bubbleFor = null;
  if (!G.torch) setHint('نوّر بالكشاف على البطاقة عشان تشوفها كويس', false);
}
function openShop() { renderShop(); document.getElementById('shop').classList.add('on'); }
function closeShop() { document.getElementById('shop').classList.remove('on'); }
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('[data-buy]');
  if (b) buyItem(b.getAttribute('data-buy'));
});
var _bbg = document.getElementById('btnBag');
if (_bbg) _bbg.addEventListener('click', searchBag);
var _ba = document.getElementById('btnAsk');
if (_ba) _ba.addEventListener('click', askBadge);
var _bt = document.getElementById('btnTorch');
if (_bt) _bt.addEventListener('click', function () { setTorch(!G.torch); });

var _bs = document.getElementById('btnShop');
if (_bs) _bs.addEventListener('click', openShop);
var _bsc = document.getElementById('btnShopClose');
if (_bsc) _bsc.addEventListener('click', closeShop);

function closeSheet() { G.sheetOpen = false; $('#sheet').classList.remove('on'); }

/* ---------- الشخصيات ---------- */
var CHAR_FILES = ['assets/ped1.glb', 'assets/ped2.glb', 'assets/ped3.glb', 'man2tee.glb', 'woman2.glb', 'woman2sweat.glb'];
var CHAR_BUF = [], USED = [];
var gltfLoader = new THREE.GLTFLoader();

function loadCharacters(progress) {
  var done = 0;
  return Promise.all(CHAR_FILES.map(function (f, i) {
    return fetch(f).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      CHAR_BUF[i] = b; done++; if (progress) progress(done / CHAR_FILES.length);
    }).catch(function () { done++; CHAR_BUF[i] = null; });
  }));
}
function instantiate(i, cb) {
  var buf = CHAR_BUF[i];
  if (!buf) { cb(null); return; }
  gltfLoader.parse(buf, '', function (gltf) {
    var root = gltf.scene;
    root.traverse(function (o) {
      if (o.isMesh || o.isSkinnedMesh) {
        o.frustumCulled = false;
        if (o.material) {
          o.material = o.material.clone();
          o.material.envMapIntensity = 0.35;
          if (o.material.map) o.material.map.encoding = THREE.sRGBEncoding;
        }
      }
    });
    var arms = [];
    root.traverse(function (o) {
      if (o.isBone && /^(LeftArm|RightArm)$/.test(o.name)) {
        var child = null;
        for (var ci = 0; ci < o.children.length; ci++) if (o.children[ci].isBone) { child = o.children[ci]; break; }
        if (child) arms.push({ bone: o, child: child, side: o.name === 'LeftArm' ? 1 : -1 });
      }
    });
    var bones = {};
    root.traverse(function (o) {
      if (o.isBone) { if (o.name === 'Head') bones.head = o; else if (o.name === 'Spine') bones.spine = o; }
    });
    if (bones.head) bones.head.__b = bones.head.quaternion.clone();
    if (bones.spine) bones.spine.__b = bones.spine.quaternion.clone();
    var mixer = new THREE.AnimationMixer(root);
    var clips = {};
    (gltf.animations || []).forEach(function (c) { clips[c.name] = c; });
    var walkClip = clips.walk || clips.run || (gltf.animations || [])[0];
    var walkAct = walkClip ? mixer.clipAction(walkClip) : null;
    if (walkAct) { walkAct.play(); walkAct.time = Math.random(); }
    cb({ root: root, mixer: mixer, walk: walkAct, arms: arms, bones: bones });
  }, function () { cb(null); });
}
var FORCE_MODEL = -1;
function pickFreeModel() {
  if (FORCE_MODEL >= 0) return FORCE_MODEL;
  var avail = [];
  for (var i = 0; i < CHAR_BUF.length; i++) if (CHAR_BUF[i] && USED.indexOf(i) < 0) avail.push(i);
  if (!avail.length) { USED = []; for (var j = 0; j < CHAR_BUF.length; j++) if (CHAR_BUF[j]) avail.push(j); }
  var k = avail[Math.floor(Math.random() * avail.length)];
  USED.push(k); return k;
}
var shadowMat = new THREE.SpriteMaterial({ map: TEX.shadow, transparent: true, depthWrite: false, opacity: 0.9 });
function blobShadow(size) {
  var s = new THREE.Sprite(shadowMat.clone());
  s.scale.set(size, size * 0.55, 1); s.position.y = 0.015; return s;
}
/* بديل لو الموديل مش موجود */
function dummyPerson() {
  var g = new THREE.Group();
  var skin = new THREE.MeshStandardMaterial({ color: 0xb0846a, roughness: 0.7 });
  var cloth = new THREE.MeshStandardMaterial({ color: 0x39465a, roughness: 0.85 });
  g.add(cyl(0.16, 0.13, 0.62, 12, cloth, 0, 1.14, 0));
  g.add(cyl(0.11, 0.1, 0.5, 10, cloth, 0, 0.62, 0));
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), skin);
  head.position.y = 1.58; g.add(head);
  var mixer = new THREE.AnimationMixer(g);
  return { root: g, mixer: mixer, walk: null };
}

/* ---------- الزائر ---------- */
var VISITORS = [];
var WAIT_POS = { x: 0.05, z: 3.30 };
var SPAWN_POS = { x: 2.5, z: 8.2 };
var MODEL_YAW = Math.PI;

function Visitor(spec) {
  this.root = new THREE.Group();
  this.model = spec.model;
  this.root.add(this.model.root);
  this.root.add(blobShadow(1.0));
  this.mixer = this.model.mixer;
  this.data = spec.data;
  this.patience = spec.patience;
  this.maxPatience = spec.patience;
  this.state = 'in';
  this.t = Math.random() * 3;
  this.phase = Math.random() * 6.283;
  this.waitX = WAIT_POS.x + rnd(-0.55, 0.55);
  this.waitZ = WAIT_POS.z + rnd(-0.15, 0.5);
  var sx = SPAWN_POS.x + rnd(-1.9, 0.9), sz = SPAWN_POS.z + rnd(-0.6, 1.1);
  this.root.position.set(sx, 0, sz);
  this.yaw = MODEL_YAW + Math.PI;
  this.yawTarget = this.yaw;
  this.root.rotation.y = this.yaw;
  /* مسار مش خط مستقيم: نقطة وسطى على جنب وبعدين وقفة مش ثابتة */
  this.path = [
    new THREE.Vector3(lerp(sx, this.waitX, 0.42) + rnd(-1.1, 1.1), 0, lerp(sz, this.waitZ, 0.55)),
    new THREE.Vector3(lerp(sx, this.waitX, 0.82) + rnd(-0.45, 0.45), 0, lerp(sz, this.waitZ, 0.86)),
    new THREE.Vector3(this.waitX, 0, this.waitZ)
  ];
  this.target = this.path.shift();
  scene.add(this.root);
}
Visitor.prototype.goTo = function (x, z) { this.path.length = 0; this.target.set(x, 0, z); };
Visitor.prototype.update = function (dt) {
  this.t += dt;
  /* الموديل بيوصل بعد الإنشاء، فبنقرا الميكسر الحقيقي كل فريم */
  var mx = this.model.mixer || this.mixer;
  mx.update(dt);
  if (this.model.arms && this.state === 'wait') {
    aimArmsDown(this.model.arms);
  }
  var walk = this.model.walk;
  var p = this.root.position;
  if (this.state === 'in' || this.state === 'out' || this.state === 'entered') {
    var d = this.target.clone().sub(p); d.y = 0;
    var dist = d.length();
    if (dist < 0.07) {
      p.copy(this.target);
      if (this.state === 'in' && this.path.length) {
        this.target = this.path.shift();
      } else if (this.state === 'in') {
        this.state = 'wait'; this.yawTarget = MODEL_YAW; if (walk) { walk.timeScale = 0; walk.time = 0.3; }
      } else { this.state = 'gone'; }
    } else {
      d.normalize();
      var sp = this.state === 'in' ? rnd(0.0, 0.0) + 1.12 : (this.state === 'entered' ? 1.2 : 1.35);
      p.addScaledVector(d, Math.min(sp * dt, dist));
      this.yawTarget = Math.atan2(d.x, d.z) + MODEL_YAW;
      if (walk) walk.timeScale = Math.max(0.75, Math.min(1.45, sp / 1.12));
    }
  } else if (this.state === 'wait') {
    this.patience -= dt;
    var t = this.t, ph = this.phase;
    var sw = Math.sin(t * 0.8 + ph);
    p.x = this.waitX + sw * 0.035;
    p.z = this.waitZ + Math.sin(t * 0.5 + ph) * 0.018;
    p.y = Math.sin(t * 1.35 + ph) * 0.006;
    this.yawTarget = MODEL_YAW + Math.sin(t * 0.32 + ph) * 0.06;
    this.yaw += (this.yawTarget - this.yaw) * Math.min(1, dt * 4.5);
    this.root.rotation.y = this.yaw;
    this.root.rotation.z = sw * 0.018;
    idleHead(this.model.bones, t, ph);
    if (this.patience <= 0) this.timeout();
  }
  if (this.state !== 'wait' && this.state !== 'gone') {
    this.yaw += (this.yawTarget - this.yaw) * Math.min(1, dt * 7);
    this.root.rotation.y = this.yaw;
  }
};
Visitor.prototype.leave = function (inside) {
  if (this.state !== 'wait') return;
  if (inside) {
    this.state = 'entered';
    this.goTo(0.35, -1.6);
    if (this.model.walk) this.model.walk.timeScale = 1.1;
  } else {
    this.state = 'out';
    this.goTo(SPAWN_POS.x + 0.8, SPAWN_POS.z + 1.2);
    if (this.model.walk) this.model.walk.timeScale = 1.1;
  }
};
Visitor.prototype.timeout = function () {
  if (this.state !== 'wait') return;
  this.state = 'out';
  this.goTo(SPAWN_POS.x + 0.8, SPAWN_POS.z + 1.2);
  this.missed = true;
  onDecision(null, 'timeout');
};

/* نخلّي الإيد تنزل جنب الجسم مهما كانت وضعية الكليب */
var _wp = new THREE.Vector3(), _cp = new THREE.Vector3(), _pq = new THREE.Quaternion(), _q = new THREE.Quaternion();
function aimArmsDown(arms) {
  for (var i = 0; i < arms.length; i++) {
    var ar = arms[i], b = ar.bone;
    b.updateWorldMatrix(true, false);
    b.getWorldPosition(_wp); ar.child.getWorldPosition(_cp);
    var dir = _cp.sub(_wp).normalize();
    var target = new THREE.Vector3(ar.side * 0.16, -1, 0.08).normalize();
    _q.setFromUnitVectors(dir, target);
    b.parent.getWorldQuaternion(_pq);
    var pqInv = _pq.clone().invert();
    b.quaternion.premultiply(pqInv.multiply(_q).multiply(_pq));
    b.updateWorldMatrix(false, true);
  }
}

var _e1 = new THREE.Euler(), _qh = new THREE.Quaternion();
/* حركة راس وضهر بسيطة عشان الزائر ميبقاش تمثال */
function idleHead(bones, t, ph) {
  if (!bones || !bones.head || !bones.head.__b) return;
  var yaw = Math.sin(t * 0.37 + ph) * 0.28 + Math.sin(t * 0.11 + ph * 2) * 0.15;
  var pitch = Math.sin(t * 0.29 + ph * 1.7) * 0.08;
  var g = ((t * 0.15 + ph) % 1 + 1) % 1;
  if (g > 0.55 && g < 0.78) { var k = Math.sin((g - 0.55) / 0.23 * Math.PI); yaw += k * 0.42; pitch += k * 0.09; }
  bones.head.quaternion.copy(bones.head.__b).multiply(_qh.setFromEuler(_e1.set(pitch, yaw, 0)));
  if (bones.spine && bones.spine.__b) {
    bones.spine.quaternion.copy(bones.spine.__b).multiply(_qh.setFromEuler(_e1.set(Math.sin(t * 0.7 + ph) * 0.02, Math.sin(t * 0.5 + ph) * 0.03, 0)));
  }
}

/* ---------- توليد الزوار ---------- */
function shiftConfig(n) {
  return {
    visitors: 3 + Math.min(9, n),
    flats: Math.min(RESIDENTS.length, 5 + n),
    patience: Math.max(19, 42 - (n - 1) * 2.4) + (G.up.patience || 0) * 3,
    gap: Math.max(0.8, 1.5 - (n - 1) * 0.09),
    pStranger: n <= 1 ? 0.22 : 0.26,
    pMismatch: n >= 2 ? 0.28 : 0,
    pBanned: n >= 2 ? 0.2 : 0,
    pLate: n >= 2 ? 0.22 : 0.15,
    pBag: n >= 2 ? 0.18 : 0.1
  };
}
var FORCE_KIND = null;
function makeVisitorData(cfg) {
  var pool = RESIDENTS.slice(0, cfg.flats);
  var nowM = nowMin();
  var openNow = pool.filter(function (x) { return inWindow(nowM, hhmmToMin(x.from), hhmmToMin(x.to)); });
  var closedNow = pool.filter(function (x) { return !inWindow(nowM, hhmmToMin(x.from), hhmmToMin(x.to)); });
  var r = pick(openNow.length ? openNow : pool);
  var purpose = pick(PURPOSES);
  var roll = Math.random();
  /* بره ميعاد شقته: الاسم صح والشقة صح بس الوقت غلط => ارفض */
  if (!FORCE_KIND && closedNow.length && Math.random() < (cfg.pLate || 0)) {
    var lr = pick(closedNow);
    return { name: lr.name, claimFlat: lr.f, flatResident: lr, verdict: 'refuse', kind: 'late', purpose: purpose };
  }
  if (FORCE_KIND) {
    if (FORCE_KIND === 'banned') return { name: pick(BANNED), claimFlat: r.f, flatResident: r, verdict: 'refuse', kind: 'banned', purpose: purpose };
    if (FORCE_KIND === 'stranger') return { name: pick(STRANGERS), claimFlat: r.f, flatResident: r, verdict: 'refuse', kind: 'stranger', purpose: purpose };
    if (FORCE_KIND === 'mismatch') { var o2 = pick(pool.filter(function (x) { return x.f !== r.f; })); return { name: o2.name, claimFlat: r.f, flatResident: r, verdict: 'refuse', kind: 'mismatch', purpose: purpose }; }
  }
  /* ممنوع من الدخول: اسمه في القائمة السودا ومش هيتأكد على الكشف */
  if (roll < cfg.pBanned) {
    return { name: pick(BANNED), claimFlat: r.f, flatResident: r, verdict: 'refuse', kind: 'banned', purpose: purpose };
  }
  if (roll < cfg.pBanned + cfg.pStranger) {
    return { name: pick(STRANGERS), claimFlat: r.f, flatResident: r, verdict: 'refuse', kind: 'stranger', purpose: purpose };
  }
  if (roll < cfg.pBanned + cfg.pStranger + cfg.pMismatch) {
    var others = pool.filter(function (x) { return x.f !== r.f; });
    var other = pick(others);
    return { name: other.name, claimFlat: r.f, flatResident: r, verdict: 'refuse', kind: 'mismatch', purpose: purpose };
  }
  /* شنطة فيها حاجة ممنوعة: بياناته سليمة بس لازم تفتشه */
  if (roll < cfg.pBanned + cfg.pStranger + cfg.pMismatch + (cfg.pBag || 0)) {
    return { name: r.name, claimFlat: r.f, flatResident: r, verdict: 'refuse', kind: 'contraband',
      bag: pick(['سلاح أبيض', 'حاجة مسروقة', 'ممنوعات']), purpose: purpose };
  }
  return { name: r.name, claimFlat: r.f, flatResident: r, verdict: 'open', kind: 'ok', purpose: purpose };
}

/* ---------- الشيفت ---------- */
var SAVE_KEY = 'mazzix_guardgate3d_v1';
function loadSave() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    var d = JSON.parse(raw);
    if (!d || typeof d.shift !== 'number') return null;
    if (d.up) { G.up.heart = d.up.heart || 0; G.up.patience = d.up.patience || 0; G.up.pay = d.up.pay || 0; }
    return d;
  } catch (e) { return null; }
}
function writeSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ shift: G.shift, money: G.money, total: G.ok, up: G.up }));
  } catch (e) {}
}

var CLOCK_RATE = 2;   /* دقيقة لعب لكل ثانية حقيقية: 10 ساعات = 5 دقايق */
function nowMin() { return (20 * 60 + Math.floor((G.shiftElapsed || 0) * CLOCK_RATE)) % 1440; }
function updateClock() {
  var m = nowMin();
  var hh = Math.floor(m / 60), mm = m % 60, h12 = hh % 12; if (h12 === 0) h12 = 12;
  var cel = $('#clock'); if (cel) cel.textContent = h12 + ':' + (mm < 10 ? '0' : '') + mm;
  var ap = $('#ampm'); if (ap) ap.textContent = hh >= 12 ? 'م' : 'ص';
}
function hud() {
  $('#shiftNum').textContent = G.shift;
  updateClock();
  $('#money').textContent = G.money;
  var _hp = document.getElementById('hearts');
  if (_hp) {
    var _h = '';
    for (var _i = 0; _i < heartsMax(); _i++) _h += '<i style="font-style:normal;opacity:' + (_i < G.hearts ? 1 : 0.22) + '">❤️</i>';
    _hp.innerHTML = _h;
    _hp.style.display = 'flex'; _hp.style.gap = '1px';
  }
  $('#left').textContent = G.leftInShift;
}
var hintEl = $('#hint');
function setHint(t, sticky) {
  if (!t) { hintEl.style.opacity = 0; return; }
  hintEl.textContent = t; hintEl.style.opacity = 1;
  if (!sticky) G.hintTimer = 3.0;
}
function showToast(txt, color) {
  var el = $('#toast');
  el.textContent = txt; el.style.color = color || '#fff';
  el.style.opacity = 1; el.style.transform = 'translate(-50%,-50%) scale(1.06)';
  setTimeout(function () {
    el.style.opacity = 0; el.style.transform = 'translate(-50%,-50%) scale(0.94)';
  }, 950);
}
function flash(color) {
  var el = $('#flash');
  el.style.background = color;
  el.style.opacity = 0.5;
  setTimeout(function () { el.style.opacity = 0; }, 170);
}

function setButtons(on) {
  var _a = document.getElementById('btnAsk'), _t = document.getElementById('btnTorch'), _g = document.getElementById('btnBag');
  if (_a) _a.disabled = !on;
  if (_t) _t.disabled = !on;
  if (_g) _g.disabled = !on;
  $('#btnOpen').disabled = !on;
  $('#btnRefuse').disabled = !on;
}

function spawnVisitor() {
  if (G.leftInShift <= 0 || G.waiting || G.busy) return;
  var cfg = shiftConfig(G.shift);
  var data = makeVisitorData(cfg);
  var v = new Visitor({ model: instantiateModel(), data: data, patience: cfg.patience });
  G.waiting = v; VISITORS.push(v);
  G.leftInShift--;
  hud();
  setHint('');
  setButtons(false);
  $('#bubble').style.display = 'none';
}
var _modelQueue = [];
function instantiateModel() {
  var i = pickFreeModel();
  var holder = { root: new THREE.Group(), mixer: new THREE.AnimationMixer(new THREE.Group()), walk: null };
  if (CHAR_BUF[i]) {
    instantiate(i, function (m) {
      if (m) {
        holder.root.add(m.root); holder.mixer = m.mixer; holder.walk = m.walk; holder.arms = m.arms;
        if (holder.onReady) holder.onReady();
      }
    });
  } else {
    var d = dummyPerson();
    holder.root.add(d.root); holder.mixer = d.mixer;
  }
  return holder;
}

/* ---------- الفقاعة فوق راس الزائر ---------- */
var _v3 = new THREE.Vector3();
function placeBubble() {
  var el = $('#bubble');
  var v = G.waiting;
  if (!v || v.state !== 'wait') { el.style.display = 'none'; return; }
  _v3.set(v.root.position.x, 1.86, v.root.position.z).project(camera);
  var x = (_v3.x + 1) / 2 * window.innerWidth;
  var y = (1 - _v3.y) / 2 * window.innerHeight;
  el.style.display = 'block';
  el.style.left = clamp(x, 96, window.innerWidth - 96) + 'px';
  el.style.top = Math.max(84, y - 10) + 'px';
}

/* ---------- القرار ---------- */
var STREAK = 0;
function onDecision(choice, why) {
  var v = G.waiting;
  if (!v) return;
  G.waiting = null;
  setButtons(false);
  $('#bubble').style.display = 'none';
  $('#patience').style.display = 'none';

  if (why === 'timeout') {
    loseHeart('الزائر زهق ومشي');
    nextVisitorSoon(1.1);
    return;
  }
  var correct = (choice === v.data.verdict);
  if (correct) {
    STREAK++;
    var pay = 12 + (G.up.pay || 0) * 2 + (STREAK % 3 === 0 ? 6 : 0);
    G.money += pay; G.ok++; G.dayOk++; G.dayMoney += pay;
    showToast('قرار صح  +' + pay, '#6ee7a0');
    flash('rgba(60,220,140,.28)');
    beep(880, 0.09, 0.16);
    if (choice === 'open') { openGate(); v.leave(true); }
    else { v.leave(false); setHint('تمام — مش من السكان، اترفض', false); }
    writeSave();
  } else {
    STREAK = 0;
    G.bad++; G.dayBad++;
    loseHeart(reasonText(v.data, choice));
    if (choice === 'open') v.leave(true); else v.leave(false);
  }
  hud();
  nextVisitorSoon(1.4);
}
function reasonText(d, choice) {
  if (d.kind === 'banned') return 'الاسم ده في قائمة الممنوعين';
  if (d.kind === 'stranger') return 'الاسم ده مش في الكشف خالص';
  if (d.kind === 'mismatch') return 'شقة ' + d.claimFlat + ' باسم ' + d.flatResident.name;
  if (d.kind === 'contraband') return 'شنطته فيها ' + (d.bag || 'حاجة ممنوعة');
  if (d.kind === 'late') return 'مواعيد شقة ' + d.claimFlat + ' من ' + minTo12(hhmmToMin(d.flatResident.from)) + ' لـ' + minTo12(hhmmToMin(d.flatResident.to));
  return 'ده ساكن فعلاً في شقة ' + d.claimFlat;
}
function loseHeart(msg) {
  G.hearts--;
  flash('rgba(230,60,50,.30)');
  beep(150, 0.22, 0.2);
  showToast('غلط — ' + msg, '#ff8a80');
  hud();
  if (G.hearts <= 0) endShift(true);
}
function nextVisitorSoon(t) {
  if (G.hearts <= 0) return;
  G.spawnTimer = t;
  if (G.leftInShift > 0) setHint('الزائر اللي بعده في السكة…', true);
}

/* ---------- بوابة بتتفتح وتتقفل ---------- */
function openGate() {
  G.gateOpen = true; G.gateT = 0;
  gateSound();
  setHint('البوابة اتفتحت', false);
}
function updateGate(dt) {
  if (!BARRIER) return;
  var target = G.gateOpen ? 1.42 : 0;
  BARRIER.arm.rotation.z = lerp(BARRIER.arm.rotation.z, target, Math.min(1, dt * 4.2));
  var on = G.gateOpen;
  BARRIER.lamp.material.emissive.setHex(on ? 0x2aff5a : 0xff2a1a);
  BARRIER.lamp.material.color.setHex(on ? 0x1a5c22 : 0x5c1512);
  if (G.gateOpen) {
    G.gateT += dt;
    if (G.gateT > 3.2) G.gateOpen = false;
  }
}

/* ---------- صوت ---------- */
var AC = null;
function audioInit() {
  if (AC) return;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
}
function beep(freq, dur, vol) {
  if (!AC) return;
  try {
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.value = vol || 0.15;
    g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
    o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
  } catch (e) {}
}
function gateSound() {
  if (!AC) return;
  try {
    var n = AC.createBufferSource();
    var buf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 2.2);
    n.buffer = buf;
    var f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.2;
    var g = AC.createGain(); g.gain.value = 0.22;
    n.connect(f); f.connect(g); g.connect(AC.destination); n.start();
  } catch (e) {}
}

/* ---------- الشيفت: بداية ونهاية ---------- */
function startShift() {
  var cfg = shiftConfig(G.shift);
  G.running = true; G.hearts = heartsMax(); G.ok = G.ok || 0; G.dayOk = 0; G.dayBad = 0; G.dayMoney = 0;
  G.leftInShift = cfg.visitors; G.shiftTotal = cfg.visitors;
  G.waiting = null; G.busy = false; STREAK = 0;
  VISITORS.forEach(function (v) { scene.remove(v.root); });
  VISITORS = [];
  G.gateOpen = false;
  $('#scrStart').classList.remove('on'); $('#scrEnd').classList.remove('on'); $('#scrHow').classList.remove('on');
  closeSheet();
  hud(); audioInit();
  setHint('الزائر بيوصل… افتح ورقة السكان وشوف اسمه', false);
  G.spawnTimer = 0.9; G.shiftElapsed = 0; updateClock();
}
function endShift(failed) {
  G.running = false;
  setButtons(false);
  $('#bubble').style.display = 'none';
  $('#patience').style.display = 'none';
  $('#endTitle').textContent = failed ? 'خلصت القلوب' : 'خلص الشيفت';
  $('#stOk').textContent = G.dayOk;
  $('#stBad').textContent = G.dayBad;
  $('#stMoney').textContent = G.dayMoney;
  $('#endMsg').textContent = failed
    ? 'الشيفت اتوقف. فلوسك معاك — هتعيد نفس الشيفت من أوله.'
    : 'شغل نضيف. الشيفت اللي بعده زوار أكتر وقواعد أكتر.';
  $('#btnNext').textContent = failed ? 'أعد الشيفت' : 'الشيفت التالي';
  writeSave();
  $('#scrEnd').classList.add('on');
}

/* ---------- الرسم والحلقة ---------- */
function resize() {
  var w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px';
  renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  applyCam();
}
window.addEventListener('resize', resize);

var clock = new THREE.Clock();
var bubbleFor = null;
function step(dt) {

  /* لمبة خفيفة بتترعش زي الصوديوم */
  gateLamp.intensity = 26 + Math.sin(performance.now() / 480) * 1.4;

  updateStreet(dt);
  if (G.running) { G.shiftElapsed = (G.shiftElapsed || 0) + dt; updateClock(); }
  VISITORS.forEach(function (v) { v.update(dt); });
  for (var i = VISITORS.length - 1; i >= 0; i--) {
    if (VISITORS[i].state === 'gone') { scene.remove(VISITORS[i].root); VISITORS.splice(i, 1); }
  }

  var v = G.waiting;
  if (v && v.state === 'wait' && bubbleFor !== v) {
    bubbleFor = v;
    if (v.data.revealed) {
      $('#bName').textContent = v.data.name;
      $('#bClaim').textContent = 'ساكن في شقة ' + v.data.claimFlat;
    } else {
      $('#bName').textContent = 'مش واضح';
      $('#bClaim').textContent = 'اطلب البطاقة عشان تعرف الاسم';
    }
    $('#bWhy').textContent = 'السبب: ' + v.data.purpose;
    var bt = document.getElementById('bTime');
    if (bt) bt.textContent = 'وصل ' + $('#clock').textContent + ' ' + $('#ampm').textContent;
    $('#bubble').style.display = 'block';
    $('#patience').style.display = 'block';
    setButtons(true);
    if (G.ok === 0 && G.bad === 0) setHint('دوس على «ورقة السكان» وشوف الاسم على شقة ' + v.data.claimFlat, false);
  }
  if (!v || v.state !== 'wait') bubbleFor = null;
  placeBubble();

  if (v && v.state === 'wait') {
    var pct = clamp(v.patience / v.maxPatience, 0, 1);
    var pf = $('#patienceFill');
    pf.style.width = (pct * 100) + '%';
    pf.style.background = pct > 0.5 ? '#5ed07e' : pct > 0.25 ? '#ffc861' : '#ff6b5e';
  }

  updateGate(dt);

  if (G.running) {
    if (!G.waiting && !G.busy) {
      G.spawnTimer -= dt;
      if (G.spawnTimer <= 0) {
        if (G.leftInShift > 0) spawnVisitor();
        else if (VISITORS.length === 0) endShift(false);
      }
    }
    if (G.hintTimer > 0) { G.hintTimer -= dt; if (G.hintTimer <= 0) hintEl.style.opacity = 0; }
  }
  window.__FR = (window.__FR || 0) + 1;
}
var _breath = 0;
function guardIdle(dt) {
  _breath += dt;
  var b = Math.sin(_breath * 1.25), sw = Math.sin(_breath * 0.41), sh = Math.sin(_breath * 0.17);
  camera.position.set(CAM.pos.x + sw * 0.012, CAM.pos.y + b * 0.007, CAM.pos.z);
  camera.lookAt(CAM.look.x + sw * 0.045 + sh * 0.02, CAM.look.y + b * 0.005, CAM.look.z);
}
function loop() {
  requestAnimationFrame(loop);
  var dt = Math.min(clock.getDelta(), 0.05);
  step(dt);
  guardIdle(dt);
  renderer.render(scene, camera);
}

/* ---------- واجهة ---------- */
$('#btnStart').addEventListener('click', function () { audioInit(); startShift(); });
$('#btnNext').addEventListener('click', function () {
  if ($('#btnNext').textContent.indexOf('أعد') === 0) { startShift(); }
  else { G.shift++; writeSave(); startShift(); }
});
$('#btnOpen').addEventListener('click', function () { onDecision('open'); });
$('#btnRefuse').addEventListener('click', function () { onDecision('refuse'); });
$('#btnSheet').addEventListener('click', function () { G.sheetOpen ? closeSheet() : openSheet(); });
$('#btnSheetClose').addEventListener('click', closeSheet);
$('#btnHow').addEventListener('click', function () {
  $('#scrStart').classList.remove('on');
  $('#scrHow').classList.add('on');
});
$('#btnHowGo').addEventListener('click', function () {
  try { localStorage.setItem('gg3d_how', '1'); } catch (e) {}
  $('#scrHow').classList.remove('on');
  audioInit(); startShift();
});

/* ---------- طريقة اللعب ---------- */
(function fillHow() {
  var steps = [
    'الزائر بيوصل البوابة ويقول اسمه والشقة اللي ساكن فيها.',
    'افتح «ورقة السكان» ودوّر على الاسم على الشقة دي.',
    'الاسم على الكشف وفي نفس الشقة → افتح البوابة.',
    'الاسم مش في الكشف، أو على شقة تانية → ارفض.',
    'كل قرار غلط بياخد قلب. ٣ قلوب وتخلص الشيفت — وترجع تعيده وفلوسك معاك.'
  ];
  var html = '';
  steps.forEach(function (t, i) { html += '<div class="howRow"><b>' + (i + 1) + '</b><span>' + t + '</span></div>'; });
  $('#howList').innerHTML = html;
})();

/* ---------- الإقلاع ---------- */
var loadBar = $('#loadBar'), loadTxt = $('#loadTxt');
function setLoad(p, t) { loadBar.style.width = (p * 100) + '%'; if (t) loadTxt.textContent = t; }

function boot() {
  resize();
  buildSheet();
  setLoad(0.08, 'بنجهز البوابة…');
  Promise.all([
    loadAssets(function (p) { setLoad(0.06 + p * 0.3, 'بنحمّل الشارع… ' + Math.round(p * 100) + '%'); }),
    loadCharacters(function (p) { setLoad(0.36 + p * 0.58, 'بنحمّل الناس… ' + Math.round(p * 100) + '%'); })
  ])
    .then(function () {
      applyRealMaterials();
      var sv = loadSave();
      if (sv) {
        G.shift = sv.shift || 1; G.money = sv.money || 0; G.ok = sv.total || 0;
        $('#btnStart').textContent = 'كمّل من الشيفت ' + G.shift;
      }
      setLoad(1, 'جاهز');
      setTimeout(function () {
        $('#scrLoad').classList.remove('on');
        $('#scrStart').classList.add('on');
        hud();
      }, 260);
    });
}

/* ---------- خطّافات للاختبار ---------- */
window.__GG = {
  G: G,
  state: function () {
    var v = G.waiting;
    return {
      shift: G.shift, money: G.money, hearts: G.hearts, left: G.leftInShift,
      waiting: v ? { name: v.data.name, flat: v.data.claimFlat, verdict: v.data.verdict, kind: v.data.kind, state: v.state } : null,
      visitors: VISITORS.length, ok: G.ok, bad: G.bad, running: G.running
    };
  },
  legs: function () {
    var out = [];
    scene.traverse(function (o) {
      if (o.isBone && /(UpLeg|Leg|Foot)$/.test(o.name)) {
        out.push(o.name + ':' + o.quaternion.x.toFixed(3) + ',' + o.quaternion.z.toFixed(3));
      }
    });
    return out.slice(0, 12);
  },
  visitors: function () {
    return VISITORS.map(function (v) {
      return { x: +v.root.position.x.toFixed(2), z: +v.root.position.z.toFixed(2), state: v.state,
        ts: v.model.walk ? +v.model.walk.timeScale.toFixed(2) : null,
        clip: v.model.walk ? +v.model.walk.time.toFixed(2) : null };
    });
  },
  decide: onDecision,
  openSheet: openSheet, closeSheet: closeSheet,
  startShift: startShift,
  cam: function (x, y, z, lx, ly, lz) { CAM.pos.set(x, y, z); CAM.look.set(lx, ly, lz); applyCam(); },
  setArms: function (ax, ay, az, ang) {
    VISITORS.forEach(function (v) {
      if (!v.model.arms) return;
      v.model.arms.forEach(function (a) {
        var sign = a.bone.name === 'LeftArm' ? 1 : -1;
        a.q.setFromAxisAngle(new THREE.Vector3(ax, ay, az).normalize(), sign * ang);
      });
    });
    renderer.render(scene, camera);
  },
  ff: function (sec) {
    var n = Math.round(sec * 60);
    for (var i = 0; i < n; i++) step(1 / 60);
    renderer.render(scene, camera);
    return window.__GG.state();
  }
};

var QS = new URLSearchParams(location.search);
if (QS.get('demo') === '1') {
  setInterval(function () {
    try {
      document.title = 'S ' + JSON.stringify(window.__GG.state()) + ' | t=' + G.spawnTimer.toFixed(2) +
        ' busy=' + G.busy + ' err=' + window.__ERR + ' frames=' + window.__FR;
    } catch (e) { document.title = 'T ' + e.message; }
  }, 400);
  var wait = setInterval(function () {
    if (!$('#scrLoad').classList.contains('on')) {
      clearInterval(wait);
      if (QS.get('shift')) G.shift = parseInt(QS.get('shift'), 10) || 1;
      if (QS.get('force')) FORCE_KIND = QS.get('force');
      startShift();
      if (QS.get('mdl') !== null && QS.get('mdl') !== undefined) FORCE_MODEL = parseInt(QS.get('mdl'), 10);
      var ffs = parseFloat(QS.get('ff') || '0');
      if (ffs > 0) window.__GG.ff(ffs);
      if (QS.get('pose')) {
        var pv = parseFloat(QS.get('pose'));
        setTimeout(function () {
          VISITORS.forEach(function (vv) { if (vv.model.walk) { vv.model.walk.timeScale = 0; vv.model.walk.time = pv; } });
          renderer.render(scene, camera);
        }, 60);
      }
      if (QS.get('arm')) {
        var av = QS.get('arm').split(',').map(parseFloat);
        setTimeout(function () { window.__GG.setArms(av[0], av[1], av[2], av[3]); }, 80);
      }
      var cp = QS.get('cam');
      if (cp) { var a = cp.split(',').map(parseFloat); window.__GG.cam(a[0], a[1], a[2], a[3], a[4], a[5]); renderer.render(scene, camera); }
      if (QS.get('sheet') === '1') openSheet();
    }
  }, 200);
}
if (QS.get('auto') === '1') {
  setTimeout(function () {
    var out = [];
    if (QS.get('shift')) G.shift = parseInt(QS.get('shift'), 10) || 1;
    if (QS.get('force')) FORCE_KIND = QS.get('force');
    startShift();
    for (var i = 0; i < 40; i++) {
      if ($('#scrEnd').classList.contains('on')) break;
      var v = G.waiting;
      if (!v || v.state !== 'wait') { window.__GG.ff(2.0); v = G.waiting; }
      if (!v || v.state !== 'wait') { if (!G.waiting && G.leftInShift === 0) break; continue; }
      var st = window.__GG.state();
      out.push({ name: v.data.name, flat: v.data.claimFlat, kind: v.data.kind, want: v.data.verdict, hearts: st.hearts });
      onDecision(QS.get('mode') === 'wrong' ? (v.data.verdict === 'open' ? 'refuse' : 'open') : v.data.verdict);
      window.__GG.ff(1.6);
    }
    window.__GG.ff(2.0);
    var pre = document.createElement('pre');
    pre.id = 'autolog';
    pre.textContent = 'AUTOLOG ' + JSON.stringify({
      decisions: out, ok: G.dayOk, bad: G.dayBad, money: G.dayMoney, hearts: G.hearts,
      endShown: $('#scrEnd').classList.contains('on'),
      endTitle: $('#endTitle').textContent, endMsg: $('#endMsg').textContent,
      state: window.__GG.state(), err: window.__ERR
    });
    document.body.appendChild(pre);
    document.title = 'AUTO done';
  }, 900);
}
/* عداد أداء: ?fps=1 */
if (location.search.indexOf('fps=1') >= 0) {
  var _el = document.createElement('div');
  _el.style.cssText = 'position:fixed;top:2px;left:2px;z-index:99;background:rgba(0,0,0,.66);color:#31D08A;font:11px/1.3 monospace;padding:2px 5px;border-radius:5px;direction:ltr;pointer-events:none';
  document.body.appendChild(_el);
  var _f = 0, _t0 = performance.now();
  (function _tick() {
    _f++;
    var now = performance.now();
    if (now - _t0 > 500) {
      var r = renderer.info.render;
      _el.textContent = Math.round(_f * 1000 / (now - _t0)) + 'fps ' + r.calls + 'dc ' + Math.round(r.triangles / 1000) + 'k';
      _f = 0; _t0 = now;
    }
    requestAnimationFrame(_tick);
  })();
}

boot();
loop();
})();
