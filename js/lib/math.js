// 整数・分数・根号の計算と、TeX への整形
export const r = String.raw;

export const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
export const mod = (a, m) => ((a % m) + m) % m;
export const isSquare = (n) => n >= 0 && Number.isInteger(Math.sqrt(n));
export const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
export const sum = (arr) => arr.reduce((s, x) => s + x, 0);

export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
export const nPr = (n, k) => {
  let v = 1;
  for (let i = 0; i < k; i++) v *= n - i;
  return v;
};
export const nCr = (n, k) => (k < 0 || k > n ? 0 : Math.round(nPr(n, k) / fact(k)));

/** √n = k√m（m は平方因子をもたない） */
export function simplifyRoot(n) {
  let k = 1;
  let m = n;
  for (let i = 2; i * i <= m; i++) {
    while (m % (i * i) === 0) {
      m /= i * i;
      k *= i;
    }
  }
  return [k, m];
}

/** 既約分数 [分子, 分母]（分母は正） */
export function reduce(n, d) {
  if (d < 0) [n, d] = [-n, -d];
  const g = gcd(n, d) || 1;
  return [n / g, d / g];
}

/** 素因数分解 [[p, e], ...] */
export function factorize(n) {
  const out = [];
  for (let p = 2; p * p <= n; p++) {
    let e = 0;
    while (n % p === 0) {
      n /= p;
      e++;
    }
    if (e) out.push([p, e]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}

// ---- TeX への整形 ------------------------------------------------------

/** 既約分数の TeX。整数になれば整数で返す */
export function fr(n, d = 1) {
  const [a, b] = reduce(n, d);
  if (b === 1) return String(a);
  return `${a < 0 ? '-' : ''}\\dfrac{${Math.abs(a)}}{${b}}`;
}
/** 約分しない分数 */
export const rawFr = (n, d) => `\\dfrac{${n}}{${d}}`;
/** 負の数にかっこをつける */
export const par = (n) => (Number(n) < 0 ? `(${n})` : String(n));
/** 符号つき（続きの項として書く） +3 / -3 */
export const sg = (n) => (n < 0 ? `-${Math.abs(n)}` : `+${n}`);
/** 係数つき先頭項 3x / -x / x */
export function co(n, v) {
  if (n === 0) return '0';
  if (n === 1) return v;
  if (n === -1) return `-${v}`;
  return `${n}${v}`;
}
/** 係数つき続きの項 +3x / -x / 空（0のとき） */
export function sco(n, v) {
  if (n === 0) return '';
  return n < 0 ? co(n, v) : `+${co(n, v)}`;
}
/** 多項式。poly([1,-3,2]) → x^2-3x+2 */
export function poly(coefs, v = 'x') {
  const deg = coefs.length - 1;
  let out = '';
  coefs.forEach((c, i) => {
    if (c === 0) return;
    const p = deg - i;
    if (p === 0) {
      out += out ? sg(c) : String(c);
      return;
    }
    const mono = p === 1 ? v : `${v}^${p > 9 ? `{${p}}` : p}`;
    out += out ? sco(c, mono) : co(c, mono);
  });
  return out || '0';
}
/** k√m を簡単にした TeX。root(1, 12) → 2\sqrt{3} */
export function root(k, m) {
  if (k === 0 || m === 0) return '0';
  const [s, q] = simplifyRoot(m);
  const c = k * s;
  if (q === 1) return String(c);
  return `${c === 1 ? '' : c === -1 ? '-' : c}\\sqrt{${q}}`;
}
/** (k√m)/d の TeX */
export function rootFr(k, m, d = 1) {
  const [s, q] = simplifyRoot(m);
  const [a, b] = reduce(k * s, d);
  if (q === 1) return fr(a, b);
  const top = `${Math.abs(a) === 1 ? '' : Math.abs(a)}\\sqrt{${q}}`;
  const sign = a < 0 ? '-' : '';
  return b === 1 ? `${sign}${top}` : `${sign}\\dfrac{${top}}{${b}}`;
}
/** x - p の形。shift('x', 3) → x-3, shift('x', 0) → x */
export const minus = (v, p) => (p === 0 ? v : `${v}${sg(-p)}`);
/** a(x-p)^2+q */
export function vertexForm(a, p, q, v = 'x') {
  const base = p === 0 ? `${v}^2` : `(${minus(v, p)})^2`;
  return `${co(a, base)}${q ? sg(q) : ''}`;
}

export const nCrTex = (n, k) => `{}_{${n}}\\mathrm{C}_{${k}}`;
export const nPrTex = (n, k) => `{}_{${n}}\\mathrm{P}_{${k}}`;
/** 連立・場合分け */
export const cases = (...rows) => `\\begin{cases}${rows.join('\\\\[2pt]')}\\end{cases}`;
/** 等号をそろえた複数行 */
export const lines = (...rows) => `\\begin{aligned}${rows.join('\\\\[3pt]')}\\end{aligned}`;
