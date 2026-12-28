/* ملك الطعمية 3D — MAZZIX engine build */
(function () {
'use strict';
var $ = function (s) { return document.querySelector(s); };
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
var lerp = function (a, b, t) { return a + (b - a) * t; };
var rnd = function (a, b) { return a + Math.random() * (b - a); };

var canvas = $('#view');
var RS = 1.0;  /* رسم بالحجم الطبيعي — الحدة مش قابلة للتفاوض */
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.physicallyCorrectLights = true;

var scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0f16);
scene.fog = new THREE.Fog(0x0b1119, 9, 34);

var camera = new THREE.PerspectiveCamera(78, 1, 0.04, 80);
var CAM = { pos: new THREE.Vector3(0, 2.66, -2.6), look: new THREE.Vector3(0, 0.95, 0.3) };
function applyCam() {
  camera.position.copy(CAM.pos);
  camera.lookAt(CAM.look);
}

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
function noise(g, w, h, n, a) {
  for (var i = 0; i < n; i++) {
    g.fillStyle = 'rgba(0,0,0,' + (Math.random() * a) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}
var TEX = {};
TEX.tile = tex(256, 256, function (g, w, h) {
  g.fillStyle = '#cfc7b6'; g.fillRect(0, 0, w, h);
  for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
    g.fillStyle = 'rgba(255,255,255,' + (0.55 + Math.random() * 0.25) + ')';
    g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    g.fillStyle = 'rgba(120,110,95,' + (0.04 + Math.random() * 0.06) + ')';
    g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
  }
  g.strokeStyle = 'rgba(90,84,74,.55)'; g.lineWidth = 2;
  for (var i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  noise(g, w, h, 400, 0.10);
}, 3, 3);
TEX.plaster = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#b8ad9a'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 900, 0.16);
}, 2, 2);
TEX.asphalt = tex(256, 256, function (g, w, h) {
  g.fillStyle = '#232529'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 2600; i++) {
    g.fillStyle = 'rgba(' + (60 + Math.random() * 60 | 0) + ',' + (60 + Math.random() * 60 | 0) + ',' + (65 + Math.random() * 60 | 0) + ',' + (0.10 + Math.random() * 0.25) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
}, 6, 6);
TEX.bread = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#e3c48c'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 260; i++) {
    g.fillStyle = 'rgba(' + (150 + Math.random() * 60 | 0) + ',' + (110 + Math.random() * 50 | 0) + ',' + (60 + Math.random() * 40 | 0) + ',.5)';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 3, 0, 6.3); g.fill();
  }
}, 1, 1);
TEX.mix = tex(64, 64, function (g, w, h) {
  g.fillStyle = '#6f8a3d'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 300; i++) {
    g.fillStyle = 'rgba(' + (90 + Math.random() * 70 | 0) + ',' + (120 + Math.random() * 60 | 0) + ',' + (40 + Math.random() * 40 | 0) + ',.85)';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2.2, 0, 6.3); g.fill();
  }
}, 1, 1);
TEX.sign = tex(256, 128, function (g, w, h) {
  g.fillStyle = '#14181d'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = '#ffd23f'; g.font = 'bold 34px Tahoma,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('فول وطعمية', w / 2, 38);
  g.fillStyle = '#e8e2d2'; g.font = 'bold 22px Tahoma,Arial';
  g.fillText('ساندوتش ١٢ جنيه', w / 2, 78);
  g.fillStyle = '#9aa0a8'; g.font = '18px Tahoma,Arial';
  g.fillText('طعمية ٣ جنيه', w / 2, 104);
}, 1, 1);
TEX.shadow = tex(64, 64, function (g, w, h) {
  var gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,.22)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, 1, 1, false);
TEX.brushed = tex(256, 256, function (g, w, h) {
  g.fillStyle = '#8a9199'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 900; i++) {
    var y = Math.random() * h, a = 0.05 + Math.random() * 0.16;
    g.strokeStyle = 'rgba(' + (200 + Math.random() * 55 | 0) + ',' + (205 + Math.random() * 50 | 0) + ',' + (215 + Math.random() * 40 | 0) + ',' + a + ')';
    g.lineWidth = Math.random() * 1.6;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (Math.random() - 0.5) * 3); g.stroke();
  }
  for (var j = 0; j < 40; j++) {
    g.fillStyle = 'rgba(40,44,48,' + (0.04 + Math.random() * 0.08) + ')';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 22, 0, 6.3); g.fill();
  }
}, 2, 2);
TEX.enamel = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 260; i++) {
    g.fillStyle = 'rgba(120,115,100,' + (0.02 + Math.random() * 0.06) + ')';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 0, 6.3); g.fill();
  }
}, 1, 1);
TEX.oil = tex(128, 128, function (g, w, h) {
  g.fillStyle = '#6b4a10'; g.fillRect(0, 0, w, h);
  for (var i = 0; i < 120; i++) {
    g.fillStyle = 'rgba(255,205,90,' + (0.05 + Math.random() * 0.15) + ')';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 5, 0, 6.3); g.fill();
  }
}, 2, 2);

var MAT = {};
MAT.wall = new THREE.MeshStandardMaterial({ map: TEX.plaster, roughness: 0.94, metalness: 0.02, color: 0xcfc7b8 });
MAT.tile = new THREE.MeshStandardMaterial({ map: TEX.tile, roughness: 0.55, metalness: 0.04, color: 0x7d786e });
MAT.steel = new THREE.MeshStandardMaterial({ map: TEX.brushed, color: 0x9aa2aa, roughness: 0.42, metalness: 0.72 });
MAT.enamel = new THREE.MeshStandardMaterial({ map: TEX.enamel, color: 0xffffff, roughness: 0.32, metalness: 0.04 });
MAT.castIron = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.82, metalness: 0.35 });
MAT.steelDark = new THREE.MeshStandardMaterial({ color: 0x30353a, roughness: 0.55, metalness: 0.65 });
MAT.wood = new THREE.MeshStandardMaterial({ color: 0x6b4526, roughness: 0.78, metalness: 0.04 });
MAT.dark = new THREE.MeshStandardMaterial({ color: 0x191d22, roughness: 0.7, metalness: 0.3 });
MAT.asphalt = new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: 0.95, metalness: 0.05, color: 0x8a8a90 });
MAT.kerb = new THREE.MeshStandardMaterial({ color: 0x9a968c, roughness: 0.9, metalness: 0.03 });
MAT.bread = new THREE.MeshStandardMaterial({ map: TEX.bread, roughness: 0.85, metalness: 0.0 });
MAT.mix = new THREE.MeshStandardMaterial({ map: TEX.mix, roughness: 0.9, metalness: 0.0 });
MAT.oil = new THREE.MeshStandardMaterial({ map: TEX.oil, roughness: 0.16, metalness: 0.35, transparent: true, opacity: 0.96 });
MAT.glass = new THREE.MeshStandardMaterial({ color: 0x9fc7d8, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.3 });
MAT.bulb = new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd489, emissiveIntensity: 3.4, roughness: 0.5 });
MAT.sign = new THREE.MeshStandardMaterial({ map: TEX.sign, roughness: 0.6, metalness: 0.1, emissive: 0x1a1a10, emissiveIntensity: 0.5 });
MAT.tahini = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.55 });
MAT.tomato = new THREE.MeshStandardMaterial({ color: 0xc2331f, roughness: 0.5 });
MAT.pickle = new THREE.MeshStandardMaterial({ color: 0x6f8f2a, roughness: 0.6 });
MAT.cheese = new THREE.MeshStandardMaterial({ color: 0xf3e3a4, roughness: 0.45 });
MAT.sheet = new THREE.MeshStandardMaterial({ color: 0xe9e3d6, roughness: 0.85 });
MAT.blanket = new THREE.MeshStandardMaterial({ color: 0x7d2b24, roughness: 0.9 });
MAT.curtain = new THREE.MeshStandardMaterial({ color: 0xc9b48c, roughness: 0.95 });
MAT.paint = new THREE.MeshStandardMaterial({ color: 0x8c7f6b, roughness: 0.95 });
MAT.raw = new THREE.MeshStandardMaterial({ map: TEX.mix, color: 0xd8e6b0, roughness: 0.9 });
MAT.burnt = new THREE.MeshStandardMaterial({ color: 0x3a2410, roughness: 0.9 });

function box(w, h, d, m, x, y, z) {
  var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x || 0, y || 0, z || 0);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}
function cyl(rt, rb, h, seg, m, x, y, z) {
  var o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), m);
  o.position.set(x || 0, y || 0, z || 0);
  o.castShadow = true; o.receiveShadow = true;
  return o;
}

/* ---------- إضاءة ---------- */
var hemi = new THREE.HemisphereLight(0xb3aca0, 0x3c2e20, 0.42); scene.add(hemi);
var shopLight = new THREE.SpotLight(0xffe0b8, 58, 13, 1.02, 0.9, 2);
shopLight.position.set(0, 2.3, 0.05); shopLight.target.position.set(0, 0.9, 0.25);
scene.add(shopLight); scene.add(shopLight.target);

/* ---------- المشهد: مبني من ملف محرك MAZZIX ---------- */
var world = new THREE.Group(); scene.add(world);
var STA = {};       /* المحطات التفاعلية */
var props = [];

function addSta(id, mesh, radius, pos, extra) {
  var s = { id: id, mesh: mesh, r: radius, pos: pos.clone(), extra: extra || {} };
  STA[id] = s; mesh.userData.sta = s; props.push(mesh); return s;
}

