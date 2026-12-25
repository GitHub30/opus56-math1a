// 図形と計量（三角比）
import { r, gcd, fr, sg, sco, root, rootFr, reduce, simplifyRoot, isSquare } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { Geo, triBySides, unitCircle, table } from '../lib/fig.js';
import { abs, GE, LE, fracAsk, surdAsk, eqs } from './common.js';

const RAD = Math.PI / 180;
const deg = (d) => `${d}^\\circ`;

// 有名角の値を (k√m)/d で持つ
const SIN = { 0: [0, 1, 1], 30: [1, 1, 2], 45: [1, 2, 2], 60: [1, 3, 2], 90: [1, 1, 1], 120: [1, 3, 2], 135: [1, 2, 2], 150: [1, 1, 2], 180: [0, 1, 1] };
const COS = { 0: [1, 1, 1], 30: [1, 3, 2], 45: [1, 2, 2], 60: [1, 1, 2], 90: [0, 1, 1], 120: [-1, 1, 2], 135: [-1, 2, 2], 150: [-1, 3, 2], 180: [-1, 1, 1] };
const TAN = { 0: [0, 1, 1], 30: [1, 3, 3], 45: [1, 1, 1], 60: [1, 3, 1], 120: [-1, 3, 1], 135: [-1, 1, 1], 150: [-1, 3, 3], 180: [0, 1, 1] };
const FN = { sin: SIN, cos: COS, tan: TAN };
const TeX = { sin: '\\sin', cos: '\\cos', tan: '\\tan' };
const val = ([k, m, d]) => (k * Math.sqrt(m)) / d;
const show = ([k, m, d]) => rootFr(k, m, d);
const showP = (v) => (v[0] < 0 ? `\\left(${show(v)}\\right)` : show(v));

/** 三角形の図。labels: { a, b, c, A, B, C } は辺と角に書く文字 */
function triFig(a, b, c, lab = {}, opt = {}) {
  const g = new Geo(triBySides(a, b, c), { maxH: 190, ...opt }).poly('ABC').name({ A: 0, B: 0, C: 0 });
  if (lab.a) g.len('B', 'C', lab.a);
  if (lab.b) g.len('C', 'A', lab.b);
  if (lab.c) g.len('A', 'B', lab.c);
  const cosOf = (x, y, z) => (y * y + z * z - x * x) / (2 * y * z);
  const mark = (name, t, cos) => t && g.ang(name, t === true ? '' : t, cos < -0.4 ? { rad: 10 } : {});
  // 平たい三角形では、角度の文字が底辺に重なるので印だけにする
  const h = triBySides(a, b, c).A[1];
  const flat = h * Math.min(248 / a, 138 / h) < 46;
  mark('BAC', lab.A && flat ? true : lab.A, cosOf(a, b, c));
  mark('ABC', lab.B, cosOf(b, c, a));
  mark('ACB', lab.C, cosOf(c, a, b));
  return g;
}
const TRI = r`\triangle\mathrm{ABC}`;
const third = (b, c, A) => Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(A * RAD));

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];

/** 円に内接する四角形で、対角線 BD と cosA がきれいになる4辺 */
let quads;
function niceQuads() {
  if (quads) return quads;
  quads = [];
  for (let a = 2; a <= 8; a++)
    for (let b = 2; b <= 8; b++)
      for (let c = 2; c <= 8; c++)
        for (let d = 2; d <= 8; d++) {
          const num = a * a + d * d - b * b - c * c;
          const den = 2 * (a * d + b * c);
          if (num === 0 || abs(num) >= den) continue;
          const [n, m] = reduce(num, den);
          const bd2 = (a * a + d * d) * m - 2 * a * d * n;
          if (m > 9 || bd2 % m) continue;
          if (simplifyRoot(bd2 / m)[1] <= 11 && a + d > b + c) quads.push({ a, b, c, d, n, m, bd2: bd2 / m });
        }
  return quads;
}

