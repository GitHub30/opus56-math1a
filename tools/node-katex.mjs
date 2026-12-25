// Node で vendor の KaTeX（UMD）を読み込む
import { readFileSync } from 'node:fs';

export function loadKatex() {
  const code = readFileSync(new URL('../vendor/katex/katex.min.js', import.meta.url), 'utf8');
  const module = { exports: {} };
  new Function('module', 'exports', 'define', code)(module, module.exports, undefined);
  const k = module.exports.default || module.exports;
  globalThis.katex = k;
  return k;
}
