/* CampusLoop service worker: keeps the page and its images available offline.
   Bump VERSION whenever index.html or assets change, so phones pick up the update. */
const VERSION = 'campusloop-v6';
const PRECACHE = [
  "./",
  "index.html",
  "app.html",
  "styles.css",
  "config.js",
  "loop.js",
  "manifest.webmanifest",
  "data/feed.csv",
  "data/needz.csv",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "assets/merch-azure-hoodie.png",
  "assets/merch-azure-zipper.png",
  "assets/merch-catalogue.png",
  "assets/merch-graphite-hoodie.png",
  "assets/merch-graphite-zipper.png",
  "assets/merch-sakura-hoodie.png",
  "assets/merch-scarlet-varsity.png",
  "assets/passion-bands.webp",
  "assets/passion-blame.webp",
  "assets/passion-datadoyen.webp",
  "assets/passion-fest.png",
  "assets/passion-finnacle.webp",
  "assets/passion-kahani.jpg",
  "assets/passion-kinesis.jpg",
  "assets/passion-markwars.webp",
  "assets/passion-masque.webp",
  "assets/passion-morphe.webp",
  "assets/passion-moty.webp",
  "assets/passion-nazm.webp",
  "assets/passion-nritya.webp",
  "assets/passion-operationale.webp",
  "assets/passion-overthinking.webp",
  "assets/passion-prevent.webp",
  "assets/passion-recast.webp",
  "assets/passion-social.webp",
  "assets/passion-succession.webp",
  "assets/passion-tote.webp",
  "assets/passion-vantage.webp",
  "assets/passion-wealthwise.webp"
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).hostname.endsWith('script.google.com')) return; // logger calls go straight to Google
  // Pages: try the network first so updates show up, fall back to the saved copy offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // Live data (the feed and NEEDZ stock, from /data or a published Google Sheet):
  // always try the network so stock is current; use the last saved copy offline.
  const url = new URL(req.url);
  if (url.pathname.endsWith('.csv') || url.hostname === 'docs.google.com') {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  // Everything else (images, fonts): saved copy first, refreshed in the background.
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
