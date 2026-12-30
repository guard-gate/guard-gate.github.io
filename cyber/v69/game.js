/* ============ سيبر — لعبة إدارة كافيه إنترنت (3D) ============ */
/* الجزء 1: المحرك والعالم */
const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false, powerPreference: 'high-performance' });
const DPR_CAP = isMobile ? 1.0 : 1.4;
let DPR = Math.min(devicePixelRatio || 1, DPR_CAP);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = (() => {
  const c = document.createElement('canvas'); c.width = 8; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, '#0d1724'); gr.addColorStop(0.5, '#182635'); gr.addColorStop(1, '#2e3d49');
  g.fillStyle = gr; g.fillRect(0, 0, 8, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
scene.fog = new THREE.Fog(0x18222c, 18, 46);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.05, 80);
camera.rotation.order = 'YXZ';
scene.add(camera);

// مفيش لف بـCSS خالص: بنطلب فول سكرين + قفل الاتجاه، والباقي بيتظبط لوحده
const VIEW = { w: innerWidth, h: innerHeight };

function fitFov() {
  camera.fov = VIEW.w > VIEW.h ? 62 : 70;
  camera.updateProjectionMatrix();
}

function applyOrientation() {
  VIEW.w = Math.max(1, innerWidth);
  VIEW.h = Math.max(1, innerHeight);
  renderer.setPixelRatio(DPR);
  renderer.setSize(VIEW.w, VIEW.h);
  camera.aspect = VIEW.w / VIEW.h;
  fitFov();
  try { if (POST && POST.resize) POST.resize(); } catch (e) { /* POST لسه مااتعملش */ }
}

// فول سكرين + قفل أفقي على أول لمسة (زي أي لعبة موبايل)
let FS_TRIED = false, FS_TRIES = 0;
function goLandscape() {
  if (FS_TRIED) return;
  FS_TRIES++;
  if (FS_TRIES > 10) return;
  const el = document.getElementById('stage') || document.documentElement;
  const lock = () => {
    try {
      if (screen.orientation && screen.orientation.lock) return screen.orientation.lock('landscape');
    } catch (e) {}
    return Promise.reject(e0);
  };
  const e0 = new Error('no-lock');
  try {
    const req = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : Promise.reject(e0);
    req.then(() => lock()).catch(() => { try { lock(); } catch (e) {} });
  } catch (e) {
    try { lock(); } catch (e2) {}
  }
  setTimeout(applyOrientation, 320);
  setTimeout(applyOrientation, 900);
}
addEventListener('pointerdown', goLandscape, true);
addEventListener('touchstart', goLandscape, { passive: true, capture: true });
addEventListener('click', goLandscape, true);
addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(applyOrientation, 200); });
applyOrientation();

addEventListener('resize', applyOrientation);
addEventListener('orientationchange', () => setTimeout(applyOrientation, 120));

/* ---------- نصوص/صور على canvas ---------- */
function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.anisotropy = 2;
  return t;
}
function noise(g, w, h, amt, alpha) {
  for (let i = 0; i < amt; i++) {
    g.fillStyle = 'rgba(0,0,0,' + (Math.random() * alpha) + ')';
    g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
}

const T = {};
T.brick = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#7a4a38'; g.fillRect(0, 0, w, h);
  const bh = 26, bw = 62;
  for (let y = 0; y < h; y += bh) {
    const off = (y / bh) % 2 ? bw / 2 : 0;
    for (let x = -bw; x < w; x += bw) {
      const c = 150 + Math.random() * 40;
      g.fillStyle = `rgb(${c},${c * 0.55 | 0},${c * 0.45 | 0})`;
      g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
    }
  }
  noise(g, w, h, 900, 0.18);
}, [3, 1.6]);

T.plaster = tex(128, 128, (g, w, h) => {
  g.fillStyle = '#9a9a92'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 700, 0.16);
  g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1;
  for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, Math.random() * h); g.lineTo(w, Math.random() * h); g.stroke(); }
}, [2, 1]);

T.floor = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#4a4b4c'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
    const c = 76 + Math.random() * 16;
    g.fillStyle = `rgb(${c},${c + 1},${c + 2})`;
    g.fillRect(x + 2, y + 2, 60, 60);
  }
  noise(g, w, h, 1200, 0.12);
}, [6, 6]);

T.street = tex(256, 256, (g, w, h) => {
  g.fillStyle = '#3b3a36'; g.fillRect(0, 0, w, h);
  noise(g, w, h, 2600, 0.22);
  g.strokeStyle = 'rgba(20,20,18,.5)'; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(Math.random() * w, 0); g.lineTo(Math.random() * w, h); g.stroke(); }
}, [8, 8]);


T.woodfloor = tex(256, 256, (g, w, h) => {
  // بلاط نضيف دافي ماشي مع حيط الطوب
  g.fillStyle = '#7d5f45'; g.fillRect(0, 0, w, h);
  const n = 2, sz = w / n;
  for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
    const c = 198 + Math.random() * 14;
    g.fillStyle = 'rgb(' + (c | 0) + ',' + ((c * 0.80) | 0) + ',' + ((c * 0.63) | 0) + ')';
    g.fillRect(tx * sz + 2, ty * sz + 2, sz - 4, sz - 4);
    g.fillStyle = 'rgba(255,246,230,.07)';
    g.fillRect(tx * sz + 2, ty * sz + 2, sz - 4, 5);
  }
  noise(g, w, h, 200, 0.045);
}, [5, 5]);

T.wood = tex(128, 128, (g, w, h) => {
  g.fillStyle = '#6b4a2c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(${40 + Math.random() * 40},${25 + Math.random() * 25},10,.35)`;
    g.lineWidth = 1 + Math.random() * 2;
    g.beginPath(); g.moveTo(0, Math.random() * h); g.bezierCurveTo(w / 3, Math.random() * h, 2 * w / 3, Math.random() * h, w, Math.random() * h); g.stroke();
  }
}, [1, 1]);

T.screen = tex(256, 160, (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, '#1b3f6b'); grd.addColorStop(1, '#0a1a2c');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0d2a45'; g.fillRect(0, 0, w, 16);
  g.fillStyle = '#63c8ff'; g.fillRect(8, 5, 40, 6);
  g.fillStyle = '#1f4f22'; g.fillRect(0, h - 40, w, 40);
  g.fillStyle = '#ffd27a'; g.beginPath(); g.arc(w * 0.7, h * 0.35, 14, 0, 7); g.fill();
  g.fillStyle = '#7fe0a8'; g.fillRect(w * 0.1, h * 0.55, 46, 8);
  g.fillStyle = '#ff8a6a'; g.fillRect(w * 0.1, h * 0.7, 30, 8);
  g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, w, 2);
});

// يصغّر الخط لحد ما الكلام يدخل جوه اللوحة (عشان النص ما يتقصش)
function fitFont(g, text, maxW, maxH, weight) {
  let size = Math.max(8, Math.floor(maxH));
  for (;;) {
    g.font = (weight ? weight + ' ' : '') + size + 'px Tahoma, Arial';
    if (g.measureText(text).width <= maxW || size <= 8) break;
    size -= 2;
  }
  return size;
}

function signTex(text, bg, fg, w = 512, h = 128, sub) {
  return tex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const pad = w * 0.07;
    fitFont(g, text, w - pad * 2, sub ? h * 0.46 : h * 0.62, 'bold');
    g.fillText(text, w / 2, sub ? h * 0.38 : h / 2);
    if (sub) {
      g.globalAlpha = 0.85;
      fitFont(g, sub, w - pad * 2, h * 0.24, 'bold');
      g.fillText(sub, w / 2, h * 0.76);
      g.globalAlpha = 1;
    }
  });
}

function neonTex(name) {
  return tex(512, 220, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const nm = name || 'سيبر الحارة';
    const fs = Math.max(38, Math.min(86, 900 / Math.max(6, nm.length)));
    g.shadowColor = '#39d7ff'; g.shadowBlur = 32;
    g.fillStyle = '#a9f4ff'; g.font = 'bold ' + fs + 'px Tahoma, Arial';
    g.fillText(nm, w / 2, h * 0.42);
    g.font = 'bold 34px Tahoma, Arial';
    g.shadowColor = '#ff9a3c'; g.fillStyle = '#ffb765';
    g.fillText('كافيه إنترنت', w / 2, h * 0.82);
  });
}

/* ---------- شاشات الألعاب (كل جهاز بلعبة وبلون مختلف) ---------- */
const SCREENS = [
  // كورة
  tex(256, 160, (g, w, h) => {
    g.fillStyle = '#1d6b33'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#227a3a' : '#1b602d'; g.fillRect(0, i * h / 6, w, h / 6); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(w / 2, 12); g.lineTo(w / 2, h); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 26, 0, 7); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(6, 4, w - 12, 16);
    g.fillStyle = '#ffe27a'; g.font = 'bold 12px Tahoma'; g.textAlign = 'center';
    g.fillText('2 - 1   74:12', w / 2, 16);
    g.fillStyle = '#e8433c'; for (let i = 0; i < 5; i++) g.fillRect(30 + i * 34, 44 + (i % 3) * 20, 7, 7);
    g.fillStyle = '#3f7bff'; for (let i = 0; i < 5; i++) g.fillRect(30 + i * 34, 104 - (i % 3) * 20, 7, 7);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.62, h * 0.58, 4, 0, 7); g.fill();
  }),
  // شوتر
  tex(256, 160, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#8fb6c9'); sky.addColorStop(0.55, '#c9b489'); sky.addColorStop(1, '#6b5a3e');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3b3630';
    for (let i = 0; i < 7; i++) g.fillRect(i * 38, h * 0.45 - (i % 3) * 14, 26, h);
    g.strokeStyle = '#d8ff6a'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(w / 2 - 9, h / 2); g.lineTo(w / 2 - 3, h / 2); g.moveTo(w / 2 + 3, h / 2); g.lineTo(w / 2 + 9, h / 2); g.stroke();
    g.beginPath(); g.moveTo(w / 2, h / 2 - 9); g.lineTo(w / 2, h / 2 - 3); g.moveTo(w / 2, h / 2 + 3); g.lineTo(w / 2, h / 2 + 9); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(8, h - 26, 74, 8); g.fillStyle = '#63d67a'; g.fillRect(8, h - 26, 58, 8);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(w - 56, 8, 48, 34); g.strokeStyle = '#8fd4ff'; g.strokeRect(w - 56, 8, 48, 34);
    g.fillStyle = '#ff5a4a'; g.fillRect(w - 50, 14, 5, 5); g.fillRect(w - 30, 26, 5, 5);
    g.fillStyle = '#e9f6ff'; g.font = 'bold 9px Tahoma'; g.textAlign = 'left'; g.fillText('47', 14, h - 32);
  }),
  // سباق
  tex(256, 160, (g, w, h) => {
    g.fillStyle = '#4b6f9e'; g.fillRect(0, 0, w, h * 0.42);
    g.fillStyle = '#2c2f33'; g.fillRect(0, h * 0.42, w, h * 0.58);
    g.fillStyle = '#e9e4d8';
    for (let i = 0; i < 5; i++) { const y = h * 0.44 + i * i * 4.2; g.fillRect(w / 2 - 2, y, 4, 6 + i * 3); }
    g.strokeStyle = '#d7d2c6'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(w * 0.18, h); g.lineTo(w * 0.36, h * 0.42); g.stroke();
    g.beginPath(); g.moveTo(w * 0.82, h); g.lineTo(w * 0.64, h * 0.42); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(w - 34, h - 30, 22, 0, 7); g.fill();
    g.strokeStyle = '#ffd24a'; g.lineWidth = 3; g.beginPath(); g.arc(w - 34, h - 30, 18, Math.PI * 0.75, Math.PI * 1.9); g.stroke();
    g.fillStyle = '#ffd24a'; g.font = 'bold 13px Tahoma'; g.textAlign = 'center'; g.fillText('142', w - 34, h - 25);
  }),
  // موبا
  tex(256, 160, (g, w, h) => {
    g.fillStyle = '#141a2e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,200,255,.28)'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(0, h * 0.72); g.lineTo(w * 0.5, h * 0.28); g.lineTo(w, h * 0.72); g.stroke();
    g.fillStyle = '#e0413c'; for (let i = 0; i < 4; i++) g.beginPath(), g.arc(40 + i * 18, h * 0.62 - i * 8, 4, 0, 7), g.fill();
    g.fillStyle = '#3f7bff'; for (let i = 0; i < 4; i++) g.beginPath(), g.arc(w - 40 - i * 18, h * 0.62 - i * 8, 4, 0, 7), g.fill();
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, h - 22, w, 22);
    for (let i = 0; i < 6; i++) { g.fillStyle = ['#e0413c', '#3f7bff', '#ffd24a', '#63d67a'][i % 4]; g.fillRect(10 + i * 22, h - 18, 16, 14); }
    g.fillStyle = '#8fd4ff'; g.font = 'bold 10px Tahoma'; g.textAlign = 'center'; g.fillText('12 : 47', w / 2, 14);
  }),
  // يوتيوب/متصفح
  tex(256, 160, (g, w, h) => {
    g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#e33b2e'; g.fillRect(0, 0, w, 16);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(6, 5); g.lineTo(14, 8); g.lineTo(6, 11); g.fill();
    g.fillStyle = '#d8d8d8'; g.fillRect(22, 5, 90, 6);
    for (let i = 0; i < 4; i++) {
      const x = 8 + (i % 2) * 122, y = 26 + ((i / 2) | 0) * 64;
      g.fillStyle = ['#c9d6e8', '#e8cfa8', '#c8e6c9', '#e2c6d8'][i]; g.fillRect(x, y, 112, 40);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + 50, y + 14); g.lineTo(x + 66, y + 20); g.lineTo(x + 50, y + 26); g.fill();
      g.fillStyle = '#8b8b8b'; g.fillRect(x, y + 46, 80, 5);
    }
  }),
  // سطح مكتب
  tex(256, 160, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0f5f6b'); bg.addColorStop(1, '#0a2a3c');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 4; i++) { g.fillRect(12, 12 + i * 34, 20, 16); g.fillRect(12, 32 + i * 34, 20, 3); }
    g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, h - 18, w, 18);
    g.fillStyle = '#6fd0ff'; g.fillRect(8, h - 14, 14, 10);
    g.fillStyle = '#e8b34a'; g.fillRect(w - 60, h - 14, 16, 10);
    g.fillStyle = '#fff'; g.font = 'bold 10px Tahoma'; g.textAlign = 'right'; g.fillText('21:40', w - 12, h - 5);
  })
];

let NEON = null;
function setCafeName(n) {
  G.name = n || 'كافيه إنترنت';
  if (NEON) { NEON.material.map = neonTex(G.name); NEON.material.needsUpdate = true; }
  saveGame();
}

/* ---------- مواد ---------- */

// هالة ضوء الشاشة على سطح الترابيزة (رخيصة: بلان شفاف بمادة واحدة للكل)

// ظل ناعم مزروع (مش ظل حقيقي) تحت الترابيزات — رخيص جدًا
const SHADOWTEX = tex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(0,0,0,.55)');
  gr.addColorStop(0.6, 'rgba(0,0,0,.28)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const SHADOWMAT = new THREE.MeshBasicMaterial({ map: SHADOWTEX, transparent: true, depthWrite: false, opacity: 0.28 });

const GLOWTEX = tex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(150,205,255,.55)');
  gr.addColorStop(0.55, 'rgba(120,180,255,.20)');
  gr.addColorStop(1, 'rgba(120,180,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const GLOWMAT = new THREE.MeshBasicMaterial({ map: GLOWTEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

const KEYTEX = tex(128, 64, (g, w, h) => {
  g.fillStyle = '#10161b'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a3540';
  for (let y = 4; y < h - 4; y += 11) {
    for (let x = 4; x < w - 4; x += 9) g.fillRect(x, y, 7, 8);
  }
  g.fillStyle = '#4b5a68'; g.fillRect(w * 0.34, h - 16, w * 0.3, 10);
}, [1, 1]);
const M = {
  brick: new THREE.MeshStandardMaterial({ map: T.brick, color: 0xe8c3a8, roughness: 0.95, metalness: 0.0 }),
  plaster: new THREE.MeshStandardMaterial({ map: T.plaster, roughness: 0.92, metalness: 0.0 }),
  floor: new THREE.MeshStandardMaterial({ map: T.woodfloor, color: 0xe6c39a, roughness: 0.62, metalness: 0.02 }),
  street: new THREE.MeshStandardMaterial({ map: T.street, roughness: 0.88, metalness: 0.02 }),
  wood: new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.55, metalness: 0.03 }),
  metal: new THREE.MeshStandardMaterial({ color: 0x2a3238, roughness: 0.38, metalness: 0.65 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x14181c, roughness: 0.7, metalness: 0.2 }),
  plastic: new THREE.MeshStandardMaterial({ color: 0x1e262c, roughness: 0.45, metalness: 0.15 }),
  screen: new THREE.MeshBasicMaterial({ map: T.screen }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.0 }),
  white: new THREE.MeshStandardMaterial({ color: 0xd8dde0, roughness: 0.6, metalness: 0.05 }),
  red: new THREE.MeshStandardMaterial({ color: 0x9c2b22, roughness: 0.55, metalness: 0.08 })
};

function box(w, h, d, mat, x, y, z, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  scene.add(m);
  return m;
}
function plane(w, h, mat, x, y, z, rx, ry) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  scene.add(m);
  return m;
}

/* ---------- إضاءة ---------- */
const amb = new THREE.AmbientLight(0xb9c6d2, 1.45);
scene.add(amb);
const hemi = new THREE.HemisphereLight(0xdce9f4, 0x4a4640, 0.62);
scene.add(hemi);
// شمس من بره المحل — بتغيب مع الوقت
const SUN = new THREE.DirectionalLight(0xffe6bf, 0.6);
SUN.position.set(-10, 14, 12);
SUN.target.position.set(0, 0, -2);
scene.add(SUN); scene.add(SUN.target);
const l0 = new THREE.PointLight(0xfff4e0, 1.5, 13, 1.5); l0.position.set(0, 2.55, 0.5); scene.add(l0);
const l1 = new THREE.PointLight(0xfff0d8, 1.6, 14, 1.6); l1.position.set(-1.5, 2.55, -3); scene.add(l1);
const l2 = new THREE.PointLight(0xfff0d8, 1.5, 14, 1.6); l2.position.set(2.2, 2.55, 1.2); scene.add(l2);


/* ---------- الغرفة ---------- */
const ROOM = { x0: -5, x1: 5, z0: -7, z1: 4, h: 3.1 };
let FAN = null;
const CEIL_PANELS = [];
const COLLIDERS = []; // {x0,x1,z0,z1}
function solid(x0, x1, z0, z1) { COLLIDERS.push({ x0, x1, z0, z1 }); }

