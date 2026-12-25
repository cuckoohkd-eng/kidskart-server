'use strict';
// ===== 꼬마 놀이터 PWA 고속 캐시 (아이폰/웹 앱 실행 속도 향상) =====
const CACHE_NAME = 'kidskart-pwa-v2';
const CORE_URLS = [
  './',
  './index.html',
  './city.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './three.min.js',
  './city-core.js',
  './city-world.js',
  './city-play.js',
  './city-net.js',
  './city-upgrade.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((c) => c.addAll(CORE_URLS).catch(() => {})).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 외부 CDN, WebSocket, API 등은 그대로 통과
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;

  // HTML은 네트워크 우선 (최신 업데이트 반영), JS/GLB/이미지는 캐시 우선 + 백그라운드 갱신
  const isDoc = req.mode === 'navigate' || url.pathname.endsWith('.html');
  if (isDoc) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) caches.open(CACHE_NAME).then((c) => c.put(req, res.clone())).catch(() => {});
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res.ok) caches.open(CACHE_NAME).then((c) => c.put(req, res.clone())).catch(() => {});
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
