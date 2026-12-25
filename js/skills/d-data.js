// データの分析
import { r, fr, sg, root, sum, range, isSquare, reduce, nCr } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { boxplot, scatter, table } from '../lib/fig.js';
import { abs, fracAsk, surdAsk, eqs } from './common.js';

const mean = (a) => sum(a) / a.length;
const varOf = (a) => mean(a.map((x) => x * x)) - mean(a) ** 2;
const covOf = (a, b) => mean(a.map((x, i) => x * b[i])) - mean(a) * mean(b);
const isInt = (x) => abs(x - Math.round(x)) < 1e-9;
const asc = (a) => a.slice().sort((x, y) => x - y);
const median = (a) => {
  const h = a.length >> 1;
  return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2;
};
/** 小さい順に並んだデータの四分位数 */
export function quartiles(s) {
  const h = s.length >> 1;
  return [median(s.slice(0, h)), median(s), median(s.slice(s.length - h))];
}
const list = (a) => `$${a.join(',\\ ')}$`;
function axisOf(vals) {
  const [a, b] = [Math.min(...vals), Math.max(...vals)];
  const step = b - a <= 25 ? 5 : b - a <= 60 ? 10 : 20;
  return { lo: Math.floor(a / step) * step, hi: Math.ceil(b / step) * step, step };
}
const box = (rows) => boxplot(rows, axisOf(rows.flatMap((x) => x.d)));

