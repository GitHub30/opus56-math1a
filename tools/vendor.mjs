// 依存ライブラリを vendor/ に取り込む（更新するときだけ使う）
//   npm install --no-save katex htm preact && node tools/vendor.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const nm = process.argv[2] || 'node_modules';
const KEEP = ['KaTeX_AMS-Regular', 'KaTeX_Main-Regular', 'KaTeX_Main-Bold', 'KaTeX_Main-Italic', 'KaTeX_Math-Italic', 'KaTeX_Size1-Regular', 'KaTeX_Size2-Regular', 'KaTeX_Size3-Regular', 'KaTeX_Size4-Regular'];

mkdirSync('vendor/katex/fonts', { recursive: true });
mkdirSync('vendor/preact', { recursive: true });
let css = readFileSync(`${nm}/katex/dist/katex.min.css`, 'utf8');
css = css.replace(/@font-face\{[^}]*\}/g, (block) => {
  const name = block.match(/fonts\/([\w-]+)\.woff2/)[1];
  if (!KEEP.includes(name)) return '';
  copyFileSync(`${nm}/katex/dist/fonts/${name}.woff2`, `vendor/katex/fonts/${name}.woff2`);
  return block.replace(/,url\([^)]*\.(?:woff|ttf)\) format\("[a-z]+"\)/g, '');
});
writeFileSync('vendor/katex/katex.min.css', css);
copyFileSync(`${nm}/katex/dist/katex.min.js`, 'vendor/katex/katex.min.js');
copyFileSync(`${nm}/katex/LICENSE`, 'vendor/katex/LICENSE');
copyFileSync(`${nm}/htm/preact/standalone.module.js`, 'vendor/preact/htm-preact.mjs');
writeFileSync(
  'vendor/preact/LICENSE',
  `htm-preact.mjs は htm と Preact を1ファイルにまとめた配布物です。\n\n===== Preact =====\n${readFileSync(`${nm}/preact/LICENSE`, 'utf8')}\n===== htm =====\n${readFileSync(`${nm}/htm/LICENSE`, 'utf8')}`,
);
console.log('vendor/ を更新しました');