function makeFridge() {
  const frG = new THREE.Group();
  const frBody = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.78, 0.7), new THREE.MeshStandardMaterial({ color: 0xe2e7ea, roughness: 0.42, metalness: 0.22 }));
  frBody.position.y = 0.89; frG.add(frBody);
  const frDoor = new THREE.Mesh(new THREE.BoxGeometry(0.80, 1.62, 0.06), new THREE.MeshStandardMaterial({ color: 0x1d5a94, roughness: 0.35, metalness: 0.3 }));
  frDoor.position.set(0, 0.95, -0.37); frG.add(frDoor);
  const frWin = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.1), new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.5 }));
  frWin.position.set(-0.06, 1.02, -0.405); frWin.rotation.y = Math.PI; frG.add(frWin);
  const frLite = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xeaf7ff }));
  frLite.position.set(-0.06, 1.6, -0.36); frG.add(frLite);
  const frHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 8), new THREE.MeshStandardMaterial({ color: 0xb9c3cb, metalness: 0.85, roughness: 0.3 }));
  frHandle.position.set(0.32, 1.0, -0.43); frG.add(frHandle);
  const frFoot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.5), new THREE.MeshLambertMaterial({ color: 0x2a3238 }));
  frFoot.position.y = 0.03; frG.add(frFoot);
  return frG;
}
function buildCafe() {
  // أرضية وسقف
  const fl = plane(10, 11, M.floor, 0, 0, -1.5, -Math.PI / 2, 0);
  fl.receiveShadow = true;
  fl.material.map.repeat.set(5, 5);
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xa8b1b7, emissive: 0x39424a, roughness: 1.0, metalness: 0, side: THREE.DoubleSide });
  plane(10.6, 11.6, ceilMat, 0, ROOM.h, -1.5, Math.PI / 2, 0);
  // كمرات السقف — ملزوقة في السقف من غير أي فراغ
  for (let z = -6.2; z <= 3.2; z += 2.35) box(10.2, 0.1, 0.2, new THREE.MeshStandardMaterial({ color: 0x8b959c, roughness: 0.95 }), 0, ROOM.h - 0.05, z);

  // حوائط
  box(10.4, ROOM.h, 0.3, M.brick, 0, ROOM.h / 2, -7);            // شمال
  box(0.3, ROOM.h, 11.3, M.brick, -5, ROOM.h / 2, -1.5);          // غرب
  box(0.3, ROOM.h, 11.3, M.brick, 5, ROOM.h / 2, -1.5);           // شرق
  // جنوب (فيه الباب)
  box(3.6, ROOM.h, 0.3, M.brick, -3.2, ROOM.h / 2, 4);
  box(3.6, ROOM.h, 0.3, M.brick, 3.2, ROOM.h / 2, 4);
  box(2.4, 1.0, 0.3, M.brick, 0, ROOM.h - 0.5, 4);                // فوق الباب
  solid(-5.4, 5.4, -7.4, -6.8); solid(-5.4, -4.8, -7.4, 4.4);
  solid(4.8, 5.4, -7.4, 4.4); solid(-5.4, -1.1, 3.8, 4.4); solid(1.1, 5.4, 3.8, 4.4);

  // باب زجاجي
  const glass = plane(1.9, 2.2, M.glass, 0, 1.15, 4.02, 0, 0);
  glass.material.side = THREE.DoubleSide;
  box(0.08, 2.3, 0.1, M.metal, -1.0, 1.15, 4.02);
  box(0.08, 2.3, 0.1, M.metal, 1.0, 1.15, 4.02);

  // لمبات السقف (مضيئة) + براويز
  for (const z of [-6.0, -3.6, -1.2, 1.2, 3.2]) {
    for (const x of [-3.0, 0, 3.0]) {
      box(1.5, 0.06, 0.42, new THREE.MeshLambertMaterial({ color: 0x5b656d }), x, ROOM.h - 0.13, z);
      const lp = plane(1.36, 0.32, new THREE.MeshBasicMaterial({ color: 0xffe6bd }), x, ROOM.h - 0.163, z, Math.PI / 2, 0);
      CEIL_PANELS.push(lp);
      lp.material.toneMapped = false;
      // الإضاءة بقت من الإميسيف + ضوء واحد رئيسي (توفير كبير في تكلفة الفراگمنت)
    }
  }

  // لافتة نيون
  const neon = new THREE.MeshBasicMaterial({
    map: neonTex(G.name), transparent: true, depthWrite: false
  });
  const nm = plane(3.2, 1.25, neon, 0, 2.45, -6.82, 0, 0);
  nm.material.toneMapped = false;
  NEON = nm;
  function _oldNeon() {
    return tex(512, 200, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = '#39d7ff'; g.shadowBlur = 34;
      g.fillStyle = '#a9f4ff'; g.font = 'bold 150px Tahoma, Arial';
      g.fillText('٩', w / 2, h * 0.44);
      g.font = 'bold 38px Tahoma, Arial'; g.shadowColor = '#ff9a3c';
      g.fillStyle = '#ffb765'; g.fillText('كافيه إنترنت', w / 2, h * 0.86);
    });
  }

  // كاونتر الكاشير + الجهاز الرئيسي
  box(0.7, 1.0, 2.0, M.wood, -3.6, 0.5, 2.5);
  box(0.8, 0.08, 2.1, M.dark, -3.6, 1.02, 2.5);
  solid(-4.1, -3.1, 1.4, 3.6);
  // الجهاز الرئيسي (شاشة كبيرة)
  const mainG = new THREE.Group();
  mainG.position.set(-3.63, 1.06, 2.5); mainG.rotation.y = Math.PI / 2;
  const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.05), M.plastic);
  mBody.position.y = 0.42; mainG.add(mBody);
  const mScr = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.49), new THREE.MeshBasicMaterial({ map: T.screen }));
  mScr.position.set(0, 0.42, 0.026); mainG.add(mScr);
  const mStand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), M.plastic);
  mStand.position.y = 0.11; mainG.add(mStand);
  mergeChildren(mainG);
  scene.add(mainG);
  INTERACTS.push({ obj: mainG, x: -2.85, z: 2.5, r: 1.6, label: 'الجهاز الرئيسي', act: 'os', icon: '🖥️' });
  { const cs = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), SHADOWMAT);
    cs.rotation.x = -Math.PI / 2; cs.position.set(-3.6, 0.004, 2.5); scene.add(cs); }
  // كيبورد وماوس على الكاونتر قدام الشاشة
  box(0.46, 0.02, 0.15, M.plastic, -3.42, 1.075, 2.5);
  box(0.06, 0.02, 0.09, M.plastic, -3.42, 1.075, 2.24);
  // كرسي المكتب بتاع صاحب المحل
  const stoolG = new THREE.Group();
  const stSeat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.42), new THREE.MeshLambertMaterial({ color: 0x27303a }));
  stSeat.position.y = 0.46; stoolG.add(stSeat);
  const stBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.05), new THREE.MeshLambertMaterial({ color: 0x27303a }));
  stBack.position.set(0, 0.74, -0.19); stBack.rotation.x = 0.08; stoolG.add(stBack);
  const stPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), M.metal);
  stPole.position.y = 0.23; stoolG.add(stPole);
  for (let k = 0; k < 4; k++) {
    const ang = k / 4 * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.32), M.metal);
    arm.position.set(Math.sin(ang) * 0.1, 0.04, Math.cos(ang) * 0.1);
    arm.rotation.y = ang; stoolG.add(arm);
  }
  stoolG.position.set(-2.98, 0, 2.5);
  stoolG.rotation.y = -Math.PI / 2;
  scene.add(stoolG);

  // تلاجة مشروبات
  const frG = makeFridge();
  const frBody = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.78, 0.7), new THREE.MeshStandardMaterial({ color: 0xe2e7ea, roughness: 0.42, metalness: 0.22 }));
  frBody.position.y = 0.89; frG.add(frBody);
  const frDoor = new THREE.Mesh(new THREE.BoxGeometry(0.80, 1.62, 0.06), new THREE.MeshStandardMaterial({ color: 0x1d5a94, roughness: 0.35, metalness: 0.3 }));
  frDoor.position.set(0, 0.95, -0.37); frG.add(frDoor);
  const frWin = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.1), new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.5 }));
  frWin.position.set(-0.06, 1.02, -0.405); frWin.rotation.y = Math.PI; frG.add(frWin);
  const frLite = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0xeaf7ff }));
  frLite.position.set(-0.06, 1.6, -0.36); frG.add(frLite);
  const frHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 8), new THREE.MeshStandardMaterial({ color: 0xb9c3cb, metalness: 0.85, roughness: 0.3 }));
  frHandle.position.set(0.32, 1.0, -0.43); frG.add(frHandle);
  const frFoot = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.5), new THREE.MeshLambertMaterial({ color: 0x2a3238 }));
  frFoot.position.y = 0.03; frG.add(frFoot);
  frG.position.set(3.9, 0, 3.35); scene.add(frG);
  solid(3.5, 4.3, 3.0, 3.7);
  INTERACTS.push({ obj: null, x: 3.9, z: 2.75, r: 1.5, label: 'تلاجة المشروبات', act: 'fridge', icon: '🥤' });

  // كشك الشاي
  const teaG = new THREE.Group();
  const tTable = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.74, 0.6), M.wood);
  tTable.position.y = 0.37; teaG.add(tTable);
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.66), M.metal);
  tTop.position.y = 0.76; teaG.add(tTop);
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.19, 12), new THREE.MeshStandardMaterial({ color: 0x9aa3aa, metalness: 0.7, roughness: 0.35 }));
  kettle.position.set(-0.28, 0.88, 0); teaG.add(kettle);
  const stove = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 12), new THREE.MeshLambertMaterial({ color: 0x2a2f34 }));
  stove.position.set(-0.28, 0.82, 0); teaG.add(stove);
  for (let i = 0; i < 4; i++) {
    const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.08, 8), new THREE.MeshLambertMaterial({ color: 0x7a3b1d }));
    gl.position.set(0.02 + i * 0.09, 0.83, 0.12); teaG.add(gl);
  }
  const chipsBox = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.22), new THREE.MeshLambertMaterial({ color: 0xc9a227 }));
  chipsBox.position.set(0.22, 0.87, -0.12); teaG.add(chipsBox);
  teaG.position.set(4.15, 0, 0.4);
  scene.add(teaG);
  solid(3.65, 4.65, 0.1, 0.73);
  INTERACTS.push({ obj: teaG, x: 4.15, z: 1.1, r: 1.6, label: 'كشك الشاي', act: 'tea', icon: '☕' });

  // سجادة صلاة + لوحة
  plane(1.0, 1.6, new THREE.MeshLambertMaterial({ color: 0x5a1e1e }), -4.2, 0.02, -6.0, -Math.PI / 2, 0);
  plane(0.5, 0.3, new THREE.MeshBasicMaterial({ map: signTex('مكان الصلاة', '#123', '#e8c87a', 256, 128) }), -4.5, 2.62, -6.82, 0, 0);

  // راوتر على الحيطة
  const router = box(0.5, 0.14, 0.1, M.plastic, -2.2, 2.5, -6.8);
  const leds = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.04), new THREE.MeshBasicMaterial({ color: 0x4ec97e }));
  leds.position.set(-2.2, 2.5, -6.74); scene.add(leds);
  INTERACTS.push({ obj: router, x: -2.2, z: -6.2, r: 1.6, label: 'الراوتر', act: 'router', icon: '📶' });

  // ساعة
  plane(0.6, 0.6, new THREE.MeshBasicMaterial({ map: tex(128, 128, (g, w, h) => {
    g.fillStyle = '#0d151b'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
    g.fillStyle = '#e8eef2'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill();
    g.strokeStyle = '#1a232b'; g.lineWidth = 6; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 30); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(92, 64); g.stroke();
  }) }), 1.95, 2.62, -6.8, 0, 0);

  // (البوسترات بقت تحت في مكان واحد منظّم)



  // مروحة سقف
  FAN = new THREE.Group();
  FAN.position.set(0, ROOM.h - 0.3, -1.4);
  const fanPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8), M.metal);
  fanPole.position.y = 0.14; FAN.add(fanPole);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 12), new THREE.MeshLambertMaterial({ color: 0x30363d }));
  hub.position.y = 0.02; FAN.add(hub);
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 0.19), new THREE.MeshLambertMaterial({ color: 0x4a5158 }));
    blade.position.set(Math.cos(a) * 0.5, 0.02, Math.sin(a) * 0.5);
    blade.rotation.y = -a; blade.rotation.z = 0.06;
    FAN.add(blade);
  }
  scene.add(FAN);

  // بوسترات زيادة على الحيطة
  plane(0.85, 1.1, new THREE.MeshBasicMaterial({ map: signTex('ليلة بلايستيشن', '#231333', '#c084fc', 256, 340, 'دوري كل خميس') }), -4.82, 1.9, -3.2, 0, Math.PI / 2);
  plane(0.8, 1.0, new THREE.MeshBasicMaterial({ map: signTex('شاي ونسكافيه', '#1b2a1b', '#9ae6a0', 256, 320, 'من الكاونتر') }), 4.82, 1.85, -1.2, 0, -Math.PI / 2);
  plane(1.2, 0.7, new THREE.MeshBasicMaterial({ map: signTex('ممنوع التدخين', '#2a1a1a', '#ffb4a2', 300, 180) }), -4.82, 1.5, 0.9, 0, Math.PI / 2);

  // مكيف هواء
  box(0.9, 0.34, 0.22, new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.6 }), 3.4, 2.55, -6.75);
  for (let k = 0; k < 4; k++) box(0.8, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0xc2c6ca }), 3.4, 2.66 - k * 0.06, -6.62);
  const acLed = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), new THREE.MeshBasicMaterial({ color: 0x6ef0a0 }));
  acLed.position.set(3.78, 2.44, -6.63); scene.add(acLed);
  // بوسترات الحيطة الشمالية — كل واحد في برواز لوحده وبينهم فراغ
  const northPosters = [
    { x: -4.0, txt: 'ماتش الليلة', sub: 'الأهلي والزمالك', bg: '#0c2416', fg: '#8dffb8' },
    { x: -3.0, txt: 'دوري فيفا', sub: 'الجمعة 10م', bg: '#1a1030', fg: '#c084fc' },
    { x: 2.72, txt: 'بطولة ببجي', sub: 'الليلة 9م', bg: '#132a3a', fg: '#e8b34a' },
    { x: 3.92, txt: 'سعر الساعة', sub: '10 جنيه', bg: '#101a22', fg: '#7fd8ff' }
  ];
  for (const pp of northPosters) {
    box(0.92, 1.08, 0.035, new THREE.MeshStandardMaterial({ color: 0x1b232a, roughness: 0.9 }), pp.x, 1.85, -6.845);
    plane(0.82, 0.98, new THREE.MeshBasicMaterial({ map: signTex(pp.txt, pp.bg, pp.fg, 340, 400, pp.sub) }), pp.x, 1.85, -6.80, 0, 0);
  }
  // لوحة بلايستيشن في برواز على الحيطة الغربية
  const psTex = tex(420, 340, (g, w, h) => {
    // خلفية الصورة
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#2b2f63');
    bg.addColorStop(1, '#141833');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    // هالة خفيفة
    const gl = g.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.55);
    gl.addColorStop(0, 'rgba(120,150,255,0.35)');
    gl.addColorStop(1, 'rgba(120,150,255,0)');
    g.fillStyle = gl; g.fillRect(0, 0, w, h);
    // جسم الدراع
    g.fillStyle = '#f4f6fb';
    g.beginPath();
    g.moveTo(w * 0.20, h * 0.44);
    g.quadraticCurveTo(w * 0.50, h * 0.20, w * 0.80, h * 0.44);
    g.quadraticCurveTo(w * 0.91, h * 0.53, w * 0.86, h * 0.74);
    g.quadraticCurveTo(w * 0.82, h * 0.88, w * 0.71, h * 0.80);
    g.quadraticCurveTo(w * 0.62, h * 0.73, w * 0.50, h * 0.73);
    g.quadraticCurveTo(w * 0.38, h * 0.73, w * 0.29, h * 0.80);
    g.quadraticCurveTo(w * 0.18, h * 0.88, w * 0.14, h * 0.74);
    g.quadraticCurveTo(w * 0.09, h * 0.53, w * 0.20, h * 0.44);
    g.closePath(); g.fill();
    // الأنانالوج
    g.fillStyle = '#232845';
    g.beginPath(); g.arc(w * 0.37, h * 0.55, w * 0.052, 0, 7); g.fill();
    g.beginPath(); g.arc(w * 0.63, h * 0.55, w * 0.052, 0, 7); g.fill();
    // أسهم
    g.fillStyle = '#232845';
    const dx = w * 0.245, dy = h * 0.50, a = w * 0.035;
    g.fillRect(dx - a * 0.5, dy - a * 1.6, a, a * 3.2);
    g.fillRect(dx - a * 1.6, dy - a * 0.5, a * 3.2, a);
    // أزرار
    const bx = w * 0.755, by = h * 0.50, br = w * 0.026;
    for (const [ox, oy] of [[0, -1.9], [1.9, 0], [0, 1.9], [-1.9, 0]]) {
      g.beginPath(); g.arc(bx + ox * br * 1.3, by + oy * br * 1.3, br, 0, 7); g.fill();
    }
  });

  const psFrame = box(0.06, 1.0, 1.26, new THREE.MeshStandardMaterial({ color: 0x191c22, roughness: 0.7, metalness: 0.2 }), -4.82, 2.0, -1.0);
  const psMat = new THREE.MeshBasicMaterial({ map: psTex });
  const psPic = plane(1.12, 0.86, psMat, -4.78, 2.0, -1.0, 0, Math.PI / 2);
  psMat.toneMapped = false;

  // كابلات على الحيطة
  for (let k = 0; k < 3; k++) {
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 9.6, 5), M.dark);
    cb.rotation.x = Math.PI / 2; cb.position.set(-4.86 + k * 0.03, 2.86 - k * 0.05, -1.4); scene.add(cb);
  }

  // ضوء رئيسي بظل
  const key = new THREE.SpotLight(0xffe8c8, 2.6, 15, 1.0, 0.7, 1.3);
  key.position.set(0, ROOM.h - 0.2, -1.4);
  key.target.position.set(0, 0, -1.4);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.camera.near = 1.0; key.shadow.camera.far = 11; key.shadow.bias = -0.0012;
  scene.add(key); scene.add(key.target);

  // مكاتب الأجهزة
  DESKS.forEach((d, i) => buildDesk(d, i));
  buildDirt();
}

const DESKS = (() => {
  const out = [];
  const zs = [-6.0, -4.2, -2.4, -0.6, 1.2, 3.0];
  for (const z of zs) out.push({ x: -2.6, z, ry: Math.PI / 2 });
  for (const z of zs) out.push({ x: 2.6, z, ry: -Math.PI / 2 });
  return out;
})();


// دمج أجزاء الترابيزة جوه الجروب نفسه: من ~٢٠ ميش لـ٥-٦
function mergeChildren(root) {
  try {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const all = [];
    root.traverse(o => { if (o.isMesh) all.push(o); });
    const buckets = new Map();
    for (const o of all) {
      const m = o.material;
      if (!m || m.transparent) continue;
      if (!buckets.has(m.uuid)) buckets.set(m.uuid, { mat: m, geos: [] });
      buckets.get(m.uuid).geos.push(o);
    }
    for (const { mat, geos } of buckets.values()) {
      if (geos.length < 2) continue;
      const pos = [], nor = [], uv = [];
      for (const o of geos) {
        const g2 = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        const mtx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        g2.applyMatrix4(mtx);
        const p2 = g2.attributes.position, n2 = g2.attributes.normal, u2 = g2.attributes.uv;
        if (!p2 || !u2) { g2.dispose(); return; }
        for (let i = 0; i < p2.count; i++) {
          pos.push(p2.getX(i), p2.getY(i), p2.getZ(i));
          if (n2) nor.push(n2.getX(i), n2.getY(i), n2.getZ(i)); else nor.push(0, 1, 0);
          uv.push(u2.getX(i), u2.getY(i));
        }
        g2.dispose();
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      bg.computeBoundingSphere();
      const mesh = new THREE.Mesh(bg, mat);
      root.add(mesh);
      for (const o of geos) if (o.parent) o.parent.remove(o);
    }
  } catch (e) { window.__mergeChildErr = String(e); }
}

function buildDesk(d, i) {
  const g = new THREE.Group();
  g.position.set(d.x, 0, d.z);
  g.rotation.y = d.ry;
  // ترابيزة
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.72), M.wood);
  top.position.y = 0.74; top.castShadow = true; top.receiveShadow = true; g.add(top);
  for (const [lx, lz] of [[-0.78, -0.28], [0.78, -0.28], [-0.78, 0.28], [0.78, 0.28]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.74, 0.07), M.metal);
    leg.position.set(lx, 0.37, lz); g.add(leg);
  }
  // شاشة جيمنج ببرواز رفيع
  const mon = new THREE.Group();
  mon.position.set(0, 0.78, -0.16);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.035), M.dark);
  body.position.y = 0.34; mon.add(body);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.40), M.screen.clone());
  scr.material.map = SCREENS[i % SCREENS.length];
  scr.material.needsUpdate = true;
  scr.position.set(0, 0.34, 0.019); mon.add(scr);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.05), M.metal);
  neck.position.set(0, 0.11, -0.01); mon.add(neck);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.16), M.metal);
  foot.position.set(0, 0.01, 0.01); mon.add(foot);
  g.add(mon);
  // كيبورد بمفاتيح + ماوس
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.028, 0.15), M.plastic);
  kb.position.set(0, 0.787, 0.1); g.add(kb);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.13), new THREE.MeshBasicMaterial({ map: KEYTEX }));
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.8025, 0.1); g.add(keys);
  const ms = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.1), M.plastic);
  ms.position.set(0.31, 0.79, 0.1); g.add(ms);
  const shad = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.0), SHADOWMAT);
  shad.rotation.x = -Math.PI / 2; shad.position.set(0, 0.004, 0.2); g.add(shad);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.52), GLOWMAT);
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.756, 0.16); g.add(glow);
  const msLed = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.006), new THREE.MeshBasicMaterial({ color: 0x66e0ff }));
  msLed.rotation.x = -Math.PI / 2; msLed.position.set(0.31, 0.8055, 0.06); g.add(msLed);
  // كيسة جيمنج
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.46), M.dark);
  tower.position.set(0.6, 0.25, 0); g.add(tower);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.46), new THREE.MeshStandardMaterial({ color: 0x12181d, roughness: 0.4, metalness: 0.3 }));
  front.rotation.y = Math.PI / 2; front.position.set(0.49, 0.25, 0); g.add(front);
  const fanGlow = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0x5ad7ff }));
  fanGlow.rotation.y = Math.PI / 2; fanGlow.position.set(0.489, 0.34, 0.0); g.add(fanGlow);
  const pwr = new THREE.Mesh(new THREE.CircleGeometry(0.012, 8), new THREE.MeshBasicMaterial({ color: 0x9dff9d }));
  pwr.rotation.y = Math.PI / 2; pwr.position.set(0.489, 0.12, 0.12); g.add(pwr);
  // كابل الكيسة
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 5), M.dark);
  cable.position.set(0.6, 0.1, 0.3); cable.rotation.x = Math.PI / 2; g.add(cable);
  // كابل الشاشة ورا الجهاز
  // إضاءة RGB تحت الكيبورد
  const rgb = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.03),
    new THREE.MeshBasicMaterial({ color: [0x8b5cf6, 0x22d3ee, 0xf472b6][i % 3], toneMapped: false }));
  rgb.rotation.x = -Math.PI / 2; rgb.position.set(0, 0.775, 0.185); g.add(rgb);
  // كوباية شاي
  const cupM = new THREE.MeshLambertMaterial({ color: 0xe8e4dc });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.075, 9), cupM);
  cup.position.set(-0.34, 0.8, 0.19); cup.castShadow = true; g.add(cup);
  const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.008, 9), new THREE.MeshLambertMaterial({ color: 0x7a3b12 }));
  tea.position.set(-0.34, 0.833, 0.19); g.add(tea);
  // علبة كانز
  if (i % 2 === 0) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.115, 10),
      new THREE.MeshLambertMaterial({ color: [0xb52a2a, 0x2a7a3b, 0x2a5ab5][i % 3] }));
    can.position.set(0.44, 0.83, 0.24); can.castShadow = true; g.add(can);
  }
  // كرسي مكتب
  const chair = new THREE.Group();
  chair.position.set(0, 0, 0.85);
  const chairM = new THREE.MeshLambertMaterial({ color: 0x2b3138 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.4), chairM);
  seat.position.y = 0.45; chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.05), chairM);
  back.position.set(0, 0.73, 0.2); back.rotation.x = -0.1; chair.add(back);
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.05), M.metal);
    rail.position.set(sx * 0.19, 0.58, 0.19); rail.rotation.x = -0.1; chair.add(rail);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 8), M.metal);
  pole.position.y = 0.22; chair.add(pole);
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.34), M.metal);
    arm.position.set(Math.sin(a) * 0.09, 0.045, Math.cos(a) * 0.09);
    arm.rotation.y = a; chair.add(arm);
  }
  g.add(chair);
  mergeChildren(g);
  scene.add(g);

  const world = { x: d.x + Math.sin(d.ry) * 0.85, z: d.z + Math.cos(d.ry) * 0.85 };
  g.visible = false;
  // علامة مكان الترابيزة الفاضي
  const markTex = tex(128, 80, (gg, w, h) => {
    gg.clearRect(0, 0, w, h);
    gg.strokeStyle = 'rgba(150,225,255,.95)'; gg.lineWidth = 4; gg.setLineDash([10, 8]);
    gg.strokeRect(4, 4, w - 8, h - 8);
  });
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.1),
    new THREE.MeshBasicMaterial({ map: markTex, transparent: true, depthWrite: false }));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(d.x, 0.015, d.z);
  mark.visible = false;
  scene.add(mark);
  DESKOBJ.push({ i, g, mon, scr, x: d.x, z: d.z, ry: d.ry, seat: world, on: false, broken: false, cust: null, tier: 0, built: false, mark });
  solid(d.x - 1.0, d.x + 1.0, d.z - 0.5, d.z + 0.5);
}

const DESKOBJ = [];
const INTERACTS = [];

/* ============ الجزء 2: الشارع والمشي والزباين ============ */

