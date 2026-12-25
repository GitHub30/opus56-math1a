// 単元をまたいで使う、解答欄づくりの下請け
import { reduce, simplifyRoot } from '../lib/math.js';

export const abs = Math.abs;
export const pm = (n) => (n < 0 ? '-' : '+');
export const LE = '\\leqq ';
export const GE = '\\geqq ';

/** 等号でつないだ式。変形しても見た目が変わらないところ（A=A）は省く */
export const eqs = (...parts) => parts.filter((x, i) => i === 0 || x !== parts[i - 1]).join('=');

export function permutations(arr) {
  if (arr.length <= 1) return [arr];
  return arr.flatMap((x, i) => permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p]));
}

/** (x+a)(x-b)… の解答欄。符号が同じかっこは入れかえても正解にする */
export function factorsAsk(consts, { v = 'x', head = [] } = {}) {
  const plus = consts.filter((c) => c > 0).sort((a, b) => a - b);
  const minus = consts.filter((c) => c < 0).map(abs).sort((a, b) => a - b);
  const parts = [...head];
  plus.forEach((c) => parts.push(`{(${v}+`, { n: c }, ')}\\allowbreak '));
  minus.forEach((c) => parts.push(`{(${v}-`, { n: c }, ')}\\allowbreak '));
  const lead = head.filter((h) => typeof h === 'object').map((h) => h.n);
  const alt = [];
  permutations(plus).forEach((p) => permutations(minus).forEach((m) => alt.push([...lead, ...p, ...m])));
  return { ask: parts, alt };
}

/** n/d の解答欄（約分する。整数なら整数の解答欄） */
export function fracAsk(n, d = 1) {
  const [a, b] = reduce(n, d);
  return b === 1 ? [{ n: a }] : ['\\dfrac{', { n: a }, '}{', { n: b }, '}'];
}

/** (k√m)/d の解答欄。根号の中は最小にし、約分する */
export function surdAsk(k, m, d = 1) {
  const [s, q] = simplifyRoot(m);
  const [a, b] = reduce(k * s, d);
  if (q === 1) return fracAsk(a, b);
  const lead = abs(a) === 1 ? (a < 0 ? ['-'] : []) : [{ n: a }];
  const top = [...lead, '\\sqrt{', { n: q }, '}'];
  return b === 1 ? top : ['\\dfrac{', ...top, '}{', { n: b }, '}'];
}
