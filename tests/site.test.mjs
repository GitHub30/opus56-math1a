// 公開するファイルがそろっているかの検査
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { files, indexHtml, swJs } from '../tools/build-sw.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(join(ROOT, f), 'utf8');
const js = files().filter((f) => f.startsWith('js/'));

test('sw.js と index.html の一覧が最新（ちがうときは npm run sw）', () => {
  assert.equal(read('index.html'), indexHtml());
  assert.equal(read('sw.js'), swJs());
});

test('読み込むファイルがすべてあり、保存する一覧にも入っている', () => {
  const list = new Set(files());
  for (const f of js) {
    for (const [, to] of read(f).matchAll(/(?:from|import)\s+'(\.[^']+)'/g)) {
      const path = normalize(join(dirname(f), to));
      assert.ok(list.has(path), `${f} → ${path}`);
    }
  }
  for (const [, to] of read('index.html').matchAll(/(?:src|href)="(?!https?:)([^"]+)"/g)) assert.ok(existsSync(join(ROOT, to)), `index.html → ${to}`);
  for (const css of files().filter((f) => f.endsWith('.css'))) {
    for (const [, to] of read(css).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) {
      const path = normalize(join(dirname(css), to));
      assert.ok(list.has(path), `${css} → ${path}`);
    }
  }
  for (const icon of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(list.has(icon.src), icon.src);
});

test('使っている文字が、すべてフォントに入っている（ないときは tools/subset-fonts.py）', () => {
  const have = new Set(read('assets/fonts/chars.txt'));
  for (const f of ['index.html', 'manifest.webmanifest', ...js]) {
    const lack = [...new Set(read(f))].filter((c) => c.codePointAt(0) > 0x7e && !have.has(c));
    assert.deepEqual(lack, [], f);
  }
});

test('外のサイトから何も読み込まない', () => {
  for (const f of [...js, 'css/app.css', 'css/base.css']) {
    const urls = [...read(f).matchAll(/https?:\/\/[^\s'"`)<]+/g)].map((m) => m[0]);
    assert.deepEqual(urls.filter((u) => !u.startsWith('https://github.com/GitHub30/')), [], f);
  }
  assert.match(read('index.html'), /default-src 'self'/);
});

test('ライセンスの文書を同梱している', () => {
  for (const f of ['vendor/katex/LICENSE', 'vendor/preact/LICENSE', 'assets/fonts/OFL.txt']) assert.ok(read(f).length > 500, f);
  assert.ok(readdirSync(join(ROOT, 'vendor')).every((d) => existsSync(join(ROOT, 'vendor', d, 'LICENSE'))));
});