function buildStreet() {
  const st = plane(30, 26, M.street, 0, 0, 15, -Math.PI / 2, 0);
  st.material.color = new THREE.Color(0xffffff);
  st.material.emissive = new THREE.Color(0x171a1e);
  st.material.map.repeat.set(9, 8);

  // عمارة المقابل
  const b = box(30, 9, 1, M.plaster, 0, 4.5, 20);
  b.material = new THREE.MeshLambertMaterial({ map: T.plaster });
  // رصيف
  const walk = box(30, 0.16, 2.6, new THREE.MeshLambertMaterial({ color: 0x8d8f8c }), 0, 0.08, 18.4);
  // قاعدة العمارة
  box(30, 0.5, 1.5, new THREE.MeshLambertMaterial({ color: 0x6d6f6c }), 0, 0.25, 19.85);

  // محل بشيش (شيش حديد) على الأرضي
  const shutterTex = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#5a6066'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) { g.fillStyle = y % 16 ? '#4b5157' : '#666c72'; g.fillRect(0, y, w, 4); }
  }, [1, 1]);
  const shopNames = ['بقالة', 'كوافير', 'صيدلية', 'فرن', 'مكتبة', 'جزارة', 'قطع غيار'];
  const shopTint = ['#20140a', '#101a24', '#0e1c12', '#221008', '#141024', '#200c0c', '#101820'];
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.6;
    const sh = box(3.3, 2.5, 0.1, new THREE.MeshLambertMaterial({ map: shutterTex }), x, 1.3, 19.44);
    // لوحة المحل
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.5), new THREE.MeshBasicMaterial({
      map: signTex(shopNames[i + 3], shopTint[i + 3], '#ffd79a', 384, 90)
    }));
    sg.position.set(x, 2.82, 19.34); sg.rotation.y = Math.PI; scene.add(sg);
    if (i % 2 === 0) {
      /* ضوء الشارع بقى إميسيف بس (توفير) */
    }
  }

  // أدوار علوية: شبابيك بإطار + بلكونات + تكييفات
  for (let i = -3; i <= 3; i++) {
    for (let j = 0; j < 2; j++) {
      const x = i * 3.6, y = 4.3 + j * 2.45;
      // إطار
      box(1.5, 1.8, 0.1, new THREE.MeshLambertMaterial({ color: 0xc9c6bd }), x, y, 19.47);
      // الشباك (نور دافي في بعضهم)
      const lit = ((i + j * 3) % 3 === 0);
      const wmat = lit
        ? new THREE.MeshBasicMaterial({ color: 0xffd79a })
        : new THREE.MeshLambertMaterial({ color: 0x22303a });
      plane(1.22, 1.52, wmat, x, y, 19.41, 0, Math.PI);
      if (lit) {
      /* ضوء الشارع بقى إميسيف بس (توفير) */
      /* (اتشال) */
      }
      // قضبان الشباك
      for (let k = -1; k <= 1; k++) box(0.03, 1.52, 0.03, M.metal, x + k * 0.4, y, 19.39);
      // بلكونة الدور الأول
      if (j === 0 && i % 2 === 1) {
        box(2.5, 0.12, 0.9, new THREE.MeshLambertMaterial({ color: 0xb9b6ad }), x, y - 0.95, 19.05);
        for (let k = -5; k <= 5; k++) box(0.04, 0.95, 0.04, M.metal, x + k * 0.22, y - 0.45, 18.65);
        box(2.5, 0.05, 0.05, M.metal, x, y + 0.03, 18.65);
      }
      // تكييف
      if ((i + j) % 3 === 1) {
        const ac = box(0.62, 0.44, 0.32, new THREE.MeshLambertMaterial({ color: 0xd9dcd6 }), x + 1.0, y - 0.75, 19.28);
        box(0.5, 0.03, 0.02, M.metal, x + 1.0, y - 0.85, 19.11);
      }
    }
  }
  // كابلات ممدودة على الحيطة
  for (let c = 0; c < 3; c++) {
    const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 30, 4), M.dark);
    cab.rotation.z = Math.PI / 2; cab.position.set(0, 3.35 + c * 0.06, 19.36); scene.add(cab);
  }
  // حوائط جانبية
  box(1, 9, 26, M.plaster, -15, 4.5, 15);
  box(1, 9, 26, M.plaster, 15, 4.5, 15);
  solid(-15.5, -14.5, 2, 28); solid(14.5, 15.5, 2, 28); solid(-15, 15, 19.4, 20.6);

  // واجهة السيبر من بره
  plane(3.0, 1.1, new THREE.MeshBasicMaterial({
    map: signTex(G.name || 'سيبر الحارة', '#07161f', '#a9f4ff', 512, 180, 'كافيه إنترنت')
  }), 0, 3.6, 4.16, 0, 0);
  const neonO = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.2), new THREE.MeshBasicMaterial({
    map: tex(256, 96, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(90,235,255,.55)'); gr.addColorStop(1, 'rgba(60,220,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h); }),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  neonO.position.set(0, 3.6, 4.2); scene.add(neonO);
  // شريط إضاءة دافي تحت اللافتة
  box(2.6, 0.05, 0.06, new THREE.MeshBasicMaterial({ color: 0xffdca8 }), 0, 3.02, 4.2);

  // كشاف
  box(0.12, 3.2, 0.12, M.metal, -2.6, 1.6, 9);
  const lampHead = box(0.5, 0.12, 0.3, M.metal, -2.6, 3.2, 9);
      /* ضوء الشارع بقى إميسيف بس (توفير) */
      /* (اتشال) */
  // كشافين كمان على الشارع
  for (const [lx, lz] of [[3.4, 9], [-2.6, 16.5], [3.4, 16.5]]) {
    box(0.12, 3.2, 0.12, M.metal, lx, 1.6, lz);
    box(0.5, 0.12, 0.3, M.metal, lx, 3.2, lz);
      /* ضوء الشارع بقى إميسيف بس (توفير) */
      /* (اتشال) */
  }

  // محل قطع الكمبيوتر (ستاند)
  const shop = new THREE.Group();
  shop.position.set(-8.5, 0, 14);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 0.7), M.wood);
  counter.position.y = 0.5; shop.add(counter);
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 0.3), M.plaster);
  back.position.set(0, 1.3, -1.1); shop.add(back);
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.5), M.metal);
    sh.position.set(0, 1.2 + i * 0.55, -0.9); shop.add(sh);
    for (let k = 0; k < 5; k++) {
      const bx = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.34), new THREE.MeshLambertMaterial({ color: [0x2f4a6d, 0x4a4a55, 0x3f5540, 0x6b4a2f, 0x2a3238][(i + k) % 5] }));
      bx.position.set(-1.3 + k * 0.66, 1.4 + i * 0.55, -0.9); shop.add(bx);
    }
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.7), new THREE.MeshBasicMaterial({
    map: signTex('قطع كمبيوتر', '#0e1c12', '#8ff0b6', 512, 120)
  }));
  sign.position.set(0, 2.7, -0.93); sign.rotation.y = Math.PI; shop.add(sign);
  scene.add(shop);
  solid(-10.2, -6.8, 13.4, 14.6);
  INTERACTS.push({ obj: counter, x: -8.5, z: 13.1, r: 2.4, label: 'محل قطع الكمبيوتر', act: 'shop', icon: '🛒' });
  INTERACTS.push({ obj: null, x: -3.6, z: 2.0, r: 1.6, label: 'اشحن كارت الكهرباء (ج.م 50)', act: 'elec', icon: '⚡' });

  // بقالة
  const kio = new THREE.Group();
  kio.position.set(8.5, 0, 13.6);
  const kc = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 0.8), new THREE.MeshLambertMaterial({ color: 0x8a8f93 }));
  kc.position.y = 0.5; kio.add(kc);
  const kf = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.7), new THREE.MeshLambertMaterial({ color: 0x1d5a94 }));
  kf.position.set(-0.8, 0.8, -0.9); kio.add(kf);
  const ks = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({
    map: signTex('بقالة', '#20140a', '#ffcf7a', 512, 120)
  }));
  ks.position.set(0, 2.1, -0.95); ks.rotation.y = Math.PI; kio.add(ks);
  scene.add(kio);
  solid(7.2, 9.8, 13.2, 14.2);
  INTERACTS.push({ obj: kc, x: 8.5, z: 12.9, r: 2.2, label: 'بقالة — أكل وشرب', act: 'food', icon: '🍔' });

  // محل المستعمل (بائع تاني)
  const pawn = new THREE.Group();
  pawn.position.set(11.6, 0, 17.5); pawn.rotation.y = Math.PI;
  const pc = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.0, 0.7), new THREE.MeshLambertMaterial({ color: 0x6b5a3f }));
  pc.position.y = 0.5; pawn.add(pc);
  const pb = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 0.25), M.plaster);
  pb.position.set(0, 1.1, -0.85); pawn.add(pb);
  for (let i = 0; i < 4; i++) {
    const old = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.42), new THREE.MeshLambertMaterial({ color: [0x3a3f44, 0x4a4038, 0x2f3a42, 0x45403a][i] }));
    old.position.set(-1.05 + i * 0.7, 1.24, -0.72); pawn.add(old);
  }
  const psign = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.6), new THREE.MeshBasicMaterial({
    map: signTex('مستعمل', '#1a1006', '#ffcf7a', 512, 110, 'بيع وشرا')
  }));
  psign.position.set(0, 2.35, -0.68); pawn.add(psign);
      /* ضوء الشارع بقى إميسيف بس (توفير) */
      /* (اتشال) */
  scene.add(pawn);
  solid(10.0, 13.2, 17.0, 18.4);
  INTERACTS.push({ obj: pc, x: 11.6, z: 16.9, r: 2.8, label: 'محل المستعمل', act: 'pawn', icon: '♻️' });

  // كرسي/زبالة
  box(0.5, 0.9, 0.5, M.metal, 3.5, 0.45, 8);
  solid(3.2, 3.8, 7.7, 8.3);

  // عربية واقفة على جنب
  const car = new THREE.Group();
  car.position.set(6.2, 0, 9.5); car.rotation.y = Math.PI / 2;
  const bodyM = new THREE.MeshLambertMaterial({ color: 0x9aa3ab });
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 4.0), bodyM);
  lower.position.y = 0.55; car.add(lower);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.1), new THREE.MeshLambertMaterial({ color: 0x7d868e }));
  cabin.position.set(0, 1.08, -0.15); car.add(cabin);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 1.95), new THREE.MeshLambertMaterial({ color: 0x1a2630 }));
  glass.position.set(0, 1.12, -0.15); car.add(glass);
  for (const [wx, wz] of [[-0.86, 1.3], [0.86, 1.3], [-0.86, -1.3], [0.86, -1.3]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12), M.dark);
    wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.33, wz); car.add(wh);
  }
  for (const sx of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), new THREE.MeshBasicMaterial({ color: 0xfff3d0 }));
    hl.position.set(sx * 0.6, 0.68, 2.0); car.add(hl);
  }
  scene.add(car);
  solid(4.4, 8.0, 7.6, 11.4);

  // توك توك واقف
  const tk = new THREE.Group();
  tk.position.set(-6.6, 0, 8.6); tk.rotation.y = -Math.PI / 2;
  const tkb = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 2.0), new THREE.MeshLambertMaterial({ color: 0x2b6f8f }));
  tkb.position.y = 0.75; tk.add(tkb);
  const tkroof = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 2.05), M.dark);
  tkroof.position.y = 1.42; tk.add(tkroof);
  for (const [wx, wz] of [[-0.6, 0.8], [0.6, 0.8], [-0.6, -0.7], [0.6, -0.7]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 10), M.dark);
    wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.24, wz); tk.add(wh);
  }
  scene.add(tk);
  solid(-7.3, -5.9, 7.5, 9.7);
}

/* ---------- زباين الشارع ---------- */
const WALKERS = [];
function makeWalker() {
  const g = makePerson();
  const z = 6.4 + Math.random() * 6;
  const dir = Math.random() > 0.5 ? 1 : -1;
  g.position.set(dir > 0 ? -13 : 13, 0, z);
  g.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  const w = { g, dir, z, sp: 1.1 + Math.random() * 0.5 };
  WALKERS.push(w);
  return w;
}
function updateWalkers(dt) {
  for (const w of WALKERS) {
    w.g.position.x += w.dir * w.sp * dt;
    const t = performance.now() / 1000 * 6.4;
    const sg = Math.sin(t) * 0.5;
    const u = w.g.userData;
    if (!u || !u.legL) { if (u && u.glb) playClip(w.g, 'Walk'); continue; }
    u.legL.rotation.x = sg; u.legR.rotation.x = -sg;
    u.kneeL.rotation.x = Math.max(0, -sg) * 1.0; u.kneeR.rotation.x = Math.max(0, sg) * 1.0;
    u.armL.rotation.x = -sg * 0.6; u.armR.rotation.x = sg * 0.6;
    u.elbowL.rotation.x = -0.25; u.elbowR.rotation.x = -0.25;
    if (w.dir > 0 && w.g.position.x > 13) { w.g.position.x = -13; w.z = 6.4 + Math.random() * 6; w.g.position.z = w.z; }
    if (w.dir < 0 && w.g.position.x < -13) { w.g.position.x = 13; w.z = 6.4 + Math.random() * 6; w.g.position.z = w.z; }
  }
}

/* ---------- اللاعب ---------- */
const player = { x: 0, z: 2.6, yaw: Math.PI, pitch: 0, vx: 0, vz: 0, h: 1.66 };
const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

function blocked(x, z, r) {
  for (const c of COLLIDERS) {
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
  }
  return false;
}

let stepT = 0;
function movePlayer(dt, mx, mz) {
  const sp = (G.hunger > 20 && G.energy > 0 ? 2.7 : 1.5) * (osOpen ? 0 : 1);
  const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
  // mx = يمين/شمال، mz = قدام/ورا (قدام = -z في نظر الكاميرا)
  let dx = (mx * c - mz * s) * sp * dt;
  let dz = (-mx * s - mz * c) * sp * dt;
  const mvx = dx, mvz = dz;
  if (!blocked(player.x + dx, player.z, 0.32)) player.x += dx;
  if (!blocked(player.x, player.z + dz, 0.32)) player.z += dz;
  // خطوات
  if (Math.abs(dx) + Math.abs(dz) > 0.0008) {
    stepT -= dt;
    if (stepT <= 0) { stepT = 0.46; SFX.play('step'); }
  }
  player.x = Math.max(-14.4, Math.min(14.4, player.x));
  player.z = Math.max(G.ext ? -11.4 : -6.6, Math.min(19.2, player.z));
  return { mvx, mvz };
}



/* ---------- المالك بكاميرا ثالثة الشخص (زي فري فاير) ---------- */
let OWNER = null, OWNER_FACE = Math.PI, LOOK_T = -9;
const CAM3 = { dist: 2.70, minDist: 0.85, height: 1.45, lookH: 1.02, x: 0, y: 0, z: 0, ready: false };

function ensureOwner() {
  if (OWNER || !PERSON_READY || !PERSON_PROTOS.length) return;
  OWNER = makePerson();
  OWNER.position.set(player.x, 0, player.z);
  OWNER.rotation.y = OWNER_FACE;
  scene.add(OWNER);
}

function updateCamera3(dt) {
  // First Person: الكاميرا على ارتفاع عين اللاعب جوه المحل
  camera.position.set(player.x, 1.66, player.z);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  const nudge = NUDGE_T > 0 ? Math.sin(Math.min(1, (NUDGE_DUR - NUDGE_T) / NUDGE_DUR) * Math.PI) * NUDGE_AMT : 0;
  camera.rotation.x = -Math.max(-0.85, Math.min(0.85, player.pitch + nudge));
  camera.rotation.z = 0;
  if (OWNER) OWNER.visible = false;
}

function updateOwner(dt, mvx, mvz) {
  if (true) return;   // First Person: مفيش شخصية باينة
  ensureOwner();
  if (!OWNER) return;
  const moving = Math.abs(mvx) + Math.abs(mvz) > 0.0001;
  OWNER.position.set(player.x, 0, player.z);
  if (moving) {
    const want = Math.atan2(mvx, mvz);
    let d = want - OWNER_FACE;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    OWNER_FACE += d * Math.min(1, dt * 12);
    const u = OWNER.userData;
    if (u && u.glb) playClip(OWNER, 'Walk');
  } else {
    const u = OWNER.userData;
    if (u && u.glb) playClip(OWNER, 'Idle');
  }
  OWNER.rotation.y = OWNER_FACE;
  // الكاميرا ترجع ورا اللاعب لما يمشي في اتجاه تاني (لو مش بيلف بصبه)
  if (moving && performance.now() / 1000 - LOOK_T > 0.7) {
    const wantYaw = Math.atan2(-mvx, -mvz);
    let d = wantYaw - player.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    player.yaw += d * Math.min(1, dt * 2.2);
  }
}

/* ---------- موديلات الأشخاص (CC0 — kayquer low-poly characters) ---------- */
let PERSON_READY = false;
const PERSON_PROTOS = [];
const MIXERS = [];
const PEOPLE_FILES = [
  'crowd_spectator_man_blue_tshirt.glb',
  'crowd_spectator_man_white_tshirt_beard.glb',
  'crowd_spectator_man_red_tshirt_shorts.glb',
  'crowd_spectator_man_gray_jacket.glb',
  'crowd_spectator_man_green_jacket_jeans.glb',
  'crowd_spectator_man_white_polo.glb',
  'crowd_spectator_man_red_shirt_cap.glb',
  'crowd_spectator_old_man_blue_polo.glb'
];
(function loadPeople() {
  if (!window.GLTFLoader) return;
  const loader = new GLTFLoader();
  let done = 0;
  const finish = () => { if (++done === PEOPLE_FILES.length) PERSON_READY = true; };
  PEOPLE_FILES.forEach((f) => {
    loader.load('../v31/' + f, (gltf) => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      const bones = {};
      root.traverse(o => { if (o.isBone) bones[o.name] = o; });
      const v = new THREE.Vector3();
      const headY = bones.Cabeca ? bones.Cabeca.getWorldPosition(v).y : 1.62;
      const footY = bones.Pe_E ? bones.Pe_E.getWorldPosition(v).y : 0.05;
      const scaleF = 1.72 / Math.max(0.6, headY + 0.13 - footY);
      const anims = {};
      gltf.animations.forEach(a => { anims[a.name] = a; });
      PERSON_PROTOS.push({ scene: root, anims, scaleF, footY });
      finish();
    }, undefined, finish);
  });
})();

// أسماء الكليبات في الباك برتغالية
const CLIP_ALIAS = { Walk: 'andar', Idle: 'parado', SitDown: 'sentar', Run: 'correr', Wave: 'acenar' };

function poseSeated(g) {
  const u = g.userData;
  if (!u || !u.glb || !u.mixer || !u.anims) return;
  const clip = u.anims.sentar;
  u.mixer.stopAllAction();
  if (clip) {
    const a = u.mixer.clipAction(clip);
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play();
    u.mixer.update(clip.duration + 0.02);
  }
  u.body.position.y = -u.footY * u.scaleF;
  u.clip = 'seated';
}

function playClip(g, name, once) {
  const u = g.userData;
  if (!u || !u.mixer || !u.anims) return;
  const key = CLIP_ALIAS[name] || name;
  const clip = u.anims[key];
  if (!clip || u.clip === key) return;
  u.clip = key;
  const a = u.mixer.clipAction(clip);
  u.mixer.stopAllAction();
  a.reset();
  if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
  a.play();
}

function makePersonGLB() {
  const proto = PERSON_PROTOS[(Math.random() * PERSON_PROTOS.length) | 0];
  const g = new THREE.Group();
  const body = SkeletonUtils.clone(proto.scene);
  body.scale.setScalar(proto.scaleF);
  body.position.y = -proto.footY * proto.scaleF;
  g.add(body);
  const bones = {};
  body.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const mixer = new THREE.AnimationMixer(body);
  MIXERS.push(mixer);
  const mood = new THREE.Sprite(new THREE.SpriteMaterial({ map: moodTex('happy'), depthTest: false }));
  mood.scale.set(0.11, 0.11, 1); mood.position.y = 1.84; mood.visible = false;
  g.add(mood);
  g.userData = { glb: true, mixer, mood, clip: '', body, bones, anims: proto.anims, scaleF: proto.scaleF, footY: proto.footY };
  scene.add(g);
  return g;
}

/* ---------- الزبون ---------- */
const SHIRTS = [0x2f4a6d, 0x5a3b3b, 0x3f5540, 0x4a4a55, 0x6b4a2f, 0x7a2f2f, 0x35506b, 0x6b6b6b];
const SKINS = [0xc08a63, 0xa9724f, 0xd9a27a, 0xb8835c];
const HAIRS = [0x1b1512, 0x241a12, 0x0f0c0a, 0x33241a];

function moodTex(kind) {
  if (moodTex.cache = moodTex.cache || {}) {}
  if (moodTex.cache[kind]) return moodTex.cache[kind];
  const t = tex(96, 96, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.arc(48, 48, 42, 0, 7);
    g.fillStyle = kind === 'angry' ? '#e2553f' : kind === 'wait' ? '#e8b34a' : '#ffd93d';
    g.fill();
    g.fillStyle = '#1a1a1a';
    g.beginPath(); g.arc(34, 38, 5, 0, 7); g.fill();
    g.beginPath(); g.arc(62, 38, 5, 0, 7); g.fill();
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.beginPath();
    if (kind === 'angry') g.arc(48, 70, 14, Math.PI, 0, true);
    else g.arc(48, 56, 14, 0, Math.PI);
    g.stroke();
  });
  moodTex.cache[kind] = t;
  return t;
}

let CID = 0;
const CAPS = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);

function makePerson() {
  if (PERSON_READY) return makePersonGLB();
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: SHIRTS[(Math.random() * SHIRTS.length) | 0] });
  const skin = new THREE.MeshLambertMaterial({ color: SKINS[(Math.random() * SKINS.length) | 0] });
  const hairM = new THREE.MeshLambertMaterial({ color: HAIRS[(Math.random() * HAIRS.length) | 0] });
  const pantM = new THREE.MeshLambertMaterial({ color: [0x232b34, 0x2f3a46, 0x3a3226, 0x1e2530][(Math.random() * 4) | 0] });

  // جسم
  const pelvis = new THREE.Mesh(CAPS(0.135, 0.1), pantM);
  pelvis.position.y = 0.92; pelvis.scale.set(1.1, 1, 0.92); g.add(pelvis);

  const torso = new THREE.Mesh(CAPS(0.16, 0.3), shirt);
  torso.position.y = 1.22; torso.scale.set(1.14, 1, 0.86); g.add(torso);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), shirt);
  shoulders.position.y = 1.41; shoulders.scale.set(1.16, 0.62, 0.8); g.add(shoulders);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.1, 8), skin);
  neck.position.y = 1.5; g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.108, 14, 12), skin);
  head.position.y = 1.605; head.scale.set(1, 1.14, 1.02); g.add(head);

  // شعر
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 10, 0, 6.3, 0, 1.35), hairM);
  hair.position.y = 1.62; hair.scale.set(1.02, 1.1, 1.03); g.add(hair);
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), hairM);
  hairBack.position.set(0, 1.575, -0.035); hairBack.scale.set(0.92, 0.82, 0.62); g.add(hairBack);

  // ودان وأنف
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), skin);
    ear.position.set(sx * 0.107, 1.6, 0); ear.scale.set(0.5, 1, 0.8); g.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), skin);
  nose.position.set(0, 1.592, 0.104); nose.scale.set(0.8, 1.1, 1.2); g.add(nose);

  // هودي أو كاب
  const rnd = Math.random();
  if (rnd < 0.5) {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10, 0, 6.3, 0, 1.7), shirt);
    hood.position.set(0, 1.52, -0.06); hood.scale.set(1.02, 0.95, 0.9); g.add(hood);
  } else if (rnd < 0.85) {
    const capM = new THREE.MeshLambertMaterial({ color: [0x23262b, 0x5c2323, 0x1e2f4d, 0x35383d][(Math.random() * 4) | 0] });
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.116, 14, 8, 0, 6.3, 0, 1.15), capM);
    cap.position.set(0, 1.622, 0); g.add(cap);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.018, 0.1), capM);
    brim.position.set(0, 1.626, 0.108); brim.rotation.x = -0.08; g.add(brim);
  }

  // هيدسيت
  const hsM = new THREE.MeshLambertMaterial({ color: 0x14171b });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.014, 6, 16, Math.PI), hsM);
  band.position.set(0, 1.635, 0); band.rotation.y = Math.PI / 2; g.add(band);
  for (const sx of [-1, 1]) {
    const cupH = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.032, 10), hsM);
    cupH.position.set(sx * 0.112, 1.598, 0); cupH.rotation.z = Math.PI / 2; g.add(cupH);
  }
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.11, 6), hsM);
  mic.position.set(-0.075, 1.545, 0.075); mic.rotation.x = 0.85; g.add(mic);

  // أذرع
  const armL = new THREE.Group(), armR = new THREE.Group(), elbowL = new THREE.Group(), elbowR = new THREE.Group();
  [[armL, elbowL, -0.205], [armR, elbowR, 0.205]].forEach(([arm, elb, sx]) => {
    arm.position.set(sx, 1.4, 0);
    const up = new THREE.Mesh(CAPS(0.052, 0.2), shirt); up.position.y = -0.16; arm.add(up);
    elb.position.y = -0.31; arm.add(elb);
    const fore = new THREE.Mesh(CAPS(0.045, 0.19), skin); fore.position.y = -0.14; elb.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skin);
    hand.position.y = -0.28; hand.scale.set(1, 1.2, 0.75); elb.add(hand);
    g.add(arm);
  });

  // رجلين
  const legL = new THREE.Group(), legR = new THREE.Group(), kneeL = new THREE.Group(), kneeR = new THREE.Group();
  [[legL, kneeL, -0.085], [legR, kneeR, 0.085]].forEach(([leg, knee, sx]) => {
    leg.position.set(sx, 0.88, 0);
    const th = new THREE.Mesh(CAPS(0.073, 0.28), pantM); th.position.y = -0.21; leg.add(th);
    knee.position.y = -0.44; leg.add(knee);
    const sh = new THREE.Mesh(CAPS(0.06, 0.28), pantM); sh.position.y = -0.18; knee.add(sh);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.2), new THREE.MeshLambertMaterial({ color: 0x1a1a1c }));
    foot.position.set(0, -0.395, 0.05); knee.add(foot);
    g.add(leg);
  });

  const mood = new THREE.Sprite(new THREE.SpriteMaterial({ map: moodTex('happy'), depthTest: false }));
  mood.scale.set(0.10, 0.10, 1); mood.position.y = 1.80; mood.visible = false;
  g.add(mood);
  g.userData = { legL, legR, armL, armR, kneeL, kneeR, elbowL, elbowR, mood, head, torso };
  scene.add(g);
  return g;
}

const CUSTS = [];

function newCustomer() {
  const desk = DESKOBJ.find(d => d.built && d.tier > 0 && d.on && !d.broken && !d.cust);
  if (!desk) return null;
  const g = makePerson();
  g.position.set(-2 + Math.random() * 4, 0, 17);
  const c = {
    id: ++CID, g, desk, state: 'in', path: [[0, 6.5], [0, 2.2], [desk.seat.x * 0.82, desk.seat.z * 0.82], [desk.seat.x, desk.seat.z]],
    t: 0, mood: 'happy', pay: 0, phase: 0
  };
  desk.cust = c;
  CUSTS.push(c);
  return c;
}

// ممنوع أي زبون يقف جوه اللاعب أو يعدي عليه
function pushAwayFromPlayer(c) {
  if (c.state === 'sit' || c.dead) return;
  const dx = c.g.position.x - player.x, dz = c.g.position.z - player.z;
  const d = Math.hypot(dx, dz);
  const R = 1.0;
  if (d < R) {
    if (d < 0.0001) { c.g.position.x = player.x + R; return; }
    c.g.position.x = player.x + dx / d * R;
    c.g.position.z = player.z + dz / d * R;
  }
}

function updateCustomer(c, dt) {
  pushAwayFromPlayer(c);
  const g = c.g;
  if (c.state === 'sit') {
    updateOrder(c, dt);
    if (CLOSING) { c.order = null; if (c.orderSprite) c.orderSprite.visible = false; c.t = Math.min(c.t, 3); }
    const dx = g.position.x - camera.position.x, dz = g.position.z - camera.position.z;
    const dist = Math.hypot(dx, dz);
    const fwdX = -Math.sin(player.yaw), fwdZ = -Math.cos(player.yaw);
    const facing = (dx * fwdX + dz * fwdZ) / (dist || 1);
    if (dist > 13 || facing < -0.25) { c.t -= dt; if (c.t <= 0) goPay(c); return; }
  }
  const walk = (sp) => {
    const wp = c.path[0];
    if (!wp) return true;
    const dx = wp[0] - g.position.x, dz = wp[1] - g.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.18) { c.path.shift(); return false; }
    g.position.x += dx / d * sp * dt;
    g.position.z += dz / d * sp * dt;
    g.rotation.y = Math.atan2(dx, dz);
    if (g.userData.glb) { playClip(g, 'Walk'); return false; }
    const t = performance.now() / 1000 * 7;
    const sg = Math.sin(t) * 0.52;
    const u = g.userData;
    u.legL.rotation.x = sg; u.legR.rotation.x = -sg;
    u.kneeL.rotation.x = Math.max(0, -sg) * 1.1; u.kneeR.rotation.x = Math.max(0, sg) * 1.1;
    u.armL.rotation.x = -sg * 0.62; u.armR.rotation.x = sg * 0.62;
    u.elbowL.rotation.x = -0.25 - Math.max(0, sg) * 0.4; u.elbowR.rotation.x = -0.25 - Math.max(0, -sg) * 0.4;
    return false;
  };
  if (c.state === 'in' || c.state === 'toCounter' || c.state === 'out') {
    if (walk(1.45)) {
      if (c.state === 'in') sitDown(c);
      else if (c.state === 'toCounter') { c.state = 'paying'; c.t = 1.1; }
      else { scene.remove(g); c.dead = true; }
    }
  } else if (c.state === 'sit') {
    const u = g.userData;
    if (u.glb) { if (!c.order) c.t -= dt; if (c.t <= 0) goPay(c); return; }
    const tt = performance.now() / 1000;
    u.legL.rotation.x = -1.48; u.legR.rotation.x = -1.48;
    u.kneeL.rotation.x = 1.44; u.kneeR.rotation.x = 1.44;
    u.legL.rotation.z = 0.08; u.legR.rotation.z = -0.08;
    // كيبورد وماوس
    u.armL.rotation.x = -0.95 + Math.sin(tt * 9.5 + c.id) * 0.05;
    u.armR.rotation.x = -0.9 + Math.sin(tt * 7.3 + c.id * 2) * 0.04;
    u.elbowL.rotation.x = -0.45 + Math.sin(tt * 14 + c.id) * 0.11;
    u.elbowR.rotation.x = -0.5 + Math.sin(tt * 4.2 + c.id) * 0.05;
    u.armL.rotation.z = 0.1 + Math.sin(tt * 3.1 + c.id) * 0.02;
    u.armR.rotation.z = -0.1;
    // راس بيتحرك شوية
    u.head.rotation.y = Math.sin(tt * 0.7 + c.id) * 0.09;
    u.head.rotation.x = Math.sin(tt * 0.5 + c.id * 1.7) * 0.05;
    u.torso.rotation.x = 0.06 + Math.sin(tt * 0.9 + c.id) * 0.015;
    if (!c.order) c.t -= dt;
    if (c.t <= 0) goPay(c);
  } else if (c.state === 'paying') {
    c.t -= dt;
    if (c.t <= 0) {
      payCustomer(c);
      c.state = 'out';
      c.path = [[3.3, 3.3], [0, 3.0], [0, 6.5], [c.g.position.x > 0 ? 7 : -7, 17.5]];
    }
  }
}