var BUILD = {
  floor: function (d) {
    var g = new THREE.Group();
    var f = box(d.s[0], 0.06, d.s[2], MAT.tile, 0, -0.03, 0);
    g.add(f); g.position.fromArray(d.p); return g;
  },
  wall: function (d) {
    var g = new THREE.Group();
    var m = box(d.s[0], d.s[1], d.s[2], MAT.wall, 0, d.s[1] / 2, 0);
    var lower = box(d.s[0], 1.1, d.s[2] + 0.01, MAT.tile, 0, 0.55, 0);
    g.add(m); g.add(lower);
    g.position.fromArray(d.p); g.rotation.fromArray(d.r); return g;
  },
  counter: function (d) {
    var g = new THREE.Group();
    g.add(box(d.s[0], 0.9, d.s[2], MAT.tile, 0, 0.45, 0));
    g.add(box(d.s[0] + 0.08, 0.06, d.s[2] + 0.08, MAT.steel, 0, 0.93, 0));
    g.add(box(d.s[0] + 0.1, 0.03, 0.03, MAT.steelDark, 0, 0.905, d.s[2] / 2 + 0.04));
    g.add(box(d.s[0] - 0.1, 0.04, 0.1, MAT.steel, 0, 0.72, d.s[2] / 2 + 0.02));
    /* ظل ملامس مرسوم بدل خريطة ظل حقيقية */
    var cs = new THREE.Mesh(new THREE.PlaneGeometry(d.s[0] * 1.75, d.s[2] * 1.75),
      new THREE.MeshBasicMaterial({ map: TEX.shadow, transparent: true, opacity: 0.5, depthWrite: false, color: 0x000000 }));
    cs.rotation.x = -Math.PI / 2; cs.position.y = 0.012; g.add(cs);
    g.position.fromArray(d.p); return g;
  },
  shelf: function (d) {
    var g = new THREE.Group();
    g.add(box(d.s[0], 0.05, 0.3, MAT.wood, 0, 0, 0));
    g.add(box(d.s[0], 0.05, 0.3, MAT.wood, 0, -0.42, 0));
    g.add(box(d.s[0], 0.05, 0.3, MAT.wood, 0, 0.42, 0));
    for (var i = -2; i <= 2; i++) {
      var jar = cyl(0.055, 0.06, 0.17, 12, i % 2 ? MAT.tahini : MAT.pickle, i * 0.26, 0.11, 0.02);
      g.add(jar);
    }
    g.position.fromArray(d.p); return g;
  },
  sign: function (d) {
    var g = new THREE.Group();
    var s = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.5), MAT.sign);
    s.position.set(0, 0, 0.02); g.add(s);
    g.position.fromArray(d.p); return g;
  },
  bulb: function (d) {
    var g = new THREE.Group();
    g.add(cyl(0.006, 0.006, 0.5, 6, MAT.dark, 0, 0.25, 0));
    var b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), MAT.bulb);
    b.position.y = 0.0; g.add(b);
    var shade = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.16, 16, 1, true), MAT.dark);
    shade.position.y = 0.12; shade.rotation.x = Math.PI; g.add(shade);
    g.position.fromArray(d.p); return g;
  },
  stove: function (d) {
    var g = new THREE.Group();
    g.add(box(0.5, 0.06, 0.5, MAT.dark, 0, 0.03, 0));
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2 + 0.78;
      g.add(cyl(0.012, 0.012, 0.16, 6, MAT.steelDark, Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14));
    }
    var flame = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.16, 18), new THREE.MeshBasicMaterial({ color: 0x5aa8ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    flame.rotation.x = -Math.PI / 2; flame.position.y = 0.075; g.add(flame);
    g.userData.flame = flame;
    g.position.fromArray(d.p); return g;
  },
  pan: function (d) {
    var g = new THREE.Group();
    g.add(cyl(0.26, 0.22, 0.15, 24, MAT.castIron, 0, 0.075, 0));
    var inner = cyl(0.245, 0.21, 0.14, 24, MAT.castIron, 0, 0.08, 0);
    g.add(inner);
    var oil = new THREE.Mesh(new THREE.CircleGeometry(0.235, 28), MAT.oil);
    oil.rotation.x = -Math.PI / 2; oil.position.y = 0.132; g.add(oil);
    var handle = box(0.04, 0.03, 0.22, MAT.dark, 0, 0.15, 0.3); g.add(handle);
    g.userData.oil = oil;
    g.position.fromArray(d.p);
    addSta('pan', g, 0.3, new THREE.Vector3(d.p[0], d.p[1] + 0.13, d.p[2]));
    return g;
  },
  bowl: function (d) {
    var g = new THREE.Group();
    g.add(cyl(0.21, 0.15, 0.16, 22, MAT.enamel, 0, 0.08, 0));
    g.add(cyl(0.215, 0.212, 0.03, 22, MAT.pickle, 0, 0.155, 0));
    var mix = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.05, 22), MAT.mix);
    mix.position.y = 0.13; g.add(mix);
    g.position.fromArray(d.p);
    addSta('bowl', g, 0.24, new THREE.Vector3(d.p[0], d.p[1] + 0.12, d.p[2]));
    return g;
  },
  board: function (d) {
    var g = new THREE.Group();
    var b = box(0.36, 0.03, 0.3, MAT.wood, 0, 0.015, 0);
    g.add(b);
    g.position.fromArray(d.p);
    addSta('board', g, 0.26, new THREE.Vector3(d.p[0], d.p[1] + 0.03, d.p[2]));
    return g;
  },
  basket: function (d) {
    var g = new THREE.Group();
    g.add(cyl(0.19, 0.15, 0.13, 18, MAT.wood, 0, 0.065, 0));
    /* مساحة لمس أكبر من السلة نفسها: أول حاجة اللاعب بيلمسها */
    g.add(box(0.46, 0.36, 0.46, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, 0.18, 0));
    var bg = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, transparent: true, depthWrite: false, opacity: 0 }));
    bg.scale.set(0.72, 0.72, 1); bg.position.set(0, 0.3, 0); g.add(bg);
    BASKET_GLOW = bg;
    for (var i = 0; i < 4; i++) {
      var pita = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), MAT.bread);
      pita.scale.set(1, 0.42, 0.9);
      pita.position.set(rnd(-0.05, 0.05), 0.11 + i * 0.035, rnd(-0.05, 0.05));
      pita.rotation.y = rnd(0, 3); pita.castShadow = true; g.add(pita);
    }
    g.position.fromArray(d.p);
    addSta('basket', g, 0.22, new THREE.Vector3(d.p[0], d.p[1] + 0.1, d.p[2]));
    return g;
  },
  plate: function (d) {
    var g = new THREE.Group();
    g.add(cyl(0.2, 0.18, 0.025, 24, MAT.enamel, 0, 0.012, 0));
    g.position.fromArray(d.p);
    addSta('plate', g, 0.22, new THREE.Vector3(d.p[0], d.p[1] + 0.05, d.p[2]));
    return g;
  },
  tray: function (d) {
    var g = new THREE.Group();
    g.add(box(0.26, 0.05, 0.22, MAT.steel, 0, 0.025, 0));
    var m = d.topping === 'tahini' ? MAT.tahini : d.topping === 'tomato' ? MAT.tomato : MAT.pickle;
    var food = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), m);
    food.scale.set(1, 0.55, 1); food.position.y = 0.085; food.castShadow = true; g.add(food);
    g.position.fromArray(d.p);
    addSta('tray-' + d.topping, g, 0.2, new THREE.Vector3(d.p[0], d.p[1] + 0.08, d.p[2]), { topping: d.topping });
    return g;
  },
  bin: function (d) {
    var g = new THREE.Group();
    g.add(cyl(0.13, 0.11, 0.3, 16, MAT.steelDark, 0, 0.15, 0));
    g.position.fromArray(d.p);
    addSta('bin', g, 0.2, new THREE.Vector3(d.p[0], d.p[1] + 0.15, d.p[2]));
    return g;
  },
  street: function (d) {
    var g = new THREE.Group();
    var s = new THREE.Mesh(new THREE.PlaneGeometry(26, 16), MAT.asphalt);
    s.rotation.x = -Math.PI / 2; s.receiveShadow = true; g.add(s);
    /* العمارات اللي على الناحية التانية من الشارع */
    var rows = [{ x: -5.6, w: 7.0, h: 5.4, s: 19 }, { x: 0.9, w: 5.2, h: 4.4, s: 71 },
                { x: 6.6, w: 6.0, h: 5.0, s: 31 }];
    var bill = new THREE.Mesh(new THREE.PlaneGeometry(22, 6.4),
      new THREE.MeshBasicMaterial({ map: TEX.streetRow }));
    bill.position.set(0, 3.2, 1.85); g.add(bill);
    g.position.fromArray(d.p); return g;
  },
  kerb: function (d) {
    var g = new THREE.Group();
    g.add(box(9, 0.14, 0.5, MAT.kerb, 0, 0.07, 0));
    g.position.fromArray(d.p); return g;
  },
  lamp: function (d) {
    var g = new THREE.Group();
    g.add(cyl(0.06, 0.09, 4.6, 10, MAT.steelDark, 0, 2.3, 0));
    g.add(box(0.1, 0.1, 0.9, MAT.steelDark, 0, 4.5, 0.4));
    g.add(box(0.36, 0.12, 0.5, MAT.dark, 0, 4.42, 0.8));
    g.add(box(0.3, 0.04, 0.42, MAT.bulb, 0, 4.36, 0.8));
    g.position.fromArray(d.p); return g;
  },
  shutter: function (d) {
    var g = new THREE.Group();
    g.add(box(3.2, 3.2, 0.3, MAT.wall, 0, 1.6, 0));
    var sh = box(2.6, 2.4, 0.12, MAT.steelDark, 0, 1.2, 0.18);
    g.add(sh);
    g.add(box(2.8, 0.35, 0.2, MAT.sign, 0, 2.7, 0.2));
    g.position.fromArray(d.p); g.rotation.fromArray(d.r); return g;
  },
  kiosk: function (d) {
    var g = new THREE.Group();
    g.add(box(1.8, 1.9, 1.3, MAT.wood, 0, 0.95, 0));
    g.add(box(2.0, 0.12, 1.5, MAT.dark, 0, 1.96, 0));
    var glass = box(1.4, 0.7, 0.06, MAT.glass, 0, 1.35, 0.66); g.add(glass);
    g.position.fromArray(d.p); g.rotation.fromArray(d.r); return g;
  }
};

function facadeMat(seed) {
  var t = tex(256, 256, function (g, cw, ch) {
    g.fillStyle = '#232830'; g.fillRect(0, 0, cw, ch);
    var r = seed;
    function rnd() { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }
    for (var y = 16; y < ch - 12; y += 27) {
      for (var x = 10; x < cw - 18; x += 31) {
        var lit = rnd() < 0.4;
        g.fillStyle = lit ? (rnd() < 0.5 ? '#ffcd84' : '#ffe3b0') : '#15181d';
        g.fillRect(x, y, 17, 19);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.95, metalness: 0.02 });
}

TEX.glow = tex(128, 128, function (g, w, h) {
  var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,228,160,0.95)');
  gr.addColorStop(0.45, 'rgba(255,200,90,0.35)');
  gr.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, 1, 1);

TEX.streetRow = tex(512, 160, function (g, w, h) {
  g.fillStyle = '#0b0f14'; g.fillRect(0, 0, w, h);
  var x = 0, i = 0;
  while (x < w) {
    var bw = 44 + ((i * 37) % 52), bh = 58 + ((i * 53) % 78);
    g.fillStyle = i % 2 ? '#1b2027' : '#232a33';
    g.fillRect(x, h - bh - 18, bw, bh);
    for (var wy = h - bh - 10; wy < h - 32; wy += 18) {
      for (var wx = x + 6; wx < x + bw - 10; wx += 14) {
        var lit = ((wx * 7 + wy * 13 + i * 29) % 100) < 42;
        g.fillStyle = lit ? (wx % 2 ? '#ffcf87' : '#ffe2ad') : '#12161b';
        g.fillRect(wx, wy, 8, 10);
      }
    }
    g.fillStyle = '#2a1c0c'; g.fillRect(x + 3, h - 26, bw - 6, 22);
    g.fillStyle = '#ffb457'; g.fillRect(x + 8, h - 22, bw - 16, 15);
    x += bw + 4; i++;
  }
}, 1, 1);

TEX.shopSign = tex(512, 128, function (g, w, h) {
  var gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#2a1a08'); gr.addColorStop(1, '#120c05');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffcf5a'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = '#ffd766'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 62px Tahoma,Arial'; g.fillText('ملك الطعمية', w / 2, h / 2 + 2);
  g.fillStyle = '#e8b64a'; g.font = 'bold 18px Tahoma,Arial';
  g.fillText('فول وطعمية', w / 2, h - 30);
}, 1, 1);

TEX.menuBoard = tex(512, 300, function (g, w, h) {
  g.fillStyle = '#15100a'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#c9a45c'; g.lineWidth = 7; g.strokeRect(10, 10, w - 20, h - 20);
  g.fillStyle = '#f2d489'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 74px Tahoma,Arial';
  g.fillText('الأسعار', w / 2, 68);
  g.strokeStyle = '#8a6d34'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(60, 116); g.lineTo(w - 60, 116); g.stroke();
  g.font = 'bold 54px Tahoma,Arial'; g.fillStyle = '#f0e4c8';
  g.fillText('ساندوتش طعمية  12', w / 2, 172);
  g.fillText('طبق طعمية  15', w / 2, 242);
}, 1, 1);

var SIGNG = null;
function buildSignboard() {
  var g = new THREE.Group();
  var mat = new THREE.MeshStandardMaterial({ map: TEX.shopSign, emissiveMap: TEX.shopSign, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.6 });
  var board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.06), mat);
  g.add(board);
  var frame = box(1.78, 0.06, 0.09, MAT.dark, 0, 0.24, 0); g.add(frame);
  var frame2 = box(1.78, 0.06, 0.09, MAT.dark, 0, -0.24, 0); g.add(frame2);
  g.position.set(0, 2.47, 0.74);
  g.rotation.y = Math.PI;
  SIGNG = g;
  return g;
}

