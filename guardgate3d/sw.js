/* حارس البوابة 3D — offline shell + fresh code */
const V = 'gg3d-v4';
const SHELL = ['./','index.html','game.js','three.js','man2tee.glb','woman2.glb','woman2sweat.glb',
  'assets/ped1.glb','assets/ped2.glb','assets/ped3.glb','assets/env_small.hdr',
  'assets/asp_d.jpg','assets/asp_n.jpg','assets/asp_r_s.jpg','assets/con_d_s.jpg','assets/con_r_s.jpg',
  'assets/met_d_s.jpg','assets/met_n_s.jpg','assets/met_r_s.jpg',
  'gg-theme.css','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const fresh = /\.(html|js|webmanifest)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (fresh) {
    e.respondWith(fetch(req).then(r => {
      const cp = r.clone();
      caches.open(V).then(c => c.put(req, cp)).catch(() => {});
      return r;
    }).catch(() => caches.match(req)));
  } else {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      const cp = r.clone();
      caches.open(V).then(c => c.put(req, cp)).catch(() => {});
      return r;
    })));
  }
});