function sitDown(c) {
  const d = c.desk;
  c.state = 'sit';
  c.t = 24 + Math.random() * 16;
  c.orderT = 7 + Math.random() * 12;
  c.order = null;
  c.angry = false;
  const glb = c.g.userData.glb;
  c.g.position.set(d.seat.x, glb ? 0 : -0.4, d.seat.z);
  c.g.rotation.y = d.ry + Math.PI; // الموديل واجهته +z فبنلفّه ناحية الترابيزة
  if (glb) {
    poseSeated(c.g);
    const u = c.g.userData;
    if (u.bones && u.bones.Hips) {
      // الحوض يقع على الكرسي بالظبط
      const hp = u.bones.Quadril.getWorldPosition(new THREE.Vector3());
      c.g.position.x += (d.seat.x - hp.x);
      c.g.position.z += (d.seat.z - hp.z);
    }
  }
  setMood(c, 'happy');
}

function goPay(c) {
  c.g.position.y = 0;
  if (c.g.userData.glb) { const u = c.g.userData; if (u.body) u.body.position.y = -u.footY * u.scaleF; u.clip = ''; playClip(c.g, 'Walk'); }
  c.state = 'toCounter';
  c.path = [[c.desk.seat.x * 0.72, c.desk.seat.z * 0.72], [3.0, 3.5]];
}

function setMood(c, kind) {
  const s = c.g.userData.mood;
  s.material.map = moodTex(kind);
  s.material.needsUpdate = true;
  s.visible = kind !== 'happy';
  c.mood = kind;
}

function payCustomer(c) {
  const amt = Math.round(G.price * (1 + c.desk.tier * 0.55) * (1 + gamesMult()) * (0.65 + 0.35 * dirtLevel()));
  G.cash += amt; G.income += amt; G.served++;
  G.dayStats.income += amt;
  SFX.play('cash');
  c.desk.cust = null;
  setMood(c, 'happy');
  floatMoney(c.g.position.x, c.g.position.z, amt);
  updateHUD();
  saveGame();
}

function floatMoney(x, z, amt) {
  toast('+' + 'ج.م ' + amt);
}

/* ---------- طلبات الزباين (شاي / حاجة ساقعة / شيبسي) ---------- */
const ORDERS = {
  tea:   { nm: 'شاي',        price: 8,  cost: 3, from: 'tea' },
  cola:  { nm: 'حاجة ساقعة', price: 12, cost: 5, from: 'fridge' },
  chips: { nm: 'شيبسي',      price: 10, cost: 4, from: 'tea' }
};
const ORDER_TEX = {};
function orderTex(kind) {
  if (ORDER_TEX[kind]) return ORDER_TEX[kind];
  const t = tex(256, 112, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = 26;
    g.fillStyle = 'rgba(248,248,244,0.95)';
    g.beginPath();
    g.moveTo(r, 6); g.lineTo(w - r, 6); g.quadraticCurveTo(w - 6, 6, w - 6, 6 + r);
    g.lineTo(w - 6, h - r - 6); g.quadraticCurveTo(w - 6, h - 6, w - r, h - 6);
    g.lineTo(r, h - 6); g.quadraticCurveTo(6, h - 6, 6, h - r - 6);
    g.lineTo(6, 6 + r); g.quadraticCurveTo(6, 6, r, 6); g.closePath(); g.fill();
    g.fillStyle = '#12181d';
    g.font = 'bold 54px Tahoma, Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ORDERS[kind].nm, w / 2, h / 2 - 2);
  });
  ORDER_TEX[kind] = t;
  return t;
}

function showOrderBubble(c, kind) {
  if (!c.orderSprite) {
    c.orderSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: orderTex(kind), depthTest: false, transparent: true }));
    c.orderSprite.scale.set(0.52, 0.23, 1);
    c.g.add(c.orderSprite);
  }
  c.orderSprite.material.map = orderTex(kind);
  c.orderSprite.material.needsUpdate = true;
  c.orderSprite.position.set(0, 2.18, 0);
  c.orderSprite.visible = true;
  clearTimeout(c._orderHideT);
  c._orderHideT = setTimeout(function () { if (c.orderSprite) c.orderSprite.visible = false; }, 2000);
}

function startOrder(c) {
  const kinds = ['tea', 'cola', 'chips'];
  const k = kinds[(Math.random() * kinds.length) | 0];
  c.order = { kind: k, t: 0, limit: 45, taken: false };
  showOrderBubble(c, k);
  setMood(c, 'wait');
}

function updateOrder(c, dt) {
  if (!c.order) {
    c.orderT -= dt;
    if (c.orderT <= 0) startOrder(c);
    return;
  }
  c.order.t += dt;
  if (c.order.t > c.order.limit) {
    c.order = null;
    if (c.orderSprite) c.orderSprite.visible = false;
    setMood(c, 'angry');
    c.angry = true;
    c.t = Math.min(c.t, 8);
  }
}

function deliverTo(c) {
  const o = c.order;
  if (!o) return;
  const def = ORDERS[o.kind];
  const fast = o.t < 22;
  const tip = fast ? 4 + Math.round(Math.random() * 6) : 0;
  const total = def.price + tip;
  G.cash += total; G.income += total;
  G.dayStats.income += total;
  G.dayStats.orders += def.cost || 0;
  SFX.play('cash');
  floatMoney(c.g.position.x, c.g.position.z, total);
  c.order = null;
  if (c.orderSprite) c.orderSprite.visible = false;
  setMood(c, fast ? 'happy' : 'wait');
  clearCarry();
  toast(fast ? 'سلّمت ' + def.nm + ' — بخشيش ج.م ' + tip : 'سلّمت ' + def.nm + ' (اتأخرت شوية)');
  updateHUD();
  saveGame();
}

/* شنطة/كوباية في إيد اللاعب */
let CARRY = null, CARRY_OBJ = null;
function buildCarry(kind) {
  const g = new THREE.Group();
  if (kind === 'tea') {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.085, 10),
      new THREE.MeshLambertMaterial({ color: 0x7a3b1d }));
    glass.position.y = 0.045; g.add(glass);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.008, 12),
      new THREE.MeshLambertMaterial({ color: 0xe8e2d4 }));
    g.add(saucer);
  } else if (kind === 'cola') {
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 10),
      new THREE.MeshLambertMaterial({ color: 0x8a1f1f }));
    bot.position.y = 0.08; g.add(bot);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 8),
      new THREE.MeshLambertMaterial({ color: 0xd8d8d0 }));
    cap.position.y = 0.17; g.add(cap);
  } else {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.05),
      new THREE.MeshLambertMaterial({ color: 0xc9a227 }));
    bag.position.y = 0.08; g.add(bag);
  }
  return g;
}

function pickUp(kind) {
  if (CARRY) { toast('معاك طلب في إيدك، سلّمه الأول'); return; }
  const waiting = CUSTS.filter(c => c.order && c.order.kind === kind);
  if (!waiting.length) { toast('محدش طالب ' + ORDERS[kind].nm); return; }
  CARRY = kind;
  CARRY_OBJ = buildCarry(kind);
  CARRY_OBJ.position.set(0.24, -0.30, -0.52);
  CARRY_OBJ.rotation.set(0.1, 0.2, 0);
  camera.add(CARRY_OBJ);
  toast('خدت ' + ORDERS[kind].nm);
  SFX.play('click');
}

function clearCarry() {
  if (CARRY_OBJ) { camera.remove(CARRY_OBJ); CARRY_OBJ = null; }
  CARRY = null;
}


/* ============ الصوت (توليد مباشر، مفيش ملفات) ============ */
const SFX = (() => {
  let ac = null, master = null, amb = null, muted = false, ready = false;
  
function init() {
    if (ready) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      master = ac.createGain(); master.gain.value = 0.85; master.connect(ac.destination);
      ready = true;
      ambient();
    } catch (e) { ready = false; }
  }
  function ambient() {
    try {
      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      amb = ac.createGain(); amb.gain.value = 0.09;
      src.connect(lp); lp.connect(amb); amb.connect(master); src.start();
      // همّة تكييف خفيفة
      const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = 54;
      const og = ac.createGain(); og.gain.value = 0.022;
      o.connect(og); og.connect(master); o.start();
    } catch (e) {}
  }
  function env(g, t0, a, d, v) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  function tone(f, dur, type, vol, slideTo) {
    if (!ready || muted) return;
    const t0 = ac.currentTime;
    const o = ac.createOscillator(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const g = ac.createGain(); env(g, t0, 0.006, dur, vol || 0.12);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noiseBurst(dur, vol, freq, q) {
    if (!ready || muted) return;
    const t0 = ac.currentTime;
    const len = Math.max(1, (ac.sampleRate * dur) | 0);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq || 1800; bp.Q.value = q || 1.2;
    const g = ac.createGain(); env(g, t0, 0.004, dur, vol || 0.12);
    src.connect(bp); bp.connect(g); g.connect(master); src.start(t0);
  }
  function play(name) {
    if (!ready || muted) return;
    try {
      if (name === 'cash') { tone(880, 0.09, 'square', 0.09); setTimeout(() => tone(1320, 0.12, 'square', 0.08), 70); }
      else if (name === 'buy') { tone(520, 0.08, 'triangle', 0.1); setTimeout(() => tone(780, 0.1, 'triangle', 0.09), 60); }
      else if (name === 'tap') noiseBurst(0.05, 0.06, 2600, 1.6);
      else if (name === 'step') noiseBurst(0.07, 0.05, 320, 0.9);
      else if (name === 'door') { tone(660, 0.5, 'sine', 0.06); setTimeout(() => tone(990, 0.5, 'sine', 0.05), 120); }
      else if (name === 'hammer') { noiseBurst(0.06, 0.16, 900, 1.1); setTimeout(() => noiseBurst(0.05, 0.12, 1100, 1.1), 130); }
      else if (name === 'power') { tone(180, 0.25, 'sawtooth', 0.05, 420); }
      else if (name === 'break') { tone(220, 0.35, 'sawtooth', 0.09, 70); }
      else if (name === 'eat') { noiseBurst(0.12, 0.08, 500, 0.8); }
    } catch (e) {}
  }
  function setMuted(v) {
    muted = v;
    if (master) master.gain.value = v ? 0 : 0.85;
    try { localStorage.setItem('cyber_mute', v ? '1' : '0'); } catch (e) {}
  }
  function resume() { try { if (ac && ac.state === 'suspended') ac.resume(); } catch (e) {} }
  try { muted = localStorage.getItem('cyber_mute') === '1'; } catch (e) {}
  return { init, play, setMuted, isMuted: () => muted, resume };
})();

/* ============ الجزء 3: الحالة والواجهة والحلقة ============ */

const G = { cash: 2500, price: 20, hunger: 100, energy: 100, income: 0, served: 0, day: 1, ac: 0, chair: 0, workers: 0, dayT: 0, name: 'سيبر الحارة', dayStats: { income: 0, orders: 0 }, elec: 30, inv: {} };
const DAYLEN = 480;      // ٨ دقايق = يوم شغل
const WAGE = 150;        // أجر العامل في اليوم
const HIRE = 400;        // مقدم التوظيف
let osOpen = false;
let joyX = 0, joyZ = 0;
let curInteract = null;
const BOXES = [];
let CRATE = null, CRATE_OBJ = null, CRATES_IN = 0;

/* ---------- شراء وتجهيز ---------- */
const CATALOG = [
  { id: 'pc1', nm: 'جهاز عادي', stars: 2, price: 900, ds: 'يشغّل النت والألعاب القديمة', tier: 1 },
  { id: 'pc2', nm: 'جهاز جيمنج', stars: 3.5, price: 2600, ds: 'كارت شاشة أحسن — الزبون يدفع أكتر', tier: 2 },
  { id: 'pc3', nm: 'جهاز احترافي', stars: 4.5, price: 6200, ds: 'للألعاب الثقيلة والبث', tier: 3 },
  { id: 'chair', nm: 'كرسي مريح', stars: 3, price: 250, ds: 'الزبون يقعد أطول', up: 'chair' },
  { id: 'ac', nm: 'تكييف', stars: 4, price: 1400, ds: 'الجو يبقى حلو والزباين تزيد', up: 'ac' },
  { id: 'table', nm: 'ترابيزة', stars: 3, price: 600, ds: 'بتيجي كرتونة — ركّبها في مكان فاضي', table: true },
  { id: 'worker', nm: 'مساعد المحل', stars: 4, price: HIRE, ds: 'يصلّح الأجهزة اللي بتعلّق ويجيب الشاي والمشروبات للزباين — أجره ج.م ' + WAGE + ' في آخر كل يوم', worker: true }
];

function buyItem(id) {
  const it = CATALOG.find(c => c.id === id);
  if (!it || G.cash < it.price) return;
  if (it.worker) { hireWorker(); return; }
  if (it.table) {
    if (DESKOBJ.every(d => d.built)) { toast('مفيش مكان فاضي لترابيزة'); return; }
    if (BOXES.length >= 3) { toast('فيه كراتين مستنية تتركّب'); return; }
    G.cash -= it.price;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.42, 0.7), new THREE.MeshLambertMaterial({ color: 0x8a6238 }));
    b.position.set(-1.4 - (BOXES.length * 0.8), 0.21, 3.0);
    scene.add(b);
    const o = { mesh: b, table: true };
    BOXES.push(o);
    INTERACTS.push({ x: b.position.x, z: b.position.z, r: 1.6, label: 'شيل كرتونة الترابيزة', icon: '📦', act: 'pickbox', box: o });
    toast('الترابيزة وصلت كرتونة — شيلها وافتحها في أي مكان');
    updateHUD(); SFX.play('buy'); refreshPanel(); saveGame();
    return;
  }
  if (it.tier) {
    if (!DESKOBJ.some(d => d.built && d.tier === 0)) { toast('محتاج ترابيزة فاضية للجهاز الأول — مش هتدفع حاجة'); return; }
    if (BOXES.length >= 3) { toast('فيه كراتين مستنية تتركّب'); return; }
    G.cash -= it.price;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.45), new THREE.MeshLambertMaterial({ color: 0x8a6238 }));
    b.position.set(1.6 + (BOXES.length * 0.6), 0.25, 3.0);
    scene.add(b);
    const o = { mesh: b, tier: it.tier };
    BOXES.push(o);
    INTERACTS.push({ x: b.position.x, z: b.position.z, r: 1.5, label: 'شيل كرتونة الجهاز', icon: '📦', act: 'pickbox', box: o });
    toast('الجهاز وصل كرتونة — شيلها وافتحها في أي مكان');
  } else {
    G.cash -= it.price;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.52), new THREE.MeshLambertMaterial({ color: 0x9c7746 }));
    b.position.set(0.4 + (BOXES.length * 0.7), 0.25, 3.1);
    scene.add(b);
    const o = { mesh: b, up: it.up, nm: it.nm };
    BOXES.push(o);
    INTERACTS.push({ x: b.position.x, z: b.position.z, r: 1.5, label: 'شيل كرتونة ' + it.nm, icon: '📦', act: 'pickbox', box: o });
    toast('وصلت كرتونة ' + it.nm + ' — شيلها وافتحها في أي مكان');
  }
  updateHUD();
  SFX.play(it.tier ? 'buy' : 'hammer');
  refreshPanel();
  saveGame();
}

function nearestOf(list) {
  let best = null, bd = 1e9;
  for (const d of list) {
    const dd = Math.hypot(d.x - player.x, d.z - player.z);
    if (dd < bd) { bd = dd; best = d; }
  }
  return best;
}

function installBox(o) {
  if (o.table) {
    const slot = nearestOf(DESKOBJ.filter(d => !d.built));
    if (!slot) { toast('مفيش مكان فاضي للترابيزة — الكرتونة لسه في إيدك'); return false; }
    scene.remove(o.mesh);
    const k = BOXES.indexOf(o); if (k >= 0) BOXES.splice(k, 1);
    const ii = INTERACTS.findIndex(i => i.box === o); if (ii >= 0) INTERACTS.splice(ii, 1);
    slot.built = true; slot.g.visible = true; if (slot.mark) slot.mark.visible = false;
    SFX.play('hammer');
    flashAt(slot.x, slot.z, true); lookAtPlace();
    toast('الترابيزة اتبنت — بصّ على النور');
    updateHUD(); saveGame();
    return true;
  }
  const desk = nearestOf(DESKOBJ.filter(d => d.tier === 0 && d.built));
  if (!desk) { toast('مفيش ترابيزة فاضية — الكرتونة لسه في إيدك'); return false; }
  scene.remove(o.mesh);
  const k = BOXES.indexOf(o);
  if (k >= 0) BOXES.splice(k, 1);
  { const ii2 = INTERACTS.findIndex(i => i.box === o); if (ii2 >= 0) INTERACTS.splice(ii2, 1); }
  desk.tier = o.tier; desk.on = false;
  desk.scr.material.map = tex(64, 40, g => { g.fillStyle = '#0a0f14'; g.fillRect(0, 0, 64, 40); });
  desk.scr.material.needsUpdate = true;
  SFX.play('hammer');
  flashAt(desk.x, desk.z, true); lookAtPlace();
  toast('الجهاز اتركّب على الترابيزة — بصّ على النور');
  return true;
}


function deskScreenOn(d) {
  if (!d || !d.scr) return;
  d.scr.material.map = SCREENS[(d.i || 0) % SCREENS.length];
  d.scr.material.needsUpdate = true;
}

function powerOn(d) {
  d.on = true;
  deskScreenOn(d);
  SFX.play('power');
  toast('الجهاز شغال');
}

function fixDesk(d) {
  if (!d.broken) return;
  d.broken = false;
  deskScreenOn(d);
  SFX.play('hammer');
  toast('اتصلّح');
}

/* ---------- التفاعل ---------- */
function updatePrompt() {
  const p0 = document.getElementById('prompt');
  const a0 = document.getElementById('act');
  if (CRATE && !osOpen) {
    curInteract = { act: 'open_carry', icon: '📦', label: 'افتح الكرتونة' };
    p0.innerHTML = '📦 <b>افتح الكرتونة</b>';
    p0.classList.add('on');
    a0.textContent = 'افتح';
    a0.classList.remove('off');
    return;
  }
  if (CARRY && !osOpen) {
    let bc = null, bcd = 1e9;
    for (const c of CUSTS) {
      if (c.state !== 'sit' || !c.order || c.order.kind !== CARRY) continue;
      const dc = Math.hypot(c.g.position.x - player.x, c.g.position.z - player.z);
      if (dc < 1.9 && dc < bcd) { bcd = dc; bc = c; }
    }
    if (bc) {
      curInteract = { act: 'deliver', cust: bc, icon: '🍵', label: 'سلّم ' + ORDERS[CARRY].nm };
      p0.innerHTML = curInteract.icon + ' <b>' + curInteract.label + '</b>';
      p0.classList.add('on');
      a0.textContent = 'سلّم';
      a0.classList.remove('off');
      return;
    }
  }
  let best = null, bd = 1e9;
  for (const it of INTERACTS) {
    if (it.desk) {
      const d = it.desk;
      if (d.tier === 0) continue;
      if (d.on && !d.broken) continue;
    }
    const dx = it.x - player.x, dz = it.z - player.z;
    const d = Math.hypot(dx, dz);
    if (d < (it.r || 2) && d < bd) { bd = d; best = it; }
  }
  curInteract = best;
  const p = document.getElementById('prompt');
  const act = document.getElementById('act');
  if (best && !osOpen) {
    p.innerHTML = best.icon + ' <b>' + best.label + '</b>';
    p.classList.add('on');
    act.textContent = 'استخدم';
    act.classList.remove('off');
  } else {
    p.classList.remove('on');
    act.classList.add('off');
    act.textContent = 'استخدم';
  }
}

function doAction() {
  if (osOpen) return;
  // حط الحاجة من المخزون لو واقف على المكان المنقّط
  const invNow = G.inv || {};
  if (!CRATE) {
    if ((invNow.table || 0) > 0) {
      const slot = nearestOf(DESKOBJ.filter(d => !d.built));
      if (slot && Math.hypot(slot.x - player.x, slot.z - player.z) < 2.6) { placeInv('table'); return; }
    }
    if ((invNow.pc3 || 0) + (invNow.pc2 || 0) + (invNow.pc1 || 0) > 0) {
      const desk = nearestOf(DESKOBJ.filter(d => d.built && d.tier === 0));
      if (desk && Math.hypot(desk.x - player.x, desk.z - player.z) < 2.8) {
        placeInv((invNow.pc3 || 0) > 0 ? 'pc3' : ((invNow.pc2 || 0) > 0 ? 'pc2' : 'pc1'));
        return;
      }
    }
  }
  if (!curInteract) return;
  const it = curInteract;
  if (it.act === 'deliver') { deliverTo(it.cust); return; }
  if (it.act === 'bed') { sleepNow(); return; }
  if (it.act === 'crate') { takeCrate(it.crate); return; }
  if (it.act === 'pickbox') { takeBox(it.box); return; }
  if (it.act === 'open_carry') { openCarry(); return; }
  if (it.act === 'crate_drop') { dropCrate(); return; }
  if (it.act === 'rubbish') { takeRubbish(it.rub); return; }
  if (it.act === 'tea') {
    const wantTea = CUSTS.some(c => c.order && c.order.kind === 'tea');
    const wantChips = CUSTS.some(c => c.order && c.order.kind === 'chips');
    pickUp(wantTea ? 'tea' : (wantChips ? 'chips' : 'tea'));
    return;
  }
  if (it.act === 'fridge') { pickUp('cola'); return; }
  if (it.act === 'elec') { topUpElec(); return; }
  if (it.act === 'os') { openMainPC(); return; }
  else if (it.act === 'shop') openShopPanel();
  else if (it.act === 'food') buyFood();
  else if (it.act === 'pawn') pawnPanel();
  else if (it.act === 'router') { toast('النت رجع تمام'); }
  else if (it.act === 'box') installBox(it.box);
  else if (it.act === 'desk') {
    const d = it.desk;
    if (d.broken) fixDesk(d);
    else if (!d.on) powerOn(d);
  }
}

// تفاعلات المكاتب
function addDeskInteracts() {
  DESKOBJ.forEach(d => {
    INTERACTS.push({
      x: d.seat.x, z: d.seat.z, r: 1.7, icon: '🖥️', act: 'desk', desk: d,
      get label() { return d.broken ? 'الجهاز باظ — صلّحه' : !d.on ? 'شغّل الجهاز' : 'الجهاز شغال'; }
    });
  });
}



/* ---------- نضافة المحل ---------- */
const DIRT = [];
let cleanMode = false;
const dirtTex = tex(128, 128, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 26;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(58,52,44,.55)');
    gr.addColorStop(1, 'rgba(58,52,44,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
  }
}, [1, 1]);

function buildDirt() {
  const spots = [[-3.4, 1.2], [3.2, 0.6], [-1.8, -2.2], [1.9, -3.6], [-3.6, -5.2], [3.8, -4.4], [0.2, 2.8], [-2.2, 3.6]];
  for (const [x, z] of spots) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshLambertMaterial({ map: dirtTex, transparent: true, opacity: 0.95, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.013, z);
    scene.add(m);
    DIRT.push({ mesh: m, x, z, clean: 0 });
  }
}
function dirtLevel() {
  if (!DIRT.length) return 1;
  let s = 0;
  for (const d of DIRT) s += d.clean;
  return s / DIRT.length;
}
function resetDirt() {
  for (const d of DIRT) { d.clean = 0; d.mesh.visible = true; d.mesh.material.opacity = 0.95; }
}
function paintDirt(d) {
  d.mesh.material.opacity = 0.95 * (1 - d.clean);
  if (d.clean >= 1) d.mesh.visible = false;
}

const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
function cleanAt(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect();
  let nx, ny;
  nx = (cx - r.left) / r.width; ny = (cy - r.top) / r.height;
  _ndc.x = nx * 2 - 1;
  _ndc.y = -ny * 2 + 1;
  _ray.setFromCamera(_ndc, camera);
  const o = _ray.ray.origin, dir = _ray.ray.direction;
  if (Math.abs(dir.y) < 0.0001) return;
  const t = -o.y / dir.y;
  if (t < 0 || t > 6) return;
  const px = o.x + dir.x * t, pz = o.z + dir.z * t;
  if (Math.hypot(px - player.x, pz - player.z) > 2.8) return;
  let hit = false;
  for (const d of DIRT) {
    if (d.clean >= 1) continue;
    if (Math.hypot(px - d.x, pz - d.z) < 0.9) {
      d.clean = Math.min(1, d.clean + 0.14);
      paintDirt(d);
      hit = true;
      if (Math.random() < 0.25) SFX.play('step');
    }
  }
  if (hit && dirtLevel() >= 1) { toast('المحل بقى نضيف — الزباين هتبقى مبسوطة'); SFX.play('cash'); }
}
function toggleClean() {
  cleanMode = !cleanMode;
  const b = document.getElementById('broom');
  if (b) b.classList.toggle('on', cleanMode);
  toast(cleanMode ? 'وضع التنضيف — اسحب بإيدك على الأرض' : 'خلصت تنضيف');
}