function buildScene(def) {
  def.objects.forEach(function (d) {
    if (d.kind === 'bulb') return; /* اللمبة القديمة كانت بتطفو في النص */
    var b = BUILD[d.kind];
    if (!b) return;
    var o = b(d);
    if (d.name) o.name = d.name;
    world.add(o);
  });
  world.add(buildSignboard());
}

/* ---------- المحل بيكبر مع الأيام ---------- */
var TIER_GROUP = null;
function addCheeseTray(parent) {
  var g = new THREE.Group();
  g.add(box(0.26, 0.05, 0.22, MAT.steel, 0, 0.025, 0));
  var food = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), MAT.cheese);
  food.scale.set(1, 0.55, 1); food.position.y = 0.085; g.add(food);
  g.position.set(0.52, 1.0, 0.66);
  parent.add(g);
  addSta('tray-cheese', g, 0.2, new THREE.Vector3(0.52, 1.08, 0.66), { topping: 'cheese' });
}
function buildShopTier(day) {
  if (TIER_GROUP) { world.remove(TIER_GROUP); TIER_GROUP = null; }
  delete STA['tray-cheese'];
  var g = new THREE.Group();
  var tier = day >= 25 ? 7 : day >= 19 ? 6 : day >= 13 ? 5 : day >= 10 ? 4 : day >= 7 ? 3 : day >= 4 ? 2 : 1;

  if (tier >= 2) {
    /* جرار الطحينة على الرف الشمال */
    [-0.34, -0.02, 0.3].forEach(function (z) {
      g.add(cyl(0.07, 0.055, 0.17, 12, MAT.enamel, -1.12, 1.42, z));
      g.add(cyl(0.075, 0.075, 0.02, 12, MAT.wood, -1.12, 1.52, z));
    });
  }

  if (tier >= 3) {
    /* لوحة أسعار على الحيطة اليمين */
    var mb = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.50),
      new THREE.MeshStandardMaterial({ map: TEX.menuBoard, emissiveMap: TEX.menuBoard, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.85 }));
    mb.position.set(0.70, 1.98, 0.62); mb.rotation.y = Math.PI; g.add(mb);
    /* صف جرار تاني */
    [-0.2, 0.12].forEach(function (z) {
      g.add(cyl(0.06, 0.05, 0.15, 12, MAT.enamel, -1.12, 1.2, z));
    });
  }

  if (tier >= 5) {
    /* رفوف خشب على الحيطة الشمال بجرار عليها */
    [1.66, 1.34].forEach(function (ry) {
      g.add(box(0.78, 0.045, 0.2, MAT.wood, 0.92, ry, 0.55));
      [-0.24, 0, 0.24].forEach(function (jx) {
        g.add(cyl(0.055, 0.05, 0.13, 10, MAT.enamel, 0.92 + jx, ry + 0.09, 0.55));
      });
    });
  }
  if (tier >= 6) {
    /* تلاجة ستانلس على الشمال */
    g.add(box(0.56, 1.5, 0.5, new THREE.MeshStandardMaterial({ color: 0xb9c0c4, metalness: 0.7, roughness: 0.35 }), -1.05, 0.75, 1.55));
    g.add(box(0.02, 1.4, 0.02, MAT.dark, -0.77, 0.78, 1.32));
    /* كراتين عيش مركونة */
    g.add(box(0.34, 0.22, 0.3, MAT.wood, 0.95, 0.11, 2.1));
    g.add(box(0.3, 0.2, 0.26, MAT.wood, 0.98, 0.32, 2.12));
  }
  if (tier >= 7) {
    /* صينية نحاس كبيرة على الحيطة + لمبة زيادة */
    var brass = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 22), new THREE.MeshStandardMaterial({ color: 0xb98b3a, metalness: 0.85, roughness: 0.3 }));
    brass.rotation.x = Math.PI / 2; brass.position.set(0.86, 2.06, 0.62); g.add(brass);
  }
  if (tier >= 4) {
    /* صينية جبنة على الكاونتر */
    addCheeseTray(g);
    /* شريط نحاسي على حرف الكاونتر */
    g.add(box(1.22, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0xb98b3a, metalness: 0.8, roughness: 0.35 }), 0, 1.02, -0.86));
  }

  /* اللوحة بتكبر وبتلمع أكتر كل ما المحل يكبر */
  if (SIGNG) {
    SIGNG.scale.setScalar(1 + (tier - 1) * 0.06);
    SIGNG.traverse(function (o) {
      if (o.material && o.material.emissiveIntensity !== undefined) {
        o.material.emissiveIntensity = 0.55 + (tier - 1) * 0.12;
      }
    });
  }
  world.add(g); TIER_GROUP = g;
}

/* ---------- الشخصيات ---------- */
var CHAR_FILES = ['man2.glb', 'man2tee.glb', 'woman2.glb', 'woman2sweat.glb'];
var CHAR_FIRST = [1, 3], CHAR_REST = [0, 2];
var CHAR_BUF = [];
var gltfLoader = new THREE.GLTFLoader();

function loadCharacters(list, progress) {
  if (!list) { list = []; for (var z = 0; z < CHAR_FILES.length; z++) list.push(z); }
  var done = 0;
  return Promise.all(list.map(function (i) {
    return fetch(CHAR_FILES[i]).then(function (r) { return r.arrayBuffer(); }).then(function (b) {
      CHAR_BUF[i] = b; done++;
      if (progress) progress(done / list.length);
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
        o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
        if (o.material) {
          o.material = o.material.clone();
          o.material.envMapIntensity = 0.45;
          if (o.material.map) o.material.map.encoding = THREE.sRGBEncoding;
        }
      }
    });
    var mixer = new THREE.AnimationMixer(root);
    var clips = {};
    (gltf.animations || []).forEach(function (c) { clips[c.name] = c; });
    var walkClip = clips.walk || clips.run || (gltf.animations || [])[0];
    var walkAct = walkClip ? mixer.clipAction(walkClip) : null;
    if (walkAct) { walkAct.play(); walkAct.time = Math.random(); }
    cb({ root: root, mixer: mixer, walk: walkAct, clips: clips });
  }, function () { cb(null); });
}

var shadowMat = new THREE.SpriteMaterial({ map: TEX.shadow, transparent: true, depthWrite: false, opacity: 0.85 });
function blobShadow(size) {
  var s = new THREE.Sprite(shadowMat.clone());
  s.scale.set(size, size * 0.55, 1);
  s.position.y = 0.012;
  return s;
}

/* ---------- الأدوات ---------- */
var ITEMS = new THREE.Group(); scene.add(ITEMS);

function makeBall() {
  var g = new THREE.Group();
  var s = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), MAT.raw);
  s.castShadow = true; g.add(s);
  return g;
}
function makePatty(state) {
  var g = new THREE.Group();
  var m = state === 'burnt' ? MAT.burnt : MAT.raw;
  var s = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 18), m);
  s.castShadow = true; g.add(s);
  g.userData.mat = s.material;
  g.userData.mesh = s;
  return g;
}
function makePita() {
  var g = new THREE.Group();
  var pita = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), MAT.bread);
  pita.scale.set(1.05, 0.5, 0.78);
  g.add(pita);
  g.userData.pita = pita;
  g.userData.tops = [];
  g.userData.hasPatty = false;
  return g;
}

function makeSandwich() {
  var g = new THREE.Group();
  var pita = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), MAT.bread);
  pita.scale.set(1.05, 0.5, 0.78); pita.castShadow = true; g.add(pita);
  var patty = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 16), MAT.raw);
  patty.position.set(0, 0.03, 0.01); patty.rotation.x = 0.25; g.add(patty);
  g.userData.pita = pita;
  g.userData.tops = [];
  g.userData.hasPatty = true;
  return g;
}
var TOP_MAT = { tahini: MAT.tahini, tomato: MAT.tomato, pickle: MAT.pickle, cheese: MAT.cheese };
function makeDish() {
  var g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.022, 18), MAT.steel));
  g.userData.item = true; g.userData.kind = 'plateorder'; g.userData.patties = 0; g.userData.tops = [];
  return g;
}
function addPattyToDish(dish, pattyMesh) {
  var n = dish.userData.patties;
  var mat = (pattyMesh.userData.mesh && pattyMesh.userData.mesh.material) ? pattyMesh.userData.mesh.material : MAT.raw;
  var clone = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 18), mat);
  clone.position.set((n % 2) * 0.06 - 0.03, 0.03 + (n % 2) * 0.004, (n % 2) * 0.05 - 0.025);
  dish.add(clone);
  dish.userData.patties = n + 1;
}
function addToppingBlob(sandwich, kind) {
  var b = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), TOP_MAT[kind]);
  b.scale.set(1.4, 0.5, 1.1);
  var n = sandwich.userData.tops.length;
  b.position.set(rnd(-0.03, 0.03), 0.055, -0.02 + n * 0.028);
  sandwich.add(b);
  sandwich.userData.tops.push(kind);
}

/* ---------- العميل ---------- */
var CUST = { active: null, leaving: [] };
var QUEUE = [];
var BASKET_GLOW = null;
var USED = [];
function pickFreeModel() {
  var avail = [];
  for (var i = 0; i < CHAR_BUF.length; i++) if (CHAR_BUF[i] && USED.indexOf(i) < 0) avail.push(i);
  if (!avail.length) { USED = []; for (var j = 0; j < CHAR_BUF.length; j++) if (CHAR_BUF[j]) avail.push(j); }
  var k = avail[Math.floor(Math.random() * avail.length)];
  USED.push(k);
  return k;
}
function Customer(spec) {
  this.root = new THREE.Group();
  this.model = spec.model;
  this.root.add(this.model.root);
  this.root.add(blobShadow(0.9));
  this.mixer = this.model.mixer;
  this.walk = this.model.walk;
  this.order = spec.order;
  this.patience = spec.patience;
  this.maxPatience = spec.patience;
  this.state = 'in';
  this.t = 0;
  this.start = new THREE.Vector3(spec.fromX, 0, 4.2);
  this.target = new THREE.Vector3(spec.atX, 0, 1.5);
  this.atX = spec.atX; this.slot = 0; this.isFront = false;
  this.root.position.copy(this.start);
  this.root.rotation.y = Math.PI;
  scene.add(this.root);
  if (this.walk) { this.walk.timeScale = 1.15; }
}
Customer.prototype.goTo = function (x, z) {
  this.target.set(x, 0, z);
  if (this.state === 'wait' || this.state === 'in') this.state = 'in';
  if (this.walk) this.walk.timeScale = 1.15;
};
Customer.prototype.update = function (dt) {
  this.t += dt;
  this.mixer.update(dt);
  var p = this.root.position;
  if (this.state === 'in') {
    var d = this.target.clone().sub(p); d.y = 0;
    var dist = d.length();
    if (dist < 0.04) {
      this.state = 'wait'; this.root.position.copy(this.target);
      this.root.rotation.y = Math.PI;
      if (this.walk) { this.walk.timeScale = 0.14; }
      if (this.isFront) this.patience = this.maxPatience;
    } else {
      d.normalize();
      p.addScaledVector(d, Math.min(0.9 * dt, dist));
      this.root.rotation.y = Math.atan2(d.x, d.z);
      if (this.walk) this.walk.timeScale = 1.15;
    }
  } else if (this.state === 'wait') {
    if (this.isFront) this.patience -= dt * (G.energy < ENERGY.tired ? 1.35 : 1);
    this.root.position.y = Math.sin(this.t * 1.6) * 0.006;
    this.root.rotation.y = Math.PI + Math.sin(this.t * 0.85) * 0.075;
    if (this.patience <= 0) { this.state = 'timedout'; }
  } else if (this.state === 'out') {
    var d2 = new THREE.Vector3(0, 0, 4.6).sub(p);
    if (d2.length() < 0.1) { this.state = 'gone'; }
    else {
      d2.normalize(); p.addScaledVector(d2, Math.min(1.5 * dt, 9));
      this.root.rotation.y = Math.atan2(d2.x, d2.z);
      if (this.walk) this.walk.timeScale = 1.6;
    }
  }
  this.root.position.y = this.root.position.y;
};
Customer.prototype.leave = function (angry) {
  if (this.state === 'out' || this.state === 'gone') return;
  this.state = 'out';
  if (this.walk) this.walk.timeScale = 1.5;
  this.angry = !!angry;
};

