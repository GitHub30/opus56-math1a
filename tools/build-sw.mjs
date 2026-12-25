// sw.js（オフライン用）と、index.html の先読みの一覧をつくりなおす。
// js/ css/ vendor/ assets/ index.html のどれかを変えたら、公開する前に実行する: npm run sw
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(ROOT + f);
const walk = (dir) =>
  readdirSync(ROOT + dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]))
    .sort();

/** 端末に保存しておくファイル */
export const files = () => [
  'index.html',
  'manifest.webmanifest',
  ...walk('css'),
  ...walk('js'),
  ...walk('vendor').filter((f) => /\.(m?js|css|woff2)$/.test(f)),
  ...walk('assets').filter((f) => /\.(woff2|svg|png)$/.test(f) && !/ogp|icon-full/.test(f)),
];

const MARK = /(<!-- 先読み -->\n)[\s\S]*?(<!-- \/先読み -->)/;

/** 画面に必要なプログラムを、最初にまとめて読み込ませる */
export function indexHtml() {
  const mods = ['vendor/preact/htm-preact.mjs', ...walk('js').filter((f) => f !== 'js/theme.js')];
  const old = read('index.html').toString();
  if (!MARK.test(old)) throw new Error('index.html に「先読み」の目印がありません');
  return old.replace(MARK, (_, a, b) => a + mods.map((f) => `<link rel="modulepreload" href="${f}">\n`).join('') + b);
}

export function swJs(html = indexHtml()) {
  const list = files();
  const hash = createHash('sha256');
  list.forEach((f) => hash.update(f).update(f === 'index.html' ? html : read(f)));
  const version = hash.digest('hex').slice(0, 12);
  return `// npm run sw でつくったファイル。直接書きかえないこと（元は tools/build-sw.mjs）
const CACHE = 'math1a-route-${version}';
const FILES = ${JSON.stringify(['./', ...list.filter((f) => f !== 'index.html')], null, 2)};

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
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = indexHtml();
  writeFileSync(`${ROOT}index.html`, html);
  writeFileSync(`${ROOT}sw.js`, swJs(html));
  const size = files().reduce((n, f) => n + read(f).length, 0);
  console.log(`sw.js: ${files().length}ファイル, ${(size / 1024).toFixed(0)} KB`);
}