/* ---------- بيت صغير جنب المحل + النوم ---------- */
const HOME = { x0: 5.6, x1: 9.6, z0: -0.8, z1: 4.0, h: 2.85 };

function buildHome() {
  const wall = new THREE.MeshLambertMaterial({ map: T.plaster, color: 0xd9cfbe });
  const flMat = new THREE.MeshLambertMaterial({ map: T.woodfloor, color: 0xd8b48c });
  // أرضية الحيطة كلها تحت البيت والمحل — مفيش فراغ أسود حوالين البيت
  plane(44, 44, new THREE.MeshLambertMaterial({ map: T.street, color: 0x9a9790 }), 0, -0.014, 4, -Math.PI / 2, 0);
  plane(4.0, 4.8, flMat, 7.6, 0.007, 1.6, -Math.PI / 2, 0);
  plane(4.0, 4.8, new THREE.MeshLambertMaterial({ color: 0xd2cabb, side: THREE.DoubleSide }), 7.6, HOME.h, 1.6, Math.PI / 2, 0);
  box(4.3, 0.16, 5.1, new THREE.MeshLambertMaterial({ map: T.plaster, color: 0xb8b0a2 }), 7.6, HOME.h + 0.08, 1.6);
  // حوائط البيت — الباب على الشارع زي باب المحل
  box(0.2, HOME.h, 4.8, wall, 5.6, HOME.h / 2, 1.6);
  box(0.2, HOME.h, 4.8, wall, 9.6, HOME.h / 2, 1.6);
  box(4.0, HOME.h, 0.2, wall, 7.6, HOME.h / 2, -0.8);
  box(1.3, HOME.h, 0.2, wall, 6.25, HOME.h / 2, 4.0);
  box(1.7, HOME.h, 0.2, wall, 8.75, HOME.h / 2, 4.0);
  box(1.0, 0.75, 0.2, wall, 7.4, 2.475, 4.0);
  solid(5.5, 5.7, -0.9, 4.1); solid(9.5, 9.7, -0.9, 4.1);
  solid(5.5, 9.7, -0.9, -0.7); solid(5.5, 6.9, 3.9, 4.1); solid(7.9, 9.7, 3.9, 4.1);
  // إطار الباب + لمبة على الباب من بره
  box(0.06, 2.15, 0.08, M.metal, 6.92, 1.07, 4.06);
  box(0.06, 2.15, 0.08, M.metal, 7.88, 1.07, 4.06);
  plane(0.5, 0.14, new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), 7.4, 2.3, 4.12, 0, 0);

  // السرير — راسه على الحيطة الشمال
  box(1.05, 0.06, 2.05, M.wood, 6.35, 0.30, 0.35);
  for (const [lx, lz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box(0.07, 0.30, 0.07, M.wood, 6.35 + lx * 0.47, 0.15, 0.35 + lz * 0.95);
  box(0.96, 0.20, 1.94, new THREE.MeshLambertMaterial({ color: 0xe6e0d2 }), 6.35, 0.43, 0.35);
  box(0.90, 0.10, 1.10, new THREE.MeshLambertMaterial({ color: 0x6d7f92 }), 6.35, 0.55, 0.78);
  box(0.72, 0.13, 0.34, new THREE.MeshLambertMaterial({ color: 0xf2eee4 }), 6.35, 0.58, -0.32);
  box(1.08, 0.62, 0.07, M.wood, 6.35, 0.62, -0.70);
  solid(5.85, 6.85, -0.70, 1.38);
  // كومودينو + لمبة
  box(0.44, 0.52, 0.44, M.wood, 7.32, 0.26, -0.42);
  box(0.06, 0.16, 0.06, M.metal, 7.32, 0.60, -0.42);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.16, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe2b0, side: THREE.DoubleSide }));
  shade.position.set(7.32, 0.74, -0.42); scene.add(shade);
  solid(7.05, 7.60, -0.68, -0.16);
  // دولاب
  box(0.55, 1.95, 1.25, M.wood, 9.18, 0.98, 2.55);
  box(0.03, 1.55, 0.02, M.metal, 8.9, 1.0, 2.55);
  solid(8.85, 9.5, 1.9, 3.2);
  // سجادة
  plane(1.7, 1.2, new THREE.MeshLambertMaterial({ color: 0x7a4a44 }), 7.9, 0.012, 1.9, -Math.PI / 2, 0);
  // لمبة السقف (إميسيف، من غير ضوء زيادة)
  plane(0.42, 0.42, new THREE.MeshBasicMaterial({ color: 0xfff0d2 }), 7.6, HOME.h - 0.04, 1.6, Math.PI / 2, 0);

  INTERACTS.push({ x: 7.35, z: 0.75, r: 1.7, label: 'نام على السرير (يخلص اليوم)', icon: '🛏️', act: 'bed' });
}

function sleepNow() {
  if (DAYEND) return;
  G.energy = 100;
  toast('نمت — صبح يوم جديد');
  SFX.play('door');
  endDay();
}

/* ---------- زبالة على الأرض ---------- */
const RUBBISH = [];
const RUB_SPOTS = [[-1.2, 2.4], [1.1, 0.4], [-0.9, -1.6], [1.2, -3.2], [-1.3, -4.8], [0.3, 3.2], [-3.2, 0.1], [3.2, 1.0], [-1.0, -6.2], [1.4, 2.0]];
let rubT = 26;

function makeRubbish(x, z, kind) {
  const g = new THREE.Group();
  if (kind === 0) {                       // كانز
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 8),
      new THREE.MeshLambertMaterial({ color: 0xb8342a }));
    m.rotation.z = Math.PI / 2; m.position.y = 0.033; g.add(m);
  } else if (kind === 1) {                // كوباية بلاستيك
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.026, 0.10, 9),
      new THREE.MeshLambertMaterial({ color: 0xe8e3d6 }));
    m.position.y = 0.05; m.rotation.z = 0.5; g.add(m);
  } else if (kind === 2) {                // ورق مكرمش
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.055, 0),
      new THREE.MeshLambertMaterial({ color: 0xd8d2c4 }));
    m.position.y = 0.05; g.add(m);
  } else {                                // كيس
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.12),
      new THREE.MeshLambertMaterial({ color: 0x2f3a33 }));
    m.position.y = 0.025; m.rotation.y = Math.random() * 3; g.add(m);
  }
  g.position.set(x, 0.012, z);
  scene.add(g);
  const r = { g, x, z };
  r.it = { x, z, r: 1.25, label: 'شيل الزبالة', icon: '🗑️', act: 'rubbish', rub: r };
  INTERACTS.push(r.it);
  RUBBISH.push(r);
}

function spawnRubbish(n) {
  for (let i = 0; i < n; i++) {
    if (RUBBISH.length >= 6) return;
    const free = RUB_SPOTS.filter(s => !RUBBISH.some(r => Math.hypot(r.x - s[0], r.z - s[1]) < 1.1));
    if (!free.length) return;
    const s = free[(Math.random() * free.length) | 0];
    makeRubbish(s[0] + (Math.random() - 0.5) * 0.5, s[1] + (Math.random() - 0.5) * 0.5, (Math.random() * 4) | 0);
  }
}

function takeRubbish(r) {
  scene.remove(r.g);
  let i = RUBBISH.indexOf(r); if (i >= 0) RUBBISH.splice(i, 1);
  i = INTERACTS.indexOf(r.it); if (i >= 0) INTERACTS.splice(i, 1);
  SFX.play('click');
  toast('شلت زبالة من الأرض');
}

/* ---------- كراتين البضاعة بره — بتتشال جوه وتتكوّم ---------- */
const CRATES = [];
const CRATE_HOME = { x: -4.32, z: 0.5 };

const FLASHES = [], POPS = [];
let NUDGE_T = 0, NUDGE_AMT = 0.38, NUDGE_DUR = 1.4;
function lookAtPlace() { NUDGE_T = NUDGE_DUR; }
function flashAt(x, z, big) {
  const r = big ? 0.62 : 0.40;
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd257, transparent: true, opacity: 0.95, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.04, z); scene.add(ring);
  let beam = null;
  if (big) {
    beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.28, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.set(x, 0.9, z); scene.add(beam);
  }
  FLASHES.push({ ring, beam, t: 0, k: big ? 1.7 : 1.25 });
}
function popIn(o) { if (!o) return; o.scale.set(0.25, 0.25, 0.25); POPS.push({ o, t: 0 }); }
function updateFlashes(dt) {
  if (NUDGE_T > 0) NUDGE_T = Math.max(0, NUDGE_T - dt);
  for (let i = FLASHES.length - 1; i >= 0; i--) {
    const f = FLASHES[i]; f.t += dt;
    const p = Math.min(1, f.t / 1.5);
    const sc = f.k * (0.55 + p * 1.15);
    f.ring.scale.set(sc, sc, sc);
    f.ring.material.opacity = 0.95 * (1 - p);
    if (f.beam) { f.beam.material.opacity = 0.28 * (1 - p); f.beam.scale.y = 1 - p * 0.3; }
    if (p >= 1) { scene.remove(f.ring); if (f.beam) scene.remove(f.beam); FLASHES.splice(i, 1); }
  }
  for (let i = POPS.length - 1; i >= 0; i--) {
    const q = POPS[i]; q.t += dt;
    const k = Math.min(1, q.t / 0.45);
    const sc = 0.25 + 0.75 * (1 - Math.pow(1 - k, 3));
    q.o.scale.set(sc, sc, sc);
    if (k >= 1) { q.o.scale.set(1, 1, 1); POPS.splice(i, 1); }
  }
}

function crateMesh(s) {
  const g = new THREE.Group();
  const card = new THREE.MeshLambertMaterial({ color: 0x9c7746 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.82, s * 0.78), card);
  b.position.y = s * 0.41; g.add(b);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(s * 0.14, s * 0.84, s * 0.80),
    new THREE.MeshLambertMaterial({ color: 0xd9c79c }));
  tape.position.y = s * 0.41; g.add(tape);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(s * 0.98, s * 0.05, s * 0.76),
    new THREE.MeshLambertMaterial({ color: 0x8a6838 }));
  lid.position.y = s * 0.83; g.add(lid);
  return g;
}

function buildCrates() {
  for (const c of CRATES) {
    scene.remove(c.g);
    const i = INTERACTS.indexOf(c.it); if (i >= 0) INTERACTS.splice(i, 1);
  }
  CRATES.length = 0;
  CRATES_IN = 0;          // مفيش كرتونة «متشالة» محفوظة — كل الكراتين بترجع
  const alreadyIn = 0;
  const spots = [[-2.6, 3.15], [-1.55, 3.15], [2.35, 3.15]];
  spots.forEach(([x, z], si) => {
    if (si < alreadyIn) return;
    const g = crateMesh(0.62);
    g.position.set(x, 0, z);
    g.rotation.y = (Math.random() - 0.5) * 0.6;
    scene.add(g);
    const c = { g, x, z };
    let starterTaken = 0;
    try { starterTaken = localStorage.getItem('cyber_cafe_starter') ? 1 : 0; } catch (e) {}
    if (!starterTaken) {
      const starter = [
        { kind: 'up', up: 'chair', key: 'chair', icon: '🪑', nm: 'كرسي جيمنج' },
        { kind: 'table', key: 'table', icon: '🪵', nm: 'ترابيزة' },
        { kind: 'pc', tier: 1, key: 'pc1', icon: '🖥️', nm: 'جهاز' }
      ];
      c.payload = starter[si];
    }
    c.it = { x, z, r: 1.5, label: 'شيل الكرتونة', icon: '📦', act: 'crate', crate: c };
    INTERACTS.push(c.it);
    CRATES.push(c);
  });
  try { localStorage.setItem('cyber_cafe_starter', '1'); } catch (e) {}
  for (let k = 0; k < 0; k++) {
    const g2 = crateMesh(0.58);
    g2.position.set(CRATE_HOME.x, k * 0.5, CRATE_HOME.z);
    g2.rotation.y = 0.08 * k;
    scene.add(g2);
  }
}

function takeCrate(c) {
  if (CRATE) { toast('معاك كرتونة، افتحها الأول'); return; }
  CRATE = c.payload ? { kind: 'order', c: c, payload: c.payload } : { kind: 'street', c };
  c.g.visible = false;
  scene.remove(c.g);
  const i = INTERACTS.indexOf(c.it); if (i >= 0) INTERACTS.splice(i, 1);
  attachCarry();
  SFX.play('click');
  toast('شلت الكرتونة — دوس «افتح» في أي مكان');
}

function dropCrate() {
  if (!CRATE) return;
  const c = CRATE;
  CRATE = null;
  detachCarry();
  scene.remove(c.g);
  const i = CRATES.indexOf(c); if (i >= 0) CRATES.splice(i, 1);
  const g = crateMesh(0.58);
  g.position.set(CRATE_HOME.x, CRATES_IN * 0.5, CRATE_HOME.z);
  g.rotation.y = 0.08 * CRATES_IN;
  scene.add(g);
  CRATES_IN++;
  SFX.play('hammer');
  toast(CRATES_IN >= 3 ? 'الطلبية كلها بقت جوه المحل' : 'الكرتونة اتشالت (' + CRATES_IN + '/3)');
  saveGame();
}


/* ---------- شيل الكرتونة وافتحها في أي مكان ---------- */
/* الكرتونة في إيد اللاعب (Third Person) */
function attachCarry() {
  CRATE_OBJ = crateMesh(0.34);
  CRATE_OBJ.position.set(0.30, -0.46, -0.72);
  CRATE_OBJ.rotation.set(0.05, 0.35, 0);
  camera.add(CRATE_OBJ);
}
function detachCarry() {
  if (CRATE_OBJ && CRATE_OBJ.parent) CRATE_OBJ.parent.remove(CRATE_OBJ);
  CRATE_OBJ = null;
}

function takeBox(o) {
  if (CRATE) { toast('معاك كرتونة، افتحها الأول'); return; }
  const kind = o.table ? 'table' : (o.tier ? 'pc' : 'up');
  CRATE = { kind, box: o, tier: o.tier || 0, up: o.up, nm: o.nm };
  if (o.mesh) o.mesh.visible = false;
  const i = INTERACTS.findIndex(x => x.box === o); if (i >= 0) INTERACTS.splice(i, 1);
  attachCarry();
  SFX.play('click');
  toast('شلت الكرتونة — دوس «افتح» في أي مكان');
}

/* ---------- فتح الكرتونة: كارت يقول لقيت إيه ---------- */
const UNBOX = { pending: null };
function crateInfo(c) {
  if (c.kind === 'stock' || c.kind === 'fridge') return { key: c.key, icon: c.icon, nm: c.nm };
  if (c.kind === 'table') return { key: 'table', icon: '\u{1FAB5}', nm: 'ترابيزة' };
  if (c.kind === 'pc') return { key: 'pc' + (c.tier || 1), icon: '\u{1F5A5}', nm: c.tier >= 3 ? 'جهاز احترافي' : c.tier === 2 ? 'جهاز جيمنج' : 'جهاز عادي' };
  if (c.up === 'ac') return { key: 'ac', icon: '\u2744', nm: 'تكييف' };
  return { key: 'chair', icon: '\u{1FA91}', nm: 'كرسي جيمنج' };
}
function invInfo(k) {
  if (k === 'table') return { icon: '\u{1FAB5}', nm: 'ترابيزة' };
  if (k === 'chair') return { icon: '\u{1FA91}', nm: 'كرسي جيمنج' };
  if (k === 'ac') return { icon: '\u2744', nm: 'تكييف' };
  if (k === 'food') return { icon: '\u{1F354}', nm: 'شيبسي' };
  if (k === 'drink') return { icon: '\u{1F964}', nm: 'حاجة ساقعة' };
  if (k === 'fridge') return { icon: '\u{1F9CA}', nm: 'تلاجة' };
  if (k === 'pc1') return { icon: '\u{1F5A5}', nm: 'جهاز عادي' };
  if (k === 'pc2') return { icon: '\u{1F5A5}', nm: 'جهاز جيمنج' };
  if (k === 'pc3') return { icon: '\u{1F5A5}', nm: 'جهاز احترافي' };
  return { icon: '\u{1F4E6}', nm: k };
}
function showUnbox(c) {
  const info = crateInfo(c);
  UNBOX.pending = { c, info };
  // نحفظها في حاجته على طول عشان ما تضيعش لو قفل اللعبة والكارت مفتوح
  G.inv = G.inv || {};
  G.inv[info.key] = (G.inv[info.key] || 0) + 1;
  document.getElementById('ubIcon').textContent = info.icon;
  document.getElementById('ubName').textContent = info.nm;
  document.getElementById('unbox').classList.add('on');
  updateHUD(); updateInvBar(); pulseInvBar(); saveGame();
}
function takeUnbox() {
  const p = UNBOX.pending;
  if (!p) return;
  UNBOX.pending = null;
  document.getElementById('unbox').classList.remove('on');
  SFX.play('click');
  toast('خدت ' + p.info.nm + ' — اضغط «حطها» اللي تحت');
  updateHUD(); refreshPanel(); updateInvBar(); pulseInvBar(); saveGame();
}
function placeInv(k) {
  const inv = G.inv || {};
  if (!(inv[k] > 0)) return;
  if (k === 'chair' || k === 'ac') {
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    const px = player.x + fx * 1.9, pz = player.z + fz * 1.9;
    if (k === 'chair') {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.4), new THREE.MeshLambertMaterial({ color: 0x2b3138 }));
      seat.position.y = 0.45; g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.05), new THREE.MeshLambertMaterial({ color: 0x2b3138 }));
      back.position.set(0, 0.73, 0.2); g.add(back);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 8), M.metal);
      pole.position.y = 0.22; g.add(pole);
      g.position.set(px, 0, pz); g.rotation.y = player.yaw + Math.PI;
      scene.add(g); popIn(g);
      G.chair = (G.chair || 0) + 1;
    } else {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 0.22), new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.6 }));
      ac.position.set(px, 2.5, pz); ac.rotation.y = player.yaw + Math.PI;
      scene.add(ac); popIn(ac);
      G.ac = (G.ac || 0) + 1;
    }
    flashAt(px, pz, false); lookAtPlace();
  } else if (k === 'food' || k === 'drink') {
    G[k] = (G[k] || 0) + 1;
    toast(k === 'food' ? 'الشيبسي اتحط في المخزون' : 'الحاجة الساقعة اتحطت في المخزون');
  } else if (k === 'fridge') {
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    const px = player.x + fx * 1.9, pz = player.z + fz * 1.9;
    const fg = makeFridge();
    fg.position.set(px, 0, pz);
    fg.rotation.y = player.yaw + Math.PI;
    scene.add(fg); popIn(fg);
    flashAt(px, pz, false); lookAtPlace();
    G.fridge = (G.fridge || 0) + 1;
  } else if (k === 'table') {
    const slot = nearestOf(DESKOBJ.filter(d => !d.built));
    if (!slot) { toast('مفيش مكان فاضي للترابيزة'); return; }
    if (Math.hypot(slot.x - player.x, slot.z - player.z) > 3.4) { toast('قرب من المكان المنقّط الأول وبعدين دوس «حطها»'); return; }
    slot.built = true; slot.g.visible = true; if (slot.mark) slot.mark.visible = false;
    flashAt(slot.x, slot.z, true); lookAtPlace();
    inv[k] = inv[k] - 1;
    SFX.play('hammer');
    toast('الترابيزة اتحطت — حط عليها جهاز من المخزون');
    updateHUD(); refreshPanel(); refreshDeskMarks(); saveGame();
    return;
  } else if (k.indexOf('pc') === 0) {
    const desk = nearestOf(DESKOBJ.filter(d => d.built && d.tier === 0));
    if (!desk) { toast('محتاج ترابيزة فاضية للجهاز'); return; }
    if (Math.hypot(desk.x - player.x, desk.z - player.z) > 3.4) { toast('قرب من الترابيزة الفاضية الأول'); return; }
    desk.tier = +k.slice(2) || 1; desk.on = false;
    desk.scr.material.map = tex(64, 40, function (g) { g.fillStyle = '#0a0f14'; g.fillRect(0, 0, 64, 40); });
    desk.scr.material.needsUpdate = true;
    flashAt(desk.x, desk.z, true); lookAtPlace();
    inv[k] = inv[k] - 1;
    SFX.play('hammer');
    toast('الجهاز اتركب — دوس «استخدم» عشان تشغّله');
    updateHUD(); refreshPanel(); refreshDeskMarks(); saveGame();
    return;
  } else { return; }
  inv[k] = inv[k] - 1;
  SFX.play('hammer');
  toast(k === 'chair' ? 'الكرسي اتحط' : 'اتحطت في المحل');
  updateHUD(); refreshPanel(); refreshDeskMarks(); saveGame();
}
/* ---------- شريط «حاجتك» الثابت ---------- */
function invTotal() {
  const inv = G.inv || {};
  let n = 0;
  for (const k in inv) if (inv[k] > 0) n += inv[k];
  return n;
}
function updateInvBar() {
  const el = document.getElementById('invBar');
  if (!el) return;
  const n = invTotal();
  if (n > 0) {
    el.textContent = '📦 عندك ' + n + (n === 1 ? ' حاجة' : ' حاجات') + ' — دوس «حطها»';
    el.classList.add('on');
  } else {
    el.classList.remove('on');
  }
}
function pulseInvBar() {
  const el = document.getElementById('invBar');
  if (!el) return;
  el.classList.remove('pulse');
  void el.offsetWidth;
  el.classList.add('pulse');
  setTimeout(function () { el.classList.remove('pulse'); }, 2400);
}
function closeInvPanel() { const el = document.getElementById('invPanel'); if (el) el.classList.remove('on'); }
function openInvPanel() {
  const inv = G.inv || {};
  const keys = Object.keys(inv).filter(function (k) { return inv[k] > 0; });
  const rows = keys.length ? keys.map(function (k) {
    const info = invInfo(k);
    return '<div class="item"><div class="ic">' + info.icon + '</div>' +
      '<div class="meta"><div class="nm">' + info.nm + ' ×' + inv[k] + '</div>' +
      '<div class="ds">قف على المكان المنقّط الأول وبعدين دوس «حطها»</div></div>' +
      '<button class="buy" style="font-size:16px;padding:14px 22px" onclick="placeInv(\'' + k + '\');openInvPanel()">حطها</button></div>';
  }).join('') : '<div class="item"><div class="meta"><div class="nm">مفيش حاجة في المخزون</div><div class="ds">اطلب من الموبايل، الكرتونة تنزل عند الباب، شيلها وافتحها</div></div></div>';
  const body = document.getElementById('invBody');
  if (body) body.innerHTML = rows;
  const el = document.getElementById('invPanel');
  if (el) el.classList.add('on');
}

function invList() {
  const inv = G.inv || {};
  const keys = Object.keys(inv).filter(function (k) { return inv[k] > 0; });
  if (!keys.length) return '';
  const total = keys.reduce(function (a, k) { return a + inv[k]; }, 0);
  return '<div class="item" style="background:#0a1620"><div class="meta"><div class="nm">حاجتك (' + total + ')</div><div class="ds">دوس «حطها» عشان تنزل المحل</div></div></div>' +
    keys.map(function (k) {
      const info = invInfo(k);
      return '<div class="item"><div class="ic">' + info.icon + '</div><div class="meta"><div class="nm">' + info.nm + ' ×' + inv[k] + '</div></div><button class="buy" onclick="placeInv(\'' + k + '\')">حطها</button></div>';
    }).join('');
}


