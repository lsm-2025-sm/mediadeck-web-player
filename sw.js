/**
 * sw.js - MediaDeck 离线外壳缓存 Service Worker
 * 仅缓存同源静态程序代码（HTML/CSS/JS/图标），不上传也不缓存用户任何视频、图片或剪辑产物。
 */
const CACHE_NAME = 'mediadeck-shell-v3';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './vendor/hls.js-1.5.17/hls.min.js',
  './catalog.js',
  './player.js',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png'
];
const shellUrls = new Set(APP_SHELL.map((path) => new URL(path, self.location.href).href));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('mediadeck-shell-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (!shellUrls.has(req.url)) return;

  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.open(CACHE_NAME).then((cache) => cache.match(req)))
  );
});