/* ---------- حالة اللعب ---------- */
var G = {
  day: 1, money: 0, hearts: 3, served: 0, tips: 0, dayServed: 0, dayMoney: 0, dayTips: 0,
  running: false, cust: null, line: [], leaving: [], held: null, boardItem: null, pan: [], plate: null,
  energy: 100, phase: 'home',
  spawnTimer: 0, leftInDay: 0, step: 0, shapeProg: 0, shaping: false, hintTimer: 0
};
var COOK_TIME = 8.0;
var READY_AT = 0.62;  /* القرص بيقف لوحده لما يبقى دهبي */
var TOP_NAME = { tahini: 'طحينة', tomato: 'طماطم', pickle: 'مخلل', cheese: 'جبنة' };

var hintEl = $('#hint');
hintEl.style.bottom = 'calc(env(safe-area-inset-bottom) + 30px)';
function setHint(t, sticky) {
  if (!t) { hintEl.classList.remove('on'); return; }
  hintEl.textContent = t; hintEl.classList.add('on');
  if (!sticky) { G.hintTimer = 2.6; }
}

function hud() {
  $('#dayNum').textContent = G.day;
  $('#money').textContent = G.money;
  $('#hearts').textContent = G.hearts;
  $('#left').textContent = G.leftInDay;
}

/* ---------- الطلبات ---------- */
function dayConfig(day) {
  return {
    customers: 5 + Math.min(6, Math.ceil(day / 2)),
    patience: Math.max(42, 70 - (day - 1) * 1.3),
    twoToppingChance: day < 4 ? 0 : Math.min(0.45, 0.12 + (day - 4) * 0.035),
    line: day < 6 ? 1 : day < 12 ? 2 : 3,
    price: 12 + Math.min(6, Math.floor((day - 1) / 4))
  };
}
/* أماكن الوقوف في الطابور: الأول على الكاونتر، والتاني والتالت ورا */
var SPOTS = [{ x: -0.62, z: 2.62 }, { x: 0.68, z: 3.42 }];
function refreshLine() {
  G.line = G.line.filter(function (c) { return c.state !== 'gone'; });
  G.line.forEach(function (c, i) {
    c.slot = i;
    var wasFront = c.isFront;
    c.isFront = (i === 0);
    if (c.state === 'out') return;
    if (i === 0) {
      if (c.target.z !== 1.5) { c.goTo(c.atX, 1.5); }
      if (!wasFront) c.patience = c.maxPatience;
    } else {
      var sp = SPOTS[Math.min(i - 1, SPOTS.length - 1)];
      if (Math.abs(c.target.x - sp.x) > 0.01 || Math.abs(c.target.z - sp.z) > 0.01) c.goTo(sp.x, sp.z);
    }
  });
  var front = G.line[0] || null;
  if (front !== G.cust) {
    G.cust = front;
    if (front) { showOrder(front); G.step = 1; }
    else hideOrder();
  }
}
function makeOrder(day) {
  if (day >= 8 && Math.random() < 0.22) {
    return { kind: 'plate', need: 3, toppings: [], price: dayConfig(day).price + 7 };
  }
  var pool = day >= 10 ? ['tahini', 'tomato', 'pickle', 'cheese'] : ['tahini', 'tomato', 'pickle'];
  var n = (Math.random() < dayConfig(day).twoToppingChance) ? 2 : 1;
  var picked = [];
  while (picked.length < n) {
    var t = pool[Math.floor(Math.random() * pool.length)];
    if (picked.indexOf(t) < 0) picked.push(t);
  }
  return { kind: 'sandwich', toppings: picked, price: dayConfig(day).price };
}

function showOrder(c) {
  var el = $('#order');
  $('#orderWho').textContent = 'عميل ' + (G.dayServed + 1);
  $('#orderWhat').textContent = (c.order.kind === 'plate') ? ('طبق طعمية (' + c.order.need + ' حبات)') : 'ساندوتش طعمية';
  var tops = $('#orderTops'); tops.innerHTML = '';
  c.order.toppings.forEach(function (t) {
    var d = document.createElement('span');
    d.className = 'top'; d.textContent = TOP_NAME[t]; d.setAttribute('data-t', t);
    tops.appendChild(d);
  });
  el.style.display = 'block';
  el.style.top = 'auto'; el.style.bottom = '96px';
  $('#patience').style.display = 'block';
}
function refreshOrderTops() {
  var done = G.plate ? G.plate.userData.tops : [];
  document.querySelectorAll('#orderTops .top').forEach(function (el) {
    var t = el.getAttribute('data-t');
    el.className = 'top' + (done.indexOf(t) >= 0 ? ' done' : '');
  });
}
function hideOrder() { $('#order').style.display = 'none'; $('#patience').style.display = 'none'; }

/* ---------- توليد العملاء ---------- */
function spawnCustomer() {
  if (G.leftInDay <= 0) return;
  if (G.line.length >= dayConfig(G.day).line) return;
  var order = makeOrder(G.day);
  var idx = pickFreeModel();
  var patience = dayConfig(G.day).patience + Math.random() * 3;
  var fromX = Math.random() < 0.5 ? -1.9 : 1.9;
  instantiate(idx, function (m) {
    if (!m) { setTimeout(spawnCustomer, 400); return; }
    var c = new Customer({ model: m, order: order, patience: patience, fromX: fromX, atX: rnd(-0.35, 0.35) });
    G.line.push(c);
    refreshLine();
    if (G.line.length === 1) setHint('هات رغيف من السلة وحطه على الطبق');
    hud();
  });
}

function spawnQueue() {
  QUEUE.forEach(function (q) { scene.remove(q.root); });
  QUEUE = [];
  USED = [];
  var spots = [{ x: -1.15, z: 2.75, ry: Math.PI + 0.2 }, { x: 1.08, z: 3.6, ry: Math.PI - 0.22 }];
  spots.forEach(function (sp) {
    instantiate(pickFreeModel(), function (m) {
      if (!m) return;
      var root = new THREE.Group(); root.add(m.root); root.add(blobShadow(0.9));
      root.position.set(sp.x, 0, sp.z); root.rotation.y = sp.ry;
      scene.add(root);
      if (m.walk) m.walk.timeScale = 0.16;
      QUEUE.push({ root: root, mixer: m.mixer, bx: sp.x, bz: sp.z, ry: sp.ry, ph: Math.random() * 6.28 });
    });
  });
}

/* ---------- الاستلام والتسليم ---------- */
function evaluate(sandwich) {
  var c = G.cust; if (!c) return;
  if (c.order.kind === 'plate') {
    var okp = sandwich.userData.kind === 'plateorder' && sandwich.userData.patties >= c.order.need;
    var fracp = c.patience / c.maxPatience;
    var moneyp = 0, tipp = 0;
    if (okp) {
      moneyp = c.order.price; tipp = Math.round(6 * clamp(fracp, 0, 1));
      G.served++; G.dayServed++;
      setHint('تمام! +' + (moneyp + tipp) + ' جنيه', true);
    } else {
      moneyp = Math.round(c.order.price * 0.5);
      setHint('الطبق ناقص… نص الفلوس بس', true);
      G.dayServed++;
    }
    G.money += moneyp + tipp; G.dayMoney += moneyp; G.tips += tipp; G.dayTips += tipp;
    spendEnergy(ENERGY.perOrder + (okp ? 0 : ENERGY.perMistake));
    G.leftInDay--; writeSave(true);
    if (G.plate) { ITEMS.remove(G.plate); G.plate = null; }
    c.leave(!okp); G.line = G.line.filter(function (x) { return x !== c; }); G.leaving.push(c);
    hud(); G.spawnTimer = 1.1; refreshLine();
    return;
  }
  var need = c.order.toppings.slice();
  var got = sandwich.userData.tops.slice();
  var good = 0;
  need.forEach(function (t) { var i = got.indexOf(t); if (i >= 0) { good++; got.splice(i, 1); } });
  var extra = got.length;
  var perfect = (good === need.length && extra === 0);
  var frac = c.patience / c.maxPatience;
  var money = 0, tip = 0;
  if (perfect) {
    money = c.order.price;
    tip = Math.round(6 * clamp(frac, 0, 1));
    G.served++; G.dayServed++;
    setHint('تمام! +' + (money + tip) + ' جنيه', true);
  } else {
    money = Math.round(c.order.price * 0.5);
    setHint('الطلب ناقص أو فيه حاجة زيادة… نص الفلوس بس', true);
    G.dayServed++;
  }
  G.money += money + tip; G.dayMoney += money; G.tips += tip; G.dayTips += tip;
  spendEnergy(ENERGY.perOrder + (perfect ? 0 : ENERGY.perMistake));
  G.leftInDay--;
  writeSave(true);
  if (G.plate) { ITEMS.remove(G.plate); G.plate = null; }
  c.leave(!perfect);
  G.line = G.line.filter(function (x) { return x !== c; });
  G.leaving.push(c);
  hud();
  G.spawnTimer = 1.1;
  refreshLine();
}

function loseHeart() {
  G.hearts--;
  if (G.hearts <= 0) { endDay(true); return; }
  hud();
}

/* ---------- المدخلات ---------- */
var ray = new THREE.Raycaster();
var ndc = new THREE.Vector2();
var dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.06);
var pointer = { down: false, x: 0, y: 0, moved: 0, id: null, lastX: 0, lastY: 0 };

