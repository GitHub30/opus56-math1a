// npm run sw でつくったファイル。直接書きかえないこと（元は tools/build-sw.mjs）
const CACHE = 'math1a-route-3e42ebc655ce';
const FILES = [
  "./",
  "manifest.webmanifest",
  "css/app.css",
  "css/base.css",
  "js/app.js",
  "js/core/day.js",
  "js/core/diagnose.js",
  "js/core/drill.js",
  "js/core/problem.js",
  "js/core/rng.js",
  "js/core/route.js",
  "js/core/srs.js",
  "js/core/store.js",
  "js/lib/fig.js",
  "js/lib/math.js",
  "js/lib/tex.js",
  "js/skills/c-count.js",
  "js/skills/common.js",
  "js/skills/d-data.js",
  "js/skills/g-geometry.js",
  "js/skills/index.js",
  "js/skills/n-numbers.js",
  "js/skills/p-prob.js",
  "js/skills/q-quadratic.js",
  "js/skills/s-logic.js",
  "js/skills/t-trig.js",
  "js/skills/z-integer.js",
  "js/theme.js",
  "js/ui/keypoints.js",
  "js/ui/kit.js",
  "js/ui/map.js",
  "js/ui/pages/book.js",
  "js/ui/pages/check.js",
  "js/ui/pages/home.js",
  "js/ui/pages/review.js",
  "js/ui/pages/settings.js",
  "js/ui/pages/start.js",
  "js/ui/pages/station.js",
  "js/ui/pages/test.js",
  "js/ui/problem.js",
  "js/ui/shell.js",
  "js/ui/widgets.js",
  "vendor/katex/fonts/KaTeX_AMS-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Main-Bold.woff2",
  "vendor/katex/fonts/KaTeX_Main-Italic.woff2",
  "vendor/katex/fonts/KaTeX_Main-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Math-Italic.woff2",
  "vendor/katex/fonts/KaTeX_Size1-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size2-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size3-Regular.woff2",
  "vendor/katex/fonts/KaTeX_Size4-Regular.woff2",
  "vendor/katex/katex.min.css",
  "vendor/katex/katex.min.js",
  "vendor/preact/htm-preact.mjs",
  "assets/fonts/BIZUDPGothic-Bold.woff2",
  "assets/fonts/BIZUDPGothic-Regular.woff2",
  "assets/icons/icon-180.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-48.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable.png",
  "assets/icons/icon.svg"
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // 古い版と新しい版のファイルがまざらないように、ブラウザの一時保存を通さずに取る
      await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith('math1a-route-') && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(request.mode === 'navigate' ? './' : request, { ignoreSearch: true });
      return hit || fetch(request);
    })(),
  );
});