/* ---------- الموبايل: طلبات + توسيع ---------- */
const PHONE_ORDERS = [];
const PHONE_ITEMS = [
  { id: 'pc1',   nm: 'جهاز عادي',  price: 900,  em: '🖥️' },
  { id: 'chair', nm: 'كرسي',       price: 250,  em: '🪑' },
  { id: 'table', nm: 'ترابيزة',    price: 600,  em: '🪵' },
  { id: 'fridge',nm: 'تلاجة',      price: 1200, em: '🧊' },
  { id: 'food',  nm: 'أكل (شيبسي)', price: 20,   em: '🍔' },
  { id: 'drink', nm: 'شرب (حاجة ساقعة)', price: 15, em: '🥤' }
];
function hireFromPhone() {
  if (G.workers >= 3) { toast('مش أكتر من ٣ عمّال'); return; }
  if (G.cash < HIRE) { toast('مش معاك فلوس كفاية — محتاج ج.م ' + HIRE + ' مقدم'); return; }
  G.cash -= HIRE; G.workers++; spawnWorker();
  updateHUD(); renderPhone(); saveGame();
  toast('اتوظف واحد — مرتبه ج.م ' + WAGE + ' في آخر اليوم');
}
function fireFromPhone() {
  if (!G.workers) return;
  G.workers--;
  const w = WORKERS.pop();
  if (w && w.g) scene.remove(w.g);
  updateHUD(); renderPhone(); saveGame();
  toast('الموظف مشي');
}
function openPhone() { document.getElementById('phone').classList.add('on'); renderPhone(); }
function closePhone() { document.getElementById('phone').classList.remove('on'); }
function renderPhone() {
  const el = document.getElementById('phBody');
  if (!el) return;
  const rows = PHONE_ITEMS.map(function (it) {
    return '<div class="phrow"><div class="em">' + it.em + '</div><div class="nm">' + it.nm + '</div>' +
      '<div class="pr">ج.م ' + it.price + '</div>' +
      '<button ' + (G.cash >= it.price ? '' : 'disabled') + ' onclick="orderItem(\'' + it.id + '\')">اطلب</button></div>';
  }).join('');
  const ext = '<div class="phrow"><div class="em">🚪</div><div class="nm">أوضة جديدة</div><div class="pr">ج.م 4000</div>' +
    '<button ' + (G.ext ? 'disabled' : '') + ' onclick="buyExtension()">' + (G.ext ? 'مفتوحة' : 'توسيع') + '</button></div>';
  const wait = PHONE_ORDERS.length ? '<div class="phnote">طلبات في الطريق: ' + PHONE_ORDERS.length + ' — هتوصل في كراتين عند الباب</div>' : '';
  const inv = G.inv || {};
  const invKeys = Object.keys(inv).filter(function (k) { return inv[k] > 0; });
  const invRows = invKeys.length
    ? '<div class="phnote" style="margin-top:12px">— حاجتك —</div>' + invKeys.map(function (k) {
        const info = invInfo(k);
        return '<div class="phrow"><div class="em">' + info.icon + '</div><div class="nm">' + info.nm + ' ×' + inv[k] + '</div>' +
          '<button onclick="placeInv(\'' + k + '\')">حطها</button></div>';
      }).join('')
    : '';
  el.innerHTML = '<div class="phnote">الفلوس: ج.م ' + Math.round(G.cash) + '</div>' + wait +
    invRows +
    '<div class="phnote">اطلب حاجة وهييجي كرتونتها عند الباب بعد ثواني</div>' + rows +
    '<div class="phnote" style="margin-top:12px">— توسيع —</div>' + ext +
    '<div class="phnote" style="margin-top:12px">— موظفين —</div>' +
    (G.workers > 0
      ? '<div class="phrow"><div class="em">👷</div><div class="nm">عندك ' + G.workers + ' موظف — مرتبه ج.م ' + WAGE + '/يوم</div><button onclick="fireFromPhone()">امشيه</button></div>'
      : '<div class="phrow"><div class="em">👷</div><div class="nm">وظّف مساعد — مقدم ج.م ' + HIRE + ' + ج.م ' + WAGE + '/يوم</div><button ' + (G.cash >= HIRE ? '' : 'disabled') + ' onclick="hireFromPhone()">وظّف</button></div>');
}
function orderItem(id) {
  const it = PHONE_ITEMS.find(function (x) { return x.id === id; });
  if (!it) return;
  if (G.cash < it.price) { toast('مش معاك فلوس كفاية'); return; }
  G.cash -= it.price;
  PHONE_ORDERS.push({ id: it.id, t: 3 });
  SFX.play('buy');
  toast('الطلب اتسجل — هيوصل في كرتونة عند الباب');
  updateHUD(); renderPhone(); saveGame();
}
function deliverOrder(id) {
  const n = CRATES.length % 3;
  const x = -1.7 + n * 1.25, z = 2.55;
  const g = crateMesh(0.62);
  g.position.set(x, 0, z);
  g.rotation.y = (Math.random() - 0.5) * 0.5;
  scene.add(g);
  let payload;
  if (id === 'food') payload = { kind: 'stock', key: 'food', icon: '🍔', nm: 'شيبسي' };
  else if (id === 'drink') payload = { kind: 'stock', key: 'drink', icon: '🥤', nm: 'حاجة ساقعة' };
  else if (id === 'fridge') payload = { kind: 'fridge', key: 'fridge', icon: '🧊', nm: 'تلاجة' };
  else if (id === 'table') payload = { kind: 'table', key: 'table', icon: '🪵', nm: 'ترابيزة' };
  else if (id === 'chair') payload = { kind: 'up', up: 'chair', key: 'chair', icon: '🪑', nm: 'كرسي جيمنج' };
  else { const it = CATALOG.find(function (c) { return c.id === id; }); payload = { kind: 'pc', tier: (it && it.tier) || 1, key: 'pc' + ((it && it.tier) || 1), icon: '🖥️', nm: 'جهاز' }; }
  const c = { g, x, z, payload: payload };
  c.it = { x, z, r: 1.5, label: 'شيل الكرتونة', icon: '📦', act: 'crate', crate: c };
  INTERACTS.push(c.it);
  CRATES.push(c);
  toast('الطلب وصل — كرتونة عند الباب');
  saveGame();
}
function tickOrders(dt) {
  for (let i = PHONE_ORDERS.length - 1; i >= 0; i--) {
    PHONE_ORDERS[i].t -= dt;
    if (PHONE_ORDERS[i].t <= 0) { const id = PHONE_ORDERS[i].id; PHONE_ORDERS.splice(i, 1); deliverOrder(id); if (document.getElementById('phone').classList.contains('on')) renderPhone(); }
  }
}

/* ---------- توسيع المحل: أوضة ورا الحيطة ---------- */
let EXT_DONE = false;
function buyExtension() {
  if (G.ext) { toast('الأوضة الجديدة مفتوحة خلاص'); return; }
  const cost = 4000;
  if (G.cash < cost) { toast('مش معاك فلوس كفاية'); return; }
  G.cash -= cost; updateHUD();
  buildExtension();
  closePhone();
  toast('الأوضة الجديدة اتفتحت — ٤ ترابيزات فاضية جوه');
  saveGame();
}
function buildExtension() {
  G.ext = true;
  if (EXT_DONE) return;
  EXT_DONE = true;
  // نشيل الحيطة الخلفية القديمة ونعملها بحلقة باب
  const old = scene.children.filter(function (o) {
    return o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width > 10 && Math.abs(o.position.z + 7) < 0.3;
  });
  old.forEach(function (o) { scene.remove(o); });
  box(3.9, ROOM.h, 0.3, M.brick, -3.25, ROOM.h / 2, -7);
  box(3.9, ROOM.h, 0.3, M.brick, 3.25, ROOM.h / 2, -7);
  box(2.4, 1.0, 0.3, M.brick, 0, ROOM.h - 0.5, -7);
  for (let i = COLLIDERS.length - 1; i >= 0; i--) {
    const c = COLLIDERS[i];
    if (Math.abs(c.z0 + 7.4) < 0.3 && Math.abs(c.z1 + 6.8) < 0.3) COLLIDERS.splice(i, 1);
  }
  solid(-5.4, -1.2, -7.4, -6.8); solid(1.2, 5.4, -7.4, -6.8);
  // أرضية وسقف وحوائط الأوضة
  plane(10, 5.6, M.floor, 0, 0, -9.9, -Math.PI / 2, 0);
  const cm = new THREE.MeshStandardMaterial({ color: 0xa8b1b7, emissive: 0x39424a, roughness: 1.0, metalness: 0, side: THREE.DoubleSide });
  plane(10.6, 6.0, cm, 0, ROOM.h, -9.9, Math.PI / 2, 0);
  box(10.4, ROOM.h, 0.3, M.brick, 0, ROOM.h / 2, -12);
  box(0.3, ROOM.h, 5.3, M.brick, -5, ROOM.h / 2, -9.5);
  box(0.3, ROOM.h, 5.3, M.brick, 5, ROOM.h / 2, -9.5);
  solid(-5.4, 5.4, -12.4, -11.8); solid(-5.4, -4.8, -12.4, -6.8); solid(4.8, 5.4, -12.4, -6.8);
  for (const x of [-3, 0, 3]) {
    const lp = plane(1.36, 0.32, new THREE.MeshBasicMaterial({ color: 0xffe6bd }), x, ROOM.h - 0.06, -9.6, Math.PI / 2, 0);
    lp.material.toneMapped = false;
  }
  // ٤ ترابيزات جديدة
  const spots = [[-3.4, -9.0, Math.PI / 2], [3.4, -9.0, -Math.PI / 2], [-3.4, -10.9, Math.PI / 2], [3.4, -10.9, -Math.PI / 2]];
  spots.forEach(function (sp) { buildDesk({ x: sp[0], z: sp[1], ry: sp[2] }, DESKOBJ.length); });
  refreshDeskMarks();
  ROOM.z0 = -12;
  addDeskInteracts();
  updateHUD();
}

/* المربعات المنقّطة تبان بس لما معاه حاجة يحطها */
let markTAcc = 0;
function refreshDeskMarks() {
  const inv = G.inv || {};
  const ck = (typeof CRATE !== 'undefined' && CRATE && CRATE.payload && CRATE.payload.key) ? String(CRATE.payload.key) : '';
  const has = (inv.table || 0) + (inv.pc1 || 0) + (inv.pc2 || 0) + (inv.pc3 || 0) > 0 || ck === 'table' || ck.indexOf('pc') === 0;
  for (let i = 0; i < DESKOBJ.length; i++) {
    const d = DESKOBJ[i];
    if (d.mark) d.mark.visible = !d.built && has;
  }
}

function openCarry() {
  if (!CRATE) return;
  const c = CRATE;
  SFX.play('hammer');

  if (c.kind === 'street') {
    CRATE = null;
    detachCarry();
    scene.remove(c.c.g);
    const i = CRATES.indexOf(c.c); if (i >= 0) CRATES.splice(i, 1);
    const g = crateMesh(0.58);
    g.position.set(CRATE_HOME.x, CRATES_IN * 0.5, CRATE_HOME.z);
    g.rotation.y = 0.08 * CRATES_IN;
    scene.add(g);
    CRATES_IN++;
    toast('الكرتونة فاضية — اطلب حاجة من الموبايل وهتنزل كرتونة فيها حاجة');
    saveGame();
    return;
  }

  if (c.kind === 'order') {
    CRATE = null; detachCarry();
    const i2 = CRATES.indexOf(c.c); if (i2 >= 0) CRATES.splice(i2, 1);
    if (c.c && c.c.g) scene.remove(c.c.g);
    const j2 = INTERACTS.findIndex(function (x) { return x.crate === c.c; }); if (j2 >= 0) INTERACTS.splice(j2, 1);
    showUnbox(c.payload);
    return;
  }
  // الكرتونة تتفتح وتختفي على طول، واللي جواها يظهر في كارت
  CRATE = null; detachCarry();
  showUnbox(c);
  return;

  if (c.kind === 'up') {
    // نحط الحاجة قدامه في المحل — بعيد شوية عن جسمه عشان تبان
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    const px = player.x + fx * 1.9, pz = player.z + fz * 1.9;
    if (c.up === 'chair') {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.4), new THREE.MeshLambertMaterial({ color: 0x2b3138 }));
      seat.position.y = 0.45; g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.05), new THREE.MeshLambertMaterial({ color: 0x2b3138 }));
      back.position.set(0, 0.73, 0.2); g.add(back);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42, 8), M.metal);
      pole.position.y = 0.22; g.add(pole);
      g.position.set(px, 0, pz); g.rotation.y = player.yaw + Math.PI;
      scene.add(g); popIn(g);
    } else {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.34, 0.22), new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 0.6 }));
      ac.position.set(px, 2.5, pz); ac.rotation.y = player.yaw + Math.PI;
      scene.add(ac);
    }
    G[c.up] = (G[c.up] || 0) + 1;
    CRATE = null; detachCarry();
    flashAt(px, pz, false);
    lookAtPlace();
    toast(c.up === 'chair' ? 'الكرسي اتركّب قدامك' : 'التكييف اتركّب');
    updateHUD(); refreshPanel(); saveGame();
    return;
  }

  const o = c.box;
  const ok = installBox(o);
  if (!ok) return;                       // مفيش مكان: الكرتونة تفضل في إيده
  CRATE = null; detachCarry();
  if (o && o.mesh) scene.remove(o.mesh);
  const k = BOXES.indexOf(o); if (k >= 0) BOXES.splice(k, 1);
  updateHUD(); refreshPanel(); saveGame();
}

/* ---------- العمّال ---------- */
const WORKERS = [];
const SPOTS = [[-2.4, 2.0], [2.4, 2.0], [-2.4, -1.4], [2.4, -1.4], [0, 1.0], [-3.2, -4.2], [3.2, -4.2]];

function spawnWorker() {
  const g = makePerson();
  // لبس شغل موحّد
  g.children.forEach(ch => {
    if (ch.material && ch.material.color && ch.position.y > 1.1 && ch.position.y < 1.5) {
      ch.material = new THREE.MeshLambertMaterial({ color: 0x1f4a6b });
    }
  });
  g.position.set(0.5 + Math.random(), 0, 2.6);
  const w = { g, job: null, spot: SPOTS[(Math.random() * SPOTS.length) | 0], wait: 1 + Math.random() * 3 };
  WORKERS.push(w);
  return w;
}

function walkTo(w, tx, tz, dt, sp, stop, u, tm) {
  const dx = tx - w.g.position.x, dz = tz - w.g.position.z;
  const d = Math.hypot(dx, dz);
  if (d < stop) return true;
  w.g.position.x += dx / d * sp * dt;
  w.g.position.z += dz / d * sp * dt;
  w.g.rotation.y = Math.atan2(dx, dz);
  if (u && u.glb) playClip(w.g, 'Walk'); else walkPose(u, tm * 7);
  return false;
}
function workerIdle(w, u) {
  if (u && u.glb) playClip(w.g, 'Idle'); else idlePose(u);
}

function updateWorkers(dt) {
  const busyFix = d => WORKERS.some(o => o.job && o.job.type === 'fix' && o.job.desk === d);
  const busyCust = c => WORKERS.some(o => o.job && o.job.cust === c);
  for (const w of WORKERS) {
    const u = w.g.userData;
    const tm = performance.now() / 1000;

    // اختيار شغل: جهاز معلّق الأول، بعده طلبات الزباين
    if (!w.job) {
      const cr = CRATES.find(function (c) { return c.payload && !WORKERS.some(function (o) { return o.job && o.job.type === 'crate' && o.job.crate === c; }); });
      if (cr) w.job = { type: 'crate', crate: cr, phase: 'go', t: 0 };
      const broken = DESKOBJ.find(d => d.broken && !busyFix(d));
      if (broken) w.job = { type: 'fix', desk: broken, phase: 'go', t: 0 };
      else {
        const c = CUSTS.find(c => c.state === 'sit' && c.order && !busyCust(c));
        if (c) w.job = { type: 'order', cust: c, kind: c.order.kind, phase: 'fetch', t: 0 };
      }
    }

    if (w.job && w.job.type === 'crate') {
      const c = w.job.crate;
      if (!c || !c.g) { w.job = null; continue; }
      if (w.job.phase === 'go') {
        if (!c.g.parent) { w.job = null; continue; }
        if (walkTo(w, c.x, c.z, dt, 1.7, 0.62, u, tm)) { w.job.phase = 'lift'; w.job.t = 0.55; }
      } else if (w.job.phase === 'lift') {
        workerIdle(w, u);
        w.job.t -= dt;
        if (w.job.t <= 0) {
          const ii = INTERACTS.findIndex(function (x) { return x.crate === c; }); if (ii >= 0) INTERACTS.splice(ii, 1);
          w.g.add(c.g);
          c.g.position.set(0, 0.96, 0.34);
          c.g.rotation.set(0, 0, 0);
          c.g.scale.setScalar(0.85);
          w.job.phase = 'carry';
          w.job.t = 9;
          toast('المساعد شال الكرتونة');
        }
      } else {
        w.job.t -= dt;
        const done = walkTo(w, CRATE_HOME.x, CRATE_HOME.z, dt, 1.45, 0.75, u, tm);
        if (done || w.job.t <= 0) {
          scene.remove(c.g);
          const ci = CRATES.indexOf(c); if (ci >= 0) CRATES.splice(ci, 1);
          if (c.payload && c.payload.key) G.inv[c.payload.key] = (G.inv[c.payload.key] || 0) + 1;
          toast('المساعد حط الكرتونة في المخزن');
          saveGame();
          w.job = null;
        }
      }
      continue;
    }
    if (w.job && w.job.type === 'fix') {
      const d = w.job.desk;
      if (!d.broken) { w.job = null; continue; }
      const tx = d.x, tz = d.z + (d.z < 0 ? 1.2 : -1.2);
      if (w.job.phase === 'go') {
        if (walkTo(w, tx, tz, dt, 1.7, 0.45, u, tm)) { w.job.phase = 'work'; w.job.t = 1.6; }
      } else {
        workerIdle(w, u);
        w.job.t -= dt;
        if (w.job.t <= 0) {
          if (d.broken) { fixDesk(d); toast('المساعد صلّح الجهاز'); }
          w.job = null;
        }
      }
      continue;
    }

    if (w.job && w.job.type === 'order') {
      const c = w.job.cust;
      if (!c || c.dead || !c.order) { w.job = null; continue; }
      if (w.job.phase === 'fetch') {
        const px = w.job.kind === 'cola' ? 3.5 : 4.15;
        const pz = w.job.kind === 'cola' ? 2.9 : 1.15;
        if (walkTo(w, px, pz, dt, 1.7, 0.5, u, tm)) { w.job.phase = 'make'; w.job.t = 1.3; }
      } else if (w.job.phase === 'make') {
        workerIdle(w, u);
        w.job.t -= dt;
        if (w.job.t <= 0) w.job.phase = 'serve';
      } else {
        if (walkTo(w, c.g.position.x, c.g.position.z, dt, 1.7, 1.0, u, tm)) {
          if (c.order) { deliverTo(c); toast('المساعد وصّل الطلب'); }
          w.job = null;
        }
      }
      continue;
    }

    // يتمشى في المحل
    const dx = w.spot[0] - w.g.position.x, dz = w.spot[1] - w.g.position.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.3) {
      w.g.position.x += dx / d * 1.1 * dt;
      w.g.position.z += dz / d * 1.1 * dt;
      w.g.rotation.y = Math.atan2(dx, dz);
      if (u && u.glb) playClip(w.g, 'Walk'); else walkPose(u, performance.now() / 1000 * 6.2);
    } else {
      workerIdle(w, u);
      w.wait -= dt;
      if (w.wait <= 0) { w.spot = SPOTS[(Math.random() * SPOTS.length) | 0]; w.wait = 2 + Math.random() * 4; }
    }
  }
}

function walkPose(u, t) {
  if (!u || !u.legL) return;
  const sg = Math.sin(t) * 0.5;
  u.legL.rotation.x = sg; u.legR.rotation.x = -sg;
  u.kneeL.rotation.x = Math.max(0, -sg) * 1.05; u.kneeR.rotation.x = Math.max(0, sg) * 1.05;
  u.armL.rotation.x = -sg * 0.6; u.armR.rotation.x = sg * 0.6;
  u.elbowL.rotation.x = -0.25; u.elbowR.rotation.x = -0.25;
}
function idlePose(u) {
  if (!u || !u.legL) return;
  u.legL.rotation.x = 0; u.legR.rotation.x = 0;
  u.kneeL.rotation.x = 0; u.kneeR.rotation.x = 0;
  u.armL.rotation.x = 0; u.armR.rotation.x = 0;
  u.elbowL.rotation.x = -0.18; u.elbowR.rotation.x = -0.18;
}

function hireWorker() {
  if (G.workers >= 3) { toast('مش أكتر من ٣ عمّال'); return; }
  if (G.cash < HIRE) { toast('مش معاك مقدم التوظيف'); return; }
  G.cash -= HIRE; G.workers++;
  spawnWorker();
  SFX.play('buy');
  toast('اتوظّف عامل — أجره ج.م ' + WAGE + ' كل يوم');
  updateHUD(); saveGame(); refreshPanel();
}
function fireWorker() {
  if (!G.workers) return;
  G.workers--;
  const w = WORKERS.pop();
  if (w) scene.remove(w.g);
  toast('العامل مشي');
  updateHUD(); saveGame(); refreshPanel();
}

function workersPanel() {
  lastPanel = workersPanel;
  const wage = G.workers * WAGE;
  const html = `
    <div class="item" style="background:#0a1620"><div class="meta">
      <div class="nm">اليوم ${G.day} — عمّال: ${G.workers} / ٣</div>
      <div class="ds">أجر اليوم: ج.م ${wage} — بيتخصم أول ما اليوم يخلص</div>
    </div></div>
    <div class="item"><div class="ic">👷</div><div class="meta">
      <div class="nm">توظيف عامل</div>
      <div class="ds">بيصلّح الأجهزة اللي بتعطل لوحده. مقدم ج.م ${HIRE} + ج.م ${WAGE} كل يوم.</div>
    </div><button class="buy" ${G.cash >= HIRE && G.workers < 3 ? '' : 'disabled'} onclick="hireWorker()">وظّف</button></div>
    ${G.workers ? `<div class="item"><div class="ic">🚪</div><div class="meta"><div class="nm">طرد عامل</div><div class="ds">يمشي ومش هيدفع تاني</div></div><button class="buy" onclick="fireWorker()">اطرد</button></div>` : ''}
    <div class="item"><div class="ic">🕒</div><div class="meta"><div class="nm">يوم الشغل</div><div class="ds">اليوم ${Math.round(G.dayT / DAYLEN * 100)}٪ خلص</div></div></div>`;
  openPanel('العمّال', html);
}


/* ---------- محل المستعمل ---------- */
const TIER_PRICE = { 1: 900, 2: 2600, 3: 6200 };

function pawnSell() {
  const d = DESKOBJ.filter(x => x.tier > 0).sort((a, b) => b.tier - a.tier)[0];
  if (!d) { toast('مفيش أجهزة تتبيع'); return; }
  const val = Math.round((TIER_PRICE[d.tier] || 900) * 0.4);
  if (d.cust) { toast('الزبون لسه قاعد على الجهاز'); return; }
  G.cash += val; d.tier = 0; d.on = false; d.broken = false;
  d.scr.material.map = tex(64, 40, g => { g.fillStyle = '#0a0f14'; g.fillRect(0, 0, 64, 40); });
  d.scr.material.needsUpdate = true;
  SFX.play('cash');
  toast('اتباع الجهاز بـ ج.م ' + val);
  updateHUD(); saveGame(); refreshPanel();
}

function pawnBuy() {
  const cost = 1300;
  if (G.cash < cost) { toast('مش معاك ج.م ' + cost); return; }
  if (BOXES.length >= 3) { toast('فيه كراتين مستنية تتركّب'); return; }
  G.cash -= cost;
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.45), new THREE.MeshLambertMaterial({ color: 0x6b5a3f }));
  b.position.set(1.6 + (BOXES.length * 0.6), 0.25, 3.0);
  scene.add(b);
  const o = { mesh: b, tier: 2 };
  BOXES.push(o);
  INTERACTS.push({ x: b.position.x, z: b.position.z, r: 1.5, label: 'كرتونة مستعمل — ركّبها', icon: '📦', act: 'box', box: o });
  SFX.play('buy');
  toast('اشتريت جهاز مستعمل — ركّبه');
  updateHUD(); saveGame(); refreshPanel();
}

function pawnPanel() {
  lastPanel = pawnPanel;
  const sell = DESKOBJ.filter(x => x.tier > 0 && !x.cust).sort((a, b) => b.tier - a.tier)[0];
  const val = sell ? Math.round((TIER_PRICE[sell.tier] || 900) * 0.4) : 0;
  openPanel('محل المستعمل', `
    <div class="item" style="background:#0a1620"><div class="meta">
      <div class="nm">أجهزة مركّبة عندك: ${DESKOBJ.filter(x => x.tier > 0).length}</div>
      <div class="ds">الفلوس: ج.م ${Math.round(G.cash)}</div></div></div>
    <div class="item"><div class="ic">💸</div><div class="meta">
      <div class="nm">بيع جهاز</div>
      <div class="ds">${sell ? 'هياخدوا أعلى جهاز عندك بـ ج.م ' + val : 'مفيش جهاز يتبيع'}</div>
    </div><button class="buy" ${sell ? '' : 'disabled'} onclick="pawnSell()">بيع ${val || ''}</button></div>
    <div class="item"><div class="ic">♻️</div><div class="meta">
      <div class="nm">شراء جهاز مستعمل (جيمنج)</div>
      <div class="ds">ج.م 1300 — ييجي كرتونة وتركّبه زي الجديد</div>
    </div><button class="buy" ${G.cash >= 1300 ? '' : 'disabled'} onclick="pawnBuy()">ج.م 1300</button></div>
  `);
}


/* ---------- الألعاب اللي بتبيعها ---------- */
const GAMES = [
  { id: 'g1', nm: 'لعبة قتال', em: '⚔️', price: 700, mult: 0.12, ds: 'الزبون يقعد أكتر ويدفع أكتر' },
  { id: 'g2', nm: 'كورة قدم', em: '⚽', price: 1500, mult: 0.18, ds: 'محبوبة جدًا في السيبرات' },
  { id: 'g3', nm: 'سباق عربيات', em: '🏎️', price: 2600, mult: 0.25, ds: 'الأجهزة الاحترافية بس' }
];

function gamesMult() {
  let m = 0;
  for (const id of (G.games || [])) { const g = GAMES.find(x => x.id === id); if (g) m += g.mult; }
  return m;
}

function buyGame(id) {
  const g = GAMES.find(x => x.id === id);
  if (!g || (G.games || []).includes(id)) return;
  if (G.cash < g.price) { toast('مش معاك فلوس كفاية'); return; }
  G.cash -= g.price;
  G.games = (G.games || []).concat(id);
  SFX.play('buy');
  toast('نزّلت ' + g.nm + ' على الأجهزة');
  updateHUD(); saveGame(); refreshPanel();
}