function setRay(x, y) {
  var r = canvas.getBoundingClientRect();
  ndc.x = ((x - r.left) / r.width) * 2 - 1;
  ndc.y = -((y - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ndc, camera);
}
/* screen-space picking for the topping trays: the pan rim sits right in
   front of the tahini tray and swallows the ray, so match by proximity */
var _sv = new THREE.Vector3();
function screenOf(pos, yOff) {
  _sv.set(pos.x, pos.y + (yOff || 0), pos.z).project(camera);
  return { x: (_sv.x + 1) / 2 * innerWidth, y: (1 - _sv.y) / 2 * innerHeight };
}
function pickTrayScreen(px, py) {
  var best = null, bd = 26;
  Object.keys(STA).forEach(function (k) {
    if (k.indexOf('tray') !== 0) return;
    var s = screenOf(STA[k].pos, 0.06);
    var d = Math.hypot(s.x - px, s.y - py);
    if (d < bd) { bd = d; best = STA[k]; }
  });
  return best;
}
function pickSta() {
  var list = Object.keys(STA).map(function (k) { return STA[k].mesh; });
  var hits = ray.intersectObjects(list, true);
  for (var i = 0; i < hits.length; i++) {
    var o = hits[i].object;
    while (o && !o.userData.sta) o = o.parent;
    if (o && o.userData.sta) return o.userData.sta;
  }
  return null;
}
function pickItem() {
  var list = [];
  if (G.boardItem) list.push(G.boardItem);
  G.pan.forEach(function (p) { list.push(p.mesh); });
  if (G.plate) list.push(G.plate);
  if (G.cust && G.cust.root) list.push(G.cust.root);
  var hits = ray.intersectObjects(list, true);
  if (!hits.length) return null;
  var o = hits[0].object;
  while (o && !o.userData.item && !o.userData.isCustomer) o = o.parent;
  return o;
}
function planePoint() {
  var p = new THREE.Vector3();
  if (!ray.ray.intersectPlane(dragPlane, p)) return null;
  p.y = 1.06;
  return p;
}

function hold(item) {
  G.held = item;
  ITEMS.add(item.mesh);
  item.mesh.position.set(0, 1.2, -0.2);
}
function dropHeld() {
  if (!G.held) return;
  var h = G.held;
  var sta = pickSta();
  var id = sta ? sta.id : null;

  if (h.type === 'ball') {
    if (id === 'board') {
      G.boardItem = h.mesh; h.mesh.position.copy(STA.board.pos); h.mesh.position.y = 1.045;
      h.mesh.userData.state = 'ball'; h.mesh.userData.item = true;
      G.held = null; G.shapeProg = 0;
      setHint('اسحب على الكورة بإيدك عشان تفردها');
    } else {
      ITEMS.remove(h.mesh); G.held = null;
      setHint('الكورة رجعت للطاسة — اسحبها على اللوح');
    }
  } else if (h.type === 'patty') {
    if (id === 'pan') {
      h.mesh.position.copy(STA.pan.pos); h.mesh.position.y = 1.135;
      h.mesh.userData.item = true;
      G.pan.push({ mesh: h.mesh, cook: h.cook, burnt: h.burnt });
      G.held = null;
      setHint('القرص بيستوي لوحده… خده لما يبقى دهبي');
      sizzle(true);
    } else if (id === 'basket') {
      if (h.cook > 0.45 && !h.burnt) {
        var s = makeSandwich();
        s.userData.item = true;
        s.position.copy(STA.plate.pos); s.position.y = 1.07;
        ITEMS.add(s); G.plate = s;
        ITEMS.remove(h.mesh); G.held = null;
        setHint('بقى ساندوتش في السلة! ضيف اللي العميل طلبه');
        refreshOrderTops();
      } else {
        G.boardItem = h.mesh; h.mesh.position.copy(STA.board.pos); h.mesh.position.y = 1.045;
        G.held = null;
        setHint('القرص لسه مش مستوي — رجّعه الزيت');
      }
    } else if (id === 'bin') {
      ITEMS.remove(h.mesh); G.held = null; setHint('اترمى');
    } else if (id === 'plate' && G.cust && G.cust.order && G.cust.order.kind === 'plate' && h.cook > 0.45 && !h.burnt) {
      if (!G.plate || G.plate.userData.kind !== 'plateorder') {
        G.plate = makeDish();
        G.plate.position.copy(STA.plate.pos); G.plate.position.y = 1.07;
        ITEMS.add(G.plate);
      }
      addPattyToDish(G.plate, h.mesh);
      ITEMS.remove(h.mesh); G.held = null;
      if (G.plate.userData.patties >= G.cust.order.need) setHint('الطبق كامل! وديه للعميل', true);
      else setHint('حطيت قرص — فاضل ' + (G.cust.order.need - G.plate.userData.patties));
      refreshOrderTops();
    } else if (G.plate && G.plate.userData.kind !== 'plateorder' && !G.plate.userData.hasPatty && h.cook > 0.45 && !h.burnt) {
      G.plate.userData.hasPatty = true;
      ITEMS.remove(h.mesh); G.held = null;
      setHint('القرص جوه العيش! ضيف اللي العميل طلبه');
      refreshOrderTops();
    } else {
      G.boardItem = h.mesh; h.mesh.position.copy(STA.board.pos); h.mesh.position.y = 1.045;
      h.mesh.userData.item = true; G.held = null;
      setHint('حط القرص على اللوح أو في الزيت');
    }
  } else if (h.type === 'pita') {
    if (!G.plate) {
      h.mesh.position.copy(STA.plate.pos); h.mesh.position.y = 1.07;
      h.mesh.userData.item = true;
      ITEMS.add(h.mesh); G.plate = h.mesh; G.held = null;
      setHint('العيش جاهز — اسحب كورة من الطاسة واقليها');
    } else {
      ITEMS.remove(h.mesh); G.held = null;
      setHint('في عيش على الطبق بالفعل');
    }
  } else if (h.type === 'sandwich') {
    if (G.cust && G.cust.state === 'wait' && distanceToCustomer(h.mesh) < 1.2) {
      evaluate(h.mesh);
      G.held = null;
    } else if (id === 'bin') {
      ITEMS.remove(h.mesh); G.held = null; G.plate = null; setHint('اترمى');
    } else {
      h.mesh.position.copy(STA.plate.pos); h.mesh.position.y = 1.07;
      G.plate = h.mesh; G.held = null;
    }
  }
  hud();
}

function distanceToCustomer(mesh) {
  if (!G.cust) return 99;
  var a = mesh.position, b = G.cust.root.position;
  return Math.hypot(a.x - b.x, a.z - b.z);
}

canvas.addEventListener('pointerdown', function (e) {
  if (!G.running) return;
  pointer.down = true; pointer.id = e.pointerId; pointer.moved = 0;
  pointer.x = pointer.lastX = e.clientX; pointer.y = pointer.lastY = e.clientY;
  setRay(e.clientX, e.clientY);

  if (G.boardItem && G.boardItem.userData.state === 'patty' && STA.board) {
    var bs = screenOf(STA.board.pos, 0.06);
    if (Math.hypot(bs.x - e.clientX, bs.y - e.clientY) < 42) {
      var pm = G.boardItem; G.boardItem = null;
      hold({ type: 'patty', mesh: pm, cook: pm.userData.cook || 0, burnt: pm.userData.burnt });
      setHint('ودّي القرص الزيت');
      return;
    }
  }
  if (G.held) {
    /* لمسة تانية وهي شايل حاجة: نزّلها في المكان اللي اتلمس */
    var csp = (G.cust && G.cust.root) ? screenOf(G.cust.root.position, 1.0) : null;
    if (csp && Math.hypot(csp.x - e.clientX, csp.y - e.clientY) < 120) {
      G.held.mesh.position.copy(G.cust.root.position); G.held.mesh.position.y = 1.0;
      dropHeld(); return;
    }
    if (G.cust && G.cust.root && pickItem() === G.cust.root) {
      G.held.mesh.position.copy(G.cust.root.position); G.held.mesh.position.y = 1.0;
      dropHeld(); return;
    }
    if (pickSta()) { dropHeld(); return; }
    return;
  }

  // trays get priority over the customer mesh, but never over a real item:
  // the pan sits a few pixels in front of the tahini tray
  var itPre = pickItem();
  var onItem = itPre && itPre !== (G.cust && G.cust.root);
  /* a patty in the pan sits right under the tahini tray on screen: if the
     touch lands near a pan item, never let the tray steal it */
  var nearPan = -1;
  if (!onItem) {
    for (var pi = 0; pi < G.pan.length; pi++) {
      var ps = screenOf(G.pan[pi].mesh.position, 0.06);
      if (Math.hypot(ps.x - e.clientX, ps.y - e.clientY) < 24) { nearPan = pi; break; }
    }
  }
  /* متخليش صينية التوابل تسرق لمسة على السلة أو الطبق أو اللوح */
  var nearSta = false;
  ['basket', 'plate', 'board', 'bowl', 'bin'].forEach(function (k) {
    if (!STA[k]) return;
    var q = screenOf(STA[k].pos, 0.06);
    if (Math.hypot(q.x - e.clientX, q.y - e.clientY) < 24) nearSta = true;
  });
  var staPre = (onItem || nearPan >= 0 || nearSta) ? null : (pickTrayScreen(e.clientX, e.clientY) || pickSta());
  if (staPre && staPre.id.indexOf('tray') === 0) {
    if (G.plate) {
      if (G.plate.userData.kind === 'plateorder') { setHint('الطلب ده طبق طعمية — من غير إضافات'); return; }
      if (!G.plate.userData.hasPatty) { setHint('حط القرص في العيش الأول'); return; }
      if (G.plate.userData.tops.indexOf(staPre.extra.topping) < 0) {
        addToppingBlob(G.plate, staPre.extra.topping);
        refreshOrderTops();
        setHint('ضفت ' + TOP_NAME[staPre.extra.topping]);
      }
    } else {
      setHint('مفيش ساندوتش على الطبق لسه');
    }
    return;
  }

  var it = pickItem();
  if (!it && nearPan >= 0 && G.pan[nearPan]) it = G.pan[nearPan].mesh;
  if (it) {
    if (it === G.boardItem) {
      if (it.userData.state === 'ball') { G.shaping = true; G.shapeProg = it.userData.prog || 0; return; }
      G.boardItem = null;
      hold({ type: 'patty', mesh: it, cook: it.userData.cook || 0, burnt: it.userData.burnt });
      setHint('ودّي القرص الزيت');
      return;
    }
    for (var i = 0; i < G.pan.length; i++) {
      if (G.pan[i].mesh === it) {
        var p = G.pan.splice(i, 1)[0];
        hold({ type: 'patty', mesh: p.mesh, cook: p.cook, burnt: p.burnt });
        sizzle(false);
        setHint(p.cook >= READY_AT * 0.72 ? 'دهبي! حطه على العيش أو في السلة' : 'لسه نيّ — رجّعه الزيت');
        return;
      }
    }
    if (it === G.plate) { G.plate = null; hold({ type: 'sandwich', mesh: it }); setHint('ودّي الساندوتش للعميل'); return; }
    return;
  }

  var sta = pickSta();
  if (!sta) return;
  if (sta.id === 'bowl') {
    var b = makeBall(); b.userData.item = true;
    hold({ type: 'ball', mesh: b });
    setHint('حط الكورة على اللوح');
    if (G.step === 1) { G.step = 2; }
  } else if (sta.id === 'basket') {
    if (G.plate) { setHint('في ساندوتش على الطبق بالفعل — ضيف اللي العميل طلبه'); }
    else {
      var pi = makePita(); pi.userData.item = true;
      hold({ type: 'pita', mesh: pi });
      setHint('حط العيش على الطبق أو على اللوح');
    }
  } else if (sta.id.indexOf('tray') === 0) {
    if (G.plate) {
      if (G.plate.userData.tops.indexOf(sta.extra.topping) < 0) {
        addToppingBlob(G.plate, sta.extra.topping);
        refreshOrderTops();
        setHint('ضفت ' + TOP_NAME[sta.extra.topping]);
      }
    } else {
      setHint('مفيش ساندوتش على الطبق لسه');
    }
  }
});

canvas.addEventListener('pointermove', function (e) {
  if (!pointer.down) return;
  var dx = e.clientX - pointer.lastX, dy = e.clientY - pointer.lastY;
  pointer.lastX = e.clientX; pointer.lastY = e.clientY;
  pointer.moved += Math.abs(dx) + Math.abs(dy);
  setRay(e.clientX, e.clientY);

  if (G.shaping && G.boardItem) {
    G.shapeProg += (Math.abs(dx) + Math.abs(dy)) / 260;
    var sc = 1 + Math.sin(G.shapeProg * 6) * 0.05;
    G.boardItem.scale.set(1 + G.shapeProg * 1.1, 1 - G.shapeProg * 0.6, 1 + G.shapeProg * 1.1);
    G.boardItem.userData.prog = G.shapeProg;
    if (G.shapeProg >= 1) finishShape();
    return;
  }
  if (G.held) {
    var p = planePoint();
    if (p) {
      G.held.mesh.position.lerp(p, 0.5);
      if (G.held.type === 'sandwich') G.held.mesh.rotation.z = Math.sin(performance.now() / 300) * 0.08;
    }
  }
});

function finishShape() {
  G.shaping = false;
  var patty = makePatty('raw');
  patty.userData.item = true; patty.userData.state = 'patty';
  patty.position.copy(STA.board.pos); patty.position.y = 1.045;
  patty.scale.set(1.45, 0.8, 1.45);
  ITEMS.add(patty); ITEMS.remove(G.boardItem);
  G.boardItem = patty;
  setHint('القرص اتفرد وبقى عريض — دوس عليه عشان تنزله الزيت', true);
}

function endPointer(e) {
  if (!pointer.down) return;
  pointer.down = false;
  if (G.shaping) {
    /* باللمس من غير سحب: كل دوسة بتفرد شوية */
    if (pointer.moved < 8 && G.boardItem) {
      G.shapeProg = (G.boardItem.userData.prog || 0) + (G.energy < ENERGY.tired ? 0.26 : 0.36);
      G.boardItem.userData.prog = G.shapeProg;
      var sc = 1 + G.shapeProg * 1.1;
      G.boardItem.scale.set(sc, 1 - G.shapeProg * 0.6, sc);
      if (G.shapeProg >= 1) { finishShape(); return; }
    }
    G.shaping = false; return;
  }
  if (G.held && pointer.moved > 4) dropHeld();
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

/* ---------- صوت ---------- */
var AC = null, sizzleNode = null, sizzleGain = null;
function audioInit() {
  if (AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    var len = 2 * AC.sampleRate;
    var buf = AC.createBuffer(1, len, AC.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.6;
    sizzleNode = AC.createBufferSource(); sizzleNode.buffer = buf; sizzleNode.loop = true;
    var lp = AC.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 2600; lp.Q.value = 0.7;
    sizzleGain = AC.createGain(); sizzleGain.gain.value = 0;
    sizzleNode.connect(lp); lp.connect(sizzleGain); sizzleGain.connect(AC.destination);
    sizzleNode.start();
  } catch (err) { AC = null; }
}
function sizzle(on) {
  if (!AC || !sizzleGain) return;
  sizzleGain.gain.cancelScheduledValues(AC.currentTime);
  sizzleGain.gain.linearRampToValueAtTime(on ? 0.09 : 0, AC.currentTime + 0.25);
}
function beep(freq, dur, vol) {
  if (!AC) return;
  var o = AC.createOscillator(), g = AC.createGain();
  o.type = 'triangle'; o.frequency.value = freq;
  g.gain.value = vol || 0.06;
  o.connect(g); g.connect(AC.destination);
  o.start(); g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + (dur || 0.18));
  o.stop(AC.currentTime + (dur || 0.2));
}

/* ---------- البيت ---------- */
var homeScene = null, homeCam = null, homeWindow = null, homeLamp = null, homeGlow = null;
function buildHome() {
  if (homeScene) return;
  homeScene = new THREE.Scene();
  homeScene.background = new THREE.Color(0x0b0906);
  homeCam = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 40);
  homeCam.position.set(0, 1.42, 3.05);
  homeCam.lookAt(0, 1.18, -0.7);

  var h = new THREE.HemisphereLight(0xffe3b8, 0x3a2f22, 1.6);
  homeScene.add(h);
  homeLamp = new THREE.PointLight(0xffc98a, 6, 9, 2);
  homeLamp.position.set(0.1, 2.2, 0.55);
  homeScene.add(homeLamp);

  var room = new THREE.Group(); homeScene.add(room);
  /* أرضية وحيطان */
  room.add(box(2.9, 0.06, 3.4, MAT.tile, 0, -0.03, 0));
  room.add(box(2.9, 2.6, 0.08, MAT.paint, 0, 1.3, -1.7));
  room.add(box(0.08, 2.6, 3.4, MAT.paint, -1.45, 1.3, 0));
  room.add(box(0.08, 2.6, 3.4, MAT.paint, 1.45, 1.3, 0));
  room.add(box(2.9, 0.06, 3.4, MAT.wall, 0, 2.62, 0));
  /* شباك على الحيطة الورا */
  room.add(box(0.9, 0.95, 0.06, MAT.dark, -0.55, 1.62, -1.66));
  homeGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.82),
    new THREE.MeshBasicMaterial({ color: 0x9fc6e8 }));
  homeGlow.position.set(-0.55, 1.62, -1.62);
  room.add(homeGlow);
  room.add(box(0.12, 1.05, 0.04, MAT.dark, -0.55, 1.62, -1.6));
  room.add(box(0.92, 0.05, 0.14, MAT.wood, -0.55, 1.1, -1.6));
  room.add(box(0.5, 0.9, 0.03, MAT.curtain, -1.05, 1.6, -1.58));
  room.add(box(0.5, 0.9, 0.03, MAT.curtain, -0.05, 1.6, -1.58));
  /* السرير */
  var bed = new THREE.Group(); bed.position.set(-0.72, 0, 0.35); room.add(bed);
  bed.add(box(0.95, 0.32, 1.95, MAT.wood, 0, 0.16, 0));
  bed.add(box(0.92, 0.16, 1.9, MAT.sheet, 0, 0.4, 0));
  bed.add(box(0.55, 0.12, 0.32, MAT.sheet, 0, 0.54, -0.72));
  bed.add(box(0.9, 0.1, 1.2, MAT.blanket, 0, 0.52, 0.34));
  bed.add(box(0.95, 0.5, 0.08, MAT.wood, 0, 0.6, -0.98));
  /* دولاب على الحيطة اليمين */
  room.add(box(0.5, 1.95, 0.9, MAT.wood, 1.2, 0.98, -0.75));
  room.add(box(0.02, 1.85, 0.03, MAT.dark, 0.94, 0.98, -0.75));
  room.add(cyl(0.02, 0.02, 0.12, 8, MAT.steel, 0.92, 0.98, -0.62));
  /* كومودينو ولمبة */
  room.add(box(0.45, 0.5, 0.4, MAT.wood, 0.95, 0.25, 0.5));
  room.add(cyl(0.09, 0.12, 0.16, 10, MAT.enamel, 0.95, 0.58, 0.5));
  /* الباب على الحيطة الورا — اللي بينزل منه */
  room.add(box(0.85, 2.0, 0.08, MAT.wood, 0.9, 1.0, -1.64));
  room.add(box(0.72, 1.86, 0.03, MAT.dark, 0.9, 1.0, -1.6));
  room.add(cyl(0.03, 0.03, 0.09, 8, MAT.steel, 0.62, 1.0, -1.55));
  /* سجادة */
  room.add(box(1.4, 0.015, 0.9, new THREE.MeshStandardMaterial({ color: 0x6b3f2a, roughness: 1 }), 0.1, 0.01, 1.1));
  /* مروحة */
  room.add(cyl(0.02, 0.02, 0.9, 8, MAT.steel, 0.95, 1.65, 0.5));
  room.add(cyl(0.22, 0.22, 0.03, 14, MAT.steelDark, 0.95, 2.1, 0.5));
}