export default {
  id: 'T',
  name: '図形と計量',
  sub: '数学I',
  skills: [
    {
      id: 'T01',
      title: '三角比の定義',
      short: '三角比',
      min: 3,
      core: true,
      req: ['N06'],
      key: [r`\small\sin A=\frac{\text{対辺}}{\text{斜辺}}\ \ \cos A=\frac{\text{隣辺}}{\text{斜辺}}\ \ \tan A=\frac{\text{対辺}}{\text{隣辺}}`],
      keyFig: () =>
        new Geo({ A: [0, 0], C: [4, 0], B: [4, 2.6] }, { w: 280, maxH: 190 })
          .poly('ABC').right('ACB').ang('BAC').name({ A: 0, B: 0, C: 0 })
          .len('A', 'B', r`\text{斜辺}`).len('B', 'C', r`\text{対辺}`).len('A', 'C', r`\text{隣辺}`)
          .done('直角三角形の斜辺・対辺・隣辺'),
      how: [
        r`直角を右下、考える角 $A$ を左下に置く。斜辺は直角の向かい、対辺は角 $A$ の向かい、残りが隣辺。`,
        r`2辺がわかれば、三平方の定理で残りの1辺を出してから比をとる。`,
      ],
      miss: r`図の向きが変わっても、まず「直角」と「考える角」を見つける。上にある辺が対辺とは限らない。`,
      gen(R, lv) {
        if (lv === 1) {
          const [p0, q0, h] = R.pick(TRIPLES);
          const [p, q] = R.bool() ? [p0, q0] : [q0, p0]; // p: Aの対辺, q: 隣辺
          const k = h <= 13 ? R.pick([1, 1, 2]) : 1;
          const rot = R.bool();
          const at = R.pick(['A', 'B']);
          const pts = rot ? { A: [0, q], C: [0, 0], B: [p, 0] } : { A: [0, 0], C: [q, 0], B: [q, p] };
          const [opp, adj] = at === 'A' ? [p, q] : [q, p];
          const g = new Geo(pts, { maxH: 200 }).poly('ABC').right('ACB').name({ A: 0, B: 0, C: 0 });
          g.len('B', 'C', String(p * k)).len('C', 'A', String(q * k)).len('A', 'B', String(h * k));
          g.ang(at === 'A' ? 'BAC' : 'ABC');
          return {
            q: r`図の直角三角形で、角 $${at}$ の三角比を求めよ。`,
            fig: g.done('直角三角形'),
            ask: mk`\sin ${at}=\dfrac{${opp}}{${h}},\ \cos ${at}=\dfrac{${adj}}{${h}},\ \tan ${at}=\dfrac{${opp}}{${adj}}`,
            traps: [[[adj, h, opp, h, adj, opp], r`対辺と隣辺が逆です。角 $${at}$ の「向かい」にある辺が対辺です。`]],
            sol: [
              r`斜辺は直角の向かいの $${h * k}$`,
              r`角 $${at}$ の向かいにある対辺は $${opp * k}$、残りの隣辺は $${adj * k}$`,
              k > 1 ? r`比をとって約分する。$$\sin ${at}=\dfrac{${opp * k}}{${h * k}}=${fr(opp, h)}$$$\cos ${at},\ \tan ${at}$ も同じように求める。` : r`それぞれの比をとればよい。`,
            ],
            v: { opp, adj, hyp: h },
          };
        }
        if (R.next() < 0.4) {
          const [p, q, h] = R.pick(TRIPLES.slice(0, 3));
          const [opp, adj] = R.bool() ? [p, q] : [q, p];
          const k = R.int(2, h > 10 ? 3 : 5);
          const giveSin = R.bool();
          return {
            q: r`$\angle\mathrm C=90^\circ$ の直角三角形 $\mathrm{ABC}$ で、$\mathrm{AB}=${h * k},\ ${giveSin ? `\\sin A=${fr(opp, h)}` : `\\cos A=${fr(adj, h)}`}$ のとき、残りの2辺の長さを求めよ。`,
            ask: mk`\mathrm{BC}=${opp * k},\quad \mathrm{AC}=${adj * k}`,
            traps: [[[adj * k, opp * k], r`$\mathrm{BC}$ は角 $A$ の対辺（$\sin$）、$\mathrm{AC}$ は隣辺（$\cos$）です。`]],
            sol: [
              r`$\angle\mathrm C=90^\circ$ なので斜辺は $\mathrm{AB}=${h * k}$`,
              giveSin
                ? r`$\mathrm{BC}=\mathrm{AB}\sin A=${h * k}\times${fr(opp, h)}=${opp * k}$`
                : r`$\mathrm{AC}=\mathrm{AB}\cos A=${h * k}\times${fr(adj, h)}=${adj * k}$`,
              r`三平方の定理より $$\sqrt{${h * k}^2-${(giveSin ? opp : adj) * k}^2}=${(giveSin ? adj : opp) * k}$$`,
            ],
            solFig: new Geo({ A: [0, 0], C: [adj, 0], B: [adj, opp] }, { maxH: 180 }).poly('ABC').right('ACB').ang('BAC').len('A', 'B', String(h * k)).len('B', 'C', String(opp * k)).len('A', 'C', String(adj * k)).name({ A: 0, B: 0, C: 0 }).done('直角三角形'),
            v: { opp: opp * k, adj: adj * k, hyp: h * k },
          };
        }
        const [p, h] = R.until(() => [R.int(1, 5), R.int(2, 7)], ([x, y]) => x < y && gcd(x, y) === 1 && !isSquare(y * y - x * x));
        const m = h * h - p * p;
        return {
          q: r`図の直角三角形で、角 $A$ の三角比を求めよ。`,
          fig: new Geo({ A: [0, 0], C: [Math.sqrt(m), 0], B: [Math.sqrt(m), p] }, { maxH: 190 }).poly('ABC').right('ACB').ang('BAC').len('A', 'B', String(h)).len('B', 'C', String(p)).name({ A: 0, B: 0, C: 0 }).done('直角三角形'),
          ask: [
            ['\\sin A=', ...fracAsk(p, h), ',\\quad\\cos A=', ...surdAsk(1, m, h)],
            ['\\tan A=', ...surdAsk(p, m, m)],
          ],
          sol: [
            r`まず残りの辺を三平方の定理で求める。$$\mathrm{AC}=\sqrt{${h}^2-${p}^2}=\sqrt{${m}}${root(1, m) === `\\sqrt{${m}}` ? '' : `=${root(1, m)}`}$$`,
            r`$$\sin A=${fr(p, h)},\quad\cos A=${rootFr(1, m, h)}$$`,
            r`$\tan A$ は分母を有理化する。$$\tan A=\dfrac{${p}}{${root(1, m)}}=${rootFr(p, m, m)}$$`,
          ],
          v: { opp: p, adj: Math.sqrt(m), hyp: h },
        };
      },
    },

    {
      id: 'T02',
      title: '有名角と鈍角の三角比',
      short: '有名角',
      min: 5,
      core: true,
      req: ['T01'],
      widget: 'unit',
      key: [
        r`\begin{array}{c|ccc}&30^\circ&45^\circ&60^\circ\\\hline\sin&\frac12&\frac{\sqrt2}{2}&\frac{\sqrt3}{2}\\[3pt]\cos&\frac{\sqrt3}{2}&\frac{\sqrt2}{2}&\frac12\\[3pt]\tan&\frac{\sqrt3}{3}&1&\sqrt3\end{array}`,
      ],
      how: [
        r`半径 $1$ の円の上の点で考える。**$\cos\theta$ は $x$ 座標、$\sin\theta$ は $y$ 座標、$\tan\theta$ は傾き**。`,
        r`鈍角は $y$ 軸で折り返した角と同じ大きさ。左側にあるので $\cos$ と $\tan$ だけがマイナスになる。`,
      ],
      miss: r`$\frac{\sqrt2}{2}$ は $\frac{1}{\sqrt2}$、$\frac{\sqrt3}{3}$ は $\frac{1}{\sqrt3}$ と同じ値。`,
      gen(R, lv) {
        if (lv === 1) {
          const fn = R.pick(['sin', 'cos', 'cos', 'tan']);
          const d = R.pick(fn === 'tan' ? [30, 60, 120, 135, 150] : [30, 45, 60, 120, 120, 135, 150, 150]);
          const v = FN[fn][d];
          const ref = d > 90 ? 180 - d : d;
          const right = show(v);
          const neg = show([-v[0], v[1], v[2]]);
          const other = fn === 'sin' ? COS[d] : fn === 'cos' ? SIN[d] : TAN[d === 135 ? 60 : 90 - ref];
          const cands = [
            [neg, d > 90 ? (fn === 'sin' ? r`$${d}^\circ$ の点は $x$ 軸より上にあるので、$\sin$（$y$ 座標）は正です。` : r`$${d}^\circ$ の点は左側にあるので、$${TeX[fn]}$ は負です。`) : r`$${d}^\circ$ は鋭角なので、三角比はすべて正です。`],
            [show(other), fn === 'tan' ? r`$\tan$ は「傾き」です。角が大きい（$90^\circ$ に近い）ほど急になります。` : r`$\sin$ と $\cos$ を取りちがえています。$\cos$ が $x$ 座標、$\sin$ が $y$ 座標です。`],
            [show([-other[0], other[1], other[2]]), r`単位円をかいて、点の座標をたしかめましょう。`],
            [show([1, 2, 2]), r`$\frac{\sqrt2}{2}$ が出るのは $45^\circ$ と $135^\circ$ です。`],
            [show([1, 1, 2]), r`単位円をかいて、点の座標をたしかめましょう。`],
            [show([1, 3, 2]), r`単位円をかいて、点の座標をたしかめましょう。`],
          ];
          const seen = new Set([right]);
          const wrong = cands.filter(([t]) => !seen.has(t) && seen.add(t)).slice(0, 3);
          return {
            q: r`$${TeX[fn]}${deg(d)}$ の値はどれか。`,
            pick: [`$${right}$`, ...wrong.map(([t, w]) => [`$${t}$`, w])],
            sol: [
              d > 90
                ? r`単位円で $${deg(d)}$ の点は、$${deg(ref)}$ の点を $y$ 軸で折り返した位置にある。大きさは $${deg(ref)}$ と同じ。`
                : r`単位円で $${deg(d)}$ の点の座標を考える。`,
              { sin: r`$\sin$ は $y$ 座標`, cos: r`$\cos$ は $x$ 座標${d > 90 ? '。左側なので負' : ''}`, tan: r`$\tan$ は傾き${d > 90 ? '。右下がりなので負' : ''}` }[fn] + r`。よって $$${TeX[fn]}${deg(d)}=${right}$$`,
            ],
            solFig: unitCircle([{ deg: d, t: `(${tf(COS[d])},\\,${tf(SIN[d])})`, px: '', py: '' }]),
            v: { fn, d, value: val(v) },
          };
        }
        const A = [30, 45, 60, 120, 135, 150];
        const forms = [
          () => {
            const [a, b] = [R.pick(A), R.pick(A)];
            return { terms: [[1, ['sin', a], ['cos', b]], [1, ['cos', a], ['sin', b]]] };
          },
          () => {
            const [a, b] = [R.pick(A), R.pick(A)];
            return { terms: [[1, ['cos', a], ['cos', b]], [-1, ['sin', a], ['sin', b]]] };
          },
          () => {
            const [a, b] = [R.pick(A), R.pick(A)];
            return { terms: [[1, ['sin', a], ['sin', a]], [R.sign(), ['cos', b], ['cos', b]]] };
          },
          () => ({ terms: [[1, ['tan', R.pick([30, 60, 120, 150])], ['tan', R.pick([30, 60, 120, 150])]], [R.sign(), ['sin', R.pick([30, 90, 150])]]] }),
          () => ({ terms: [[1, ['sin', R.pick([30, 90, 150])]], [R.sign(), ['cos', R.pick([60, 120, 180])]], [R.sign(), ['tan', R.pick([45, 135])]]] }),
        ];
        const f = R.until(
          () => {
            const o = R.pick(forms)();
            const total = o.terms.reduce((s, [c, ...fs]) => s + c * fs.reduce((p, [n, d]) => p * val(FN[n][d]), 1), 0);
            return { ...o, total };
          },
          ({ total }) => [1, 2, 3, 4].some((q) => abs(total * q - Math.round(total * q)) < 1e-9) && abs(total) > 1e-9,
        );
        const q = [1, 2, 3, 4].find((k) => abs(f.total * k - Math.round(f.total * k)) < 1e-9);
        const p = Math.round(f.total * q);
        const same = (fs) => fs.length === 2 && fs[0][0] === fs[1][0] && fs[0][1] === fs[1][1];
        const lhs = f.terms.map(([c, ...fs], i) => `${c < 0 ? '-' : i ? '+' : ''}${same(fs) ? `\\${fs[0][0]}^2${deg(fs[0][1])}` : fs.map(([n, d]) => `\\${n}${deg(d)}`).join('\\,')}`).join('');
        const rhs = f.terms
          .map(([c, ...fs], i) => `${c < 0 ? '-' : i ? '+' : ''}${same(fs) ? `\\left(${show(FN[fs[0][0]][fs[0][1]])}\\right)^2` : fs.map(([n, d], j) => (j || i || c < 0 ? showP(FN[n][d]) : show(FN[n][d]))).join('\\times')}`)
          .join('');
        const each = f.terms.map(([c, ...fs]) => reduceSurd(fs.map(([n, d]) => FN[n][d]), c));
        return {
          q: r`次の式の値を求めよ。$$${lhs}$$`,
          ask: ['\\text{値は }', ...fracAsk(p, q)],
          sol: [
            r`それぞれの値を代入する。$$${rhs}$$`,
            r`$$=${each.map((v, i) => { const t = show(v); return i ? (v[0] < 0 ? t : `+${t}`) : t; }).join('')}=${fr(p, q)}$$`,
          ],
          solFig: table(
            [
              ['', ...uniq(f.terms.flatMap(([, ...fs]) => fs.map((x) => x[1]))).map((d) => `$${deg(d)}$`)],
              ...uniq(f.terms.flatMap(([, ...fs]) => fs.map((x) => x[0]))).map((n) => [`$\\${n}$`, ...uniq(f.terms.flatMap(([, ...fs]) => fs.map((x) => x[1]))).map((d) => (FN[n][d] ? `$${show(FN[n][d])}$` : 'なし'))]),
            ],
            { head: 'both' },
          ),
          v: { terms: f.terms, value: p / q },
        };
      },
    },

    {
      id: 'T03',
      title: '三角比の相互関係',
      short: '相互関係',
      min: 5,
      core: true,
      req: ['T02'],
      key: [r`\sin^2\theta+\cos^2\theta=1`, r`\tan\theta=\dfrac{\sin\theta}{\cos\theta}`, r`1+\tan^2\theta=\dfrac{1}{\cos^2\theta}`],
      how: [
        r`$\sin,\ \cos$ の一方がわかれば、上の2つで残りが全部出る。$\tan$ だけわかるときは3つめから $\cos$ を出す。`,
        r`$\sin\theta+\cos\theta$ の値が出たら**2乗する**。$1+2\sin\theta\cos\theta$ になる。`,
      ],
      miss: r`$90^\circ<\theta<180^\circ$ なら $\cos\theta$ と $\tan\theta$ は負。2乗を外すときに符号を決める。`,
      gen(R, lv) {
        if (lv === 2 && R.next() < 0.35) {
          const [p, q] = R.until(() => [R.int(1, 5), R.int(2, 5)], ([a, b]) => a < b * 1.4 && a !== b && gcd(a, b) === 1);
          const s = R.sign();
          const [n, d] = reduce(s * (p * p - q * q), 2 * q * q);
          return {
            q: r`$\sin\theta${s > 0 ? '+' : '-'}\cos\theta=${fr(p, q)}$ のとき、$\sin\theta\cos\theta$ の値を求めよ。`,
            ask: ['\\sin\\theta\\cos\\theta=', ...fracAsk(n, d)],
            sol: [
              r`両辺を2乗する。$$\sin^2\theta${s > 0 ? '+' : '-'}2\sin\theta\cos\theta+\cos^2\theta=${fr(p * p, q * q)}$$`,
              r`$\sin^2\theta+\cos^2\theta=1$ だから $$1${s > 0 ? '+' : '-'}2\sin\theta\cos\theta=${fr(p * p, q * q)}$$`,
              r`$$\sin\theta\cos\theta=${fr(n, d)}$$`,
            ],
            v: { type: 'sum', s, sum: p / q, value: n / d },
          };
        }
        const obtuse = lv === 2;
        const give = lv === 1 ? R.pick(['sin', 'cos']) : R.pick(['sin', 'cos', 'tan']);
        const dom = obtuse ? r`90^\circ<\theta<180^\circ` : r`0^\circ<\theta<90^\circ`;
        const sgn = obtuse ? -1 : 1;
        if (give === 'tan') {
          const [p, q] = R.until(() => [R.int(1, 4), R.int(1, 3)], ([a, b]) => gcd(a, b) === 1 && a !== b);
          const m = p * p + q * q;
          // cos = -q/√m, sin = p/√m
          return {
            q: r`$${dom}$ で $\tan\theta=${fr(-p, q)}$ のとき、$\cos\theta$ と $\sin\theta$ の値を求めよ。`,
            ask: [
              ['\\cos\\theta=', ...surdAsk(-q, m, m)],
              ['\\sin\\theta=', ...surdAsk(p, m, m)],
            ],
            sol: [
              r`$\tan$ だけわかるので $1+\tan^2\theta=\dfrac{1}{\cos^2\theta}$ を使う。$$\dfrac{1}{\cos^2\theta}=1+${fr(p * p, q * q)}=${fr(m, q * q)}$$`,
              r`$\cos^2\theta=${fr(q * q, m)}$。鈍角なので $\cos\theta<0$ だから $$\cos\theta=-\dfrac{${q}}{\sqrt{${m}}}=${rootFr(-q, m, m)}$$`,
              r`$$\sin\theta=\tan\theta\cos\theta=${fr(-p, q)}\times\left(${rootFr(-q, m, m)}\right)=${rootFr(p, m, m)}$$`,
            ],
            v: { type: 'tan', t: -p / q, cos: -q / Math.sqrt(m), sin: p / Math.sqrt(m) },
          };
        }
        const [p, q] = R.until(() => [R.int(1, 5), R.int(2, 7)], ([a, b]) => a < b && gcd(a, b) === 1);
        const m = q * q - p * p; // もう一方は √m/q
        if (give === 'sin') {
          return {
            q: r`$${dom}$ で $\sin\theta=${fr(p, q)}$ のとき、$\cos\theta$ と $\tan\theta$ の値を求めよ。`,
            ask: [
              ['\\cos\\theta=', ...surdAsk(sgn, m, q)],
              ['\\tan\\theta=', ...surdAsk(sgn * p, m, m)],
            ],
            sol: [
              r`$$\cos^2\theta=1-\sin^2\theta=1-${fr(p * p, q * q)}=${fr(m, q * q)}$$`,
              r`${obtuse ? '鈍角' : '鋭角'}なので $\cos\theta${obtuse ? '<' : '>'}0$ だから $$\cos\theta=${rootFr(sgn, m, q)}$$`,
              r`$$\tan\theta=\dfrac{\sin\theta}{\cos\theta}=${fr(p, q)}\div${obtuse ? `\\left(${rootFr(sgn, m, q)}\\right)` : rootFr(sgn, m, q)}=${rootFr(sgn * p, m, m)}$$`,
            ],
            v: { type: 'sin', sin: p / q, cos: (sgn * Math.sqrt(m)) / q, tan: (sgn * p) / Math.sqrt(m) },
          };
        }
        return {
          q: r`$${dom}$ で $\cos\theta=${fr(sgn * p, q)}$ のとき、$\sin\theta$ と $\tan\theta$ の値を求めよ。`,
          ask: [
            ['\\sin\\theta=', ...surdAsk(1, m, q)],
            ['\\tan\\theta=', ...surdAsk(sgn, m, p)],
          ],
          sol: [
            r`$$\sin^2\theta=1-\cos^2\theta=1-${fr(p * p, q * q)}=${fr(m, q * q)}$$`,
            r`$0^\circ<\theta<180^\circ$ では $\sin\theta>0$ だから $$\sin\theta=${rootFr(1, m, q)}$$`,
            r`$$\tan\theta=\dfrac{\sin\theta}{\cos\theta}=${rootFr(1, m, q)}\div${obtuse ? `\\left(${fr(sgn * p, q)}\\right)` : fr(p, q)}=${rootFr(sgn, m, p)}$$`,
          ],
          v: { type: 'cos', cos: (sgn * p) / q, sin: Math.sqrt(m) / q, tan: (sgn * Math.sqrt(m)) / p },
        };
      },
    },

    {
      id: 'T04',
      title: '90°−θ と 180°−θ の三角比',
      short: '角の変換',
      min: 4,
      core: false,
      req: ['T02'],
      key: [
        r`\begin{aligned}\sin(90^\circ-\theta)&=\cos\theta\\\cos(90^\circ-\theta)&=\sin\theta\\\tan(90^\circ-\theta)&=\tfrac{1}{\tan\theta}\end{aligned}`,
        r`\begin{aligned}\sin(180^\circ-\theta)&=\sin\theta\\\cos(180^\circ-\theta)&=-\cos\theta\\\tan(180^\circ-\theta)&=-\tan\theta\end{aligned}`,
      ],
      how: [
        r`$90^\circ$ から引くと $\sin$ と $\cos$ が入れかわる。$180^\circ$ から引くと名前はそのままで、$\cos$ と $\tan$ の符号だけ変わる。`,
        r`$45^\circ$ より小さい角にそろえると、$\sin^2+\cos^2=1$ が見えてくる。`,
      ],
      miss: r`$\cos110^\circ$ は $180^\circ-70^\circ$ とみて $-\cos70^\circ$、さらに $-\sin20^\circ$ と直せる。`,
      gen(R, lv) {
        const t = R.pick([10, 15, 20, 25, 35, 40]);
        if (lv === 1) {
          const sup = R.next() < 0.6;
          const fn = R.pick(['sin', 'cos']);
          const big = sup ? 180 - t : 90 - t;
          const S = `\\sin${deg(t)}`;
          const C = `\\cos${deg(t)}`;
          const right = sup ? (fn === 'sin' ? S : `-${C}`) : fn === 'sin' ? C : S;
          const why = {
            [S]: sup ? r`$180^\circ$ から引くときは、$\sin$ と $\cos$ は入れかわりません。` : r`$90^\circ$ から引くときは、$\sin$ と $\cos$ が入れかわります。`,
            [C]: sup ? (fn === 'cos' ? r`$${deg(big)}$ は鈍角なので、$\cos$ は負です。` : r`$180^\circ$ から引くときは、$\sin$ と $\cos$ は入れかわりません。`) : r`$90^\circ$ から引くときは、$\sin$ と $\cos$ が入れかわります。`,
            [`-${S}`]: sup ? (fn === 'sin' ? r`$0^\circ<\theta<180^\circ$ では $\sin\theta$ は正です。` : r`$180^\circ$ から引くときは、$\sin$ と $\cos$ は入れかわりません。`) : r`$${deg(big)}$ は鋭角なので、三角比は正です。`,
            [`-${C}`]: sup ? r`$180^\circ$ から引くときは、$\sin$ と $\cos$ は入れかわりません。` : r`$${deg(big)}$ は鋭角なので、三角比は正です。`,
          };
          return {
            q: r`$${TeX[fn]}${deg(big)}$ と等しいものはどれか。`,
            pick: [`$${right}$`, ...[S, C, `-${S}`, `-${C}`].filter((x) => x !== right).map((x) => [`$${x}$`, why[x]])],
            sol: [
              r`$${deg(big)}=${sup ? 180 : 90}^\circ-${deg(t)}$ とみる。`,
              r`$$${TeX[fn]}(${sup ? 180 : 90}^\circ-${deg(t)})=${right}$$`,
              sup ? r`単位円では、$y$ 軸で折り返した位置にある。$y$ 座標（$\sin$）は同じで、$x$ 座標（$\cos$）の符号が変わる。` : r`直角三角形で考えると、もう1つの鋭角から見ることになるので、対辺と隣辺が入れかわる。`,
            ],
            solFig: sup ? unitCircle([{ deg: big, t: deg(big) }, { deg: t, t: deg(t) }]) : null,
            v: { fn, big, right },
          };
        }
        const [S, C, T] = ['sin', 'cos', 'tan'].map((n) => (d) => `\\${n}${deg(d)}`);
        const sq = (n, d) => `\\${n}^2${deg(d)}`;
        const s0 = r`\sin${deg(t)}`;
        const c0 = r`\cos${deg(t)}`;
        const it = R.pick([
          { e: `${sq('sin', t)}+${sq('sin', 90 - t)}`, val: 1, s: [r`$\sin${deg(90 - t)}=\sin(90^\circ-${deg(t)})=${c0}$`, r`$$\sin^2${deg(t)}+\cos^2${deg(t)}=1$$`], f: () => sn(t) ** 2 + sn(90 - t) ** 2 },
          { e: `${sq('cos', t)}+${sq('cos', 90 - t)}`, val: 1, s: [r`$\cos${deg(90 - t)}=\cos(90^\circ-${deg(t)})=${s0}$`, r`$$\cos^2${deg(t)}+\sin^2${deg(t)}=1$$`], f: () => cs(t) ** 2 + cs(90 - t) ** 2 },
          { e: `${T(t)}\\,${T(90 - t)}`, val: 1, s: [r`$\tan${deg(90 - t)}=\tan(90^\circ-${deg(t)})=\dfrac{1}{\tan${deg(t)}}$`, r`かけると $1$ になる。`], f: () => tn(t) * tn(90 - t) },
          { e: `${T(180 - t)}\\,${T(90 - t)}`, val: -1, s: [r`$\tan${deg(180 - t)}=-\tan${deg(t)}$、$\tan${deg(90 - t)}=\dfrac{1}{\tan${deg(t)}}$`, r`かけると $-1$ になる。`], f: () => tn(180 - t) * tn(90 - t) },
          { e: `${S(180 - t)}\\,${C(90 - t)}-${C(180 - t)}\\,${S(90 - t)}`, val: 1, s: [r`すべて $${deg(t)}$ にそろえる。$$${S(180 - t)}=${s0},\quad ${C(90 - t)}=${s0}$$$$${C(180 - t)}=-${c0},\quad ${S(90 - t)}=${c0}$$`, r`$$\sin^2${deg(t)}-(-\cos^2${deg(t)})=1$$`], f: () => sn(180 - t) * cs(90 - t) - cs(180 - t) * sn(90 - t) },
          { e: `${C(t)}+${C(90 - t)}+${C(90 + t)}+${C(180 - t)}`, val: 0, s: [r`$${C(180 - t)}=-${c0}$ なので、最初と最後が消える。`, r`$${C(90 + t)}=\cos(180^\circ-${deg(90 - t)})=-${C(90 - t)}$ なので、真ん中の2つも消える。`], f: () => cs(t) + cs(90 - t) + cs(90 + t) + cs(180 - t) },
          { e: `${S(180 - t)}-${C(90 - t)}`, val: 0, s: [r`$${S(180 - t)}=${s0}$、$${C(90 - t)}=${s0}$`, r`同じ値なので差は $0$`], f: () => sn(180 - t) - cs(90 - t) },
          { e: `(${s0}+${S(90 - t)})^2+(${s0}+${C(180 - t)})^2`, val: 2, s: [r`$${S(90 - t)}=${c0}$、$${C(180 - t)}=-${c0}$ とそろえる。$$(${s0}+${c0})^2+(${s0}-${c0})^2$$`, r`展開すると $2\sin\cos$ が打ち消しあい、$2(\sin^2${deg(t)}+\cos^2${deg(t)})=2$`], f: () => (sn(t) + sn(90 - t)) ** 2 + (sn(t) + cs(180 - t)) ** 2 },
        ]);
        const opts = [-1, 0, 1, 2];
        return {
          q: r`次の式の値はどれか。$$${it.e}$$`,
          pick: opts.map((x) => `$${x}$`),
          fixed: true,
          ans: opts.indexOf(it.val),
          sol: it.s,
          v: { value: it.val, calc: it.f() },
        };
      },
    },

    {
      id: 'T05',
      title: '三角比をふくむ方程式・不等式',
      short: '方程式',
      min: 6,
      core: false,
      req: ['T03', 'Q08'],
      key: [r`\begin{array}{c|c|c}\sin\theta&\cos\theta&\tan\theta\\\hline y\text{ 座標}&x\text{ 座標}&\text{傾き}\end{array}`],
      how: [
        r`半径 $1$ の半円に、$\sin$ なら横線 $y=k$、$\cos$ なら縦線 $x=k$ を引いて、交点の角を読む。不等式は線より上か下か、右か左か。`,
        r`$\sin^2$ と $\cos$ が混ざっていたら、$\sin^2\theta=1-\cos^2\theta$ で1種類にそろえて2次方程式にする。`,
      ],
      miss: r`$\sin\theta=k\ (0<k<1)$ の解は、左右に**2つ**ある。`,
      gen(R, lv) {
        if (lv === 1) {
          const fn = R.pick(['sin', 'sin', 'cos', 'cos', 'tan']);
          const d = R.pick(fn === 'sin' ? [30, 45, 60] : fn === 'cos' ? [30, 45, 60, 120, 135, 150] : [30, 60, 120, 135, 150]);
          const v = FN[fn][d];
          const [a, b, c] = v;
          // 係数つきで出す: 2sinθ=√3 など
          const eq =
            fn === 'tan'
              ? c === 3
                ? `\\sqrt3\\tan\\theta=${a}`
                : `\\tan\\theta=${show(v)}`
              : b === 1
                ? `2\\${fn}\\theta${a < 0 ? '+1' : '-1'}=0`
                : `2\\${fn}\\theta${a < 0 ? '+' : '-'}\\sqrt{${b}}=0`;
          return {
            q: r`$0^\circ\leqq\theta\leqq180^\circ$ のとき、次の方程式を解け。${fn === 'sin' ? '小さい順に答えること。' : ''}$$${eq}$$`,
            ask: fn === 'sin' ? mk`\theta=${d}^\circ,\ ${180 - d}^\circ` : mk`\theta=${d}^\circ`,
            sol: [
              r`$${TeX[fn]}\theta=${show(v)}$ と変形する。`,
              { sin: r`単位円で $y$ 座標が $${show(v)}$ の点は、左右に2つある。`, cos: r`単位円で $x$ 座標が $${show(v)}$ の点は1つ。`, tan: r`原点を通る直線の傾きが $${show(v)}$ になる角を探す。` }[fn],
              fn === 'sin' ? r`$\theta=${deg(d)}$ と $180^\circ-${deg(d)}=${deg(180 - d)}$` : r`$\theta=${deg(d)}$`,
            ],
            solFig: unitCircle(fn === 'sin' ? [{ deg: d, t: deg(d), py: '' }, { deg: 180 - d, t: deg(180 - d), py: '' }] : [{ deg: d, t: deg(d), px: '' }]),
            v: { fn, k: val(v), sols: fn === 'sin' ? [d, 180 - d] : [d] },
          };
        }
        if (R.bool()) {
          const it = R.pick([
            { e: r`2\cos^2\theta+3\sin\theta-3=0`, u: 'sin', p: r`2\sin^2\theta-3\sin\theta+1=0`, q: r`(2\sin\theta-1)(\sin\theta-1)=0`, z: r`\sin\theta=\dfrac12,\ 1`, s: [30, 90, 150], f: (d) => 2 * cs(d) ** 2 + 3 * sn(d) - 3 },
            { e: r`2\cos^2\theta-\sin\theta-1=0`, u: 'sin', p: r`2\sin^2\theta+\sin\theta-1=0`, q: r`(2\sin\theta-1)(\sin\theta+1)=0`, z: r`\sin\theta=\dfrac12`, no: r`$0\leqq\sin\theta\leqq1$ なので $\sin\theta=-1$ は不適。`, s: [30, 150], f: (d) => 2 * cs(d) ** 2 - sn(d) - 1 },
            { e: r`2\cos^2\theta+5\sin\theta-4=0`, u: 'sin', p: r`2\sin^2\theta-5\sin\theta+2=0`, q: r`(2\sin\theta-1)(\sin\theta-2)=0`, z: r`\sin\theta=\dfrac12`, no: r`$0\leqq\sin\theta\leqq1$ なので $\sin\theta=2$ は不適。`, s: [30, 150], f: (d) => 2 * cs(d) ** 2 + 5 * sn(d) - 4 },
            { e: r`2\sin^2\theta-\cos\theta-1=0`, u: 'cos', p: r`2\cos^2\theta+\cos\theta-1=0`, q: r`(2\cos\theta-1)(\cos\theta+1)=0`, z: r`\cos\theta=\dfrac12,\ -1`, s: [60, 180], f: (d) => 2 * sn(d) ** 2 - cs(d) - 1 },
            { e: r`2\sin^2\theta+\cos\theta-1=0`, u: 'cos', p: r`2\cos^2\theta-\cos\theta-1=0`, q: r`(2\cos\theta+1)(\cos\theta-1)=0`, z: r`\cos\theta=-\dfrac12,\ 1`, s: [0, 120], f: (d) => 2 * sn(d) ** 2 + cs(d) - 1 },
            { e: r`2\sin^2\theta-5\cos\theta-4=0`, u: 'cos', p: r`2\cos^2\theta+5\cos\theta+2=0`, q: r`(2\cos\theta+1)(\cos\theta+2)=0`, z: r`\cos\theta=-\dfrac12`, no: r`$-1\leqq\cos\theta\leqq1$ なので $\cos\theta=-2$ は不適。`, s: [120], f: (d) => 2 * sn(d) ** 2 - 5 * cs(d) - 4 },
            { e: r`2\sin^2\theta+5\cos\theta-4=0`, u: 'cos', p: r`2\cos^2\theta-5\cos\theta+2=0`, q: r`(2\cos\theta-1)(\cos\theta-2)=0`, z: r`\cos\theta=\dfrac12`, no: r`$-1\leqq\cos\theta\leqq1$ なので $\cos\theta=2$ は不適。`, s: [60], f: (d) => 2 * sn(d) ** 2 + 5 * cs(d) - 4 },
          ]);
          const from = it.u === 'sin' ? r`$\cos^2\theta=1-\sin^2\theta$` : r`$\sin^2\theta=1-\cos^2\theta$`;
          return {
            q: r`$0^\circ\leqq\theta\leqq180^\circ$ のとき、次の方程式を解け。${it.s.length > 1 ? '小さい順に答えること。' : ''}$$${it.e}$$`,
            ask: ['\\theta=', ...it.s.flatMap((d, i) => [...(i ? [',\\ '] : []), { n: d }, '^\\circ'])],
            sol: [`${from} で $\\${it.u}$ だけの式にする。$$${it.p}$$`, `因数分解する。$$${it.q}$$`, `${it.no || ''}よって $${it.z}$ だから $$\\theta=${it.s.map(deg).join(',\\ ')}$$`],
            solFig: unitCircle(it.s.slice(0, 3).map((d) => ({ deg: d, t: deg(d) }))),
            v: { eq: it.f, sols: it.s },
          };
        }
        const fn = R.pick(['sin', 'cos', 'cos']);
        const d = R.pick(fn === 'sin' ? [30, 45, 60] : [30, 45, 60, 120, 135, 150]);
        const v = FN[fn][d];
        const strict = R.bool();
        const greater = fn === 'sin' ? true : R.bool();
        const op = greater ? (strict ? '>' : GE) : strict ? '<' : LE;
        const lt = strict ? '<' : LE;
        const [k, m] = v;
        const lhs = m === 1 ? `2\\${fn}\\theta${k < 0 ? '+1' : '-1'}` : `2\\${fn}\\theta${k < 0 ? '+' : '-'}\\sqrt{${m}}`;
        const ask =
          fn === 'sin'
            ? mk`${d}^\circ${lt}\theta${lt}${180 - d}^\circ`
            : greater
              ? mk`0^\circ\leqq\theta${lt}${d}^\circ`
              : mk`${d}^\circ${lt}\theta\leqq180^\circ`;
        return {
          q: r`$0^\circ\leqq\theta\leqq180^\circ$ のとき、次の不等式を解け。$$${lhs}${op}0$$`,
          ask,
          sol: [
            r`$${TeX[fn]}\theta${op}${show(v)}$ と変形する。`,
            fn === 'sin'
              ? r`単位円で $y$ 座標が $${show(v)}$ ${strict ? 'より大きい' : '以上の'}のは、線 $y=${show(v)}$ より上の部分。両端は $${deg(d)}$ と $${deg(180 - d)}$`
              : r`単位円で $x$ 座標が $${show(v)}$ ${greater ? (strict ? 'より大きい' : '以上の') : strict ? 'より小さい' : '以下の'}のは、線 $x=${show(v)}$ より${greater ? '右' : '左'}の部分。境目は $${deg(d)}$`,
            fn === 'sin'
              ? r`$$${deg(d)}${lt}\theta${lt}${deg(180 - d)}$$`
              : greater
                ? r`$$0^\circ\leqq\theta${lt}${deg(d)}$$`
                : r`$$${deg(d)}${lt}\theta\leqq180^\circ$$`,
          ],
          solFig: unitCircle(fn === 'sin' ? [{ deg: d, t: deg(d), py: '', open: strict }, { deg: 180 - d, t: deg(180 - d), py: '', open: strict }] : [{ deg: d, t: deg(d), px: '', open: strict }], {
            range: fn === 'sin' ? [d, 180 - d] : greater ? [0, d] : [d, 180],
          }),
          v: { fn, k: val(v), op, range: fn === 'sin' ? [d, 180 - d, strict, strict] : greater ? [0, d, false, strict] : [d, 180, strict, false] },
        };
      },
    },

    {
      id: 'T06',
      title: '正弦定理',
      short: '正弦定理',
      min: 4,
      core: true,
      req: ['T02'],
      key: [r`\dfrac{a}{\sin A}=\dfrac{b}{\sin B}=\dfrac{c}{\sin C}=2R`],
      keyFig: () => circum(60, { a: 'a', A: 'A', R: 'R' }),
      how: [
        r`使うのは **①外接円の半径 $R$ が出てくるとき　②向かい合う「辺と角」の組がわかっているとき**。`,
        r`角が2つわかれば、残りは $180^\circ$ から引いて出せる。`,
      ],
      miss: r`右辺は $R$ ではなく $2R$（直径）。`,
      gen(R, lv) {
        if (lv === 1) {
          const A = R.pick([30, 45, 60, 120, 135]);
          const [sk, sm, sd] = SIN[A];
          if (R.bool()) {
            const a = R.int(2, 12);
            // R = a/(2 sinA) = a*d/(2k√m) = a d √m /(2 k m)
            const [n, m, d] = [a * sd, sm, 2 * sk * sm];
            const RR = (n * Math.sqrt(m)) / d;
            return {
              q: r`$${TRI}$ で $a=${a},\ A=${deg(A)}$ のとき、外接円の半径 $R$ を求めよ。`,
              ask: ['R=', ...surdAsk(n, m, d)],
              traps: trapSurd([2 * n, m, d], [n, m, d], r`$\dfrac{a}{\sin A}$ は直径 $2R$ です。半分にします。`),
              sol: [
                r`向かい合う辺と角がわかっているので正弦定理。$$\dfrac{${a}}{\sin${deg(A)}}=2R$$`,
                r`$\sin${deg(A)}=${show(SIN[A])}$ だから $$2R=${a}\div${show(SIN[A])}=${rootFr(2 * n, m, d)}$$`,
                r`$$R=${rootFr(n, m, d)}$$`,
              ],
              solFig: circum(A, { a: String(a), A: deg(A) }),
              v: { a, A, R: RR },
            };
          }
          const RR = R.int(2, 9);
          return {
            q: r`半径 $${RR}$ の円に内接する $${TRI}$ で、$A=${deg(A)}$ のとき、辺 $\mathrm{BC}$ の長さ $a$ を求めよ。`,
            ask: ['a=', ...surdAsk(2 * RR * sk, sm, sd)],
            traps: trapSurd([RR * sk, sm, sd], [2 * RR * sk, sm, sd], r`$a=2R\sin A$ です。$2$ を忘れています。`),
            sol: [r`外接円の半径がわかっているので正弦定理。$$\dfrac{a}{\sin${deg(A)}}=2\times${RR}$$`, r`$$a=${2 * RR}\times${show(SIN[A])}=${rootFr(2 * RR * sk, sm, sd)}$$`],
            solFig: circum(A, { a: 'a', A: deg(A), R: String(RR) }),
            v: { A, R: RR, a: 2 * RR * Math.sin(A * RAD) },
          };
        }
        const [A, B] = R.until(() => [R.pick([30, 45, 60, 120, 135]), R.pick([30, 45, 60, 120, 135])], ([x, y]) => x !== y && x + y < 180);
        const C = 180 - A - B;
        const giveC = R.bool(); // B と C を与えて A を計算させる
        const [ak, am] = R.pick([[R.int(2, 8), 1], [R.int(1, 4), 2], [R.int(1, 4), 3], [R.int(1, 3), 6]]);
        const [s1, s2] = [SIN[A], SIN[B]];
        // b = a sinB / sinA = ak√am * (k2√m2/d2) / (k1√m1/d1) = ak*k2*d1 √(am m2 m1) / (d2 k1 m1)
        const [n, m, d] = [ak * s2[0] * s1[2], am * s2[1] * s1[1], s2[2] * s1[0] * s1[1]];
        const b = (n * Math.sqrt(m)) / d;
        if (b > 40 || reduceSurd([[n, m, d]])[2] > 3) return this.gen(R, lv);
        return {
          q: r`$${TRI}$ で $a=${root(ak, am)},\ ${giveC ? `B=${deg(B)},\\ C=${deg(C)}` : `A=${deg(A)},\\ B=${deg(B)}`}$ のとき、辺 $\mathrm{CA}$ の長さ $b$ を求めよ。`,
          ask: ['b=', ...surdAsk(n, m, d)],
          sol: [
            ...(giveC ? [r`$a$ の向かいの角 $A$ を出す。$$A=180^\circ-(${deg(B)}+${deg(C)})=${deg(A)}$$`] : []),
            r`正弦定理より $$\dfrac{${root(ak, am)}}{\sin${deg(A)}}=\dfrac{b}{\sin${deg(B)}}$$`,
            r`$$b=${root(ak, am)}\times${show(s2)}\div${show(s1)}=${rootFr(n, m, d)}$$`,
          ],
          solFig: triFig(Math.sin(A * RAD), Math.sin(B * RAD), Math.sin(C * RAD), { a: root(ak, am), b: 'b', A: deg(A), B: deg(B) }).done('三角形ABC'),
          v: { a: ak * Math.sqrt(am), A, B, b },
        };
      },
    },

    {
      id: 'T07',
      title: '余弦定理',
      short: '余弦定理',
      min: 5,
      core: true,
      req: ['T02', 'Q06'],
      key: [r`a^2=b^2+c^2-2bc\cos A`, r`\cos A=\dfrac{b^2+c^2-a^2}{2bc}`],
      how: [
        r`使うのは **①2辺とその間の角がわかるとき　②3辺がわかるとき**。`,
        r`三平方の定理に「$-2bc\cos A$」という修正がついたもの。$A=90^\circ$ なら $\cos A=0$ で三平方の定理になる。`,
      ],
      miss: r`鈍角のときは $\cos A$ が負なので、$-2bc\cos A$ はプラスになる。`,
      gen(R, lv) {
        if (lv === 1) {
          const A = R.pick([60, 60, 120, 120, 45, 135, 30, 150]);
          const [b, ck, cm] = R.until(
            () => [R.int(2, 9), R.int(1, 8), A === 60 || A === 120 ? 1 : A === 45 || A === 135 ? 2 : 3],
            ([x, y, z]) => (z === 1 ? x !== y && y >= 2 : y <= 5),
          );
          // cosA = k√cm/2 なので 2bc cosA = 2*b*ck√cm * k√cm/2 = b*ck*cm*k
          const k = COS[A][0];
          const n = b * b + ck * ck * cm - b * ck * cm * k;
          const [s, q] = simplifyRoot(n);
          const c = ck * Math.sqrt(cm);
          const nPlus = b * b + ck * ck * cm + b * ck * cm * k;
          return {
            q: r`$${TRI}$ で $b=${b},\ c=${root(ck, cm)},\ A=${deg(A)}$ のとき、$a$ を求めよ。`,
            fig: triFig(Math.sqrt(n), b, c, { a: 'a', b: String(b), c: root(ck, cm), A: deg(A) }).done('三角形ABC'),
            ask: ['a=', ...surdAsk(1, n)],
            traps: trapSurd([1, nPlus, 1], [1, n, 1], r`$\cos${deg(A)}=${show(COS[A])}$ です。$-2bc\cos A$ の符号を確認しましょう。`),
            sol: [
              r`2辺とその間の角がわかるので余弦定理。$$a^2=${b}^2+${cm === 1 ? `${ck}^2` : `(${root(ck, cm)})^2`}-2\times${b}\times${root(ck, cm)}\times\cos${deg(A)}$$`,
              r`$\cos${deg(A)}=${show(COS[A])}$ だから $$a^2=${b * b}+${ck * ck * cm}${sg(-b * ck * cm * k)}=${n}$$`,
              r`$a>0$ より $a=${s === 1 && q !== 1 ? `\\sqrt{${n}}` : root(1, n)}$`,
            ],
            v: { b, c, A, a: Math.sqrt(n) },
          };
        }
        if (R.next() < 0.55) {
          const special = R.bool();
          const [a, b, c] = special
            ? R.pick([[7, 5, 8], [7, 8, 5], [7, 3, 8], [7, 8, 3], [7, 3, 5], [7, 5, 3], [13, 7, 8], [13, 8, 7], [13, 7, 15], [13, 8, 15], [14, 10, 16], [14, 6, 10]])
            : R.until(() => [R.int(2, 9), R.int(2, 8), R.int(2, 8)], ([x, y, z]) => x < y + z && x > abs(y - z) && y !== z && y * y + z * z !== x * x && reduce(y * y + z * z - x * x, 2 * y * z)[1] <= 20);
          const [n, d] = reduce(b * b + c * c - a * a, 2 * b * c);
          const ang = n === 1 && d === 2 ? 60 : n === -1 && d === 2 ? 120 : 0;
          return {
            q: r`$${TRI}$ で $a=${a},\ b=${b},\ c=${c}$ のとき、${ang ? r`角 $A$ の大きさ` : r`$\cos A$ の値`}を求めよ。`,
            ask: ang ? mk`A=${ang}^\circ` : ['\\cos A=', ...fracAsk(n, d)],
            sol: [
              r`3辺がわかるので余弦定理。$$\cos A=\dfrac{${b}^2+${c}^2-${a}^2}{2\times${b}\times${c}}=\dfrac{${b * b + c * c - a * a}}{${2 * b * c}}$$`,
              r`約分して $\cos A=${fr(n, d)}$${ang ? r`。よって $A=${deg(ang)}$` : ''}`,
            ],
            solFig: triFig(a, b, c, { a: String(a), b: String(b), c: String(c), A: ang ? deg(ang) : true }).done('三角形ABC'),
            v: { a, b, c, cos: n / d, ang },
          };
        }
        const [a, b, c, A] = R.pick([[7, 5, 8, 60], [7, 3, 8, 60], [7, 5, 3, 120], [7, 3, 5, 120], [13, 8, 15, 60], [13, 7, 15, 60], [13, 7, 8, 120], [13, 8, 7, 120], [14, 6, 10, 120], [14, 10, 6, 120], [14, 10, 16, 60], [14, 6, 16, 60]]);
        const k = A === 60 ? -1 : 1; // c^2 + k b c + b^2 - a^2 = 0
        const con = b * b - a * a;
        const other = con / c;
        return {
          q: r`$${TRI}$ で $a=${a},\ b=${b},\ A=${deg(A)}$ のとき、$c$ を求めよ。`,
          ask: mk`c=${c}`,
          traps: [[[abs(other)], r`$c=${other}$ は負の解です。辺の長さは正なので、もう一方の解を選びます。`]],
          sol: [
            r`$A$ を使う余弦定理に代入し、$c$ の2次方程式にする。$$${a}^2=${b}^2+c^2-2\times${b}\times c\times${A === 60 ? r`\dfrac12` : r`\left(-\dfrac12\right)`}$$`,
            r`整理して $$c^2${sco(k * b, 'c')}${sg(con)}=0\ \Rightarrow\ (c${sg(-c)})(c${sg(-other)})=0$$`,
            r`$c>0$ だから $c=${c}$`,
          ],
          solFig: triFig(a, b, c, { a: String(a), b: String(b), c: 'c', A: deg(A) }).done('三角形ABC'),
          v: { a, b, A, c },
        };
      },
    },

    {
      id: 'T08',
      title: '三角形の面積',
      short: '面積',
      min: 4,
      core: true,
      req: ['T07', 'T03'],
      key: [r`S=\dfrac12\,bc\sin A`],
      how: [
        r`2辺とその間の角がわかれば、すぐに面積が出る。`,
        r`3辺しかわからないときは **余弦定理で $\cos A$ → $\sin A$ → 面積** の順。`,
      ],
      miss: r`$\cos A$ ではなく $\sin A$ をかける。最初の $\frac12$ も忘れない。`,
      gen(R, lv) {
        if (lv === 1) {
          const A = R.pick([30, 45, 60, 120, 135, 150]);
          const [b, c] = R.until(() => [R.int(2, 10), R.int(2, 10)], ([x, y]) => x !== y && (A < 90 || Math.max(x, y) <= 2 * Math.min(x, y)));
          const [k, m, d] = SIN[A];
          const a = third(b, c, A);
          return {
            q: r`$${TRI}$ で $b=${b},\ c=${c},\ A=${deg(A)}$ のとき、面積 $S$ を求めよ。`,
            fig: triFig(a, b, c, { b: String(b), c: String(c), A: deg(A) }).done('三角形ABC'),
            ask: ['S=', ...surdAsk(b * c * k, m, 2 * d)],
            traps: trapSurd([b * c * k, m, d], [b * c * k, m, 2 * d], r`最初の $\dfrac12$ をかけ忘れています。`),
            sol: [r`2辺とその間の角がわかっているので $$S=\dfrac12\times${b}\times${c}\times\sin${deg(A)}$$`, r`$\sin${deg(A)}=${show(SIN[A])}$ だから $$S=${rootFr(b * c * k, m, 2 * d)}$$`],
            v: { b, c, A, S: (b * c * Math.sin(A * RAD)) / 2 },
          };
        }
        const { a, b, c, n, d } = R.until(
          () => {
            const [x, y, z] = [R.int(3, 10), R.int(3, 10), R.int(3, 10)];
            const [p, q] = reduce(y * y + z * z - x * x, 2 * y * z);
            return { a: x, b: y, c: z, n: p, d: q };
          },
          (t) => {
            if (t.a >= t.b + t.c || t.b >= t.a + t.c || t.c >= t.a + t.b || new Set([t.a, t.b, t.c]).size < 3 || t.n === 0 || t.d > 15) return false;
            const [, m] = simplifyRoot(t.d * t.d - t.n * t.n);
            return m <= 15 && m > 1;
          },
        );
        const M = d * d - n * n;
        return {
          q: r`$${TRI}$ で $a=${a},\ b=${b},\ c=${c}$ のとき、$\cos A$ の値と面積 $S$ を求めよ。`,
          ask: [
            ['\\cos A=', ...fracAsk(n, d)],
            ['S=', ...surdAsk(b * c, M, 2 * d)],
          ],
          sol: [
            r`余弦定理で $\cos A$ を出す。$$\cos A=\dfrac{${b}^2+${c}^2-${a}^2}{2\times${b}\times${c}}=${fr(n, d)}$$`,
            r`$\sin A>0$ だから $$\sin A=\sqrt{1-${n < 0 ? `\\left(${fr(n, d)}\\right)` : `\\left(${fr(n, d)}\\right)`}^2}=${rootFr(1, M, d)}$$`,
            r`$$S=\dfrac12\times${b}\times${c}\times${rootFr(1, M, d)}=${rootFr(b * c, M, 2 * d)}$$`,
          ],
          solFig: triFig(a, b, c, { a: String(a), b: String(b), c: String(c) }).done('三角形ABC'),
          v: { a, b, c, cos: n / d, S: (b * c * Math.sqrt(M)) / (2 * d) },
        };
      },
    },

    {
      id: 'T09',
      title: '内接円の半径',
      short: '内接円',
      min: 4,
      core: false,
      req: ['T08'],
      key: [r`S=\dfrac12\,r\,(a+b+c)`],
      keyFig: () => inscribed(7, 6, 5),
      how: [
        r`三角形を内心から3つに分けると、どれも高さが $r$。だから面積は $\frac12r\times$（周の長さ）。`,
        r`先に3辺と面積を求めてから、この式に代入して $r$ を出す。`,
      ],
      miss: r`外接円の半径 $R$ は正弦定理、内接円の半径 $r$ は面積。使う道具が違う。`,
      gen(R, lv) {
        if (lv === 1) {
          const [a, b, c, s, m] = R.pick([[13, 14, 15, 84, 1], [5, 5, 6, 12, 1], [5, 5, 8, 12, 1], [7, 15, 20, 42, 1], [9, 10, 17, 36, 1], [5, 6, 7, 6, 6], [7, 8, 9, 12, 5], [6, 8, 10, 24, 1], [5, 12, 13, 30, 1], [10, 13, 13, 60, 1], [4, 13, 15, 24, 1], [3, 4, 5, 6, 1], [4, 7, 9, 6, 5], [6, 7, 11, 6, 10]]);
          const p = a + b + c;
          return {
            q: r`3辺の長さが $${a},\ ${b},\ ${c}$ で面積が $${root(s, m)}$ の三角形がある。内接円の半径 $r$ を求めよ。`,
            ask: ['r=', ...surdAsk(2 * s, m, p)],
            sol: [r`$S=\dfrac12r(a+b+c)$ に代入する。$$${root(s, m)}=\dfrac12\times r\times(${a}+${b}+${c})$$`, r`$${root(s, m)}=${fr(p, 2)}r$ だから $$r=${rootFr(2 * s, m, p)}$$`],
            solFig: inscribed(a, b, c),
            v: { a, b, c, S: s * Math.sqrt(m), r: (2 * s * Math.sqrt(m)) / p },
          };
        }
        const [a, b, c, A] = R.pick([[7, 8, 5, 60], [7, 5, 8, 60], [7, 8, 3, 60], [7, 3, 8, 60], [7, 5, 3, 120], [7, 3, 5, 120], [13, 8, 7, 120], [13, 7, 8, 120], [14, 16, 10, 60], [14, 16, 6, 60], [14, 10, 6, 120], [13, 15, 8, 60], [13, 15, 7, 60]]);
        const p = a + b + c;
        return {
          q: r`$${TRI}$ で $b=${b},\ c=${c},\ A=${deg(A)}$ のとき、$a$、面積 $S$、内接円の半径 $r$ を求めよ。`,
          ask: [
            ['a=', { n: a }, ',\\quad S=', ...surdAsk(b * c, 3, 4)],
            ['r=', ...surdAsk(b * c, 3, 2 * p)],
          ],
          sol: [
            r`余弦定理で $a$ を出す。$$a^2=${b}^2+${c}^2-2\times${b}\times${c}\times${A === 60 ? r`\dfrac12` : r`\left(-\dfrac12\right)`}=${a * a}\ \Rightarrow\ a=${a}$$`,
            r`$$S=\dfrac12\times${b}\times${c}\times\dfrac{\sqrt3}{2}=${rootFr(b * c, 3, 4)}$$`,
            r`$S=\dfrac12r(a+b+c)$ に代入して $$${rootFr(b * c, 3, 4)}=\dfrac12\times r\times${p}\ \Rightarrow\ r=${rootFr(b * c, 3, 2 * p)}$$`,
          ],
          solFig: inscribed(a, b, c, A === 60 ? deg(A) : ''),
          v: { b, c, A, a, S: (b * c * Math.sqrt(3)) / 4, r: (b * c * Math.sqrt(3)) / (2 * p) },
        };
      },
    },

    {
      id: 'T10',
      title: '円に内接する四角形',
      short: '内接四角形',
      min: 6,
      core: false,
      req: ['T08', 'T04'],
      key: [r`A+C=180^\circ`, r`\cos C=-\cos A,\quad\sin C=\sin A`],
      keyFig: () => cyclic(5, 4, 6, 4.4, { ab: '', bc: '', cd: '', da: '', A: 'A', C: 'C' }, 'BD'),
      how: [
        r`対角線 $\mathrm{BD}$ を引いて、左右の三角形で余弦定理を2回使う。どちらも同じ $\mathrm{BD}^2$ なので等しいとおく。`,
        r`面積は2つの三角形の和。$\sin C=\sin A$ なので、まとめて計算できる。`,
      ],
      miss: r`$\cos C$ を $\cos A$ のまま使わない。向かい合う角では符号が逆になる。`,
      gen(R, lv) {
        if (lv === 1) {
          const [ab, bc, ac, cd, da, B] = R.pick([
            [8, 5, 7, 3, 5, 60], [8, 5, 7, 5, 3, 60], [5, 8, 7, 3, 5, 60], [8, 3, 7, 5, 3, 60], [3, 8, 7, 3, 5, 60], [3, 8, 7, 5, 3, 60],
            [15, 8, 13, 7, 8, 60], [15, 7, 13, 8, 7, 60], [3, 5, 7, 8, 5, 120], [5, 3, 7, 5, 8, 120], [3, 5, 7, 8, 3, 120], [5, 3, 7, 3, 8, 120], [7, 8, 13, 15, 7, 120], [8, 7, 13, 15, 8, 120],
          ]);
          const D = 180 - B;
          const k = D === 60 ? -1 : 1;
          const con = cd * cd - ac * ac;
          // もう1つの解も正になるときは、どちらの辺より長いか（短いか）を条件に加える
          const other = con / da;
          const rule = other > 0 ? r`\mathrm{DA}${da > other ? '>' : '<'}\mathrm{${other === ab ? 'AB' : 'BC'}}` : '';
          if (rule && other !== ab && other !== bc) throw new Error(`DA を1つに決められません: ${[ab, bc, cd, da]}`);
          return {
            q: r`円に内接する四角形 $\mathrm{ABCD}$ で、$\mathrm{AB}=${ab},\ \mathrm{BC}=${bc},\ \mathrm{CD}=${cd},\ \angle\mathrm B=${deg(B)}$ のとき、$\mathrm{AC}$ と $\mathrm{DA}$ を求めよ。${rule ? `ただし、$${rule}$ とする。` : ''}`,
            ask: mk`\mathrm{AC}=${ac},\quad\mathrm{DA}=${da}`,
            sol: [
              r`$\triangle\mathrm{ABC}$ で余弦定理。$$\mathrm{AC}^2=${ab}^2+${bc}^2-2\times${ab}\times${bc}\times\cos${deg(B)}=${ac * ac}$$よって $\mathrm{AC}=${ac}$`,
              r`円に内接する四角形なので $\angle\mathrm D=180^\circ-${deg(B)}=${deg(D)}$`,
              r`$\mathrm{DA}=x$ とおいて $\triangle\mathrm{ACD}$ で余弦定理。$$${ac}^2=x^2+${cd}^2-2\times x\times${cd}\times\cos${deg(D)}$$$$x^2${sco(k * cd, 'x')}${sg(con)}=0\ \Rightarrow\ (x${sg(-da)})(x${sg(-con / da)})=0$$`,
              r`${rule ? `$${rule}$` : '$x>0$'} より $\mathrm{DA}=${da}$`,
            ],
            solFig: cyclic(ab, bc, cd, da, { ab: String(ab), bc: String(bc), cd: String(cd), da: 'x', B: deg(B), D: deg(D) }, 'AC'),
            v: { type: 0, ab, bc, cd, da, ac, B },
          };
        }
        const { a, b, c, d, n, m, bd2 } = R.pick(niceQuads());
        const M = m * m - n * n;
        const T = a * d + b * c;
        const askArea = simplifyRoot(M)[1] <= 15 && reduceSurd([[T, M, 2 * m]])[2] <= 9;
        return {
          q: r`円に内接する四角形 $\mathrm{ABCD}$ で、$\mathrm{AB}=${a},\ \mathrm{BC}=${b},\ \mathrm{CD}=${c},\ \mathrm{DA}=${d}$ のとき、次の値を求めよ。${askArea ? r`ただし、$S$ は四角形の面積とする。` : ''}`,
          ask: [
            ['\\cos A=', ...fracAsk(n, m), ',\\quad\\mathrm{BD}=', ...surdAsk(1, bd2)],
            ...(askArea ? [['S=', ...surdAsk(T, M, 2 * m)]] : []),
          ],
          sol: [
            r`対角線 $\mathrm{BD}$ を引く。$\triangle\mathrm{ABD}$ で $$\mathrm{BD}^2=${a}^2+${d}^2-2\times${a}\times${d}\cos A=${a * a + d * d}-${2 * a * d}\cos A$$`,
            r`$C=180^\circ-A$ なので $\cos C=-\cos A$。$\triangle\mathrm{BCD}$ で $$\mathrm{BD}^2=${b}^2+${c}^2+2\times${b}\times${c}\cos A=${b * b + c * c}+${2 * b * c}\cos A$$`,
            r`2つを等しいとおいて $$${2 * T}\cos A=${a * a + d * d - b * b - c * c}\ \Rightarrow\ \cos A=${fr(n, m)}$$もどして $\mathrm{BD}^2=${bd2}$、$\mathrm{BD}=${root(1, bd2)}$`,
            ...(askArea
              ? [r`$\sin C=\sin A=${rootFr(1, M, m)}$ だから $$S=\dfrac12(${a}\times${d}+${b}\times${c})\sin A=${rootFr(T, M, 2 * m)}$$`]
              : []),
          ],
          solFig: cyclic(a, b, c, d, { ab: String(a), bc: String(b), cd: String(c), da: String(d) }, 'BD'),
          v: { type: 1, a, b, c, d, cos: n / m, bd: Math.sqrt(bd2), S: (T * Math.sqrt(M)) / (2 * m) },
        };
      },
    },

    {
      id: 'T11',
      title: '空間図形と測量',
      short: '空間・測量',
      min: 6,
      core: false,
      req: ['T09'],
      key: ['空間の問題は**平面の三角形**を取り出して解く', r`V=\dfrac13\times(\text{底面積})\times(\text{高さ})`],
      how: [
        r`測量: 高さを $h$ とおき、水平距離を $h$ で表して式を立てる。`,
        r`点と平面の距離は、体積を2通りに表すと求まる。`,
      ],
      miss: r`立体のまま考えない。使う三角形だけを別にかき出して、辺の長さを書き込む。`,
      gen(R, lv) {
        if (lv === 1) {
          const [al, be] = R.pick([[30, 60], [30, 45], [45, 60]]);
          const d = 2 * R.int(2, 30);
          const k = d / 2;
          const ask =
            al === 30 && be === 60 ? mk`${k}\sqrt{${3}}\ \text{m}` : al === 30 ? mk`${k}(\sqrt{${3}}+${1})\ \text{m}` : mk`${k}(${3}+\sqrt{${3}})\ \text{m}`;
          const cot = { 30: r`\sqrt3h`, 45: 'h', 60: r`\dfrac{h}{\sqrt3}` };
          const res = al === 30 && be === 60 ? r`${k}\sqrt3` : al === 30 ? r`${k}(\sqrt3+1)` : r`${k}(3+\sqrt3)`;
          const h = d / (1 / Math.tan(al * RAD) - 1 / Math.tan(be * RAD));
          const pts = { A: [0, 0], B: [d, 0], H: [d + h / Math.tan(be * RAD), 0], P: [d + h / Math.tan(be * RAD), h] };
          return {
            q: r`塔 $\mathrm{PH}$ の先端 $\mathrm P$ を見上げる角が、地点 $\mathrm A$ では $${deg(al)}$、塔に向かって水平に $${d}\ \text{m}$ 進んだ地点 $\mathrm B$ では $${deg(be)}$ だった。塔の高さ $\mathrm{PH}$ を求めよ。ただし、目の高さは考えない。`,
            fig: new Geo(pts, { maxH: 200 }).poly('AHP').seg('B', 'P').right('BHP').ang('HAP', deg(al), { rad: 20 }).ang('HBP', deg(be)).len('A', 'B', String(d), [0, 1]).name({ A: 'sw', B: 's', H: 'se', P: 'n' }).done('塔を見上げる図'),
            ask: ['\\mathrm{PH}=', ...ask],
            sol: [
              r`$\mathrm{PH}=h$ とおき、水平距離を $h$ で表す。$$\mathrm{AH}=\dfrac{h}{\tan${deg(al)}}=${cot[al]},\quad\mathrm{BH}=\dfrac{h}{\tan${deg(be)}}=${cot[be]}$$`,
              r`$\mathrm{AH}-\mathrm{BH}=\mathrm{AB}$ だから $$${cot[al]}-${cot[be]}=${d}$$`,
              al === 30 && be === 60
                ? r`左辺は $\dfrac{3h-h}{\sqrt3}=\dfrac{2h}{\sqrt3}$ なので $$h=${d}\times\dfrac{\sqrt3}{2}=${res}$$`
                : al === 30
                  ? r`$(\sqrt3-1)h=${d}$ を解いて有理化する。$$h=\dfrac{${d}}{\sqrt3-1}=\dfrac{${d}(\sqrt3+1)}{2}=${res}$$`
                  : r`$\dfrac{\sqrt3-1}{\sqrt3}h=${d}$ を解いて有理化する。$$h=\dfrac{${d}\sqrt3}{\sqrt3-1}=\dfrac{${d}(3+\sqrt3)}{2}=${res}$$`,
            ],
            v: { type: 0, al, be, d, h },
          };
        }
        if (R.bool()) {
          const a = R.pick([2, 3, 4, 6, 8, 9, 12]);
          return {
            q: r`1辺の長さが $${a}$ の正四面体の高さ $h$ と体積 $V$ を求めよ。`,
            fig: tetra(a),
            ask: [['h=', ...surdAsk(a, 6, 3), ',\\quad V=', ...surdAsk(a ** 3, 2, 12)]],
            sol: [
              r`頂点から底面に下ろした垂線の足 $\mathrm H$ は、底面の正三角形の外心（各頂点から等しい距離）。正弦定理より $$2\,\mathrm{BH}=\dfrac{${a}}{\sin60^\circ}\ \Rightarrow\ \mathrm{BH}=${rootFr(a, 3, 3)}$$`,
              r`直角三角形で三平方の定理。$$h=\sqrt{${a}^2-\left(${rootFr(a, 3, 3)}\right)^2}=${eqs(`\\sqrt{${fr(2 * a * a, 3)}}`, rootFr(a, 6, 3))}$$`,
              r`底面積は $\dfrac12\times${a}\times${a}\times\sin60^\circ=${rootFr(a * a, 3, 4)}$ だから $$V=\dfrac13\times${rootFr(a * a, 3, 4)}\times${rootFr(a, 6, 3)}=${rootFr(a ** 3, 2, 12)}$$`,
            ],
            v: { type: 1, a, h: (a * Math.sqrt(6)) / 3, V: (a ** 3 * Math.sqrt(2)) / 12 },
          };
        }
        const n = R.int(1, 4);
        const k = n <= 2 ? R.int(1, 3) : R.int(1, 2);
        const [p, q, s] = R.shuffle([k, k * n, k * (n + 1)]);
        const W = p * p * q * q + q * q * s * s + s * s * p * p;
        const w = Math.sqrt(W);
        const [e1, e2, e3] = [p * p + q * q, q * q + s * s, s * s + p * p]; // BD², DE², EB²
        const g0 = gcd(e1 + e3 - e2, 2) === 2 ? (e1 + e3 - e2) / 2 : p * p;
        return {
          q: r`$\mathrm{AB}=${p},\ \mathrm{AD}=${q},\ \mathrm{AE}=${s}$ の直方体 $\mathrm{ABCD\text{-}EFGH}$ がある。$\triangle\mathrm{BDE}$ の面積 $S$ と、点 $\mathrm A$ から平面 $\mathrm{BDE}$ に下ろした垂線の長さ $h$ を求めよ。`,
          fig: cuboid(p, q, s),
          ask: [['S=', ...fracAsk(w, 2), ',\\quad h=', ...fracAsk(p * q * s, w)]],
          sol: [
            r`三平方の定理で3辺を出す。$$\mathrm{BD}^2=${e1},\quad\mathrm{DE}^2=${e2},\quad\mathrm{EB}^2=${e3}$$`,
            r`余弦定理より $\cos\angle\mathrm{DBE}=\dfrac{${e1}+${e3}-${e2}}{2\sqrt{${e1}}\sqrt{${e3}}}=\dfrac{${g0}}{\sqrt{${e1 * e3}}}$ なので $$S=\dfrac12\sqrt{${e1}}\sqrt{${e3}}\sin\angle\mathrm{DBE}=\dfrac12\sqrt{${e1 * e3}-${g0 * g0}}=${fr(w, 2)}$$`,
            r`三角錐 $\mathrm{ABDE}$ の体積を2通りに表す。$$\dfrac13\times\dfrac12\times${p}\times${q}\times${s}=\dfrac13\times${fr(w, 2)}\times h$$`,
            r`これを解いて $h=${fr(p * q * s, w)}$`,
          ],
          v: { type: 2, p, q, s, S: w / 2, h: (p * q * s) / w },
        };
      },
    },
  ],
};