function gamesPanel() {
  lastPanel = gamesPanel;
  const owned = G.games || [];
  openPanel('الألعاب', `
    <div class="item" style="background:#0a1620"><div class="meta">
      <div class="nm">ألعاب عندك: ${owned.length} / ${GAMES.length}</div>
      <div class="ds">كل لعبة بتخلّي الزبون يدفع أكتر — دلوقتي +${Math.round(gamesMult() * 100)}٪</div>
    </div></div>` +
    GAMES.map(g => `<div class="item"><div class="ic">${g.em}</div><div class="meta">
      <div class="nm">${g.nm}</div><div class="ds">${g.ds} — +${Math.round(g.mult * 100)}٪ على الحساب</div></div>
      ${owned.includes(g.id)
        ? `<button class="buy" onclick="playMini('${g.id}')">العب</button>`
        : `<button class="buy" ${G.cash >= g.price ? '' : 'disabled'} onclick="buyGame('${g.id}')">ج.م ${g.price}</button>`}
    </div>`).join(''));
}

/* لعبة صغيرة تتلعب من سطح المكتب */
let miniT = null, miniScore = 0, miniLeft = 0;
function playMini(id) {
  const g = GAMES.find(x => x.id === id);
  if (!g) return;
  if (miniT) { clearInterval(miniT); miniT = null; }
  miniScore = 0; miniLeft = 20;
  const body = document.getElementById('pBody');
  document.getElementById('pTitle').textContent = g.nm;
  body.innerHTML = `<div style="text-align:center;font-size:13px;color:#9fb4c4;margin-bottom:8px">
      دوس على الدواير — <span id="mLeft">20</span> ثانية</div>
    <div id="mArea" style="position:relative;height:330px;background:#0a1620;border:1px solid rgba(120,200,230,.2);border-radius:12px;overflow:hidden"></div>
    <div style="text-align:center;margin-top:10px;font-size:15px;color:#e8b34a">نقطتك: <span id="mScore">0</span></div>`;
  const area = document.getElementById('mArea');
  const spawn = () => {
    if (!document.body.contains(area)) return;
    area.innerHTML = '';
    const b = document.createElement('button');
    b.textContent = g.em;
    const sz = 54;
    b.style.cssText = `position:absolute;width:${sz}px;height:${sz}px;border-radius:50%;border:none;font-size:24px;
      left:${Math.random() * (area.clientWidth - sz)}px;top:${Math.random() * (area.clientHeight - sz)}px;
      background:radial-gradient(circle at 35% 30%,#2b6f8f,#123244);color:#dff6ff;box-shadow:0 0 12px rgba(90,220,255,.35)`;
    b.onclick = () => { miniScore++; SFX.play('tap'); const sc = document.getElementById('mScore'); if (sc) sc.textContent = miniScore; spawn(); };
    area.appendChild(b);
  };
  spawn();
  miniT = setInterval(() => {
    miniLeft--;
    const l = document.getElementById('mLeft');
    if (l) l.textContent = miniLeft;
    if (!document.body.contains(area)) { clearInterval(miniT); miniT = null; return; }
    if (miniLeft <= 0) {
      clearInterval(miniT); miniT = null;
      const prize = miniScore * 12;
      G.cash += prize; updateHUD(); saveGame();
      SFX.play('cash');
      area.innerHTML = `<div style="display:flex;height:100%;align-items:center;justify-content:center;flex-direction:column;gap:8px;color:#cfe9f7">
        <div style="font-size:34px">🏆</div><div style="font-size:16px">خلصت! نقطتك ${miniScore}</div>
        <div style="font-size:14px;color:#e8b34a">كسبت ج.م ${prize}</div></div>`;
      const sc = document.getElementById('mScore'); if (sc) sc.textContent = miniScore;
    } else if (Math.random() < 0.35) spawn();
  }, 1000);
}

/* ---------- سطح المكتب ---------- */
const APPS = [
  { id: 'shop', em: '🛒', nm: 'المتجر' },
  { id: 'devices', em: '🖥️', nm: 'أجهزتي' },
  { id: 'price', em: '💵', nm: 'الأسعار' },
  { id: 'stats', em: '📊', nm: 'المحل' },
  { id: 'workers', em: '👷', nm: 'العمّال' },
  { id: 'mail', em: '✉️', nm: 'الرسايل' },
  { id: 'games', em: '🎮', nm: 'الألعاب' },
  { id: 'settings', em: '⚙️', nm: 'الإعدادات' },
  { id: 'off', em: '⏻', nm: 'خروج' }
];

let MAIN_SEAT = null;
function openMainPC() {
  if (!MAIN_SEAT) {
    MAIN_SEAT = { x: player.x, z: player.z, h: player.h, yaw: player.yaw, pitch: player.pitch };
    player.x = -2.96; player.z = 2.5;
    player.h = 1.19; player.yaw = Math.PI / 2; player.pitch = -0.02;
  }
  openOS();
}
function standUpFromMain() {
  if (!MAIN_SEAT) return;
  player.x = MAIN_SEAT.x; player.z = MAIN_SEAT.z; player.h = MAIN_SEAT.h;
  player.yaw = MAIN_SEAT.yaw; player.pitch = MAIN_SEAT.pitch;
  MAIN_SEAT = null;
}

let osCurInit = false;
function initOSCursor() {
  if (osCurInit) return;
  osCurInit = true;
  const os = document.getElementById('os'), cur = document.getElementById('oscur');
  if (!os || !cur) return;
  const move = (x, y) => {
    const r = os.getBoundingClientRect();
    const px = Math.max(0, Math.min(r.width - 4, x - r.left));
    const py = Math.max(0, Math.min(r.height - 4, y - r.top));
    cur.style.transform = 'translate(' + px + 'px,' + py + 'px)';
    cur.style.opacity = 1;
    document.querySelectorAll('.hov').forEach(e => e.classList.remove('hov'));
    const el = document.elementFromPoint(x, y);
    const t2 = el && el.closest ? el.closest('.osicon,.buy,.xbtn,.start') : null;
    if (t2) t2.classList.add('hov');
  };
  os.addEventListener('pointermove', e => move(e.clientX, e.clientY));
  os.addEventListener('pointerdown', e => move(e.clientX, e.clientY));
  os.addEventListener('pointerleave', () => { cur.style.opacity = 0; });
}

function openOS() {
  osOpen = true;
  initOSCursor();
  document.getElementById('os').classList.add('on');
  const grid = document.getElementById('osGrid');
  grid.innerHTML = APPS.map(a => `<div class="osicon" onclick="osApp('${a.id}')"><div class="em">${a.em}</div>${a.nm}</div>`).join('');
  document.getElementById('osTitle').textContent = 'سطح المكتب';
  closePanel();
}
function closeOS() {
  osOpen = false;
  document.getElementById('os').classList.remove('on');
  standUpFromMain();
}
function osApp(id) {
  if (id === 'off') { closeOS(); return; }
  if (id === 'shop') return openShopPanel();
  if (id === 'devices') return openDevicesPanel();
  if (id === 'price') return openPricePanel();
  if (id === 'stats') return openStatsPanel();
  if (id === 'workers') return workersPanel();
  if (id === 'mail') return mailPanel();
  if (id === 'games') return gamesPanel();
  if (id === 'settings') return openSettingsPanel();
}
function openPanel(title, html) {
  document.getElementById('pTitle').textContent = title;
  document.getElementById('pBody').innerHTML = html;
  document.getElementById('panel').classList.add('on');
}
function closePanel() { document.getElementById('panel').classList.remove('on'); if (miniT) { clearInterval(miniT); miniT = null; } }
let lastPanel = null;
function refreshPanel() { if (lastPanel) lastPanel(); }

function stars(n) {
  let s = '';
  for (let i = 1; i <= 5; i++) s += i <= Math.floor(n) ? '★' : (i - 0.5 <= n ? '☆' : '·');
  return '<span class="stars">' + s + '</span>';
}

function openShopPanel() {
  lastPanel = openShopPanel;
  const free = DESKOBJ.filter(d => d.tier === 0).length;
  const html = `<div class="item" style="background:#0a1620"><div class="meta"><div class="nm">الفلوس: ج.م ${Math.round(G.cash)}</div>
    <div class="ds">ترابيزات فاضية: ${free}</div></div></div>` + invList() +
    CATALOG.map(it => `<div class="item">
      <div class="ic">${it.worker ? '👷' : it.tier ? '🖥️' : it.up === 'ac' ? '❄️' : '🪑'}</div>
      <div class="meta"><div class="nm">${it.nm} ${stars(it.stars)}</div><div class="ds">${it.ds}</div></div>
      <button class="buy" ${G.cash >= it.price ? '' : 'disabled'} onclick="buyItem('${it.id}')">ج.م ${it.price}</button>
    </div>`).join('');
  openPanel('المتجر', html);
}

function openDevicesPanel() {
  lastPanel = openDevicesPanel;
  const list = DESKOBJ.map((d, i) => {
    if (d.tier === 0) return `<div class="item"><div class="ic">▫️</div><div class="meta"><div class="nm">ترابيزة ${i + 1}</div><div class="ds">فاضية</div></div></div>`;
    const st = d.broken ? 'باظ — محتاج تصليح' : d.on ? (d.cust ? 'زبون بيلعب' : 'شغال وفاضي') : 'متوصّلش كهربا';
    return `<div class="item"><div class="ic">🖥️</div><div class="meta"><div class="nm">جهاز ${i + 1} — فئة ${d.tier}</div><div class="ds">${st}</div></div></div>`;
  }).join('');
  openPanel('أجهزتي', list);
}

function openPricePanel() {
  lastPanel = openPricePanel;
  openPanel('سعر الساعة', `
    <div class="item" style="display:block">
      <div class="nm">سعر الساعة: ج.م <span id="pv">${G.price}</span></div>
      <div class="ds">كل ما ترفع السعر الزبون يدفع أكتر بس ممكن ميجيش</div>
      <input type="range" min="5" max="40" step="1" value="${G.price}" oninput="G.price=+this.value;document.getElementById('pv').textContent=this.value;updateHUD()"/>
    </div>`);
}

function openStatsPanel() {
  lastPanel = openStatsPanel;
  const on = DESKOBJ.filter(d => d.on && !d.broken).length;
  const built = DESKOBJ.filter(d => d.built).length;
  const broken = DESKOBJ.filter(d => d.broken).length;
  const avg = G.served ? Math.round(G.income / G.served) : 0;
  const clean = Math.round(dirtLevel() * 100);
  openPanel('المحل', `
    <div class="item"><div class="ic">💰</div><div class="meta"><div class="nm">ج.م ${Math.round(G.income)}</div><div class="ds">إجمالي الدخل</div></div></div>
    <div class="item"><div class="ic">🧍</div><div class="meta"><div class="nm">${G.served} زبون</div><div class="ds">متوسط الفاتورة: ج.م ${avg}</div></div></div>
    <div class="item"><div class="ic">🖥️</div><div class="meta"><div class="nm">${on} شغال من ${built} ترابيزة</div><div class="ds">${broken ? 'فيه ' + broken + ' جهاز عطلان' : 'مفيش أعطال'}</div></div></div>
    <div class="item"><div class="ic">💧</div><div class="meta"><div class="nm">نضافة المحل ${clean}٪</div><div class="ds">${clean > 75 ? 'المحل نضيف' : 'المحل محتاج مسح'}</div></div></div>
    <div class="item"><div class="ic">👷</div><div class="meta"><div class="nm">${G.workers} عمّال</div><div class="ds">أجرهم في اليوم ج.م ${G.workers * WAGE}</div></div></div>
    <div class="item"><div class="ic">📅</div><div class="meta"><div class="nm">اليوم ${G.day}</div><div class="ds">${Math.round(G.dayT / DAYLEN * 100)}٪ من يوم الشغل خلص</div></div></div>`);
}

/* ---------- الرسايل ---------- */
function mailList() {
  const m = [];
  if (G.served > 0) m.push({ em: '⭐', from: 'زبون', sub: 'شكرًا على اليوم', body: 'قعدت على جهاز ' + (G.ac ? 'مريح ' : '') + 'والنت كان تمام. هاجي تاني.', t: 'امبارح' });
  if (dirtLevel() < 0.6) m.push({ em: '💧', from: 'إدارة العمارة', sub: 'نضافة المحل', body: 'المحل محتاج تنضيف، الأرض فيها تراب. الزباين بتشتكي.', t: 'النهاردة' });
  if (DESKOBJ.some(d => d.broken)) m.push({ em: '🔧', from: 'محل قطع الكمبيوتر', sub: 'قطع غيار جاهزة', body: 'عندنا بوردة ومروحة تبريد لو احتجت تصلّح الأجهزة اللي بتعطل.', t: 'النهاردة' });
  if (!G.games || !G.games.length) m.push({ em: '🎮', from: 'شركة ألعاب', sub: 'ألعاب جديدة للسيبرات', body: 'عندنا باقات ألعاب بأسعار خاصة للسيبرات. نزّل لعبة والزبون هيدفع أكتر.', t: 'النهاردة' });
  if (G.cash < 1200) m.push({ em: '💸', from: 'المحاسب', sub: 'الفلوس قربت تخلص', body: 'رصيد المحل قليل. زوّد سعر الساعة أو بيع جهاز مستعمل.', t: 'النهاردة' });
  m.push({ em: '📡', from: 'شركة النت', sub: 'فاتورة الشهر', body: 'فاتورة النت الشهرية ج.م 300، آخر ميعاد للدفع آخر الشهر.', t: 'بداية الشهر' });
  return m;
}
function mailPanel() {
  lastPanel = mailPanel;
  const m = mailList();
  openPanel('الرسايل', m.map(x => `<div class="item"><div class="ic">${x.em}</div><div class="meta">
      <div class="nm">${x.sub}</div><div class="ds">${x.from} — ${x.t}<br>${x.body}</div></div></div>`).join(''));
}

/* ---------- الإعدادات ---------- */
function toggleMute() {
  SFX.init(); SFX.resume();
  SFX.setMuted(!SFX.isMuted());
  const b = document.getElementById('mute');
  if (b) { b.textContent = SFX.isMuted() ? '🔇' : '🔊'; b.classList.toggle('off', SFX.isMuted()); }
  refreshPanel();
}
function renameCafe() {
  const el = document.getElementById('setName');
  const nm = ((el && el.value) || '').trim().replace(/\s+/g, ' ').slice(0, 16);
  if (!nm) { toast('اكتب اسم المحل الأول'); return; }
  setCafeName(nm);
  toast('الاسم بقى ' + nm);
  refreshPanel();
}
function openSettingsPanel() {
  lastPanel = openSettingsPanel;
  openPanel('الإعدادات', `
    <div class="item" style="display:block">
      <div class="nm">اسم المحل</div>
      <div class="ds">الاسم اللي على اللافتة وعلى الرسايل</div>
      <input id="setName" maxlength="16" value="${(G.name || '').replace(/"/g, '&quot;')}" dir="rtl"
        style="width:100%;margin-top:8px;padding:12px;border-radius:12px;border:1px solid #2b3c49;background:#0a1218;color:#eaf2f8;font-family:inherit;font-size:16px;text-align:center;outline:none"/>
      <button class="buy" style="width:100%;margin-top:8px" onclick="renameCafe()">حفظ الاسم</button>
    </div>
    <div class="item"><div class="ic">${SFX.isMuted() ? '🔇' : '🔊'}</div><div class="meta"><div class="nm">الصوت</div><div class="ds">${SFX.isMuted() ? 'مقفول' : 'شغال'}</div></div><button class="buy" onclick="toggleMute()">${SFX.isMuted() ? 'شغّل' : 'اقفل'}</button></div>
    <div class="item"><div class="ic">💾</div><div class="meta"><div class="nm">التقدم</div><div class="ds">بيتحفظ لوحده كل 8 ثواني وعند قفل الصفحة</div></div></div>
    <div class="item"><div class="ic">🔄</div><div class="meta"><div class="nm">لعبة جديدة</div><div class="ds">يمسح كل حاجة ويبدأ من أول يوم</div></div><button class="buy" style="background:#7a2a2a" onclick="newGame()">ابدأ من الأول</button></div>
    <div class="item"><div class="ic">📅</div><div class="meta"><div class="nm">اليوم ${G.day}</div><div class="ds">${G.name || ''}</div></div></div>`);
}

/* ---------- بقالة ---------- */
function buyFood() {
  if (G.cash < 25) { toast('مفيش فلوس كفاية'); return; }
  if (G.hunger > 92) { toast('مش جعان دلوقتي'); return; }
  G.cash -= 25; G.hunger = Math.min(100, G.hunger + 45);
  updateHUD(); toast('أكلت — جوعك قل');
}

/* ---------- HUD ---------- */
function updateHUD() {
  try { updateInvBar(); } catch (e) {}
  const ec = document.getElementById('elecChip');
  if (ec) {
    const v = Math.max(0, Math.round(G.elec));
    ec.textContent = (POWER_OUT ? '⚡ قطع' : '⚡ ج.م ' + v);
    ec.classList.toggle('low', G.elec <= 30);
  }
  document.getElementById('moneyV').textContent = 'ج.م ' + Math.round(G.cash).toLocaleString('en-US');
  const hf = document.getElementById('hungerF');
  hf.style.width = Math.max(5, G.hunger) + '%';
  hf.style.background = G.hunger > 60 ? 'linear-gradient(90deg,#2f9e5a,#7be08a)' : G.hunger > 30 ? 'linear-gradient(90deg,#c99a1e,#ffd257)' : 'linear-gradient(90deg,#a3301f,#ff6a4d)';
  const ef = document.getElementById('energyF');
  if (ef) {
    ef.style.width = Math.max(5, Math.round(G.energy)) + '%';
    ef.style.background = G.energy > 60 ? 'linear-gradient(90deg,#2b7fb8,#7fd8ff)' : G.energy > 30 ? 'linear-gradient(90deg,#c99a1e,#ffd257)' : 'linear-gradient(90deg,#a3301f,#ff6a4d)';
  }
  document.getElementById('rateChip').textContent = 'الساعة ج.م ' + G.price;
  document.getElementById('osClock').textContent = clockStr();
}
function clockStr() {
  const t = new Date();
  return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0');
}

let toastT = null;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
}

/* ---------- التحكم ---------- */
function setupControls() {
  const c = document.getElementById('c');
  let lookId = null, lx = 0, ly = 0;
  c.addEventListener('pointerdown', e => {
    lookId = e.pointerId; lx = e.clientX; ly = e.clientY;
    if (cleanMode) cleanAt(e.clientX, e.clientY);
  });
  c.addEventListener('pointermove', e => {
    if (lookId !== e.pointerId) return;
    if (cleanMode) { cleanAt(e.clientX, e.clientY); return; }
    let dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    player.yaw -= dx * 0.0042;
    LOOK_T = performance.now() / 1000;
    player.pitch = Math.max(-1.1, Math.min(1.1, player.pitch - dy * 0.0042));
  });
  const endLook = e => { if (lookId === e.pointerId) lookId = null; };
  c.addEventListener('pointerup', endLook);
  c.addEventListener('pointercancel', endLook);

  const joy = document.getElementById('joy'), knob = document.getElementById('knob');
  let joyId = null;
  const setJoy = (e) => {
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2);
    let dy = e.clientY - (r.top + r.height / 2);
    const max = r.width / 2 - 12;
    const d = Math.hypot(dx, dy);
    if (d > max) { dx = dx / d * max; dy = dy / d * max; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    joyX = dx / max; joyZ = -dy / max;
  };
  joy.addEventListener('pointerdown', e => { joyId = e.pointerId; setJoy(e); joy.setPointerCapture(e.pointerId); });
  joy.addEventListener('pointermove', e => { if (joyId === e.pointerId) setJoy(e); });
  const endJoy = e => {
    if (joyId !== e.pointerId) return;
    joyId = null; joyX = 0; joyZ = 0;
    knob.style.transform = 'translate(0,0)';
  };
  joy.addEventListener('pointerup', endJoy);
  joy.addEventListener('pointercancel', endJoy);

  document.getElementById('act').addEventListener('pointerdown', e => { e.preventDefault(); doAction(); });
}

/* ---------- الحفظ ---------- */
const SKEY = 'cyber_cafe_v1';
function saveGame() {
  try {
    localStorage.setItem(SKEY, JSON.stringify({
      name: G.name, cash: G.cash, price: G.price, hunger: G.hunger, energy: G.energy,
      income: G.income, served: G.served, ac: G.ac, chair: G.chair,
      workers: G.workers, day: G.day, dayT: G.dayT, games: G.games || [], elec: G.elec,
      desks: DESKOBJ.map(d => ({ t: d.tier, on: d.on, b: d.built ? 1 : 0 })),
      inv: G.inv || {},
      ext: G.ext ? 1 : 0
    }));
  } catch (e) {}
}
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SKEY) || 'null');
    if (!s) return false;
    G.name = s.name || 'سيبر الحارة'; G.cash = s.cash ?? 2500; G.price = s.price ?? 20;
    G.hunger = s.hunger ?? 100; G.energy = (s.energy === undefined || s.energy === null) ? 100 : s.energy;
    G.income = s.income || 0; G.served = s.served || 0;
    G.ac = s.ac || 0; G.chair = s.chair || 0;
    G.workers = s.workers || 0; G.day = s.day || 1; G.dayT = s.dayT || 0; G.games = s.games || [];
    G.dayStats = { income: 0, orders: 0 };
    G.inv = s.inv || {};
    if (s.ext) buildExtension();
    CRATES_IN = 0;   // الكراتين بترجع تظهر كل مرة تفتح اللعبة
    G.elec = (s.elec === undefined || s.elec === null) ? 30 : s.elec;
    for (let i = 0; i < G.workers; i++) spawnWorker();
    (s.desks || []).forEach((x, i) => {
      if (!DESKOBJ[i]) return;
      DESKOBJ[i].tier = x.t || 0;
      DESKOBJ[i].on = !!x.on;
      DESKOBJ[i].built = !!x.b;
      DESKOBJ[i].g.visible = !!x.b;
      if (DESKOBJ[i].mark) DESKOBJ[i].mark.visible = false;
      if (x.on) { deskScreenOn(DESKOBJ[i]); }
    });
    return true;
  } catch (e) { return false; }
}
function startGame() {
  try {
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (e) {}
  const inp = document.getElementById('nameIn');
  const nm = (inp && inp.value || '').trim().replace(/\s+/g, ' ').slice(0, 16);
  setCafeName(nm || 'سيبر الحارة');
  document.getElementById('start').classList.remove('on');
  SFX.init(); SFX.resume(); SFX.play('door');
  AMBI.start();
  updateHUD();
  for (let i = 0; i < 3; i++) makeWalker();
  if (!DESKOBJ.some(d => d.built)) setTimeout(() => toast('أول شغل: اشتري ترابيزة من المتجر على الجهاز الرئيسي'), 1400);
  toast('أهلاً بيك في ' + G.name);
}



/* ---------- صوت المحل: مروحة + كيبورد + همس زباين ---------- */
const AMBI = (() => {
  let ac = null, master = null, murGain = null, keyT = 0.6, started = false;
  let noiseBuf = null;
  function start() {
    if (started) return; started = true;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ac.createGain(); master.gain.value = SFX.isMuted() ? 0 : 0.55; master.connect(ac.destination);
    const len = Math.floor(ac.sampleRate * 2);
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    // هدير المروحة
    const fan = ac.createBufferSource(); fan.buffer = noiseBuf; fan.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340;
    const fg = ac.createGain(); fg.gain.value = 0.22;
    fan.connect(lp); lp.connect(fg); fg.connect(master); fan.start();
    // همس الزباين
    const mur = ac.createBufferSource(); mur.buffer = noiseBuf; mur.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 540; bp.Q.value = 1.1;
    murGain = ac.createGain(); murGain.gain.value = 0.02;
    mur.connect(bp); bp.connect(murGain); murGain.connect(master); mur.start();
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.17;
    const lg = ac.createGain(); lg.gain.value = 0.03; lfo.connect(lg); lg.connect(murGain.gain); lfo.start();
  }
  function click() {
    if (!ac) return;
    const t = ac.currentTime;
    const src = ac.createBufferSource(); src.buffer = noiseBuf;
    src.playbackRate.value = 1.6 + Math.random() * 0.8;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1900 + Math.random() * 1500; bp.Q.value = 2.2;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0, t);
    g.gain.linearRampToValueAtTime(0.10 + Math.random() * 0.06, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t); src.stop(t + 0.08);
  }
  return {
    start,
    update(dt, seated) {
      if (!ac) return;
      const m = SFX.isMuted() ? 0 : 0.55;
      master.gain.value = m;
      murGain.gain.value = Math.min(0.14, 0.012 * seated);
      if (m === 0) return;
      keyT -= dt;
      if (keyT <= 0) { keyT = 0.05 + Math.random() * (seated ? 0.22 : 0.7); if (seated) click(); }
    }
  };
})();