function setHomeMood(morning) {
  if (!homeGlow) return;
  homeGlow.material.color.set(morning ? 0xa9cdea : 0x2b3a52);
  if (homeLamp) homeLamp.intensity = morning ? 3.2 : 7.5;
}

var homePanel = null;
function buildHomePanel() {
  if (homePanel) return;
  var d = document.createElement('div');
  d.id = 'homePanel';
  d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:18px 18px 26px;z-index:40;' +
    'display:none;flex-direction:column;align-items:center;gap:10px;' +
    'background:linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,0,0,.75) 45%)';
  d.innerHTML = '<div id="homeLine" style="font:700 15px system-ui,Tahoma;color:#e9dcc0;text-align:center"></div>' +
    '<button id="homeBtn" style="min-width:250px;padding:15px 22px;border:0;border-radius:16px;' +
    'font:800 18px system-ui,Tahoma;background:linear-gradient(180deg,#ffd94f,#e9a414);color:#241a06;' +
    'box-shadow:0 10px 24px rgba(0,0,0,.5)">انزل افتح المحل</button>';
  document.body.appendChild(d);
  homePanel = d;
  var f = document.createElement('div');
  f.id = 'fade';
  f.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .4s;pointer-events:none;z-index:60';
  document.body.appendChild(f);
  document.getElementById('homeBtn').addEventListener('click', function () {
    if (G.phase === 'home_morning') startDrive();
    else if (G.phase === 'home_night') sleepNight();
  });
}
function showHome(morning) {
  buildHome(); buildHomePanel();
  G.phase = morning ? 'home_morning' : 'home_night';
  G.running = false;
  setHomeMood(morning);
  ['top', 'order', 'patience', 'hint'].forEach(function (id) {
    var e = document.getElementById(id); if (e) e.style.display = 'none';
  });
  homePanel.style.display = 'flex';
  hideTrayLabels();
  document.getElementById('homeLine').textContent = morning
    ? ('اليوم ' + G.day + ' — طاقتك ' + Math.round(G.energy) + '%')
    : ('قفلت المحل. النهاردة كسبت ' + G.dayMoney + ' جنيه و' + G.dayTips + ' بقشيش — طاقتك ' + Math.round(G.energy) + '%');
  document.getElementById('homeBtn').textContent = morning ? 'انزل افتح المحل' : 'نام';
  writeSave();
}

function fadeTo(fn) {
  var f = document.getElementById('fade');
  if (!f) { fn(); return; }
  f.style.opacity = '1';
  setTimeout(function () { fn(); f.style.opacity = '0'; }, 420);
}
function openShop() {
  fadeTo(function () {
    homePanel.style.display = 'none';
    var tp = document.getElementById('top'); if (tp) tp.style.display = '';
    G.phase = 'shop';
    startDay();
  });
}
function closeShop() {
  fadeTo(function () {
    $('#scrDay').classList.remove('on');
    G.phase = 'home_night';
    showHome(false);
  });
}
function sleepNight() {
  G.energy = ENERGY.max;
  G.day++;
  G.phase = 'home_morning';
  writeSave();
  showHome(true);
}