// ---- 下請け ------------------------------------------------------------

const sn = (d) => Math.sin(d * RAD);
const cs = (d) => Math.cos(d * RAD);
const tn = (d) => Math.tan(d * RAD);
const uniq = (a) => [...new Set(a)];
const tf = (v) => show(v).replace(/dfrac/g, 'tfrac');

/** (k√m)/d どうしの積を1つにまとめる */
function reduceSurd(vs, c = 1) {
  let [k, m, d] = [c, 1, 1];
  for (const v of vs) {
    k *= v[0];
    m *= v[1];
    d *= v[2];
  }
  const [s, q] = simplifyRoot(m);
  const [a, b] = reduce(k * s, d);
  return [a, a === 0 ? 1 : q, b];
}

/** 誤答 (k√m)/d が正解と同じ形の解答欄に入るときだけ、指摘を出す */
function trapSurd(wrong, right, msg) {
  const vals = (t) => surdAsk(...t).filter((p) => typeof p === 'object').map((p) => p.n);
  const shape = (t) => surdAsk(...t).map((p) => (typeof p === 'object' ? '#' : p)).join('');
  if (wrong[1] <= 0 || shape(wrong) !== shape(right)) return [];
  return [[vals(wrong), msg]];
}

/** 外接円つきの三角形 */
function circum(A, lab) {
  const p = (d) => [Math.cos(d * RAD), Math.sin(d * RAD)];
  // BC を下側に水平に置く。中心角 2A
  const half = A <= 90 ? A : 180 - A;
  const B = p(270 - half);
  const C = p(270 + half);
  const top = A <= 90 ? p(100) : p(262);
  const pts = A <= 90 ? { A: top, B, C, O: [0, 0] } : { A: p(275), B, C, O: [0, 0] };
  if (A > 90) {
    pts.B = p(270 - half);
    pts.C = p(270 + half);
  }
  const g = new Geo(pts, { w: 240, maxH: 220 }).circ('O', 1, 'f-sub').poly('ABC').name({ A: A <= 90 ? 'n' : 's', B: 'w', C: 'e' }).dot('O');
  g.len('B', 'C', lab.a, A <= 90 ? [0, 1] : [0, -1]);
  g.ang('BAC', A <= 90 ? lab.A : '', { rad: A <= 90 ? 16 : 10 });
  if (A > 90) g.text([0.36, -1.12], lab.A, 'c');
  g.seg('O', 'C', 'f-dash').len('O', 'C', lab.R || 'R', A <= 90 ? [-0.7, 0.7] : [0.7, -0.7]);
  return g.done('外接円と三角形');
}

