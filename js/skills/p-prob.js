// 確率
import { r, fr, rawFr, gcd, nCr, nCrTex, reduce, sum, range, lcm } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { table } from '../lib/fig.js';
import { abs, fracAsk } from './common.js';

const isUp = (n, d) => reduce(n, d)[1] === d; // すでに既約
/** 約分できるときだけ「= 既約分数」を添える */
const cut = (n, d) => (isUp(n, d) ? rawFr(n, d) : `${rawFr(n, d)}=${fr(n, d)}`);
const D2 = range(1, 6).flatMap((a) => range(1, 6).map((b) => [a, b]));
const slots = (n, d) => String(reduce(n, d)[0]).length + String(reduce(n, d)[1]).length;

export default {
  id: 'P',
  name: '確率',
  sub: '数学A',
  skills: [
    {
      id: 'P01',
      title: '確率の基本',
      short: '確率の基本',
      min: 4,
      core: true,
      req: ['C06'],
      key: [r`\text{確率}=\dfrac{\text{そのことが起こる場合の数}}{\text{起こりうるすべての場合の数}}`],
      how: [
        r`同じ色の玉でも**すべて区別して**数える。同時に取り出すなら、分母も分子も組合せ $\mathrm{C}$ で数える。`,
        r`さいころ2個は $6\times6=36$ 通り。迷ったら表をかいて数える。`,
      ],
      miss: r`分母を組合せで数えたら、分子も組合せで数える。片方だけ順列にしない。`,
      gen(R, lv) {
        if (lv === 1 && R.bool()) {
          const cond = R.pick([
            ...[4, 5, 6, 7, 8, 9, 10].map((k) => ({ t: `目の和が $${k}$ になる`, f: ([a, b]) => a + b === k })),
            ...[1, 2, 3].map((k) => ({ t: `目の差が $${k}$ になる`, f: ([a, b]) => abs(a - b) === k })),
            ...[6, 12].map((k) => ({ t: `目の積が $${k}$ になる`, f: ([a, b]) => a * b === k })),
            { t: '目の和が $10$ 以上になる', f: ([a, b]) => a + b >= 10 },
            { t: '目の和が $4$ 以下になる', f: ([a, b]) => a + b <= 4 },
            { t: '同じ目が出る', f: ([a, b]) => a === b },
          ]);
          const hit = D2.filter(cond.f);
          const n = hit.length;
          return {
            q: r`2個のさいころを同時に投げるとき、${cond.t}確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(n, 36)],
            sol: [r`2個のさいころを区別すると、目の出方は $6\times6=36$（通り）`, r`あてはまるのは $${hit.map(([a, b]) => `(${a},${b})`).join(',\\ ')}$ の $${n}$ 通り`, r`$$${cut(n, 36)}$$`],
            v: { type: 0, n },
          };
        }
        const three = lv === 2;
        if (three && R.next() < 0.45) {
          const n = R.int(4, 7);
          const what = R.pick(['adj', 'ends', 'first']);
          const [a, b] = { adj: reduce(2, n), ends: reduce(2, n * (n - 1)), first: reduce(1, n * (n - 1)) }[what];
          const t = { adj: r`$\mathrm A$ と $\mathrm B$ が隣り合う`, ends: r`$\mathrm A$ と $\mathrm B$ が両端に並ぶ`, first: r`$\mathrm A$ が左端、$\mathrm B$ が右端に並ぶ` }[what];
          const s = {
            adj: [r`全体は $${n}!$ 通り。$\mathrm A,\ \mathrm B$ をまとめて1人とみると $${n - 1}!$ 通り、$\mathrm A,\ \mathrm B$ の並びが $2$ 通り。`, r`$$\dfrac{${n - 1}!\times2}{${n}!}=\dfrac{2}{${n}}${gcd(2, n) > 1 ? `=${fr(2, n)}` : ''}$$`],
            ends: [r`全体は $${n}!$ 通り。両端の $\mathrm A,\ \mathrm B$ の並びが $2$ 通り、残り $${n - 2}$ 人が $${n - 2}!$ 通り。`, r`$$\dfrac{2\times${n - 2}!}{${n}!}=\dfrac{2}{${n}\times${n - 1}}=${fr(2, n * (n - 1))}$$`],
            first: [r`全体は $${n}!$ 通り。$\mathrm A,\ \mathrm B$ の場所は決まっていて、残り $${n - 2}$ 人が $${n - 2}!$ 通り。`, r`$$\dfrac{${n - 2}!}{${n}!}=\dfrac{1}{${n}\times${n - 1}}=${fr(1, n * (n - 1))}$$`],
          }[what];
          return {
            q: r`$\mathrm A,\ \mathrm B$ をふくむ $${n}$ 人がくじ引きで順番を決めて1列に並ぶとき、${t}確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(a, b)],
            sol: s,
            v: { type: 1, n, what, p: a / b },
          };
        }
        const k = three ? 3 : 2;
        const [red, white] = R.until(() => [R.int(2, 6), R.int(2, 6)], ([x, y]) => x + y >= k + 2 && x + y <= 10 && x !== y);
        const T = red + white;
        const a = three ? R.pick([1, 2]) : R.pick([0, 1, 2, 2]);
        if (a > red || k - a > white) return this.gen(R, lv);
        const num = nCr(red, a) * nCr(white, k - a);
        const den = nCr(T, k);
        const t = a === k ? r`$${k}$ 個とも赤玉である` : a === 0 ? r`$${k}$ 個とも白玉である` : r`赤玉 $${a}$ 個、白玉 $${k - a}$ 個である`;
        return {
          q: r`赤玉 $${red}$ 個、白玉 $${white}$ 個が入った袋から、同時に $${k}$ 個の玉を取り出すとき、${t}確率を求めよ。`,
          ask: ['\\text{確率 }', ...fracAsk(num, den)],
          sol: [
            r`玉をすべて区別すると、取り出し方は $${nCrTex(T, k)}=${den}$（通り）`,
            a && k - a ? r`赤 $${a}$ 個・白 $${k - a}$ 個の取り出し方は $${nCrTex(red, a)}\times${nCrTex(white, k - a)}=${num}$（通り）` : r`あてはまる取り出し方は $${a ? nCrTex(red, k) : nCrTex(white, k)}=${num}$（通り）`,
            r`$$${cut(num, den)}$$`,
          ],
          v: { type: 2, red, white, k, a },
        };
      },
    },

    {
      id: 'P02',
      title: '余事象と和事象の確率',
      short: '余事象',
      min: 4,
      core: true,
      req: ['P01'],
      key: [r`P(\overline{A})=1-P(A)`, r`P(A\cup B)=P(A)+P(B)-P(A\cap B)`],
      how: [
        r`「**少なくとも1つ**」を見たら、反対の「1つもない」を $1$ から引く。`,
        r`最大値が $k$ ＝「全部 $k$ 以下」−「全部 $k-1$ 以下」。`,
      ],
      miss: r`「最大値が $k$」と「全部 $k$ 以下」は違う。$k$ が1回も出ない場合を引く。`,
      gen(R, lv) {
        if (lv === 1) {
          if (R.next() < 0.35) {
            const n = R.pick([2, 3]);
            const [t, no, tt] = R.pick([['$6$ の目が出る', 5, '$6$ の目が1回も出ない'], ['$3$ の倍数の目が出る', 4, '$3$ の倍数が1回も出ない'], ['偶数の目が出る', 3, 'すべて奇数の目が出る']]);
            const [a, b] = reduce(6 ** n - no ** n, 6 ** n);
            return {
              q: r`さいころを $${n}$ 回投げるとき、少なくとも1回は${t}確率を求めよ。`,
              ask: ['\\text{確率 }', ...fracAsk(a, b)],
              sol: [r`反対は「${tt}」。その確率は $\left(${fr(no, 6)}\right)^${n}=${fr(no ** n, 6 ** n)}$`, r`$$1-${fr(no ** n, 6 ** n)}=${fr(a, b)}$$`],
              v: { type: 0, n, no },
            };
          }
          const k = R.pick([2, 3]);
          const [red, white] = R.until(() => [R.int(2, 6), R.int(2, 6)], ([x, y]) => y >= k && x + y <= 10 && x !== y);
          const [T, W] = [nCr(red + white, k), nCr(white, k)];
          return {
            q: r`赤玉 $${red}$ 個、白玉 $${white}$ 個が入った袋から、同時に $${k}$ 個の玉を取り出すとき、少なくとも1個は赤玉である確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(T - W, T)],
            traps: reduce(T - W, T)[1] === reduce(W, T)[1] ? [[reduce(W, T), r`これは「赤玉が1個もない」確率です。$1$ から引きます。`]] : [],
            sol: [r`反対は「$${k}$ 個とも白玉」。その確率は $$\dfrac{${nCrTex(white, k)}}{${nCrTex(red + white, k)}}=${cut(W, T)}$$`, r`$$1-${fr(W, T)}=${fr(T - W, T)}$$`],
            v: { type: 1, red, white, k },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const [n, k] = [R.pick([2, 3]), R.int(3, 5)];
          const mode = R.pick(['max', 'min']);
          const kk = mode === 'max' ? k : 7 - k;
          const num = k ** n - (k - 1) ** n;
          const T = 6 ** n;
          return {
            q: r`$${n}$ 個のさいころを同時に投げるとき、出る目の${mode === 'max' ? '最大値' : '最小値'}が $${kk}$ である確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(num, T)],
            traps: reduce(k ** n, T)[1] === reduce(num, T)[1] ? [[reduce(k ** n, T), r`「全部 $${kk}$ ${mode === 'max' ? '以下' : '以上'}」の確率です。$${kk}$ が1個も出ない場合を引きます。`]] : [],
            sol: [
              r`全部が $${kk}$ ${mode === 'max' ? '以下' : '以上'}になるのは $${k}^${n}=${k ** n}$（通り）`,
              r`このうち全部が $${mode === 'max' ? kk - 1 : kk + 1}$ ${mode === 'max' ? '以下' : '以上'}（$${kk}$ が出ない）なのは $${k - 1}^${n}=${(k - 1) ** n}$（通り）`,
              r`$$\dfrac{${k ** n}-${(k - 1) ** n}}{${T}}=${cut(num, T)}$$`,
            ],
            v: { type: 2, n, mode, kk },
          };
        }
        if (kind === 1) {
          const [a, b] = R.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 6], [4, 5]]);
          const N = R.pick([20, 24, 30, 40, 50, 60]);
          const L = lcm(a, b);
          const c = (m) => Math.floor(N / m);
          const or = c(a) + c(b) - c(L);
          return {
            q: r`$1$ から $${N}$ までの番号をつけたカードから1枚を引くとき、番号が $${a}$ の倍数または $${b}$ の倍数である確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(or, N)],
            sol: [r`$${a}$ の倍数は $${c(a)}$ 枚、$${b}$ の倍数は $${c(b)}$ 枚、両方（$${L}$ の倍数）は $${c(L)}$ 枚`, r`$$\dfrac{${c(a)}}{${N}}+\dfrac{${c(b)}}{${N}}-\dfrac{${c(L)}}{${N}}=${cut(or, N)}$$`],
            v: { type: 3, a, b, N },
          };
        }
        const [red, white, blue] = R.until(() => [R.int(2, 5), R.int(2, 5), R.int(2, 4)], ([x, y, z]) => x + y + z <= 11 && new Set([x, y, z]).size > 1);
        const T = nCr(red + white + blue, 2);
        const same = nCr(red, 2) + nCr(white, 2) + nCr(blue, 2);
        return {
          q: r`赤玉 $${red}$ 個、白玉 $${white}$ 個、青玉 $${blue}$ 個が入った袋から、同時に2個の玉を取り出すとき、色が異なる確率を求めよ。`,
          ask: ['\\text{確率 }', ...fracAsk(T - same, T)],
          traps: reduce(T - same, T)[1] === reduce(same, T)[1] ? [[reduce(same, T), r`これは「同じ色」の確率です。$1$ から引きます。`]] : [],
          sol: [
            r`反対の「2個とも同じ色」を数える。$$${nCrTex(red, 2)}+${nCrTex(white, 2)}+${nCrTex(blue, 2)}=${same}\text{（通り）}$$`,
            r`全体は $${nCrTex(red + white + blue, 2)}=${T}$ 通りなので $$1-${rawFr(same, T)}=${cut(T - same, T)}$$`,
          ],
          v: { type: 4, red, white, blue },
        };
      },
    },

    {
      id: 'P03',
      title: '独立な試行の確率',
      short: '独立試行',
      min: 4,
      core: true,
      req: ['P02'],
      key: ['結果がたがいに影響しないときは **かける**', r`P=P(A)\times P(B)`],
      how: [r`別々の袋、別々の人、くり返し投げるさいころは独立。確率をそのままかける。`, r`「1個ずつ違う色」のように起こり方が何通りかあるときは、場合に分けてから**足す**。`],
      miss: r`「ちょうど1人」は、だれが成功するかで場合を分ける。1つの場合だけで終わらない。`,
      gen(R, lv) {
        if (lv === 1) {
          const [a, b, c, d] = R.until(() => [R.int(1, 5), R.int(1, 5), R.int(1, 5), R.int(1, 5)], ([w, x, y, z]) => w + x >= 3 && y + z >= 3 && w + x <= 8 && y + z <= 8 && w !== x);
          const [m, n] = [a + b, c + d];
          if (R.bool()) {
            const same = R.bool();
            const num = same ? a * c : b * d;
            return {
              q: r`袋 $\mathrm A$ には赤玉 $${a}$ 個と白玉 $${b}$ 個、袋 $\mathrm B$ には赤玉 $${c}$ 個と白玉 $${d}$ 個が入っている。それぞれの袋から1個ずつ取り出すとき、2個とも${same ? '赤' : '白'}玉である確率を求めよ。`,
              ask: ['\\text{確率 }', ...fracAsk(num, m * n)],
              sol: [r`$\mathrm A$ から${same ? '赤' : '白'}玉が出る確率は $${rawFr(same ? a : b, m)}$、$\mathrm B$ からは $${rawFr(same ? c : d, n)}$`, r`2つの袋は影響しあわないので、かける。$$${rawFr(same ? a : b, m)}\times${rawFr(same ? c : d, n)}=${fr(num, m * n)}$$`],
              v: { type: 0, a, b, c, d, want: same ? 'rr' : 'ww' },
            };
          }
          const num = a * d + b * c;
          return {
            q: r`袋 $\mathrm A$ には赤玉 $${a}$ 個と白玉 $${b}$ 個、袋 $\mathrm B$ には赤玉 $${c}$ 個と白玉 $${d}$ 個が入っている。それぞれの袋から1個ずつ取り出すとき、2個の色が異なる確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(num, m * n)],
            sol: [
              r`$\mathrm A$ が赤・$\mathrm B$ が白: $${rawFr(a, m)}\times${rawFr(d, n)}=${rawFr(a * d, m * n)}$`,
              r`$\mathrm A$ が白・$\mathrm B$ が赤: $${rawFr(b, m)}\times${rawFr(c, n)}=${rawFr(b * c, m * n)}$`,
              r`同時には起こらないので足す。$$${rawFr(a * d, m * n)}+${rawFr(b * c, m * n)}=${cut(num, m * n)}$$`,
            ],
            v: { type: 0, a, b, c, d, want: 'rw' },
          };
        }
        const ps = R.until(
          () => [1, 2, 3].map(() => [R.int(1, 4), R.pick([2, 3, 4, 5])]),
          (t) => t.every(([a, b]) => a < b && gcd(a, b) === 1) && new Set(t.map(String)).size === 3 && t.reduce((s, x) => s * x[1], 1) <= 120,
        );
        const den = ps.reduce((s, x) => s * x[1], 1);
        const none = ps.reduce((s, [a, b]) => s * (b - a), 1);
        const ones = ps.map(([a], i) => ps.reduce((s, [x, y], j) => s * (i === j ? a : y - x), 1));
        const one = sum(ones);
        const N = ['A', 'B', 'C'].map((x) => `\\mathrm{${x}}`);
        return {
          q: r`$\mathrm A,\ \mathrm B,\ \mathrm C$ の3人が的に向かって1回ずつ矢を射る。当たる確率はそれぞれ $${ps.map(([a, b]) => rawFr(a, b)).join(',\\ ')}$ である。次の確率を求めよ。`,
          ask: [
            ['\\text{少なくとも1人が当てる }', ...fracAsk(den - none, den)],
            ['\\text{ちょうど1人が当てる }', ...fracAsk(one, den)],
          ],
          sol: [
            r`3人ともはずす確率は $$${ps.map(([a, b]) => rawFr(b - a, b)).join(r`\times `)}=${cut(none, den)}$$少なくとも1人が当てるのは $1-${fr(none, den)}=${fr(den - none, den)}$`,
            r`ちょうど1人は、だれが当てるかで3つに分ける。$$${ones.map((x, i) => r`${N[i]}:\ ${rawFr(x, den)}`).join(r`,\quad `)}$$`,
            r`足して $$${cut(one, den)}$$`,
          ],
          v: { type: 1, ps },
        };
      },
    },

    {
      id: 'P04',
      title: '反復試行の確率',
      short: '反復試行',
      min: 5,
      core: true,
      req: ['P03'],
      key: ['$n$ 回中ちょうど $r$ 回起こる確率', r`{}_n\mathrm{C}_r\,p^r(1-p)^{n-r}`],
      how: [
        r`$p^r(1-p)^{n-r}$ は**1つの並び順**の確率。何回目に起こるかの選び方 ${'$'}{}_n\mathrm{C}_r$ 通りをかける。`,
        r`「先に $3$ 勝で優勝」は、最後の1回は必ず勝つ。それより前の試合だけで反復試行を使う。`,
      ],
      miss: r`${'$'}{}_n\mathrm{C}_r$ のかけ忘れが最も多い。順番が決まっていないなら必ずかける。`,
      gen(R, lv) {
        const kinds = [
          { t: '1個のさいころを', e: '$1$ の目', p: [1, 6] },
          { t: '1個のさいころを', e: '$3$ の倍数の目', p: [1, 3] },
          { t: '1個のさいころを', e: '$4$ 以下の目', p: [2, 3] },
          { t: '1枚の硬貨を', e: '表', p: [1, 2] },
        ];
        if (lv === 1) {
          const { k, n, x } = R.until(
            () => ({ k: R.pick(kinds), n: R.int(3, 6), x: R.int(1, 4) }),
            (t) => t.x < t.n && t.k.p[1] ** t.n < 2000 && slots(nCr(t.n, t.x) * t.k.p[0] ** t.x * (t.k.p[1] - t.k.p[0]) ** (t.n - t.x), t.k.p[1] ** t.n) <= 6,
          );
          const [a, b] = k.p;
          const num = nCr(n, x) * a ** x * (b - a) ** (n - x);
          const one = [a ** x * (b - a) ** (n - x), b ** n];
          const [w1, w2] = reduce(...one);
          const fits = fracAsk(w1, w2).length === fracAsk(num, b ** n).length;
          return {
            q: r`${k.t} $${n}$ 回投げるとき、${k.e}がちょうど $${x}$ 回出る確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(num, b ** n)],
            traps: fits ? [[[w1, w2], r`何回目に出るかの選び方 $${nCrTex(n, x)}$ 通りをかけ忘れています。`]] : [],
            sol: [
              r`1回で${k.e}が出る確率は $${rawFr(a, b)}$、出ない確率は $${rawFr(b - a, b)}$`,
              r`$${n}$ 回のうち、どの $${x}$ 回で出るかは $${nCrTex(n, x)}=${nCr(n, x)}$（通り）`,
              r`$$${nCrTex(n, x)}\left(${rawFr(a, b)}\right)^${x}\left(${rawFr(b - a, b)}\right)^${n - x}=${fr(num, b ** n)}$$`,
            ],
            v: { type: 0, n, x, p: k.p },
          };
        }
        if (R.bool()) {
          const { k, n, x, u, w } = R.until(
            () => ({ k: R.pick(kinds.slice(1)), n: R.int(4, 7), x: R.int(1, 6), u: R.int(1, 3), w: R.int(1, 2) }),
            (t) => t.x < t.n && t.k.p[1] ** t.n < 2500 && slots(nCr(t.n, t.x) * t.k.p[0] ** t.x * (t.k.p[1] - t.k.p[0]) ** (t.n - t.x), t.k.p[1] ** t.n) <= 6,
          );
          const [a, b] = k.p;
          const pos = u * x - w * (n - x);
          const num = nCr(n, x) * a ** x * (b - a) ** (n - x);
          return {
            q: r`数直線上の原点に点 $\mathrm P$ がある。${k.t}投げて、${k.e}が出たら正の向きに $${u}$、それ以外なら負の向きに $${w}$ だけ動かす。これを $${n}$ 回くり返したとき、$\mathrm P$ の座標が $${pos}$ である確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(num, b ** n)],
            sol: [
              r`${k.e}が $x$ 回出たとすると、それ以外は $(${n}-x)$ 回。$$${u === 1 ? '' : u}x-${w === 1 ? '' : w}(${n}-x)=${pos}$$これを解いて $x=${x}$`,
              r`$${n}$ 回中ちょうど $${x}$ 回出る確率を求める。$$${nCrTex(n, x)}\left(${rawFr(a, b)}\right)^${x}\left(${rawFr(b - a, b)}\right)^${n - x}=${fr(num, b ** n)}$$`,
            ],
            v: { type: 1, n, u, w, pos, p: k.p },
          };
        }
        const { p, w, m } = R.until(
          () => ({ p: R.pick([[1, 2], [1, 3], [2, 3], [3, 5], [2, 5]]), w: R.pick([2, 3, 4]), m: R.int(3, 6) }),
          (t) => t.m > t.w && t.m <= 2 * t.w - 1 && t.p[1] ** t.m < 4000,
        );
        const [a, b] = p;
        const num = nCr(m - 1, w - 1) * a ** w * (b - a) ** (m - w);
        const bad = reduce(nCr(m, w) * a ** w * (b - a) ** (m - w), b ** m);
        return {
          q: r`$\mathrm A$ と $\mathrm B$ がくり返し試合をし、先に $${w}$ 勝したほうを優勝とする。1回の試合で $\mathrm A$ が勝つ確率は $${rawFr(a, b)}$ で、引き分けはない。$${m}$ 試合目で $\mathrm A$ の優勝が決まる確率を求めよ。`,
          ask: ['\\text{確率 }', ...fracAsk(num, b ** m)],
          traps: fracAsk(...bad).length === fracAsk(num, b ** m).length ? [[bad, r`$${m}$ 試合目は必ず $\mathrm A$ が勝ちます。それより前の $${m - 1}$ 試合だけで反復試行を考えます。`]] : [],
          sol: [
            r`$${m - 1}$ 試合目までに $\mathrm A$ がちょうど $${w - 1}$ 勝していて、$${m}$ 試合目に $\mathrm A$ が勝てばよい。`,
            r`$$${nCrTex(m - 1, w - 1)}\left(${rawFr(a, b)}\right)^${w - 1}\left(${rawFr(b - a, b)}\right)${m - w === 1 ? '' : `^${m - w}`}\times${rawFr(a, b)}=${fr(num, b ** m)}$$`,
          ],
          v: { type: 2, p, w, m },
        };
      },
    },

    {
      id: 'P05',
      title: '条件付き確率と乗法定理',
      short: '条件付き確率',
      min: 5,
      core: true,
      req: ['P01'],
      key: ['$A$ が起こったときに $B$ が起こる確率', r`P_A(B)=\dfrac{P(A\cap B)}{P(A)}`, r`P(A\cap B)=P(A)\,P_A(B)`],
      how: [
        r`分母を「$A$ が起こった場合だけ」にしぼって数えなおす。`,
        r`くじを順に引くときは、1本引いたあとの残りの本数で次の確率を考えて、かける。`,
      ],
      miss: r`「$A$ だったとき $B$」と「$A$ かつ $B$」は別。文の中の「〜だったとき」が分母になる。`,
      gen(R, lv) {
        if (lv === 1) {
          const [c1, c2, r1, r2] = R.pick([
            ['男子', '女子', '自転車通学', 'それ以外'],
            ['1年生', '2年生', '運動部', 'それ以外'],
            ['大人', '子ども', '甘口', '辛口'],
          ]);
          const [a, b, c, d] = R.until(() => [R.int(4, 25), R.int(4, 25), R.int(4, 25), R.int(4, 25)], ([w, x, y, z]) => w + x + y + z <= 80 && new Set([w, x, y, z]).size === 4 && w + y !== w + x);
          const T = a + b + c + d;
          const flip = R.bool();
          // 条件: 縦（c1）か横（r1）
          const cond = flip ? c1 : r1;
          const want = flip ? r1 : c1;
          const den = flip ? a + c : a + b;
          const other = flip ? a + b : a + c;
          const ok = reduce(a, den);
          const bads = [
            [reduce(a, T), r`全体 $${T}$ 人を分母にしています。「${cond}だったとき」なので、分母は${cond}の人数です。`],
            [reduce(a, other), r`分母が逆です。「〜だったとき」の${cond}の人数を分母にします。`],
          ].filter(([f]) => fracAsk(...f).length === fracAsk(...ok).length && String(f) !== String(ok));
          return {
            q: r`$${T}$ 人の内訳は次の表のとおりである。この中から1人を選ぶ。選ばれた人が**${cond}**だったとき、その人が**${want}**である確率を求めよ。`,
            fig: table([['', c1, c2, '計'], [r1, `$${a}$`, `$${b}$`, `$${a + b}$`], [r2, `$${c}$`, `$${d}$`, `$${c + d}$`], ['計', `$${a + c}$`, `$${b + d}$`, `$${T}$`]], { head: 'both' }),
            ask: ['\\text{確率 }', ...fracAsk(a, den)],
            traps: bads,
            sol: [r`「${cond}だったとき」なので、分母は${cond}の $${den}$ 人だけにしぼる。`, r`その中で${want}なのは $${a}$ 人。$$${cut(a, den)}$$`],
            v: { type: 0, a, b, c, d, flip },
          };
        }
        const [n, w] = R.until(() => [R.int(6, 15), R.int(2, 5)], ([x, y]) => x > 2 * y - 1);
        const both = w * (w - 1);
        const loseWin = (n - w) * w;
        const den = n * (n - 1);
        if (R.bool()) {
          return {
            q: r`$${n}$ 本のくじの中に当たりが $${w}$ 本ある。引いたくじはもとに戻さず、$\mathrm A,\ \mathrm B$ の順に1本ずつ引く。$\mathrm B$ が当たる確率と、$\mathrm B$ が当たったとき $\mathrm A$ も当たっている確率を求めよ。`,
            ask: [
              ['\\mathrm B\\text{ が当たる }', ...fracAsk(w, n)],
              ['\\mathrm B\\text{ が当たったとき }\\mathrm A\\text{ も当たり }', ...fracAsk(w - 1, n - 1)],
            ],
            sol: [
              r`$\mathrm A$ が当たり・$\mathrm B$ も当たり: $${rawFr(w, n)}\times${rawFr(w - 1, n - 1)}=${rawFr(both, den)}$`,
              r`$\mathrm A$ がはずれ・$\mathrm B$ が当たり: $${rawFr(n - w, n)}\times${rawFr(w, n - 1)}=${rawFr(loseWin, den)}$`,
              r`$\mathrm B$ が当たる確率は $$${rawFr(both, den)}+${rawFr(loseWin, den)}=${fr(both + loseWin, den)}$$（引く順番によらず、$\mathrm A$ と同じになる）`,
              r`$\mathrm B$ が当たったとき $\mathrm A$ も当たっている確率は $$${rawFr(both, den)}\div${rawFr(both + loseWin, den)}=${fr(both, both + loseWin)}$$`,
            ],
            v: { type: 1, n, w },
          };
        }
        const [red, white] = R.until(() => [R.int(3, 7), R.int(2, 6)], ([x, y]) => x + y <= 11 && x !== y);
        const T = red + white;
        const D = T * (T - 1);
        const [t, num, s] = R.pick([
          ['2個とも赤玉である', red * (red - 1), [r`1個目が赤の確率は $${rawFr(red, T)}$。残りは $${T - 1}$ 個で、赤は $${red - 1}$ 個。`, r`$$${rawFr(red, T)}\times${rawFr(red - 1, T - 1)}=${fr(red * (red - 1), D)}$$`]],
          ['1個目が赤玉、2個目が白玉である', red * white, [r`1個目が赤の確率は $${rawFr(red, T)}$。残りは $${T - 1}$ 個で、白は $${white}$ 個のまま。`, r`$$${rawFr(red, T)}\times${rawFr(white, T - 1)}=${fr(red * white, D)}$$`]],
          ['2個目が赤玉である', red * (T - 1), [r`1個目が赤・2個目が赤: $${rawFr(red, T)}\times${rawFr(red - 1, T - 1)}=${rawFr(red * (red - 1), D)}$`, r`1個目が白・2個目が赤: $${rawFr(white, T)}\times${rawFr(red, T - 1)}=${rawFr(white * red, D)}$`, r`足して $$${rawFr(red * (T - 1), D)}=${fr(red, T)}$$`]],
        ]);
        return {
          q: r`赤玉 $${red}$ 個、白玉 $${white}$ 個が入った袋から、玉を1個ずつ、もとに戻さずに2回取り出す。${t}確率を求めよ。`,
          ask: ['\\text{確率 }', ...fracAsk(num, D)],
          sol: s,
          v: { type: 2, red, white, p: num / D, t },
        };
      },
    },

    {
      id: 'P06',
      title: '原因の確率',
      short: '原因の確率',
      min: 5,
      core: false,
      req: ['P05', 'P03'],
      key: ['結果から原因をさかのぼる', r`\dfrac{\text{その原因で結果が起こる確率}}{\text{結果が起こる確率の合計}}`],
      how: [
        r`原因ごとに「原因の確率 × その結果になる確率」を計算して、全部足したものが分母。`,
        r`大きな数（$1000$ 個など）にあてはめて、個数で数えてもよい。`,
      ],
      miss: r`検査で陽性でも、もともとの割合が低いと、本当に病気である確率は高くならない。`,
      gen(R, lv) {
        if (lv === 1) {
          const { a, x, y } = R.until(
            () => ({ a: R.pick([20, 25, 30, 40, 60, 70, 75, 80]), x: R.int(1, 6), y: R.int(1, 6) }),
            (t) => t.x !== t.y && reduce(t.a * t.x, t.a * t.x + (100 - t.a) * t.y)[1] <= 50,
          );
          const b = 100 - a;
          const [p, q] = [a * x, b * y];
          const wantA = R.bool();
          const num = wantA ? p : q;
          return {
            q: r`ある製品の $${a}\%$ は機械 $\mathrm A$、$${b}\%$ は機械 $\mathrm B$ でつくられ、不良品の割合は $\mathrm A$ が $${x}\%$、$\mathrm B$ が $${y}\%$ である。取り出した1個が不良品だったとき、それが機械 $\mathrm{${wantA ? 'A' : 'B'}}$ の製品である確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(num, p + q)],
            sol: [
              r`$\mathrm A$ の不良品: $${rawFr(a, 100)}\times${rawFr(x, 100)}=${rawFr(p, 10000)}$`,
              r`$\mathrm B$ の不良品: $${rawFr(b, 100)}\times${rawFr(y, 100)}=${rawFr(q, 10000)}$`,
              r`不良品である確率の合計が分母、$\mathrm{${wantA ? 'A' : 'B'}}$ の不良品が分子。$$\dfrac{${num}}{${p}+${q}}=${cut(num, p + q)}$$`,
            ],
            v: { type: 0, a, x, y, wantA },
          };
        }
        if (R.bool()) {
          const { k, a, b, c, d } = R.until(
            () => ({ k: R.pick([1, 2, 4]), a: R.int(1, 5), b: R.int(1, 5), c: R.int(1, 5), d: R.int(1, 5) }),
            (t) => t.a + t.b >= 3 && t.c + t.d >= 3 && t.a * (t.c + t.d) !== t.c * (t.a + t.b),
          );
          const [m, n] = [a + b, c + d];
          // P(A箱)=k/6
          const p = k * a * n;
          const q = (6 - k) * c * m;
          const T = 6 * m * n;
          if (reduce(p, p + q)[1] > 99) return this.gen(R, lv);
          return {
            q: r`箱 $\mathrm A$ には赤玉 $${a}$ 個と白玉 $${b}$ 個、箱 $\mathrm B$ には赤玉 $${c}$ 個と白玉 $${d}$ 個が入っている。さいころを投げて${k === 1 ? '$1$ の目' : `$${k}$ 以下の目`}が出たら $\mathrm A$、それ以外なら $\mathrm B$ から玉を1個取り出す。取り出した玉が赤玉だったとき、箱 $\mathrm A$ から取り出していた確率を求めよ。`,
            ask: ['\\text{確率 }', ...fracAsk(p, p + q)],
            sol: [
              r`$\mathrm A$ を選んで赤玉: $${rawFr(k, 6)}\times${rawFr(a, m)}=${fr(p, T)}$`,
              r`$\mathrm B$ を選んで赤玉: $${rawFr(6 - k, 6)}\times${rawFr(c, n)}=${fr(q, T)}$`,
              r`赤玉が出る確率は $${fr(p, T)}+${fr(q, T)}=${fr(p + q, T)}$`,
              r`$$${fr(p, T)}\div${fr(p + q, T)}=${fr(p, p + q)}$$`,
            ],
            v: { type: 1, k, a, b, c, d },
          };
        }
        const { s, t, f } = R.until(
          () => ({ s: R.pick([1, 2, 4, 5, 10]), t: R.pick([80, 90, 95]), f: R.pick([2, 4, 5, 10]) }),
          (o) => reduce(o.s * o.t, o.s * o.t + (100 - o.s) * o.f)[1] <= 999,
        );
        const [p, q] = [s * t, (100 - s) * f];
        return {
          q: r`ある病気にかかっている人の割合は $${s}\%$ である。この病気の検査では、かかっている人の $${t}\%$ が陽性になり、かかっていない人でも $${f}\%$ が陽性になる。検査で陽性だった人が、実際にこの病気にかかっている確率を求めよ。`,
          ask: ['\\text{確率 }', ...fracAsk(p, p + q)],
          sol: [
            r`$10000$ 人で考える。かかっている人は $${s * 100}$ 人で、そのうち陽性は $${p}$ 人。`,
            r`かかっていない人は $${(100 - s) * 100}$ 人で、そのうち陽性は $${q}$ 人。`,
            r`陽性の人は全部で $${p + q}$ 人なので $$${cut(p, p + q)}$$`,
          ],
          v: { type: 2, s, t, f },
        };
      },
    },

    {
      id: 'P07',
      title: '期待値',
      short: '期待値',
      min: 4,
      core: true,
      req: ['P01'],
      key: [r`E=x_1p_1+x_2p_2+\cdots+x_np_n`, '（値 × その確率）を全部たす'],
      how: [r`まず「値」と「確率」の表をつくる。確率の合計が $1$ になることを確認してから、かけて足す。`, r`参加料と期待値をくらべれば、得か損かの目安になる。`],
      miss: r`値が $0$ の場合も、表には書いて確率の合計を確かめる。`,
      gen(R, lv) {
        if (lv === 1) {
          const { cs, vs, E, N } = R.until(
            () => {
              const n = R.pick([10, 20, 50, 100]);
              const c1 = R.int(1, Math.max(1, n / 10));
              const c2 = R.int(1, Math.max(2, n / 5));
              const v1 = R.pick([500, 1000, 2000, 5000]);
              const v2 = R.pick([100, 200, 300, 500]);
              return { N: n, cs: [c1, c2, n - c1 - c2], vs: [v1, v2, 0], E: (c1 * v1 + c2 * v2) / n };
            },
            (t) => t.vs[0] > t.vs[1] && t.cs[2] > 0 && Number.isInteger(t.E) && t.cs[0] !== t.cs[1],
          );
          return {
            q: r`$${N}$ 本のくじの賞金と本数は、次の表のとおりである。このくじを1本引くとき、賞金の期待値を求めよ。`,
            fig: table([['賞金', `$${vs[0]}$ 円`, `$${vs[1]}$ 円`, '$0$ 円', '計'], ['本数', ...cs.map((c) => `$${c}$`), `$${N}$`]], { head: 'col' }),
            ask: mk`${E}\text{ 円}`,
            sol: [r`（賞金 × 確率）を全部足す。$$${vs[0]}\times${rawFr(cs[0], N)}+${vs[1]}\times${rawFr(cs[1], N)}+0\times${rawFr(cs[2], N)}$$`, r`$$=\dfrac{${vs[0] * cs[0]}+${vs[1] * cs[1]}}{${N}}=${E}\ \text{（円）}$$`],
            v: { type: 0, cs, vs, N, E },
          };
        }
        if (R.bool()) {
          const k = R.pick([2, 2, 3]);
          const [red, white] = R.until(() => [R.int(2, 5), R.int(2, 5)], ([x, y]) => x >= k - 1 && y >= k - 1 && x + y >= k + 2);
          const T = red + white;
          const den = nCr(T, k);
          const ws = range(0, k).map((i) => nCr(red, i) * nCr(white, k - i));
          const num = sum(ws.map((w, i) => w * i));
          return {
            q: r`赤玉 $${red}$ 個、白玉 $${white}$ 個が入った袋から、同時に $${k}$ 個の玉を取り出す。取り出した赤玉の個数の期待値を求めよ。`,
            ask: ['\\text{期待値 }', ...fracAsk(num, den), '\\text{ 個}'],
            sol: [
              r`取り出し方は $${nCrTex(T, k)}=${den}$ 通り。赤玉の個数ごとに確率を求めて表にする。`,
              r`$$${ws.map((w, i) => r`${i}\times${rawFr(w, den)}`).join('+')}=${cut(num, den)}$$`,
            ],
            solFig: table([['赤玉', ...ws.map((_, i) => `$${i}$`), '計'], ['確率', ...ws.map((w) => `$${rawFr(w, den)}$`), '$1$']], { head: 'col' }),
            v: { type: 1, red, white, k },
          };
        }
        const { a, b, fee, E6 } = R.until(
          () => {
            const x = 100 * R.int(3, 12);
            const y = 50 * R.int(1, 6);
            const e6 = x + 2 * y; // 6のとき x 円、4か5のとき y 円
            const fe = 10 * R.int(8, 40);
            return { a: x, b: y, fee: fe, E6: e6 };
          },
          (t) => t.E6 % 6 === 0 && t.a > 2 * t.b && abs(t.E6 / 6 - t.fee) >= 10 && abs(t.E6 / 6 - t.fee) <= 60,
        );
        const E = E6 / 6;
        const good = E > fee;
        const wrong = Math.round((a + b) / 2);
        const say = (e, g) => r`期待値は $${e}$ 円なので、参加料とくらべて${g ? '得' : '損'}である。`;
        return {
          q: r`さいころを1回投げて、$6$ の目なら $${a}$ 円、$4$ か $5$ の目なら $${b}$ 円がもらえ、それ以外は何ももらえないゲームがある。参加料が $${fee}$ 円のとき、もらえる金額の期待値と、参加が得か損かの判断として正しいものはどれか。`,
          pick: [
            say(E, good),
            [say(E, !good), r`期待値 $${E}$ 円と参加料 $${fee}$ 円をくらべます。期待値のほうが${good ? '大きければ得' : '小さければ損'}です。`],
            [say(wrong, wrong > fee), r`金額をただ平均しています。金額ごとに確率をかけて足します。`],
            [say((a + b) / 6, (a + b) / 6 > fee), r`$4$ か $5$ の目が出る確率は $\dfrac{2}{6}$ です。`],
          ].map((o, i) => (i === 3 && !Number.isInteger((a + b) / 6) ? [say(a / 2 + b, a / 2 + b > fee), r`$6$ の目が出る確率は $\dfrac16$ です。`] : o)),
          sol: [
            r`（金額 × 確率）を全部足す。$$${a}\times\dfrac16+${b}\times\dfrac26+0\times\dfrac36=${E}\ \text{（円）}$$`,
            r`参加料 $${fee}$ 円より期待値が${good ? '大きいので、得' : '小さいので、損'}と判断できる。`,
          ],
          v: { type: 2, a, b, fee, E, good },
        };
      },
    },
  ],
};