/* ---------- الشارع والعربية ---------- */
var streetScene = null, streetCam = null, carGroup = null, driveZ = 0, driveT = 0;
function buildStreet() {
  if (streetScene) return;
  streetScene = new THREE.Scene();
  streetScene.background = new THREE.Color(0x0a0f18);
  streetScene.fog = new THREE.Fog(0x0a0f18, 22, 62);
  streetCam = new THREE.PerspectiveCamera(66, innerWidth / innerHeight, 0.1, 140);
  streetScene.add(new THREE.HemisphereLight(0x9fb6d6, 0x241d16, 1.25));
  var moon = new THREE.DirectionalLight(0xaecbe8, 1.05);
  moon.position.set(-10, 16, 9); streetScene.add(moon);

  var asphalt = new THREE.MeshStandardMaterial({ color: 0x2b2c2f, roughness: 0.96 });
  var lineMat = new THREE.MeshStandardMaterial({ color: 0xd9d5c5, roughness: 0.85 });
  var kerb = new THREE.MeshStandardMaterial({ color: 0x8b8678, roughness: 0.92 });
  var winLit = new THREE.MeshBasicMaterial({ color: 0xffc06a });
  var winOff = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.6 });

  streetScene.add(box(7.4, 0.04, 96, asphalt, 0, 0, -22));
  for (var z = 16; z > -56; z -= 6.5) streetScene.add(box(0.15, 0.012, 2.6, lineMat, 0, 0.03, z));
  [-4.7, 4.7].forEach(function (x) { streetScene.add(box(2.3, 0.18, 96, kerb, x, 0.07, -22)); });

  /* عمارات على الجانبين */
  var bm = [MAT.wall, MAT.paint, new THREE.MeshStandardMaterial({ color: 0x6e6455, roughness: 0.95 })];
  [-1, 1].forEach(function (side) {
    for (var bz = 14; bz > -54; bz -= 9) {
      var h = 4.5 + ((bz * 7 + side * 3) % 5);
      var w = 6.2, d = 6;
      var g = box(w, h, d, bm[Math.abs(Math.round(bz)) % 3], side * 8.2, h / 2, bz);
      streetScene.add(g);
      /* شبابيك مولعة على الوش اللي بيبص على الشارع */
      for (var wy = 1.6; wy < h - 0.8; wy += 1.7) {
        for (var wz = -2.2; wz <= 2.2; wz += 1.6) {
          var lit = ((Math.round(bz) + Math.round(wy * 10) + Math.round(wz * 10)) % 3) !== 0;
          streetScene.add(box(0.06, 0.75, 0.85, lit ? winLit : winOff, side * 5.06, wy, bz + wz));
        }
      }
    }
  });

  /* نخل */
  [-5.9, 5.9].forEach(function (x) {
    for (var pz = 10; pz > -50; pz -= 15) {
      streetScene.add(cyl(0.13, 0.19, 3.4, 8, MAT.wood, x, 1.7, pz));
      for (var f = 0; f < 7; f++) {
        var a = (f / 7) * Math.PI * 2;
        var fr = box(0.14, 0.05, 1.5, new THREE.MeshStandardMaterial({ color: 0x2f4a22, roughness: 0.9 }), x + Math.cos(a) * 0.55, 3.5, pz + Math.sin(a) * 0.55);
        fr.rotation.y = -a; fr.rotation.x = 0.42;
        streetScene.add(fr);
      }
    }
  });

  /* أعمدة نور */
  [-5.2, 5.2].forEach(function (x) {
    for (var lz = 4; lz > -48; lz -= 18) {
      streetScene.add(cyl(0.07, 0.09, 4.2, 8, MAT.steelDark, x, 2.1, lz));
      streetScene.add(box(0.5, 0.08, 0.2, MAT.steelDark, x - Math.sign(x) * 0.24, 4.2, lz));
      streetScene.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd79a })).translateX(x - Math.sign(x) * 0.42).translateY(4.12).translateZ(lz));
    }
  });
  var lamp = new THREE.PointLight(0xffcf8a, 12, 16, 2);
  lamp.position.set(0, 4.0, 0); streetScene.add(lamp);

  /* العربية */
  carGroup = new THREE.Group();
  var bodyMat = new THREE.MeshStandardMaterial({ color: 0x2f6f8f, metalness: 0.55, roughness: 0.42 });
  var glassMat = new THREE.MeshStandardMaterial({ color: 0x101820, metalness: 0.4, roughness: 0.18 });
  carGroup.add(box(1.78, 0.5, 4.1, bodyMat, 0, 0.62, 0));
  carGroup.add(box(1.6, 0.46, 2.0, glassMat, 0, 1.08, -0.15));
  carGroup.add(box(1.62, 0.12, 2.0, bodyMat, 0, 1.32, -0.15));
  carGroup.add(box(1.8, 0.14, 0.5, bodyMat, 0, 0.42, 2.0));
  carGroup.add(box(1.8, 0.14, 0.5, bodyMat, 0, 0.42, -2.0));
  var wheelMat = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.9 });
  [[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.35], [0.85, -1.35]].forEach(function (w) {
    var wh = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 14), wheelMat);
    wh.rotation.z = Math.PI / 2; wh.position.set(w[0], 0.33, w[1]); carGroup.add(wh);
  });
  var headMat = new THREE.MeshBasicMaterial({ color: 0xfff3d0 });
  carGroup.add(box(0.34, 0.16, 0.06, headMat, -0.6, 0.66, 2.06));
  carGroup.add(box(0.34, 0.16, 0.06, headMat, 0.6, 0.66, 2.06));
  carGroup.add(box(0.3, 0.12, 0.06, new THREE.MeshBasicMaterial({ color: 0xff3b2a }), -0.62, 0.66, -2.06));
  carGroup.add(box(0.3, 0.12, 0.06, new THREE.MeshBasicMaterial({ color: 0xff3b2a }), 0.62, 0.66, -2.06));
  var beam = new THREE.PointLight(0xfff0c8, 8, 14, 2);
  beam.position.set(0, 0.7, 2.4); carGroup.add(beam);
  streetScene.add(carGroup);
}

function startDrive() {
  buildStreet();
  homePanel.style.display = 'none';
  G.phase = 'drive';
  driveZ = 14; driveT = 0;
  carGroup.position.set(0, 0, driveZ);
  carGroup.rotation.y = Math.PI;
  streetCam.position.set(0, 2.35, driveZ + 6.4);
  streetCam.lookAt(0, 1.1, driveZ - 3);
}
function updateDrive(dt) {
  if (!carGroup) return;
  driveT += dt;
  var target = -3.5;
  driveZ += (target - driveZ) * Math.min(1, dt * 1.35);
  carGroup.position.z = driveZ;
  carGroup.position.y = Math.sin(driveT * 9) * 0.006;
  streetCam.position.set(0, 2.35, driveZ + 6.4);
  streetCam.lookAt(0, 1.05, driveZ - 3.2);
  if (driveZ < target + 0.15) {
    G.phase = 'parked';
    G.energy = Math.max(0, G.energy - 3);
    energyUI();
    setTimeout(function () { openShop(); }, 650);
  }
}

/* ---------- أسماء التوابل فوق الصواني ---------- */
var TRAY_LABELS = null;
function buildTrayLabels() {
  if (TRAY_LABELS) return;
  TRAY_LABELS = {};
  ['tahini', 'tomato', 'pickle', 'cheese'].forEach(function (k) {
    var d = document.createElement('div');
    d.textContent = TOP_NAME[k];
    d.style.cssText = 'position:fixed;transform:translate(-50%,-100%);background:rgba(12,10,6,.85);' +
      'color:#ffd766;border:1px solid rgba(255,207,90,.5);border-radius:9px;padding:1px 8px;' +
      'font:700 10px system-ui,Tahoma,Arial;z-index:30;pointer-events:none;white-space:nowrap;display:none';
    document.body.appendChild(d);
    TRAY_LABELS[k] = d;
  });
}
function hideTrayLabels() {
  if (!TRAY_LABELS) return;
  for (var k in TRAY_LABELS) TRAY_LABELS[k].style.display = 'none';
}
function updateTrayLabels() {
  if (!TRAY_LABELS) return;
  if (G.phase !== 'shop' || !G.running) { hideTrayLabels(); return; }
  for (var k in TRAY_LABELS) {
    var el = TRAY_LABELS[k], st = STA['tray-' + k];
    if (!st) { el.style.display = 'none'; continue; }
    var v = st.pos.clone(); v.y += 0.13; v.project(camera);
    if (v.z > 1 || v.x < -1 || v.x > 1) { el.style.display = 'none'; continue; }
    el.style.display = 'block';
    el.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px';
    el.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
  }
}

/* ---------- الطبخ ---------- */
var BUBBLE_MAT = new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: 0.25, emissive: 0x6b3b00, emissiveIntensity: 0.5 });
var RING_MAT = new THREE.MeshBasicMaterial({ color: 0xffc93c });

function updateCooking(dt) {
  var frying = false;
  for (var i = G.pan.length - 1; i >= 0; i--) {
    var p = G.pan[i];
    if (p.burnt) continue;
    if (p.cook < READY_AT) p.cook = Math.min(READY_AT, p.cook + dt / COOK_TIME);
    else p.cook = READY_AT;
    frying = true;
    var m = p.mesh.userData.mesh;
    if (m) {
      var t = clamp(p.cook / READY_AT, 0, 1);
      var c = new THREE.Color();
      c.setRGB(lerp(0.85, 0.80, t), lerp(0.90, 0.50, t), lerp(0.69, 0.17, t));
      m.material = m.material.clone();
      m.material.color.copy(c);
      p.mesh.userData.cook = p.cook;
      var puff = 1 + Math.min(p.cook, 0.6) * 0.22;
      p.mesh.scale.set(puff, 1, puff);
    }
    if (!p.bub) {
      p.bub = [];
      for (var bi = 0; bi < 9; bi++) {
        var sb = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 5), BUBBLE_MAT);
        sb.userData.ph = bi * 0.7;
        p.mesh.add(sb); p.bub.push(sb);
      }
    }
    for (var bj = 0; bj < p.bub.length; bj++) {
      var sb2 = p.bub[bj];
      var ang = performance.now() / 240 + sb2.userData.ph;
      sb2.position.set(Math.cos(ang) * 0.09, 0.004 + Math.abs(Math.sin(ang * 2.3)) * 0.035, Math.sin(ang) * 0.09);
      sb2.scale.setScalar(0.65 + Math.abs(Math.sin(ang * 3.2)) * 1.0);
    }
    if (p.cook >= READY_AT * 0.72 && !p.burnt) {
      if (!p.ring) {
        p.ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.013, 8, 22), RING_MAT);
        p.ring.rotation.x = Math.PI / 2; p.mesh.add(p.ring);
        setHint('القرص دهبي! طلّعه من الزيت وحطه على العيش', true);
        beep(900, 0.12, 0.05);
        if (p.bub) p.bub.forEach(function (bb) { bb.visible = false; });
      }
      p.ring.position.y = 0.075 + Math.sin(performance.now() / 200) * 0.012;
      p.ring.rotation.z += dt * 1.6;
    }
    /* القرص مبيحرقش خالص: بيقف دهبي ويستنى براحته */
  }
  sizzle(frying);
  if (STA.pan && STA.pan.mesh.userData.oil) {
    STA.pan.mesh.userData.oil.material = MAT.oil;
    TEX.oil.offset.x += dt * 0.05; TEX.oil.offset.y += dt * 0.03;
  }
  if (STA.stove && STA.stove.mesh.userData.flame) {
    var f = STA.stove.mesh.userData.flame;
    f.material.opacity = 0.6 + Math.sin(performance.now() / 90) * 0.25;
  }
}

/* ---------- شريط الصبر ---------- */
var patEl = $('#patience'), patFill = $('#patienceFill');
var projV = new THREE.Vector3();
function updatePatienceUI() {
  if (!G.cust || G.cust.state !== 'wait') { patEl.style.display = 'none'; return; }
  var c = G.cust;
  projV.copy(c.root.position); projV.y += 1.78;
  projV.project(camera);
  var w = canvas.clientWidth, h = canvas.clientHeight;
  var x = (projV.x * 0.5 + 0.5) * w, y = (-projV.y * 0.5 + 0.5) * h;
  /* never let the bar ride up into the shop sign */
  y = Math.max(y, h * 0.3);
  patEl.style.display = 'block';
  patEl.style.left = (x - 32) + 'px';
  patEl.style.top = y + 'px';
  var f = clamp(c.patience / c.maxPatience, 0, 1);
  patFill.style.width = (f * 100) + '%';
  patFill.style.background = f > 0.5 ? '#57d07a' : f > 0.25 ? '#ffc93c' : '#ff5b5b';
}

/* ---------- اليوم ---------- */
var SAVE_KEY = 'mazzix_taameya3d_v1';
/* الطاقة: بتقل بالشغل والغلط، وبترجع بالنوم */
var ENERGY = { max: 100, perOrder: 6, perMistake: 2, perBin: 1, perSecond: 0.05, tired: 30, collapse: 0 };
var energyPill = null;
function buildEnergyPill() {
  if (energyPill) return;
  var top = document.getElementById('top');
  if (!top) return;
  var d = document.createElement('div');
  d.className = 'pill'; d.id = 'energyPill';
  d.innerHTML = '🌙 <b id="energyNum">100</b>';
  top.appendChild(d);
  energyPill = d;
}
function energyUI() {
  var n = document.getElementById('energyNum');
  if (n) n.textContent = Math.max(0, Math.round(G.energy));
  if (!energyPill) return;
  var e = G.energy;
  energyPill.style.background = e < ENERGY.tired ? 'rgba(200,60,40,.35)' : '';
  energyPill.style.borderColor = e < ENERGY.tired ? 'rgba(255,120,90,.6)' : '';
}
function spendEnergy(n) {
  G.energy = Math.max(0, G.energy - n);
  energyUI();
  if (G.energy <= ENERGY.collapse && G.running) { collapse(); }
}
function collapse() {
  if (!G.running) return;
  setHint('مش قادر أكمل… لازم أنام', true);
  endDay(true, 'collapse');
}
function loadSave() {
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    var d = JSON.parse(raw);
    if (!d || typeof d.day !== 'number') return null;
    return d;
  } catch (e) { return null; }
}
function writeSave(inDay) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      day: G.day, money: G.money, total: G.served,
      inDay: !!inDay,
      left: G.leftInDay, dayServed: G.dayServed, dayMoney: G.dayMoney, dayTips: G.dayTips,
      energy: Math.round(G.energy), phase: G.phase
    }));
  } catch (e) {}
}
var PENDING = null; /* mid-day state restored from the save */