/* ---------- معالجة الصورة: bloom + vignette + contrast ---------- */
const POST = (() => {
  const strong = !isMobile && !(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  let enabled = strong;
  let rtScene = null, rtA = null, rtB = null, bw = 1, bh = 1;
  const qScene = new THREE.Scene();
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial());
  quad.frustumCulled = false; qScene.add(quad);

  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const brightMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor = vec4(c * smoothstep(0.95, 1.6, l), 1.0); }`,
    depthTest: false, depthWrite: false
  });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2(1 / 128, 0) } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
      void main(){ vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227;
        s += texture2D(tDiffuse, vUv + dir * 1.3846).rgb * 0.3162;
        s += texture2D(tDiffuse, vUv - dir * 1.3846).rgb * 0.3162;
        s += texture2D(tDiffuse, vUv + dir * 3.2308).rgb * 0.0702;
        s += texture2D(tDiffuse, vUv - dir * 3.2308).rgb * 0.0702;
        gl_FragColor = vec4(s, 1.0); }`,
    depthTest: false, depthWrite: false
  });
  const compMat = new THREE.ShaderMaterial({
    uniforms: { tScene: { value: null }, tBloom: { value: null }, bloomAmt: { value: 0.16 }, vignette: { value: 0.25 }, contrast: { value: 1.10 }, exposure: { value: 1.0 } },
    vertexShader: VS,
    fragmentShader: `uniform sampler2D tScene; uniform sampler2D tBloom; uniform float bloomAmt; uniform float vignette; uniform float contrast; uniform float exposure;
      varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main(){
        vec3 c = texture2D(tScene, vUv).rgb;
        vec3 b = texture2D(tBloom, vUv).rgb;
        c = mix(c, c + b, bloomAmt);
        c = aces(c * exposure);
        c = (c - 0.5) * contrast + 0.5;
        float d = distance(vUv, vec2(0.5));
        c *= 1.0 - vignette * smoothstep(0.30, 0.92, d);
        gl_FragColor = vec4(pow(max(c, 0.0), vec3(1.0 / 2.2)), 1.0);
      }`,
    depthTest: false, depthWrite: false
  });

  function makeTargets() {
    const size = new THREE.Vector2();
    renderer.getDrawingBufferSize(size);
    const type = renderer.capabilities.isWebGL2 ? THREE.HalfFloatType : THREE.UnsignedByteType;
    if (rtScene) { rtScene.dispose(); rtA.dispose(); rtB.dispose(); }
    rtScene = new THREE.WebGLRenderTarget(size.x, size.y, { type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true });
    bw = Math.max(1, Math.floor(size.x / 4)); bh = Math.max(1, Math.floor(size.y / 4));
    const lo = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    rtA = new THREE.WebGLRenderTarget(bw, bh, lo);
    rtB = new THREE.WebGLRenderTarget(bw, bh, lo);
  }
  makeTargets();

  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qScene, qCam); }

  return {
    get enabled() { return enabled; },
    set enabled(v) { enabled = !!v; renderer.toneMapping = enabled ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; },
    resize() { makeTargets(); },
    render() {
      if (!enabled) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
      brightMat.uniforms.tDiffuse.value = rtScene.texture; pass(brightMat, rtA);
      blurMat.uniforms.tDiffuse.value = rtA.texture; blurMat.uniforms.dir.value.set(1 / bw, 0); pass(blurMat, rtB);
      blurMat.uniforms.tDiffuse.value = rtB.texture; blurMat.uniforms.dir.value.set(0, 1 / bh); pass(blurMat, rtA);
      compMat.uniforms.tScene.value = rtScene.texture; compMat.uniforms.tBloom.value = rtA.texture;
      pass(compMat, null);
    }
  };
})();

/* ---------- الحلقة ---------- */
let spawnT = 6, breakT = 12, hungerT = 0;
let perfT = 0, perfN = 0;
let lastT = performance.now();

/* ---------- كارت الكهرباء ---------- */
let POWER_OUT = false, ELEC_WARNED = false;
const ELEC_RATE_BASE = 0.008, ELEC_RATE_PER_PC = 0.004;

let _screenOff = null;
function screenOffTex() {
  if (_screenOff) return _screenOff;
  _screenOff = tex(64, 40, (g, w, h) => { g.fillStyle = '#05080b'; g.fillRect(0, 0, w, h); });
  return _screenOff;
}

function powerCut() {
  if (POWER_OUT) return;
  POWER_OUT = true;
  DESKOBJ.forEach(d => { if (d.tier > 0) { d.on = false; d.scr.material.map = screenOffTex(); d.scr.material.needsUpdate = true; } });
  CEIL_PANELS.forEach(p => p.material.color.setHex(0x30363b));
  if (NEON) NEON.material.color.setHex(0x3a4048);
  for (const c of CUSTS) if (c.state === 'sit') { setMood(c, 'angry'); c.t = Math.min(c.t, 2); }
  toast('الكهربا قطعت — اشحن الكارت');
  SFX.play('power');
  updateHUD();
}

let elecClock = 0;
function updateElectricity() {
  const nowMs = performance.now();
  if (!elecClock) { elecClock = nowMs; return; }
  const realDt = Math.min(2, (nowMs - elecClock) / 1000);
  elecClock = nowMs;
  if (POWER_OUT) return;
  const onN = DESKOBJ.filter(d => d.on && d.tier > 0).length;
  if (!onN) return;
  G.elec -= realDt * (ELEC_RATE_BASE + onN * ELEC_RATE_PER_PC);
  if (G.elec <= 30 && !ELEC_WARNED) { ELEC_WARNED = true; toast('الكارت قرب يخلص — اشحنه من الكاونتر'); }
  if (G.elec <= 0) { G.elec = 0; powerCut(); }
  if (G.elec > 30) ELEC_WARNED = false;
}

function topUpElec() {
  const cost = 50;
  if (G.cash < cost) { toast('مش معاك ج.م ' + cost); return; }
  G.cash -= cost;
  G.elec = Math.min(300, G.elec + 50);
  POWER_OUT = false; ELEC_WARNED = false;
  DESKOBJ.forEach(d => { if (d.tier > 0) { d.on = true; deskScreenOn(d); } });
  CEIL_PANELS.forEach(p => p.material.color.setHex(0xffe6bd));
  if (NEON) NEON.material.color.setHex(0xffffff);
  SFX.play('buy');
  toast('اتشحن ج.م 50 كهربا — الرصيد ج.م ' + Math.round(G.elec));
  updateHUD(); saveGame();
}

function newGame() {
  if (!confirm('تبدأ لعبة جديدة من الأول؟ كل التقدم هيتشال.')) return;
  try { localStorage.removeItem(SKEY); } catch (e) {}
  location.reload();
}

/* ---------- نظام اليوم ---------- */
let CLOSING = false, DAYEND = false;
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
const DAY_KEYS = [
  { t: 0.00, sun: 0.30, sunC: 0xffd2a0, amb: 1.10, hemi: 0.45, lamp: 1.35, fog: 0x2a3b4a },
  { t: 0.30, sun: 1.00, sunC: 0xfff3e0, amb: 1.55, hemi: 0.72, lamp: 0.85, fog: 0x3b5d78 },
  { t: 0.60, sun: 0.85, sunC: 0xffd39a, amb: 1.35, hemi: 0.58, lamp: 1.25, fog: 0x5c4740 },
  { t: 0.76, sun: 0.35, sunC: 0xff9a55, amb: 1.08, hemi: 0.42, lamp: 1.85, fog: 0x3a2b33 },
  { t: 0.86, sun: 0.06, sunC: 0x8a6fa8, amb: 0.95, hemi: 0.30, lamp: 2.30, fog: 0x141a26 },
  { t: 1.00, sun: 0.00, sunC: 0x6a5a8a, amb: 0.92, hemi: 0.26, lamp: 2.45, fog: 0x0e141b }
];
let lightAcc = 0;
function updateDayLight(dt) {
  lightAcc += dt;
  if (lightAcc < 0.4) return;
  lightAcc = 0;
  const t = Math.min(1, G.dayT / DAYLEN);
  let a = DAY_KEYS[0], b = DAY_KEYS[DAY_KEYS.length - 1];
  for (let i = 0; i < DAY_KEYS.length - 1; i++) {
    if (t >= DAY_KEYS[i].t && t <= DAY_KEYS[i + 1].t) { a = DAY_KEYS[i]; b = DAY_KEYS[i + 1]; break; }
  }
  const k = Math.max(0, Math.min(1, (t - a.t) / Math.max(0.0001, b.t - a.t)));
  SUN.intensity = a.sun + (b.sun - a.sun) * k;
  SUN.color.copy(_c1.setHex(a.sunC)).lerp(_c2.setHex(b.sunC), k);
  amb.intensity = a.amb + (b.amb - a.amb) * k;
  hemi.intensity = a.hemi + (b.hemi - a.hemi) * k;
  let lampI = a.lamp + (b.lamp - a.lamp) * k;
  if (POWER_OUT) lampI *= 0.12;
  l0.intensity = lampI; l1.intensity = lampI * 1.05; l2.intensity = lampI;
  const fog = _c1.setHex(a.fog).lerp(_c2.setHex(b.fog), k);
  scene.fog.color.copy(fog);
}

function endDay() {
  DAYEND = true;
  const onCount = DESKOBJ.filter(d => d.on && d.tier > 0).length;
  const elec = Math.round(8 + onCount * 4);
  const wages = G.workers * WAGE;
  const st = G.dayStats;
  const net = st.income - elec - st.orders - wages;
  G.cash += net;
  const box = document.getElementById('daysum');
  document.getElementById('dsDay').textContent = G.day;
  document.getElementById('dsInc').textContent = '+ج.م ' + Math.round(st.income);
  document.getElementById('dsElec').textContent = '-ج.م ' + elec;
  document.getElementById('dsOrd').textContent = '-ج.م ' + Math.round(st.orders);
  document.getElementById('dsWage').textContent = '-ج.م ' + wages;
  const netEl = document.getElementById('dsNet');
  netEl.textContent = (net >= 0 ? '+' : '') + 'ج.م ' + Math.round(net);
  netEl.className = net >= 0 ? 'up' : 'down';
  document.getElementById('dsCash').textContent = 'ج.م ' + Math.round(G.cash).toLocaleString('en-US');
  box.classList.add('on');
  SFX.play('cash');
  updateHUD(); saveGame();
}

function newDay() {
  document.getElementById('daysum').classList.remove('on');
  DAYEND = false; CLOSING = false;
  G.day++; G.dayT = 0;
  G.energy = 100;
  G.dayStats = { income: 0, orders: 0 };
  CRATES_IN = 0;   // كل يوم توصلك طلبية جديدة
  for (const c of CUSTS) { scene.remove(c.g); c.dead = true; }
  CUSTS.length = 0;
  DESKOBJ.forEach(d => { d.cust = null; });
  resetDirt();
  if (CRATE) { CRATE = null; detachCarry(); }
  buildCrates();
  spawnRubbish(3);
  updateHUD(); saveGame();
  toast('يوم جديد (' + G.day + ') — يلا نفتح');
}

function tick(now) {
  try { tickBody(now); } catch (e) { if (!window.__tickErr) { window.__tickErr = String(e && e.stack || e); } }
  requestAnimationFrame(tick);
}
function tickBody(now) {
  const dt = Math.min(0.06, (now - lastT) / 1000);
  lastT = now;
  updateFlashes(dt);
  try { tickOrders(dt); } catch (e) {}
  try { markTAcc += dt; if (markTAcc > 0.4) { markTAcc = 0; refreshDeskMarks(); } } catch (e) {}

  let mvx = 0, mvz = 0;
  if (!osOpen) {
    let mx = joyX, mz = joyZ;
    if (keys['w'] || keys['arrowup']) mz = 1;
    if (keys['s'] || keys['arrowdown']) mz = -1;
    if (keys['a'] || keys['arrowleft']) mx = -1;
    if (keys['d'] || keys['arrowright']) mx = 1;
    const mv = movePlayer(dt, mx, mz);
    if (mv) { mvx = mv.mvx; mvz = mv.mvz; }
  }
  updateOwner(dt, mvx, mvz);
  updateCamera3(dt);

  // زباين
  spawnT -= dt;
  if (spawnT <= 0) {
    spawnT = Math.max(2.5, 8 - G.ac * 1.2) * (0.75 + Math.random() * 0.5);
    const maxC = isMobile ? 9 : 11;
    const nightF = (G.dayT / DAYLEN) > 0.6 ? 1.4 : 1;               // ليل البطولات زباين أكتر
    const priceF = G.price <= 12 ? 1.25 : G.price <= 18 ? 1.1 : G.price <= 25 ? 0.85 : G.price <= 32 ? 0.6 : 0.4;
    const cap = Math.max(1, Math.round(Math.min(maxC, 3 + Math.floor(G.dayT / 25)) * priceF * nightF));
    if (CUSTS.length < cap && !CLOSING && !DAYEND) newCustomer();
  }
  for (let i = 0; i < MIXERS.length; i++) MIXERS[i].update(dt);
  if (FAN) FAN.rotation.y += dt * 1.9;
  AMBI.update(dt, CUSTS.filter(c => c.state === 'sit').length);
  // قياس الأداء + تخفيض الدقة تلقائياً
  perfT += dt; perfN++;
  if (perfN >= 45) {
    const avg = perfT / perfN * 1000;
    if (avg > 24 && DPR > 0.62) {
      DPR = Math.max(0.62, DPR - 0.12); applyOrientation();
    } else if (avg < 13 && DPR < DPR_CAP) {
      DPR = Math.min(DPR_CAP, DPR + 0.08); applyOrientation();
    }
    perfT = 0; perfN = 0;
  }
  if (!DAYEND) for (const c of CUSTS) updateCustomer(c, dt);
  if (!DAYEND) updateElectricity();
  updateDayLight(dt);
  updateWalkers(dt);
  updateWorkers(dt);
  // دورة اليوم
  if (!DAYEND) {
    G.dayT += dt;
    const frac = G.dayT / DAYLEN;
    if (frac > 0.84 && !CLOSING) { CLOSING = true; toast('قفلنا — الزباين بتمشي'); }
    if (frac <= 0.84 && CLOSING) CLOSING = false;
    if (G.dayT >= DAYLEN) endDay();
  }
  for (let i = CUSTS.length - 1; i >= 0; i--) if (CUSTS[i].dead) CUSTS.splice(i, 1);

  // أعطال
  breakT -= dt;
  if (breakT <= 0) {
    breakT = 25 + Math.random() * 20;
    const busy = DESKOBJ.filter(d => d.cust && !d.broken);
    if (busy.length) {
      const d = busy[(Math.random() * busy.length) | 0];
      d.broken = true;
      d.scr.material.map = tex(64, 40, g => { g.fillStyle = '#0a2a55'; g.fillRect(0, 0, 64, 40); g.fillStyle = '#fff'; g.font = '9px monospace'; g.fillText(':(', 22, 24); });
      d.scr.material.needsUpdate = true;
      SFX.play('break');
      if (d.cust) setMood(d.cust, 'angry');
      toast('جهاز باظ! روح صلّحه');
    }
  }

  // جوع
  G.hunger = Math.max(0, G.hunger - dt * 0.55);
  // طاقة: بتنزل مع الشغل، وبسرعة أكتر لو جعان أوي
  if (!DAYEND) G.energy = Math.max(0, G.energy - dt * (G.hunger <= 20 ? 0.42 : 0.21));
  hungerT += dt;
  if (hungerT > 1) { hungerT = 0; updateHUD(); }

  // زبالة جديدة بتيجي مع الوقت
  rubT -= dt;
  if (rubT <= 0) {
    rubT = 34 + Math.random() * 22;
    if (!CLOSING && !DAYEND) spawnRubbish(1);
  }

  updatePrompt();
  POST.render();
  /* الجدولة في tick */
}

/* ---------- بدء ---------- */
function init() {
  buildCafe();
  // reflection probe مرة واحدة
  try {
    const cubeRT = new THREE.WebGLCubeRenderTarget(128, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const cubeCam = new THREE.CubeCamera(0.1, 30, cubeRT);
    cubeCam.position.set(0, 1.55, -1.4);
    scene.add(cubeCam);
    cubeCam.update(renderer, scene);
    scene.remove(cubeCam);
    scene.environment = cubeRT.texture;
  } catch (e) {}
  buildStreet();
  buildHome();
  buildCrates();
  spawnRubbish(3);
  addDeskInteracts();
  setupControls();
  const had = loadGame();
  if (!had) {
    [0, 3].forEach(function (i) {
      const d = DESKOBJ[i];
      d.built = true; d.g.visible = true; d.tier = 1; d.on = true;
      if (d.mark) d.mark.visible = false;
      deskScreenOn(d);
    });
  } else if (G.name) {
    document.getElementById('start').classList.remove('on');
  }
  updateHUD();
  setInterval(saveGame, 8000);
  addEventListener('visibilitychange', saveGame);
  addEventListener('pagehide', saveGame);
  addEventListener('beforeunload', saveGame);
  mergeStatic();
  document.getElementById('loader').style.display = 'none';
  requestAnimationFrame(tick);
}
init();

/* ---------- هوك تصوير للمراجعة فقط (?shot=1) ---------- */
if (/[?&]shot/.test(location.search)) {
  const q = new URLSearchParams(location.search);
  const boot = () => {
    document.getElementById('start').classList.remove('on');
    setCafeName(G.name || 'سيبر الحارة');
    for (let i = 0; i < (q.get('empty') ? 0 : 12); i++) {
      const d = DESKOBJ[i];
      d.built = true; d.g.visible = true; if (d.mark) d.mark.visible = false; d.tier = 2; d.on = true;
      deskScreenOn(d);
    }
    const n = Math.max(1, Math.min(10, +(q.get('shot') || 2)));
    for (let i = 0; i < n; i++) {
      const c = newCustomer();
      if (c) { c.g.position.set(c.desk.seat.x, -0.4, c.desk.seat.z); sitDown(c); }
    }
    const px = +(q.get('px') || 2.6), pz = +(q.get('pz') || 1.0);
    player.x = px; player.z = pz;
    player.yaw = +(q.get('yaw') || 2.78); player.pitch = +(q.get('pitch') || -0.05);
    G.cash = 2500; updateHUD();
    if (q.get('os')) { openOS(); setTimeout(() => osApp(q.get('os')), 60); }
    for (let i = 0; i < 3; i++) makeWalker();
  };
  let tries = 0;
  const waitModel = () => { tries++; if (PERSON_READY || tries > 40) boot(); else setTimeout(waitModel, 100); };
  setTimeout(waitModel, 250);
}

// زرار التنضيف
(function(){
  const b = document.getElementById('broom');
  if (b) b.addEventListener('click', (e) => { e.stopPropagation(); toggleClean(); });
})();

// زرار الصوت
(function(){
  const b = document.getElementById('mute');
  if (!b) return;
  const paint = () => { b.textContent = SFX.isMuted() ? '🔇' : '🔊'; b.classList.toggle('off', SFX.isMuted()); };
  paint();
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasMuted = SFX.isMuted();
    toggleMute();
    if (wasMuted) SFX.play('tap');
  });
})();

/* ---------- فحص وظيفي سريع (?test=1) ---------- */
if (/[?&]test=1/.test(location.search)) {
  setTimeout(() => {
    const log = [];
    try {
      document.getElementById('start').classList.remove('on');
      SFX.init();
      G.cash = 20000; updateHUD();
      buyItem('table');
      log.push('boxes=' + BOXES.length);
      installBox(BOXES[0]);
      log.push('built=' + DESKOBJ.filter(d => d.built).length);
      buyItem('pc1');
      log.push('box=' + BOXES.length);
      installBox(BOXES[0]);
      const d0 = DESKOBJ.find(d => d.tier > 0);
      powerOn(d0);
      log.push('desk=' + d0.tier + '/' + d0.on);
      hireWorker();
      log.push('workers=' + G.workers);
      // محاكاة مباشرة: العامل لازم يوصل ويصلّح
      d0.broken = true;
      const p0 = [WORKERS[0].g.position.x, WORKERS[0].g.position.z];
      for (let i = 0; i < 800 && d0.broken; i++) updateWorkers(0.05);
      const dist = Math.hypot(WORKERS[0].g.position.x - p0[0], WORKERS[0].g.position.z - p0[1]);
      log.push('repaired=' + !d0.broken + ' moved=' + dist.toFixed(1));
      // زبون يدفع
      const c = newCustomer();
      if (c) { c.g.position.set(c.desk.seat.x, -0.4, c.desk.seat.z); sitDown(c); payCustomer(c); }
      log.push('served=' + G.served + ' cash=' + Math.round(G.cash));
      saveGame();
      log.push('save=' + !!localStorage.getItem(SKEY));
      // الألعاب
      buyGame('g1');
      log.push('games=' + (G.games || []).length + ' mult=' + gamesMult().toFixed(2));
      gamesPanel(); playMini('g1');
      log.push('mini_area=' + !!document.getElementById('mArea'));
      // التنضيف
      const dBefore = dirtLevel();
      if (DIRT.length) {
        const dt = DIRT[0];
        player.x = dt.x; player.z = dt.z + 1.2; player.yaw = 0; player.pitch = -0.9;
        camera.position.set(player.x, player.h, player.z);
        camera.rotation.set(player.pitch, player.yaw, 0);
        camera.updateMatrixWorld(true);
        const v = new THREE.Vector3(dt.x, 0.02, dt.z).project(camera);
        const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight;
        for (let i = 0; i < 12; i++) cleanAt(sx, sy);
      }
      log.push('dirt ' + dBefore.toFixed(2) + '->' + dirtLevel().toFixed(2));
      // محل المستعمل
      pawnPanel(); pawnSell();
      log.push('pawn_after=' + DESKOBJ.filter(d => d.tier > 0).length + ' cash=' + Math.round(G.cash));
      // يوم جديد + أجور
      const before = G.cash; G.dayT = DAYLEN - 0.01;
      updateWorkers(0.05);
      const ev = G.dayT + 0.05;
      log.push('dayT_rollover_logic=' + (ev >= DAYLEN));
      document.title = 'RESULT ' + log.join(' | ');
    } catch (e) { document.title = 'ERROR ' + e.message + ' :: ' + log.join(' | '); }
  }, 300);
}

/* ---------- قياس الإطارات (?fps=1) ---------- */
if (/[?&]fps=1/.test(location.search)) {
  setTimeout(() => {
    document.getElementById('start').classList.remove('on');
    setCafeName(G.name || 'سيبر الحارة');
    for (let i = 0; i < 12; i++) { const d = DESKOBJ[i]; d.built = true; d.g.visible = true; d.tier = 2; d.on = true; deskScreenOn(d); }
    for (let i = 0; i < 9; i++) { const c = newCustomer(); if (c) { c.g.position.set(c.desk.seat.x, -0.4, c.desk.seat.z); sitDown(c); } }
    G.workers = 1; spawnWorker();
    for (let i = 0; i < 3; i++) makeWalker();
    setTimeout(() => {
      const times = []; let last = performance.now();
      const collect = () => {
        const now = performance.now(); times.push(now - last); last = now;
        if (times.length < 90) requestAnimationFrame(collect);
        else {
          const avg = times.reduce((x, y) => x + y, 0) / times.length;
          const p95 = times.slice().sort((x, y) => x - y)[Math.floor(times.length * 0.95)];
          document.title = 'STAT calls=' + renderer.info.render.calls + ' tris=' + renderer.info.render.triangles +
            ' geoms=' + renderer.info.memory.geometries + ' tex=' + renderer.info.memory.textures +
            ' lights=' + scene.children.filter(o => o.isLight).length +
            ' dpr=' + DPR.toFixed(2) + ' post=' + POST.enabled + ' people=' + PERSON_READY + ' mix=' + MIXERS.length +
            ' avg=' + avg.toFixed(1) + 'ms p95=' + p95.toFixed(1) + 'ms fps=' + (1000 / avg).toFixed(0);
        }
      };
      requestAnimationFrame(collect);
    }, 2500);
  }, 400);
}

/* ---------- دمج الأشكال الثابتة: أقل draw calls ممكنة ---------- */
function mergeStatic() {
  try {
    const keep = new Set();
    if (FAN) keep.add(FAN);
    if (NEON) keep.add(NEON);
    CEIL_PANELS.forEach(p => keep.add(p));
    const TEX_OK = new Set([T.brick, T.plaster, T.floor, T.street, T.wood]);
    const buckets = new Map();
    for (const o of scene.children.slice()) {
      if (!o.isMesh || o.isSkinnedMesh) continue;
      if (keep.has(o)) continue;
      const m = o.material;
      if (!m || m.transparent) continue;
      if (m.map && !TEX_OK.has(m.map)) continue;
      if (m.isMeshBasicMaterial && m.map) continue;
      const key = m.type + '|' + (m.color ? m.color.getHexString() : '') + '|' + (m.map ? m.map.uuid : '') +
        '|' + (m.emissive ? m.emissive.getHexString() : '') + '|' + (m.emissiveIntensity || 0);
      if (!buckets.has(key)) buckets.set(key, { mat: m, geos: [] });
      buckets.get(key).geos.push(o);
    }
    let merged = 0;
    for (const { mat, geos } of buckets.values()) {
      if (geos.length < 2) continue;
      const pos = [], nor = [], uv = [];
      let ok = true;
      for (const o of geos) {
        o.updateMatrixWorld(true);
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(o.matrixWorld);
        const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
        if (!p || !u) { ok = false; g.dispose(); break; }
        for (let i = 0; i < p.count; i++) {
          pos.push(p.getX(i), p.getY(i), p.getZ(i));
          if (n) nor.push(n.getX(i), n.getY(i), n.getZ(i)); else nor.push(0, 1, 0);
          uv.push(u.getX(i), u.getY(i));
        }
        g.dispose();
      }
      if (!ok) continue;
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      bg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      bg.computeBoundingSphere();
      const mesh = new THREE.Mesh(bg, mat);
      scene.add(mesh);
      for (const o of geos) scene.remove(o);
      merged += geos.length - 1;
    }
    window.__merged = merged;
  } catch (e) { window.__mergeErr = String(e); }
}