export default {
  id: 'D',
  name: 'データの分析',
  sub: '数学I',
  skills: [
    {
      id: 'D01',
      title: '四分位数と箱ひげ図',
      short: '箱ひげ図',
      min: 5,
      core: true,
      req: [],
      key: ['小さい順に並べて4等分する。区切りの値が **$Q_1,\\ Q_2,\\ Q_3$**（$Q_2$ は中央値）', r`\text{四分位範囲}=Q_3-Q_1`],
      keyFig: () =>
        boxplot([{ d: [10, 25, 35, 55, 80] }], { lo: 0, hi: 90, step: 10, under: ['\\text{最小}', 'Q_1', 'Q_2', 'Q_3', '\\text{最大}'] }),
      how: [
        r`中央値で前半と後半に分け、前半の中央値が $Q_1$、後半の中央値が $Q_3$。個数が奇数のとき、真ん中の値は前半にも後半にも入れない。`,
        r`箱ひげ図の4つの区間には、データが**約25%ずつ**入っている。長い区間は「人が多い」ではなく「ちらばりが大きい」。`,
      ],
      miss: r`箱の中の線は**中央値**。平均値ではない。`,
      gen(R, lv) {
        if (lv === 1) {
          const n = R.pick([7, 8, 9, 10, 11]);
          const xs = R.until(
            () => asc(range(1, n).map(() => R.int(10, 40))),
            (s) => {
              const [a, b, c] = quartiles(s);
              return [a, b, c].every(Number.isInteger) && a < b && b < c && new Set(s).size >= n - 1;
            },
          );
          const [q1, q2, q3] = quartiles(xs);
          const h = n >> 1;
          return {
            q: r`次の $${n}$ 個のデータの四分位数と四分位範囲を求めよ。` + `\n${list(R.shuffle(xs))}`,
            ask: [mk`Q_1=${q1},\ Q_2=${q2},\ Q_3=${q3}`, mk`\text{四分位範囲}=${q3 - q1}`],
            sol: [
              `小さい順に並べる。\n${list(xs)}`,
              n % 2
                ? r`$${n}$ 個の真ん中は $${h + 1}$ 番目なので $Q_2=${q2}$`
                : r`$${n}$ 個の真ん中は $${h}$ 番目と $${h + 1}$ 番目の平均なので $Q_2=\dfrac{${xs[h - 1]}+${xs[h]}}{2}=${q2}$`,
              r`前半の $${h}$ 個の中央値が $Q_1=${q1}$、後半の $${h}$ 個の中央値が $Q_3=${q3}$`,
              r`四分位範囲は $Q_3-Q_1=${q3}-${q1}=${q3 - q1}$`,
            ],
            solFig: box([{ d: [xs[0], q1, q2, q3, xs[n - 1]] }]),
            v: { xs, q1, q2, q3 },
          };
        }
        const N = R.pick([20, 40, 60, 80]);
        const five = () => asc(R.sample(range(4, 19), 5)).map((x) => x * 5);
        const [A, B] = R.until(
          () => [five(), five()],
          ([a, b]) => a[3] - a[1] !== b[3] - b[1] && a[4] - a[0] !== b[4] - b[0] && abs(a[2] - b[2]) >= 10 && a[3] - a[1] >= 10 && b[3] - b[1] >= 10,
        );
        const iqr = (d) => d[3] - d[1];
        const rng = (d) => d[4] - d[0];
        const more = (f) => (f(A) > f(B) ? ['A', 'B'] : ['B', 'A']);
        const [name, d] = R.pick([['A', A], ['B', B]]);
        const [nm2, e] = name === 'A' ? ['B', B] : ['A', A];
        const [ib, is] = more(iqr);
        const [rb, rs] = more(rng);
        const [mb, ms] = more((x) => x[2]);
        const low = Math.min(A[2], B[2]);
        const trues = [
          { k: 'iqr', t: r`四分位範囲は、$\mathrm{${is}}$組より $\mathrm{${ib}}$組のほうが大きい。`, s: r`四分位範囲は箱の長さ。$\mathrm{${ib}}$組が $${iqr(ib === 'A' ? A : B)}$、$\mathrm{${is}}$組が $${iqr(is === 'A' ? A : B)}$ なので正しい。` },
          { k: 'range', t: r`範囲は、$\mathrm{${rs}}$組より $\mathrm{${rb}}$組のほうが大きい。`, s: r`範囲は「最大 − 最小」で、ひげの端から端まで。$\mathrm{${rb}}$組が $${rng(rb === 'A' ? A : B)}$、$\mathrm{${rs}}$組が $${rng(rs === 'A' ? A : B)}$ なので正しい。` },
          { k: 'top', t: r`$\mathrm{${name}}$組では、$${d[3]}$ 点以上の生徒が $${N / 4}$ 人以上いる。`, s: r`$${d[3]}$ は $\mathrm{${name}}$組の $Q_3$。上位 $${N / 4}$ 人は $Q_3$ 以上なので、必ず正しい。` },
          { k: 'half', t: r`どちらの組にも、$${low}$ 点以上の生徒が $${N / 2}$ 人以上いる。`, s: r`中央値は $\mathrm A$組が $${A[2]}$、$\mathrm B$組が $${B[2]}$。上位 $${N / 2}$ 人は中央値以上なので、必ず正しい。` },
        ];
        // 図からわかる平均点の下限（mb 組）と上限（ms 組）。重ならなければ、平均の大小まで決まってしまう
        const [hiD, loD] = mb === 'A' ? [A, B] : [B, A];
        // （4つの区間それぞれで、両端の1人ずつ以外が全員下端または上端にいる場合）
        const edge = (x, a, b) => a * (x[0] + x[1] + x[2] + x[3]) + b * (x[1] + x[2] + x[3] + x[4]);
        const meanUnknown = edge(hiD, N / 4 - 1, 1) + N < edge(loD, 1, N / 4 - 1);
        const falses = [
          ...(meanUnknown ? [{ k: 'mean', t: r`平均点は、$\mathrm{${ms}}$組より $\mathrm{${mb}}$組のほうが高い。`, w: r`箱の中の線は中央値です。平均値の大小は、この図からは決まりません。` }] : []),
          { k: 'exist', t: r`$\mathrm{${nm2}}$組には、得点が $${e[2]}$ 点の生徒が必ずいる。`, w: r`人数が偶数なので、中央値は真ん中の2人の平均です。その点数の生徒がいるとは限りません。` },
          { k: 'iqr', t: r`四分位範囲は、$\mathrm{${ib}}$組より $\mathrm{${is}}$組のほうが大きい。`, w: r`四分位範囲は箱の長さです。図でくらべると逆になっています。` },
          { k: 'top', t: r`$\mathrm{${nm2}}$組では、$${e[3]}$ 点以上の生徒が $${N / 2}$ 人以上いる。`, w: r`$${e[3]}$ は $Q_3$ です。$Q_3$ 以上は「少なくとも4分の1」としかいえません。` },
        ];
        const [p1, p2] = e[2] - e[1] > e[3] - e[2] ? [1, 2] : [2, 1];
        if (e[2] - e[1] !== e[3] - e[2])
          falses.push({
            k: 'len',
            t: r`$\mathrm{${nm2}}$組で、$${e[p1]}$ 点から $${e[p1 + 1]}$ 点の生徒は、$${e[p2]}$ 点から $${e[p2 + 1]}$ 点の生徒より多い。`,
            w: r`どの区間にも約25%ずつ入っています。区間が長いのは、人数が多いからではありません。`,
          });
        const ok = R.pick(trues);
        const ng = R.sample(falses.filter((x) => x.k !== ok.k || x.k === 'top'), 3);
        return {
          q: r`図は、$\mathrm A$組と $\mathrm B$組（どちらも $${N}$ 人）のテストの得点の箱ひげ図である。**必ず正しいといえるもの**はどれか。`,
          fig: box([{ name: '\\mathrm A', d: A }, { name: '\\mathrm B', d: B }]),
          pick: [ok.t, ...ng.map((x) => [x.t, x.w])],
          sol: [ok.s, ...ng.map((x) => r`「${x.t.replace(/。$/, '')}」は誤り。${x.w}`)],
          v: { N, A, B, ok: ok.k, name },
        };
      },
    },

    {
      id: 'D02',
      title: '外れ値',
      short: '外れ値',
      min: 3,
      core: false,
      req: ['D01'],
      key: ['外れ値の目安\n$Q_1-1.5\\times(Q_3-Q_1)$ 以下\n$Q_3+1.5\\times(Q_3-Q_1)$ 以上'],
      how: [r`四分位範囲を出して $1.5$ 倍し、箱の両端から外側へその長さだけ伸ばす。そこから先にある値が外れ値。`],
      miss: r`伸ばす起点は中央値ではなく、箱の端（$Q_1$ と $Q_3$）。`,
      gen(R, lv) {
        if (lv === 1) {
          const w = 2 * R.int(2, 9);
          const q1 = R.int(Math.ceil(1.5 * w) + 1, 60);
          const q3 = q1 + w;
          const e = 1.5 * w;
          return {
            q: r`あるデータの四分位数は $Q_1=${q1},\ Q_3=${q3}$ である。外れ値となるのは、どのような値か。` + '\n**外れ値の基準**: $Q_1$ から下に、または $Q_3$ から上に、四分位範囲の $1.5$ 倍以上離れた値',
            ask: mk`${q1 - e}\ \text{以下、または }\ ${q3 + e}\ \text{以上}`,
            traps: [[[q1 - w, q3 + w], r`四分位範囲の $1.5$ 倍を使います。$1$ 倍になっています。`]],
            sol: [r`四分位範囲は $${q3}-${q1}=${w}$。その $1.5$ 倍は $${e}$`, r`下側の境目は $${q1}-${e}=${q1 - e}$`, r`上側の境目は $${q3}+${e}=${q3 + e}$`],
            v: { q1, q3, lo: q1 - e, hi: q3 + e },
          };
        }
        const n = R.pick([9, 10, 11]);
        const xs = R.until(
          () => {
            const c = R.int(24, 36);
            const body = range(1, n - 3).map(() => c + R.int(-5, 5));
            const far = range(1, 3).map(() => c + R.sign() * R.int(7, 20));
            return asc([...body, ...far]);
          },
          (s) => {
            const [a, , b] = quartiles(s);
            const w = b - a;
            if (!Number.isInteger(a) || !Number.isInteger(b) || w < 4 || w % 2 || s[0] < 1) return false;
            const out = s.filter((x) => x <= a - 1.5 * w || x >= b + 1.5 * w).length;
            const near = s.some((x) => (x < a - 0.8 * w && x > a - 1.5 * w) || (x > b + 0.8 * w && x < b + 1.5 * w));
            return out >= 1 && out <= 2 && near;
          },
        );
        const [q1, , q3] = quartiles(xs);
        const w = q3 - q1;
        const [lo, hi] = [q1 - 1.5 * w, q3 + 1.5 * w];
        const out = xs.filter((x) => x <= lo || x >= hi);
        return {
          q: r`次の $${n}$ 個のデータについて、$Q_1,\ Q_3$ と外れ値の個数を求めよ。` + `\n${list(xs)}\n**外れ値の基準**: $Q_1$ から下に、または $Q_3$ から上に、四分位範囲の $1.5$ 倍以上離れた値`,
          ask: [mk`Q_1=${q1},\ Q_3=${q3}`, mk`\text{外れ値は }${out.length}\text{ 個}`],
          sol: [
            r`前半 $${n >> 1}$ 個の中央値が $Q_1=${q1}$、後半 $${n >> 1}$ 個の中央値が $Q_3=${q3}$`,
            r`四分位範囲は $${w}$、その $1.5$ 倍は $${1.5 * w}$。境目は $${q1}-${1.5 * w}=${lo}$ と $${q3}+${1.5 * w}=${hi}$`,
            r`$${lo}$ 以下または $${hi}$ 以上の値は $${out.join(',\\ ')}$ なので、外れ値は $${out.length}$ 個`,
          ],
          v: { xs, q1, q3, count: out.length },
        };
      },
    },

    {
      id: 'D03',
      title: '分散と標準偏差',
      short: '分散',
      min: 5,
      core: true,
      req: ['N05'],
      key: ['**分散** $s^2$ ＝ 偏差（値 − 平均）の2乗の平均', r`s^2=\overline{x^2}-(\overline{x})^2`, '**標準偏差** $s=\\sqrt{\\text{分散}}$'],
      how: [
        r`平均がきれいな整数なら、偏差の表をかいて2乗の平均をとる。`,
        r`平均が整数でないときや、2つのグループを合わせるときは「2乗の平均 − 平均の2乗」が速い。`,
      ],
      miss: r`偏差をそのまま足すと必ず $0$ になる。2乗してから平均する。`,
      gen(R, lv) {
        if (lv === 1) {
          const n = R.pick([5, 5, 6]);
          const xs = R.until(
            () => range(1, n).map(() => R.int(1, 14)),
            (a) => isInt(mean(a)) && isInt(varOf(a)) && varOf(a) >= 2 && varOf(a) <= 30 && new Set(a).size >= n - 1,
          );
          const m = Math.round(mean(xs));
          const V = Math.round(varOf(xs));
          return {
            q: r`次のデータの平均値 $\overline{x}$、分散 $s^2$、標準偏差 $s$ を求めよ。` + `\n${list(xs)}`,
            ask: [mk`\overline{x}=${m},\quad s^2=${V}`, ['s=', ...surdAsk(1, V)]],
            traps: isSquare(V) ? [] : [],
            sol: [
              r`平均値は $\overline{x}=\dfrac{${sum(xs)}}{${n}}=${m}$`,
              r`偏差（値 − 平均）を2乗して、その平均をとる。$$s^2=\dfrac{${xs.map((x) => (x - m) ** 2).join('+')}}{${n}}=\dfrac{${V * n}}{${n}}=${V}$$`,
              r`標準偏差は $s=\sqrt{${V}}${root(1, V) === `\\sqrt{${V}}` ? '' : `=${root(1, V)}`}$`,
            ],
            solFig: table([['値', ...xs.map((x) => `$${x}$`)], ['偏差', ...xs.map((x) => `$${x - m}$`)], ['2乗', ...xs.map((x) => `$${(x - m) ** 2}$`)]], { head: 'col' }),
            v: { type: 0, xs, m, V },
          };
        }
        const { n1, n2, m1, m2, v1, v2, M, V } = R.until(
          () => {
            const [a, b] = [10 * R.int(1, 4), 10 * R.int(1, 4)];
            const [x, y, p, q] = [R.int(4, 40), R.int(4, 40), R.int(2, 30), R.int(2, 30)];
            const T = a + b;
            const mm = (a * x + b * y) / T;
            return { n1: a, n2: b, m1: x, m2: y, v1: p, v2: q, M: mm, V: (a * (p + x * x) + b * (q + y * y)) / T - mm * mm };
          },
          (t) => isInt(t.M) && isInt(t.V) && t.m1 !== t.m2 && abs(t.m1 - t.m2) <= 12 && t.V < 100 && t.m1 <= 20 && t.m2 <= 20,
        );
        const T = n1 + n2;
        const naive = (n1 * v1 + n2 * v2) / T;
        return {
          q: r`$\mathrm A$ グループ $${n1}$ 人の得点は平均 $${m1}$、分散 $${v1}$、$\mathrm B$ グループ $${n2}$ 人の得点は平均 $${m2}$、分散 $${v2}$ である。全体の $${T}$ 人について、平均と分散を求めよ。`,
          ask: mk`\text{平均 }${M},\quad\text{分散 }${V}`,
          traps: isInt(naive) ? [[[M, Math.round(naive)], r`分散どうしを平均しても、全体の分散にはなりません。2つのグループの平均の差によるちらばりが加わります。`]] : [],
          sol: [
            r`全体の平均は $$\dfrac{${m1}\times${n1}+${m2}\times${n2}}{${T}}=${M}$$`,
            r`「分散 ＝ 2乗の平均 − 平均の2乗」から、それぞれの**2乗の平均**を出す。$$\mathrm A:\ ${v1}+${m1}^2=${v1 + m1 * m1},\quad\mathrm B:\ ${v2}+${m2}^2=${v2 + m2 * m2}$$`,
            r`全体の2乗の平均は $$\dfrac{${v1 + m1 * m1}\times${n1}+${v2 + m2 * m2}\times${n2}}{${T}}=${V + M * M}$$`,
            r`全体の分散は $${V + M * M}-${M}^2=${V}$`,
          ],
          v: { type: 1, n1, n2, m1, m2, v1, v2, M, V },
        };
      },
    },

    {
      id: 'D04',
      title: '共分散と相関係数',
      short: '相関係数',
      min: 5,
      core: true,
      req: ['D03'],
      key: ['**共分散** $s_{xy}$ ＝ 「$x$ の偏差 × $y$ の偏差」の平均', r`r=\dfrac{s_{xy}}{s_x\,s_y}\qquad(-1\leqq r\leqq1)`],
      how: [
        r`点が右上がりの直線に近いほど $r$ は $1$ に、右下がりの直線に近いほど $-1$ に近づく。ばらばらなら $0$ に近い。`,
        r`計算は「偏差 → 偏差の積 → 平均」の順に、表にして進める。`,
      ],
      miss: r`分母は分散ではなく**標準偏差**の積。直線の傾きの大きさと $r$ の大きさは関係ない。`,
      gen(R, lv) {
        if (lv === 1 && R.bool()) {
          const target = R.pick([0.9, 0.5, 0, -0.5, -0.9]);
          const n = 18;
          const pts = R.until(
            () => {
              const xs = range(1, n).map(() => R.next());
              const k = target === 0 ? 0 : Math.sign(target);
              const noise = abs(target) === 0.9 ? 0.34 : 0.85;
              const ys = xs.map((x) => (target === 0 ? R.next() : k * x + noise * (R.next() - 0.5)));
              const [a, b] = [Math.min(...ys), Math.max(...ys)];
              return xs.map((x, i) => [x, (ys[i] - a) / (b - a)]);
            },
            (ps) => {
              const [xs, ys] = [ps.map((p) => p[0]), ps.map((p) => p[1])];
              const c = covOf(xs, ys) / Math.sqrt(varOf(xs) * varOf(ys));
              return abs(c - target) < 0.05;
            },
          );
          const why = (x) =>
            Math.sign(x) !== Math.sign(target) && target !== 0 && x !== 0
              ? r`符号が逆です。右上がりなら正、右下がりなら負になります。`
              : abs(x) > abs(target)
                ? r`点が直線のまわりにもっと集まっているとき、この値に近くなります。`
                : r`点の並びに、はっきりした傾向が見えます。もっと $0$ から離れた値になります。`;
          return {
            q: r`次の散布図の相関係数に、最も近い値はどれか。`,
            fig: scatter(pts, { w: 210, h: 170 }),
            pick: [`$${target}$`, ...[0.9, 0.5, 0, -0.5, -0.9].filter((x) => x !== target).map((x) => [`$${x}$`, why(x)])],
            sol: [
              target > 0 ? r`右上がりの傾向があるので正。` : target < 0 ? r`右下がりの傾向があるので負。` : r`右上がりとも右下がりともいえないので、$0$ に近い。`,
              ...(target ? [abs(target) === 0.9 ? r`点が直線の近くに集まっているので、強い相関。$${target}$ が最も近い。` : r`傾向はあるがばらつきも大きいので、弱い相関。$${target}$ が最も近い。`] : []),
            ],
            v: { type: 0, target, pts },
          };
        }
        if (lv === 1) {
          const { sx, sy, sxy } = R.until(
            () => ({ sx: R.int(2, 9), sy: R.int(2, 9), sxy: R.nz(-60, 60) }),
            (t) => abs(t.sxy) < t.sx * t.sy && reduce(t.sxy, t.sx * t.sy)[1] <= 10,
          );
          const giveVar = R.bool();
          const [n, d] = reduce(sxy, sx * sy);
          const wrong = reduce(sxy, sx * sx * sy * sy);
          return {
            q: giveVar
              ? r`2つの変量 $x,\ y$ について、$x$ の分散が $${sx * sx}$、$y$ の分散が $${sy * sy}$、共分散が $${sxy}$ である。相関係数 $r$ を求めよ。`
              : r`2つの変量 $x,\ y$ について、$x$ の標準偏差が $${sx}$、$y$ の標準偏差が $${sy}$、共分散が $${sxy}$ である。相関係数 $r$ を求めよ。`,
            ask: ['r=', ...fracAsk(n, d)],
            traps: giveVar && d > 1 && wrong[1] > 1 ? [[wrong, r`分散で割っています。分母は標準偏差（分散の正の平方根）の積です。`]] : [],
            sol: [
              ...(giveVar ? [r`標準偏差は $s_x=\sqrt{${sx * sx}}=${sx}$、$s_y=\sqrt{${sy * sy}}=${sy}$`] : []),
              r`$$r=\dfrac{s_{xy}}{s_xs_y}=\dfrac{${sxy}}{${sx}\times${sy}}=${fr(n, d)}$$`,
            ],
            v: { type: 1, sx, sy, sxy, r: n / d },
          };
        }
        const dev = () => {
          const a = range(1, 4).map(() => R.int(-4, 4));
          return [...a, -sum(a)];
        };
        const { dx, dy } = R.until(
          () => ({ dx: dev(), dy: dev() }),
          ({ dx: a, dy: b }) => {
            const [A, B, C] = [sum(a.map((x) => x * x)), sum(b.map((x) => x * x)), sum(a.map((x, i) => x * b[i]))];
            return abs(a[4]) <= 4 && abs(b[4]) <= 4 && A >= 10 && B >= 10 && A % 5 === 0 && B % 5 === 0 && C % 5 === 0 && C !== 0 && isSquare(A * B) && C * C < A * B && new Set(a).size >= 4 && new Set(b).size >= 4;
          },
          60000,
        );
        const [mx, my] = [R.int(5, 9), R.int(5, 9)];
        const [xs, ys] = [dx.map((d) => d + mx), dy.map((d) => d + my)];
        const [A, B, C] = [sum(dx.map((x) => x * x)), sum(dy.map((x) => x * x)), sum(dx.map((x, i) => x * dy[i]))];
        const [n, d] = reduce(C, Math.sqrt(A * B));
        const T = (a) => a.map((x) => `$${x}$`);
        return {
          q: r`5人の小テスト $x,\ y$ の得点は次の表のとおりである。共分散 $s_{xy}$ と相関係数 $r$ を求めよ。`,
          fig: table([['$x$', ...T(xs)], ['$y$', ...T(ys)]], { head: 'col' }),
          ask: mk`s_{xy}=${C / 5},\quad r=${fracAsk(n, d)}`,
          sol: [
            r`平均は $\overline{x}=${mx},\ \overline{y}=${my}$。偏差とその積を表にする。`,
            r`分散は $s_x^2=\dfrac{${A}}{5}=${A / 5}$、$s_y^2=\dfrac{${B}}{5}=${B / 5}$、共分散は $s_{xy}=\dfrac{${C}}{5}=${C / 5}$`,
            r`$$r=\dfrac{${C / 5}}{\sqrt{${A / 5}}\sqrt{${B / 5}}}=${eqs(`${C < 0 ? '-' : ''}\\dfrac{${abs(C) / 5}}{${Math.sqrt((A * B) / 25)}}`, fr(n, d))}$$`,
          ],
          solFig: table([[r`$x-\overline{x}$`, ...T(dx)], [r`$y-\overline{y}$`, ...T(dy)], ['積', ...T(dx.map((x, i) => x * dy[i]))]], { head: 'col' }),
          v: { type: 2, xs, ys, sxy: C / 5, r: n / d },
        };
      },
    },

    {
      id: 'D05',
      title: '変量の変換',
      short: '変量の変換',
      min: 4,
      core: false,
      req: ['D04'],
      key: ['$y=ax+b$ のとき', r`\overline{y}=a\,\overline{x}+b,\quad s_y^2=a^2s_x^2,\quad s_y=|a|\,s_x`],
      how: [
        r`$b$ を足しても全体がずれるだけなので、分散も標準偏差も変わらない。$a$ 倍すると、偏差が $a$ 倍、分散は $a^2$ 倍になる。`,
        r`共分散はそれぞれの倍率をかけた分だけ変わる。相関係数は大きさが変わらず、倍率の積が負なら符号だけ逆になる。`,
      ],
      miss: r`標準偏差は負にならない。$a<0$ のときは $|a|$ 倍。`,
      gen(R, lv) {
        if (lv === 1) {
          const [a, b] = [R.pick([-3, -2, 2, 3, 4, 5]), R.nz(-20, 20)];
          const s = R.int(2, 6);
          const m = R.int(6, 30);
          const y = a * m + b;
          return {
            q: r`変量 $x$ の平均が $${m}$、標準偏差が $${s}$ である。$y=${a}x${sg(b)}$ で定まる変量 $y$ の平均、分散、標準偏差を求めよ。`,
            ask: [mk`\overline{y}=${y},\quad s_y^2=${a * a * s * s}`, mk`s_y=${abs(a) * s}`],
            traps: [[[y, a * a * s * s, abs(a * s + b)], r`標準偏差には $b$ は影響しません。$s_y=|a|s_x$ です。`]],
            sol: [
              r`平均は式にそのまま代入。$$\overline{y}=${a}\times${m}${sg(b)}=${y}$$`,
              r`$x$ の分散は $${s}^2=${s * s}$。$y$ の分散は $a^2$ 倍なので $$s_y^2=${a < 0 ? `(${a})` : a}^2\times${s * s}=${a * a * s * s}$$`,
              r`標準偏差は $|a|$ 倍なので $s_y=${abs(a)}\times${s}=${abs(a) * s}$`,
            ],
            v: { type: 0, a, b, m, s },
          };
        }
        if (R.bool()) {
          const [c, d] = [R.pick([50, 100, 200, 500, 1000]), R.pick([2, 4, 5, 10])];
          const [mu, su] = [R.nz(-6, 9), R.int(2, 5)];
          return {
            q: r`変量 $x$ から $u=\dfrac{x-${c}}{${d}}$ として変量 $u$ をつくると、$u$ の平均は $${mu}$、分散は $${su * su}$ だった。$x$ の平均と標準偏差を求めよ。`,
            ask: mk`\overline{x}=${c + d * mu},\quad s_x=${d * su}`,
            sol: [
              r`$x$ について解く。$$x=${d}u+${c}$$`,
              r`平均は $\overline{x}=${d}\times${mu < 0 ? `(${mu})` : mu}+${c}=${c + d * mu}$`,
              r`$u$ の標準偏差は $\sqrt{${su * su}}=${su}$ なので、$s_x=${d}\times${su}=${d * su}$`,
            ],
            v: { type: 1, c, d, mu, su },
          };
        }
        const [a, c] = R.until(() => [R.pick([-3, -2, 2, 3, 4, 5]), R.pick([-3, -2, -1, 2, 3])], ([x, y]) => x * y !== 1);
        const [b, d] = [R.nz(-9, 9), R.nz(-9, 9)];
        const sxy = R.nz(-12, 12);
        const [n, q] = R.until(() => [R.int(1, 9), R.pick([2, 3, 4, 5, 10])], ([x, y]) => x < y && reduce(x, y)[1] === y);
        const rn = Math.sign(sxy) * n;
        const s = Math.sign(a * c);
        return {
          q: r`変量 $x,\ y$ の共分散は $${sxy}$、相関係数は $${fr(rn, q)}$ である。$z=${a}x${sg(b)},\ w=${c === -1 ? '-' : c}y${sg(d)}$ とするとき、$z,\ w$ の共分散 $s_{zw}$ と相関係数 $r'$ を求めよ。`,
          ask: mk`s_{zw}=${a * c * sxy},\quad r'=${fracAsk(s * rn, q)}`,
          sol: [
            r`偏差が $x$ は $${a}$ 倍、$y$ は $${c}$ 倍になるので、共分散は積の $${a * c}$ 倍。$$s_{zw}=${a * c}\times${sxy < 0 ? `(${sxy})` : sxy}=${a * c * sxy}$$`,
            r`相関係数は大きさが変わらない。倍率の積 $${a * c}$ が${s > 0 ? '正なので、符号もそのまま' : '負なので、符号だけ逆になる'}。$$r'=${fr(s * rn, q)}$$`,
          ],
          v: { type: 2, a, b, c, d, sxy, r: rn / q, sxy2: a * c * sxy, r2: (s * rn) / q },
        };
      },
    },

    {
      id: 'D06',
      title: '仮説検定の考え方',
      short: '仮説検定',
      min: 4,
      core: false,
      req: [],
      key: ['① 「半々（偶然）」と**仮定**する\n② その仮定で、結果**以上**になる確率を出す\n③ 基準（$5\\%$ など）**より小さければ**捨てる'],
      how: [r`「偶然では、めったに起こらないことが起きた」なら、偶然ではないと考える。これが仮説検定。`],
      miss: r`確率が基準より大きいときは「仮定が正しい」と証明されたのではなく、「どちらともいえない」。`,
      gen(R, lv) {
        const n = R.pick([20, 30]);
        const ctx = R.pick([
          { s: (k) => r`新しい味と従来の味の飲み物を $${n}$ 人に飲みくらべてもらうと、$${k}$ 人が「新しい味のほうがおいしい」と答えた。`, h: 'どちらを選ぶかは半々である', c: '新しい味のほうがおいしいと評価される' },
          { s: (k) => r`いすの座り心地を改良し、$${n}$ 人に新旧をくらべてもらうと、$${k}$ 人が「新しいほうがよい」と答えた。`, h: 'どちらを選ぶかは半々である', c: '座り心地がよくなった' },
          { s: (k) => r`ある人が、コインの裏表を $${n}$ 回予想して $${k}$ 回当てた。`, h: '当たるか外れるかは半々である', c: 'この人には予想を当てる力がある' },
        ]);
        const pmf = (k) => nCr(n, k) / 2 ** n;
        const ks = n === 20 ? [13, 14, 15, 16] : [18, 19, 21, 22];
        const k = R.pick(ks);
        const top = n === 20 ? 18 : 24;
        const cols = range(ks[0] - 1, top);
        const atK = cols.indexOf(k);
        const cnt = R.until(
          () => cols.map((j) => Math.max(0, Math.round(1000 * pmf(j) * (0.94 + 0.12 * R.next())))),
          (c) => c[atK] !== sum(c.slice(atK + 1)), // 誤答どうしが同じ値にならないように
        );
        const total = sum(cnt.filter((_, i) => cols[i] >= k));
        const only = cnt[atK];
        const small = total < 50;
        const F = (x) => (x / 1000).toFixed(3);
        const yes = `「${ctx.c}」と判断してよい`;
        const no = `「${ctx.c}」とは判断できない`;
        if (lv === 1) {
          const p = small ? R.pick([1, 2, 3, 4]) : R.pick([7, 9, 12, 18]);
          return {
            q: ctx.s(k) + r`「${ctx.h}」と仮定すると、$${k}$ ${ctx.h[0] === '当' ? '回' : '人'}以上になる確率は約 $${p}\%$ である。基準となる確率を $5\%$ とするとき、正しい判断はどれか。`,
            pick: small
              ? [
                  `仮定は正しくないと考え、${yes}。`,
                  [`仮定は正しくないと考え、${no}。`, r`仮定（半々）を捨てるので、「半々ではなく、かたよりがある」と考えることになります。`],
                  [`仮定は否定できず、${no}。`, r`$${p}\%$ は基準の $5\%$ より小さいので、仮定を否定します。`],
                  [`仮定は正しいと考え、${yes}。`, r`「半々」が正しいなら、かたよりはないことになります。結論と合いません。`],
                ]
              : [
                  `仮定は否定できず、${no}。`,
                  [`仮定は正しくないと考え、${yes}。`, r`$${p}\%$ は基準の $5\%$ より大きいので、仮定を否定できません。`],
                  [`仮定が正しいと証明されたので、${no}。`, r`否定できないだけで、「半々」が正しいと証明されたわけではありません。`],
                  [`仮定は否定できず、${yes}。`, r`仮定を否定できないときは、「かたよりがある」とはいえません。`],
                ],
            sol: small
              ? [r`「半々」と仮定すると、起こる確率は約 $${p}\%$。基準の $5\%$ より小さい。`, r`めったに起こらないことが起きたので、仮定は正しくないと考える。よって${yes}。`]
              : [r`「半々」と仮定しても、約 $${p}\%$ の確率で起こる。基準の $5\%$ より大きい。`, r`偶然でも起こりうるので、仮定を否定できない。よって${no}。`],
            v: { type: 0, p, small },
          };
        }
        const word = (t, y) => r`確率は約 $${F(t)}$。基準より${t < 50 ? '小さい' : '大きい'}ので、${y ? yes : no}。`;
        return {
          q:
            ctx.s(k) +
            r`「${ctx.h}」という仮定を立てる。$${n}$ 枚のコインを同時に投げることを $1000$ 回行うと、表の枚数は次の表のようになった（ほかの枚数は省略）。基準となる確率を $0.05$ とするとき、正しい判断はどれか。`,
          fig: table([['枚数', ...cols.map((j) => `$${j}$`)], ['回数', ...cnt.map((x) => `$${x}$`)]], { head: 'col', cls: 'tight' }),
          pick: [
            word(total, small),
            [word(total, !small), small ? r`基準より小さいときは、仮定（半々）を否定します。結論が逆です。` : r`基準より大きいときは、仮定（半々）を否定できません。結論が逆です。`],
            [r`確率は約 $${F(only)}$。基準より${only < 50 ? '小さい' : '大きい'}ので、${only < 50 ? yes : no}。`, r`$${k}$ 枚ちょうどの回数だけを使っています。$${k}$ 枚**以上**の回数を合計します。`],
            [r`確率は約 $${F(total - only)}$。基準より${total - only < 50 ? '小さい' : '大きい'}ので、${total - only < 50 ? yes : no}。`, r`$${k}$ 枚の回数が抜けています。「$${k}$ 枚以上」には $${k}$ 枚もふくみます。`],
          ],
          sol: [
            r`$${k}$ 枚**以上**になった回数を合計する。$$${cnt.filter((_, i) => cols[i] >= k).join('+')}=${total}$$`,
            r`相対度数は $\dfrac{${total}}{1000}=${F(total)}$。基準の $0.05$ より${small ? '小さい' : '大きい'}。`,
            small ? r`「半々」ならめったに起こらないことなので、仮定を否定する。${yes}。` : r`「半々」でも起こりうることなので、仮定を否定できない。${no}。`,
          ],
          v: { type: 1, k, cols, cnt, total, small },
        };
      },
    },
  ],
};