function startDay() {
  G.running = true; G.hearts = 3; G.dayServed = 0; G.dayMoney = 0; G.dayTips = 0; G.burns = 0;
  buildEnergyPill(); energyUI();
  G.leftInDay = dayConfig(G.day).customers;
  if (PENDING) {
    G.leftInDay = Math.max(1, PENDING.left || G.leftInDay);
    G.dayServed = PENDING.dayServed || 0;
    G.dayMoney = PENDING.dayMoney || 0;
    G.dayTips = PENDING.dayTips || 0;
    PENDING = null;
  }
  G.cust = null; G.line = []; G.leaving.forEach(function (c) { scene.remove(c.root); }); G.leaving = []; G.spawnTimer = 0.2; G.held = null; G.boardItem = null; G.plate = null;
  G.pan.forEach(function (p) { ITEMS.remove(p.mesh); }); G.pan = [];
  $('#scrStart').classList.remove('on'); $('#scrDay').classList.remove('on');
  var _hw = $('#scrHow'); if (_hw) _hw.classList.remove('on');
  hud(); audioInit();
  buildShopTier(G.day);
  spawnCustomer();
}
function endDay(failed, why) {
  G.running = false;
  hideTrayLabels();
  sizzle(false);
  hideOrder();
  $('#dayTitle').textContent = failed ? 'خلصت القلوب' : 'خلص اليوم';
  $('#stServed').textContent = G.dayServed;
  $('#stMoney').textContent = G.dayMoney;
  $('#stTip').textContent = G.dayTips;
  $('#dayTitle').textContent = failed ? 'خلصت القلوب' : 'خلص اليوم';
  $('#dayMsg').textContent = (failed && why === 'collapse') ? 'كنت تعبان جدًا وخلصت طاقتك. نمت وبقيت زي الفل — فلوسك محفوظة.' : failed ? 'العميل زهق واستنى كتير. جرّب اليوم تاني — فلوسك محفوظة.' :
    (G.dayServed >= G.leftInDay ? 'شغل حلو. اليوم اللي بعده صعب شوية.' : 'خلص اليوم.');
  $('#btnNext').textContent = failed ? 'أعد اليوم' : 'اقفل المحل واطلع البيت';
  writeSave();
  $('#scrDay').classList.add('on');
}

/* ---------- الرسم ---------- */
var clock = new THREE.Clock();
function placeOrderBubble() {
  var el = document.getElementById('order');
  if (!el) return;
  /* the order card lives at the bottom, above the hint: the top of the
     screen belongs to the shop sign and the customers' faces */
  el.style.top = 'auto'; el.style.bottom = '96px';
}
function resize() {
  var w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(Math.max(1, Math.round(w * RS)), Math.max(1, Math.round(h * RS)), false);
  renderer.domElement.style.width = w + 'px';
  renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  applyCam();
  placeOrderBubble();
}
window.addEventListener('resize', resize);

var _bubblePlaced = false;
var _frameN = 0;
renderer.shadowMap.autoUpdate = false;
function loop() {
  requestAnimationFrame(loop);
  var dt = Math.min(clock.getDelta(), 0.05);
  /* الظل بيتحدث كل تالت فريم بدل كل فريم — أخف بكتير على الموبايل */
  if ((_frameN++ % 3) === 0) renderer.shadowMap.needsUpdate = true;
  if (!_bubblePlaced) { _bubblePlaced = true; placeOrderBubble(); }
  if (BASKET_GLOW) {
    var ready = false;
    if (G.held && G.held.type === 'patty' && G.held.cook > 0.45 && !G.held.burnt) ready = true;
    for (var _pi = 0; _pi < G.pan.length; _pi++) {
      if (G.pan[_pi].cook > 0.45 && !G.pan[_pi].burnt) ready = true;
    }
    BASKET_GLOW.material.opacity = ready ? (0.42 + 0.28 * Math.sin(performance.now() / 210)) : 0;
  }
  var _t = performance.now() / 1000;
  QUEUE.forEach(function (q) {
    q.mixer.update(dt);
    /* وقفة مش متجمدة: ميل وترحيل وزن وخفة في الجسم */
    q.root.rotation.y = q.ry + Math.sin(_t * 0.8 + q.ph) * 0.09;
    q.root.position.x = q.bx + Math.sin(_t * 0.55 + q.ph * 1.7) * 0.035;
    q.root.position.y = Math.abs(Math.sin(_t * 1.15 + q.ph)) * 0.008;
    q.root.position.z = q.bz + Math.cos(_t * 0.47 + q.ph) * 0.02;
  });
  G.line.concat(G.leaving).forEach(function (c) { c.update(dt); });
  G.leaving = G.leaving.filter(function (c) {
    if (c.state === 'gone') { scene.remove(c.root); return false; }
    return true;
  });
  if (G.running) {
    G.spawnTimer -= dt;
    var _cfg = dayConfig(G.day);
    if (G.spawnTimer <= 0 && G.line.length < _cfg.line && G.leftInDay > G.line.length) {
      G.spawnTimer = 1.3;
      spawnCustomer();
    }
  }
  if (G.running) {
    G.energy = Math.max(0, G.energy - dt * ENERGY.perSecond);
    energyUI();
    if (G.energy <= 0) collapse();
    updateCooking(dt);
    if (G.cust && G.cust.state === 'timedout') {
      var c = G.cust;
      c.state = 'gone'; scene.remove(c.root);
      G.line = G.line.filter(function (x) { return x !== c; });
      loseHeart(); G.leftInDay--;
      setHint('العميل مشي! راح قلب', true);
      hud();
      refreshLine();
    }
    if (G.hintTimer > 0) { G.hintTimer -= dt; if (G.hintTimer <= 0) hintEl.classList.remove('on'); }
    if (G.leftInDay <= 0 && G.line.length === 0) { endDay(false); }
    updatePatienceUI();
    updateTrayLabels();
  }
  if (G.phase === 'drive' || G.phase === 'parked') { updateDrive(dt); renderer.render(streetScene, streetCam); }
  else if (G.phase === 'home_morning' || G.phase === 'home_night') renderer.render(homeScene, homeCam);
  else renderer.render(scene, camera);
}

/* ---------- الإقلاع ---------- */
/* ---------- شاشة طريقة اللعب ---------- */
var HOW_KEY = 'mazzix_taameya3d_how';
var HOW_STEPS = [
  'هات رغيف من السلة (على الشمال) وحطه على الطبق.',
  'اسحب كورة من طاسة الخلطة على اللوح.',
  'اسحب على الكورة بإيدك لحد ما تبقى قرص، وودّيه الزيت.',
  'سيبه في الزيت، هو بيستوي لوحده ويقف لما يبقى دهبي — خده وحطه جوه العيش.',
  'ضيف الطحينة والطماطم والمخلل اللي العميل طلبه.',
  'اسحب الساندوتش للعميل قبل ما يزهق.'
];
function buildHow() {
  if (document.getElementById('scrHow')) return;
  var wrap = document.createElement('div');
  wrap.className = 'screen'; wrap.id = 'scrHow';
  var html = '<h1>طريقة اللعب</h1><h2>ست خطوات وتبقى ملك الطعمية</h2><div id="howList">';
  HOW_STEPS.forEach(function (t, i) {
    html += '<div class="howRow"><b>' + (i + 1) + '</b><span>' + t + '</span></div>';
  });
  html += '</div><button class="btn" id="btnHowGo">يلا نبدأ</button>';
  wrap.innerHTML = html;
  document.body.appendChild(wrap);
  var st = document.createElement('style');
  st.textContent = '#howList{display:flex;flex-direction:column;gap:9px;margin:2px 0 18px;max-width:340px;width:100%}' +
    '.howRow{display:flex;gap:10px;align-items:flex-start;background:#14171d;border:1px solid #2a2f38;border-radius:13px;padding:10px 12px;text-align:right}' +
    '.howRow b{color:#ffd23f;font-size:15px;min-width:18px}' +
    '.howRow span{font-size:13.5px;color:#d5cfc2;line-height:1.5}';
  document.head.appendChild(st);
  document.getElementById('btnHowGo').addEventListener('click', function () {
    try { localStorage.setItem(HOW_KEY, '1'); } catch (e) {}
    wrap.classList.remove('on');
    audioInit(); startDay();
  });
}
function addHowButton() {
  var b = document.getElementById('btnStart');
  if (!b || document.getElementById('btnHow')) return;
  var h = document.createElement('button');
  h.className = 'btn ghost'; h.id = 'btnHow'; h.textContent = 'طريقة اللعب';
  h.style.marginTop = '12px';
  b.parentNode.insertBefore(h, b.nextSibling);
  h.addEventListener('click', function () {
    var s0 = document.getElementById('scrStart'); if (s0) s0.classList.remove('on');
    buildHow(); document.getElementById('scrHow').classList.add('on');
  });
}
function showHow() { buildHow(); document.getElementById('scrHow').classList.add('on'); }

var loadBar = $('#loadBar'), loadTxt = $('#loadTxt');
function setLoad(p, t) { loadBar.style.width = (p * 100) + '%'; if (t) loadTxt.textContent = t; }

function boot() {
  resize();
  setLoad(0.06, 'بنجهز المحل…');
  fetch('scene.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(function (def) {
    buildScene(def);
    setLoad(0.3, 'بنحمّل الناس…');
    return loadCharacters(CHAR_FIRST, function (p) { setLoad(0.3 + p * 0.65, 'بنحمّل الناس… ' + Math.round(p * 100) + '%'); });
  }).then(function () {
    var sv = loadSave();
    if (sv) {
      G.day = sv.day; G.money = sv.money || 0; G.served = sv.total || 0;
      if (typeof sv.energy === 'number') G.energy = sv.energy;
      if (sv.phase) G.phase = sv.phase;
      if (sv.inDay && sv.left > 0) {
        PENDING = { left: sv.left, dayServed: sv.dayServed, dayMoney: sv.dayMoney, dayTips: sv.dayTips };
      }
      var b = $('#btnStart'); if (b) b.textContent = 'كمّل من اليوم ' + G.day;
    }
    setLoad(1, 'جاهز');
    $('#scrLoad').classList.remove('on');
    buildTrayLabels();
    if (sv && !sv.inDay && sv.phase === 'home_night') { showHome(false); return; }
    $('#scrStart').classList.add('on');
    setTimeout(function () { loadCharacters(CHAR_REST, null); }, 1200);
    addHowButton();
    var seen = false;
    try { seen = !!localStorage.getItem(HOW_KEY); } catch (e) {}
    if (!seen) { $('#scrStart').classList.remove('on'); showHow(); }
    hud();
  }).catch(function (e) {
    loadTxt.textContent = 'حصلت مشكلة: ' + e.message;
  });
}

$('#btnStart').addEventListener('click', function () {
  audioInit();
  $('#scrStart').classList.remove('on');
  if (PENDING) { G.phase = 'shop'; startDay(); }
  else { G.phase = 'home_morning'; G.energy = ENERGY.max; showHome(true); }
});
$('#btnNext').addEventListener('click', function () {
  if ($('#btnNext').textContent.indexOf('أعد') === 0) {
    G.energy = ENERGY.max;
    $('#scrDay').classList.remove('on');
    G.phase = 'shop';
    startDay();
  } else {
    closeShop();
  }
});

window.__game = { G: G, STA: STA, scene: scene, camera: camera, renderer: renderer, endDay: endDay, startDay: startDay,
  home: function () { return { scene: homeScene, cam: homeCam, lamp: homeLamp, glow: homeGlow }; } };
boot();
loop();
})();