/** 内接円つきの三角形 */
function inscribed(a, b, c, A) {
  const t = triBySides(a, b, c);
  const p = a + b + c;
  const I = [(a * t.A[0] + b * t.B[0] + c * t.C[0]) / p, (a * t.A[1] + b * t.B[1] + c * t.C[1]) / p];
  const g = new Geo({ ...t, I }, { maxH: 190 }).poly('ABC').circ('I', I[1], 'f-main').dot('I').name({ A: 0, B: 0, C: 0 });
  g.seg('I', [I[0], 0], 'f-dash').len('I', [I[0], 0], 'r', [1, 0]);
  g.len('B', 'C', String(a)).len('C', 'A', String(b)).len('A', 'B', String(c));
  if (A) g.ang('BAC', A);
  return g.done('内接円と三角形');
}

/** 円に内接する四角形。4辺から角度を数値的に求めて正確にかく */
function cyclic(ab, bc, cd, da, lab, diag) {
  const s = (ab + bc + cd + da) / 2;
  const area = Math.sqrt((s - ab) * (s - bc) * (s - cd) * (s - da));
  const RR = Math.sqrt((ab * bc + cd * da) * (ab * cd + bc * da) * (ab * da + bc * cd)) / (4 * area);
  const arc = (x) => (2 * Math.asin(Math.min(1, x / (2 * RR)))) / RAD;
  let arcs = [ab, bc, cd, da].map(arc);
  const total = arcs.reduce((x, y) => x + y, 0);
  if (abs(total - 360) > 0.01) {
    // いちばん長い辺に対する弧が半円より大きい
    const i = [ab, bc, cd, da].indexOf(Math.max(ab, bc, cd, da));
    arcs = arcs.map((x, j) => (j === i ? 360 - x : x));
  }
  const start = 200 + arcs[0];
  const at = [start];
  arcs.slice(0, 3).forEach((x) => at.push(at[at.length - 1] - x));
  const P = at.map((d) => [RR * Math.cos(d * RAD), RR * Math.sin(d * RAD)]);
  // AB が左、下が BC になるように回す
  const pts = { A: P[0], B: P[1], C: P[2], D: P[3], O: [0, 0] };
  const g = new Geo(pts, { w: 260, maxH: 240 }).circ('O', RR, 'f-sub').poly('ABCD').seg(diag[0], diag[1], 'f-dash');
  g.name({ A: 0, B: 0, C: 0, D: 0 });
  g.len('A', 'B', lab.ab).len('B', 'C', lab.bc).len('C', 'D', lab.cd).len('D', 'A', lab.da);
  if (lab.A) g.ang('BAD', lab.A, { rad: 13 });
  if (lab.B) g.ang('ABC', lab.B, { rad: 13 });
  if (lab.C) g.ang('BCD', lab.C, { rad: 13 });
  if (lab.D) g.ang('ADC', lab.D, { rad: 13 });
  return g.done('円に内接する四角形');
}

