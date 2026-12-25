// アイコンと共有用の画像を PNG にする（Playwright が必要）: node tools/icons.mjs
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = (name) => fileURLToPath(new URL(`../assets/icons/${name}`, import.meta.url));
const b = await chromium.launch();
const page = await b.newPage();
const icon = async (src, size, name) => {
  const svg = await readFile(out(src), 'utf8');
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: out(name), omitBackground: true });
};
await icon('icon.svg', 48, 'icon-48.png');
await icon('icon-full.svg', 180, 'icon-180.png'); // iPhone は角を自動で丸める
await icon('icon.svg', 192, 'icon-192.png');
await icon('icon.svg', 512, 'icon-512.png');
await icon('icon-full.svg', 512, 'icon-maskable.png');

const server = await serve(8199);
await page.setViewportSize({ width: 1200, height: 630 });
await page.goto('http://localhost:8199/tools/ogp.html');
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: out('ogp.png') });
await b.close();
server.close();