function tetra(a) {
  const pts = { A: [1.5, 2.45], B: [0, 0.35], C: [1.2, -0.55], D: [3, 0.5] };
  const H = [(0 + 1.2 + 3) / 3, (0.35 - 0.55 + 0.5) / 3];
  return new Geo({ ...pts, H }, { w: 230, maxH: 210 })
    .poly('ABC').poly('ACD').seg('B', 'D', 'f-dash').seg('A', 'H', 'f-dash').seg('B', 'H', 'f-dash').dot('H')
    .len('A', 'D', String(a)).len('A', 'H', 'h', [1, 0], 0.45)
    .name({ A: 'n', B: 'w', C: 's', D: 'e', H: 'e' }).done('正四面体');
}

function cuboid(p, q, s) {
  const m = Math.max(p, q, s);
  const [x, y, z] = [p, q, s].map((v) => 0.9 + (1.7 * v) / m);
  // A 手前左下。AB 右、AD 奥、AE 上
  const o = [0.42 * y, 0.34 * y];
  const A = [0, 0];
  const add = (...vs) => vs.reduce((t, v) => [t[0] + v[0], t[1] + v[1]], [0, 0]);
  const [bx, dx, ex] = [[x, 0], o, [0, z]];
  const pts = { A, B: bx, D: dx, E: ex, C: add(bx, dx), F: add(bx, ex), H: add(dx, ex), G: add(bx, dx, ex) };
  return new Geo(pts, { w: 240, maxH: 210 })
    .fill('BDE').poly('ABFE').seg('B', 'C').seg('C', 'G').seg('F', 'G').seg('E', 'H').seg('H', 'G')
    .seg('A', 'D', 'f-dash').seg('D', 'C', 'f-dash').seg('D', 'H', 'f-dash')
    .poly('BDE', 'f-main')
    .len('A', 'B', String(p), [0, 1]).len('A', 'E', String(s), [-1, 0]).len('B', 'C', String(q), [1, 0.6])
    .name({ A: 'sw', B: 's', C: 'e', D: 'e', E: 'w', F: 'se', G: 'ne', H: 'nw' }).done('直方体と三角形BDE');
}
