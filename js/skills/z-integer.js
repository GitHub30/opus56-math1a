// 整数の性質（数学と人間の活動）
import { r, gcd, lcm, mod, sg, co, sco, factorize, range, fr } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { table } from '../lib/fig.js';
import { abs, eqs } from './common.js';

const X = r`\times `;
const prod = (a) => a.reduce((x, y) => x * y, 1);
const facTex = (n) => factorize(n).map(([p, e]) => (e === 1 ? String(p) : `${p}^{${e}}`)).join(X);
const toBase = (n, b) => n.toString(b);
const inBase = (s, b) => `${s}_{(${b})}`;

/** 互除法の各行 [a, b, 商, 余り] */
function euclid(a, b) {
  const rows = [];
  while (b) {
    rows.push([a, b, Math.floor(a / b), a % b]);
    [a, b] = [b, a % b];
  }
  return rows;
}
/** ax + by = 1 の整数解のうち、x が最小の自然数のもの（b は負でもよい） */
function solve1(a, b, c = 1) {
  for (let x = 1; x <= abs(b); x++) if (mod(c - a * x, abs(b)) === 0) return [x, (c - a * x) / b];
  return null;
}

export default {
  id: 'Z',
  name: '整数の性質',
  sub: '数学A',
  skills: [
    {
      id: 'Z01',
      title: '素因数分解と約数・倍数',
      short: '約数と倍数',
      min: 5,
      core: true,
      req: ['C02'],
      key: ['$N=p^aq^b$ と素因数分解したとき\n**約数の個数** $(a+1)(b+1)$', '**約数の和**\n$(1+p+\\cdots+p^a)(1+q+\\cdots+q^b)$'],
      how: [
        r`約数・倍数の問題は、まず**素因数分解**する。`,
        r`$\sqrt{N}$ が自然数になるのは、素因数の指数が**すべて偶数**のとき。$n!$ に $p$ が何個ふくまれるかは、$p$ の倍数、$p^2$ の倍数…の個数を足す。`,
      ],
      miss: r`$1$ とその数自身も約数に入れる。`,
      gen(R, lv) {
        if (lv === 1) {
          const n = R.until(
            () => 2 ** R.int(0, 4) * 3 ** R.int(0, 3) * 5 ** R.int(0, 2) * 7 ** R.int(0, 1),
            (x) => x >= 12 && x <= 600 && factorize(x).length >= 2 && factorize(x).length <= 3,
          );
          const f = factorize(n);
          const num = prod(f.map(([, e]) => e + 1));
          const parts = f.map(([p, e]) => range(0, e).map((i) => p ** i));
          const tot = prod(parts.map((a) => a.reduce((x, y) => x + y, 0)));
          return {
            q: r`$${n}$ の正の約数の個数と、その総和を求めよ。`,
            ask: mk`\text{個数 }${num}\text{ 個},\quad\text{総和 }${tot}`,
            sol: [
              r`素因数分解すると $${n}=${facTex(n)}$`,
              r`個数は、指数に $1$ を足してかける。$$${f.map(([, e]) => `(${e}+1)`).join('')}=${num}$$`,
              r`総和は $$${parts.map((a) => `(${a.join('+')})`).join('')}=${parts.map((a) => a.reduce((x, y) => x + y, 0)).join(X)}=${tot}$$`,
            ],
            v: { type: 0, n, num, tot },
          };
        }
        if (R.bool()) {
          const N = R.until(() => 2 ** R.int(1, 4) * 3 ** R.int(0, 3) * 5 ** R.int(0, 2) * 7 ** R.int(0, 1), (x) => x >= 20 && x <= 1000 && factorize(x).filter(([, e]) => e % 2).length >= 1 && factorize(x).length >= 2);
          const f = factorize(N);
          const n = prod(f.filter(([, e]) => e % 2).map(([p]) => p));
          const root = Math.sqrt(N * n);
          const div = R.bool();
          return {
            q: div ? r`$\sqrt{\dfrac{${N}}{n}}$ が自然数になるような、最小の自然数 $n$ を求めよ。` : r`$\sqrt{${N}n}$ が自然数になるような、最小の自然数 $n$ を求めよ。また、そのときの $\sqrt{${N}n}$ の値を求めよ。`,
            ask: div ? mk`n=${n}` : mk`n=${n},\quad\sqrt{${String(N)}n}=${root}`,
            sol: [
              r`素因数分解すると $${N}=${facTex(N)}$`,
              r`根号の中の指数がすべて偶数になればよい。指数が奇数なのは $${f.filter(([, e]) => e % 2).map(([p]) => p).join(',\\ ')}$`,
              div ? r`これらを1つずつ割って消せばよいので $n=${n}$。このとき値は $\sqrt{${N / n}}=${Math.sqrt(N / n)}$` : r`これらを1つずつかければよいので $n=${n}$。$$\sqrt{${N}\times${n}}=\sqrt{${N * n}}=${root}$$`,
            ],
            v: { type: 1, N, n, div },
          };
        }
        const zero = R.bool();
        const p = zero ? 5 : R.pick([2, 3, 5, 7]);
        const m = p === 7 ? R.int(50, 120) : p === 5 ? R.int(26, 130) : R.int(20, 60);
        const pw = [];
        for (let q = p; q <= m; q *= p) pw.push(q);
        const cs = pw.map((q) => Math.floor(m / q));
        const tot = cs.reduce((a, b) => a + b, 0);
        return {
          q: zero ? r`$${m}!$ を計算すると、末尾には $0$ が連続して何個並ぶか。` : r`$${m}!$ が $${p}^k$ で割り切れるような、最大の自然数 $k$ を求めよ。`,
          ask: zero ? mk`${tot}\text{ 個}` : mk`k=${tot}`,
          traps: cs.length > 1 ? [[[cs[0]], r`$${p}^2=${p * p}$ の倍数は、$${p}$ を2個以上ふくみます。その分を足し忘れています。`]] : [],
          sol: [
            ...(zero ? [r`末尾の $0$ は $10=2\times5$ の個数。$2$ は $5$ より多くあるので、素因数 $5$ の個数を数えればよい。`] : [r`$1$ から $${m}$ までにふくまれる素因数 $${p}$ の個数を数える。`]),
            r`${pw.map((q, i) => r`$${q}$ の倍数は $${cs[i]}$ 個`).join('、')}`,
            r`$${cs.join('+')}=${tot}$（個）`,
          ],
          v: { type: 2, m, p, tot },
        };
      },
    },

    {
      id: 'Z02',
      title: '最大公約数と最小公倍数',
      short: '公約数・公倍数',
      min: 4,
      core: true,
      req: ['Z01'],
      key: ['素因数分解して、指数をくらべる\n最大公約数 → **小さいほう**\n最小公倍数 → **大きいほう**', r`ab=\text{(最大公約数)}\times\text{(最小公倍数)}`],
      how: [
        r`2数の最大公約数が $g$ なら、$a=ga',\ b=gb'$（$a'$ と $b'$ は互いに素）とおく。最小公倍数は $ga'b'$。`,
        r`「同じ大きさに分ける・敷きつめる」は最大公約数、「次に同時に起こる」は最小公倍数。`,
      ],
      miss: r`$ab=gl$ が成り立つのは**2つ**の数のときだけ。3つの数では使えない。`,
      gen(R, lv) {
        if (lv === 1) {
          const three = R.next() < 0.4;
          const mkn = () => 2 ** R.int(0, 4) * 3 ** R.int(0, 3) * 5 ** R.int(0, 1) * 7 ** R.int(0, 1);
          const ns = R.until(
            () => range(1, three ? 3 : 2).map(mkn),
            (a) => {
              const g = a.reduce(gcd);
              const l = a.reduce(lcm);
              return new Set(a).size === a.length && a.every((x) => x >= 12 && x <= 250 && x !== g && x !== l) && g >= 2 && l <= 2520;
            },
          );
          const [g, l] = [ns.reduce(gcd), ns.reduce(lcm)];
          return {
            q: r`$${ns.join(',\\ ')}$ の最大公約数と最小公倍数を求めよ。`,
            ask: [mk`\text{最大公約数 }${g}`, mk`\text{最小公倍数 }${l}`],
            sol: [
              r`それぞれを素因数分解する。$$\begin{aligned}${ns.map((n) => `${n}&=${facTex(n)}`).join('\\\\')}\end{aligned}$$`,
              r`最大公約数は、共通する素因数の指数の小さいほうをとって $${facTex(g)}=${g}$`.replace(`$${g}=${g}$`, `$${g}$`),
              r`最小公倍数は、すべての素因数の指数の大きいほうをとって $${facTex(l)}=${l}$`,
            ],
            v: { type: 0, ns, g, l },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const { g, x, y } = R.until(() => ({ g: R.int(3, 18), x: R.pick([2, 3, 5, 7]), y: R.pick([3, 5, 7, 11, 13]) }), (t) => t.x < t.y && t.g * t.y <= 200);
          const [a, b] = [g * x, g * y];
          return {
            q: r`最大公約数が $${g}$、最小公倍数が $${g * x * y}$ である2つの自然数 $a,\ b$（$${g}<a<b$）を求めよ。`,
            ask: mk`a=${a},\quad b=${b}`,
            sol: [
              r`$a=${g}a',\ b=${g}b'$（$a'$ と $b'$ は互いに素で $a'<b'$）とおく。`,
              r`最小公倍数は $${g}a'b'=${g * x * y}$ なので $a'b'=${x * y}$`,
              r`$(a',\ b')=(1,\ ${x * y}),\ (${x},\ ${y})$ のうち、$a>${g}$ すなわち $a'>1$ となるのは $(${x},\ ${y})$`,
              r`$a=${g}\times${x}=${a}$、$b=${g}\times${y}=${b}$`,
            ],
            v: { type: 1, g, l: g * x * y, a, b },
          };
        }
        if (kind === 1) {
          const { g, x, y } = R.until(() => ({ g: R.int(6, 36), x: R.int(3, 13), y: R.int(3, 15) }), (t) => t.x < t.y && gcd(t.x, t.y) === 1 && t.g * t.y <= 400 && t.x * t.y <= 99);
          return {
            q: r`縦 $${g * x}\ \mathrm{cm}$、横 $${g * y}\ \mathrm{cm}$ の長方形の床に、同じ大きさの正方形のタイルをすき間なく敷きつめる。タイルをできるだけ大きくするとき、1辺の長さとタイルの枚数を求めよ。`,
            ask: mk`${g}\ \mathrm{cm}\text{ のタイルを }${x * y}\text{ 枚}`,
            sol: [r`1辺の長さは $${g * x}$ と $${g * y}$ の公約数。最も大きいのは最大公約数の $${g}$`, r`縦に $${g * x}\div${g}=${x}$ 枚、横に $${g * y}\div${g}=${y}$ 枚並ぶので $${x}\times${y}=${x * y}$（枚）`],
            v: { type: 2, w: g * x, h: g * y, g, n: x * y },
          };
        }
        const [a, b] = R.until(() => [R.int(6, 24), R.int(6, 24)], ([x, y]) => x < y && gcd(x, y) >= 2 && lcm(x, y) <= 180 && y % x !== 0);
        const l = lcm(a, b);
        const T = 600;
        return {
          q: r`ある駅から、電車は $${a}$ 分おき、バスは $${b}$ 分おきに出発する。午前8時ちょうどに同時に出発したとき、次に同時に出発するのは何分後か。また、午前8時から10時間後まで（午前8時と、10時間後をふくむ）に、同時に出発するのは何回あるか。`,
          ask: [mk`${l}\text{ 分後}`, mk`${Math.floor(T / l) + 1}\text{ 回}`],
          traps: [[[l, Math.floor(T / l)], r`午前8時の最初の1回も数えます。`]],
          sol: [r`同時に出発するのは、$${a}$ と $${b}$ の公倍数の分だけたったとき。最小公倍数は $${l}$ なので $${l}$ 分後。`, r`10時間は $600$ 分。$600\div${l}$ の商は $${Math.floor(T / l)}$。午前8時の1回を足して $${Math.floor(T / l) + 1}$（回）`],
          v: { type: 3, a, b, l, T },
        };
      },
    },

    {
      id: 'Z03',
      title: 'ユークリッドの互除法',
      short: '互除法',
      min: 3,
      core: true,
      req: ['Z02'],
      key: ['$a$ を $b$ で割った余りが $r$ のとき\n**$a$ と $b$ の最大公約数 ＝ $b$ と $r$ の最大公約数**'],
      how: [r`「割る数」を次の「割られる数」、「余り」を次の「割る数」にして、割り切れるまでくり返す。最後の**割る数**が最大公約数。`],
      miss: r`答えは最後の余りの $0$ ではなく、割り切れたときの割る数。`,
      gen(R, lv) {
        const make = (lo, hi, mx) =>
          R.until(
            () => {
              const g = R.pick([7, 11, 13, 14, 17, 19, 21, 23, 26, 29, 31, 34, 37, 38, 39, 41, 43]);
              const [x, y] = [R.int(8, 60), R.int(5, 40)];
              return { g, a: g * x, b: g * y };
            },
            ({ g, a, b }) => a > b && gcd(a, b) === g && a >= lo && a <= hi && euclid(a, b).length >= 3 && euclid(a, b).length <= mx,
          );
        const show = (rows) => r`$$\begin{aligned}${rows.map(([p, q, k, m]) => r`${p}&=${q}\times${k}${m ? `+${m}` : ''}`).join('\\\\')}\end{aligned}$$`;
        if (lv === 1) {
          const { g, a, b } = make(200, 1500, 4);
          return {
            q: r`互除法を用いて、$${a}$ と $${b}$ の最大公約数を求めよ。`,
            ask: mk`${g}`,
            sol: [r`割り算をくり返す。` + show(euclid(a, b)), r`割り切れたときの割る数が最大公約数なので $${g}$`],
            v: { type: 0, a, b, g },
          };
        }
        const { g, a, b } = make(400, 2600, 5);
        if (R.bool()) {
          return {
            q: r`分数 $\dfrac{${b}}{${a}}$ を約分して、既約分数にせよ。`,
            ask: mk`\dfrac{${b / g}}{${a / g}}`,
            sol: [r`互除法で、$${a}$ と $${b}$ の最大公約数を求める。` + show(euclid(a, b)), r`最大公約数は $${g}$。分母と分子を $${g}$ で割って $$${fr(b, a)}$$`],
            v: { type: 1, a, b, g },
          };
        }
        const l = lcm(a, b);
        return {
          q: r`$${a}$ と $${b}$ の最大公約数 $g$ を求めよ。また、最小公倍数は $g$ の何倍か。`,
          ask: mk`g=${g},\quad${l / g}\text{ 倍}`,
          sol: [r`互除法で最大公約数を求める。` + show(euclid(a, b)), r`$g=${g}$ で割ると $${a}=${g}\times${a / g}$、$${b}=${g}\times${b / g}$`, r`最小公倍数は $${g}\times${a / g}\times${b / g}$ なので、$g$ の $${a / g}\times${b / g}=${l / g}$（倍）`],
          v: { type: 2, a, b, g, k: l / g },
        };
      },
    },

    {
      id: 'Z04',
      title: '1次不定方程式',
      short: '不定方程式',
      min: 7,
      core: true,
      req: ['Z03'],
      key: [r`ax+by=c`, '**1組の解を見つけて引き算**\n$a(x-x_0)=-b(y-y_0)$\n$a$ と $b$ が互いに素なら、$x-x_0$ は $b$ の倍数'],
      how: [
        r`1組の解は、$x=1,\ 2,\ 3,\ \cdots$ と代入してさがすのが速い。見つからないときは互除法を逆にたどる。`,
        r`「$a$ で割ると○余り、$b$ で割ると△余る」は、2通りに表して等しいとおくと不定方程式になる。`,
      ],
      miss: r`解は無数にある。条件（自然数、最小など）に合うように、最後に $k$ の値を決める。`,
      gen(R, lv) {
        if (lv === 1) {
          const { a, b, s, c } = R.until(
            () => ({ a: R.int(3, 23), b: R.int(3, 23), s: R.sign(), c: R.pick([1, 1, 1, 2, 3, 4, 5]) }),
            (t) => {
              if (t.a === t.b || gcd(t.a, t.b) !== 1) return false;
              const [x, y] = solve1(t.a, t.s * t.b, t.c);
              return x >= 2 && x <= 12 && abs(y) >= 1 && abs(y) <= 20;
            },
          );
          const [x, y] = solve1(a, s * b, c);
          return {
            q: r`方程式 $${a}x${s > 0 ? '+' : '-'}${b}y=${c}$ を満たす整数 $x,\ y$ の組のうち、$x$ が最小の自然数であるものを求めよ。`,
            ask: mk`x=${x},\quad y=${y}`,
            sol: [
              r`$y$ について解くと $$y=\dfrac{${s > 0 ? `${c}-${a}x` : `${a}x-${c}`}}{${b}}$$分子が $${b}$ の倍数になる $x$ をさがす。`,
              r`$x=1,\ 2,\ \cdots$ と順に代入すると、$x=${x}$ のとき分子は $${s > 0 ? c - a * x : a * x - c}=${b}\times${y < 0 ? `(${y})` : y}$ となり、初めて割り切れる。`,
              r`よって $x=${x},\ y=${y}$。すべての整数解は $$x=${b}k+${x},\quad y=${s > 0 ? '-' : ''}${a}k${sg(y)}\quad(k\text{ は整数})$$`,
            ],
            v: { type: 0, a, b: s * b, c, x, y },
          };
        }
        if (R.next() < 0.55) {
          const { p, q, s, t, digits } = R.until(() => ({ p: R.int(5, 19), q: R.int(5, 19), s: R.int(1, 12), t: R.int(1, 12), digits: R.pick([0, 3]) }), (o) => o.p !== o.q && gcd(o.p, o.q) === 1 && o.s < o.p && o.t < o.q && o.s !== o.t && o.p * o.q > 60);
          let n = digits ? 100 : 1;
          while (n % p !== s || n % q !== t) n++;
          let n0 = 1;
          while (n0 % p !== s || n0 % q !== t) n0++;
          return {
            q: r`$${p}$ で割ると $${s}$ 余り、$${q}$ で割ると $${t}$ 余るような自然数のうち、${digits ? '3けたで最小' : '最小'}のものを求めよ。`,
            ask: mk`${n}`,
            traps: digits && String(n0).length === 3 && n0 !== n ? [[[n0], r`条件に合いますが、最小ではありません。`]] : [],
            sol: [
              r`求める数を $n$ とすると、整数 $x,\ y$ を使って $n=${p}x+${s}=${q}y+${t}$ と表せる。$$${p}x-${q}y=${t - s}$$`,
              r`これを満たす $x$ のうち、$0$ 以上で最小なのは $x=${(n0 - s) / p}$（このとき $y=${(n0 - t) / q}$）。`,
              r`$n=${p}\times${(n0 - s) / p}+${s}=${n0}$。ほかの解は、$${p}$ と $${q}$ の最小公倍数 $${p * q}$ ずつ大きくなる。`,
              ...(digits ? [n0 === n ? r`$${n0}$ は3けたなので、これが答え。` : r`$${n0}$ に $${p * q}$ を${n - n0 === p * q ? '足して' : `$${(n - n0) / (p * q)}$ 回足して`} $${n}$`] : [r`よって最小の自然数は $${n}$`]),
            ],
            v: { type: 1, p, q, s, t, digits, n },
          };
        }
        const { a, b, c } = R.until(
          () => ({ a: R.int(2, 9), b: R.int(2, 9), c: R.int(20, 100) }),
          (t) => {
            if (t.a >= t.b || gcd(t.a, t.b) !== 1) return false;
            const n = range(1, t.c).filter((x) => t.c - t.a * x > 0 && (t.c - t.a * x) % t.b === 0).length;
            return n >= 2 && n <= 5;
          },
        );
        const ys = range(1, Math.floor(c / b)).filter((y) => c - b * y > 0 && (c - b * y) % a === 0);
        const xs = ys.map((y) => (c - b * y) / a);
        return {
          q: r`方程式 $${a}x+${b}y=${c}$ を満たす**自然数** $x,\ y$ の組は何組あるか。また、そのうち $x$ が最大であるものを求めよ。`,
          ask: [mk`${ys.length}\text{ 組}`, mk`x=${xs[0]},\quad y=${ys[0]}`],
          sol: [
            r`係数の大きい $y$ から決める。$x\geqq1$ より $${b}y\leqq${c}-${a}$ なので $y\leqq${Math.floor((c - a) / b)}$`,
            r`このうち、$${c}-${b}y$ が $${a}$ の倍数になるのは $y=${ys.join(',\\ ')}$`,
            r`$$(x,\ y)=${ys.map((y, i) => `(${xs[i]},\\ ${y})`).join(',\\ ')}$$の $${ys.length}$ 組。$x$ が最大なのは $(${xs[0]},\ ${ys[0]})$`,
          ],
          v: { type: 2, a, b, c, n: ys.length, x: xs[0], y: ys[0] },
        };
      },
    },

    {
      id: 'Z05',
      title: '余りの計算と合同式',
      short: '余りの計算',
      min: 5,
      core: false,
      req: [],
      key: ['足し算・引き算・かけ算の余りは\n**余りどうしを計算**して求められる', r`a\equiv b,\ c\equiv d\ \Rightarrow\ ac\equiv bd\pmod m`],
      how: [
        r`$a\equiv b\pmod m$ は「$a$ と $b$ を $m$ で割った余りが等しい」という記号。`,
        r`累乗は、余りが $1$（または $-1$）になるところを見つけると一気に進む。余りは必ずくり返す。`,
      ],
      miss: r`最後の答えの余りは、$0$ 以上 $m$ 未満の数にもどす。`,
      gen(R, lv) {
        if (lv === 1) {
          const { m, p, q, k, l } = R.until(() => ({ m: R.int(5, 13), p: R.int(2, 12), q: R.int(2, 12), k: R.int(1, 5), l: R.int(1, 5) }), (t) => t.p < t.m && t.q < t.m && t.p !== t.q);
          const lin = k * p + l * q;
          return {
            q: r`整数 $a,\ b$ を $${m}$ で割った余りが、それぞれ $${p},\ ${q}$ である。次の数を $${m}$ で割った余りを求めよ。`,
            ask: [mk`${co(k, 'a')}${sco(l, 'b')}\text{ の余りは }${mod(lin, m)}`, mk`ab\text{ の余りは }${mod(p * q, m)}`, mk`a^2\text{ の余りは }${mod(p * p, m)}`],
            sol: [
              r`余りどうしを計算してから、もう一度 $${m}$ で割る。`,
              r`$${k === 1 ? p : `${k}\\times${p}`}+${l === 1 ? q : `${l}\\times${q}`}=${lin}$ なので、余りは $${mod(lin, m)}$`,
              r`$${p}\times${q}=${p * q}$ なので、余りは $${mod(p * q, m)}$`,
              r`$${p}^2=${p * p}$ なので、余りは $${mod(p * p, m)}$`,
            ],
            v: { type: 0, m, p, q, k, l },
          };
        }
        if (R.next() < 0.7) {
          const { a, m, n, cyc } = R.until(
            () => {
              const t = { a: R.int(2, 19), m: R.pick([5, 7, 9, 10, 11, 13]), n: R.int(20, 100) };
              const c = [];
              let x = mod(t.a, t.m);
              while (!c.includes(x) && c.length < 12) {
                c.push(x);
                x = mod(x * t.a, t.m);
              }
              return { ...t, cyc: c };
            },
            (t) => gcd(t.a, t.m) === 1 && t.cyc.length >= 2 && t.cyc.length <= 6 && t.a % t.m !== 0,
          );
          const L = cyc.length;
          const i = mod(n, L);
          const ans = i === 0 ? cyc[L - 1] : cyc[i - 1];
          return {
            q: m === 10 ? r`$${a}^{${n}}$ の一の位の数を求めよ。` : r`$${a}^{${n}}$ を $${m}$ で割った余りを求めよ。`,
            ask: mk`${ans}`,
            sol: [
              ...(m === 10 ? [r`一の位は、$10$ で割った余り。`] : []),
              r`$${a},\ ${a}^2,\ ${a}^3,\ \cdots$ を $${m}$ で割った余りを順に求めると $$${cyc.join(',\\ ')},\ ${cyc[0]},\ \cdots$$となり、$${L}$ 個ずつくり返す。`,
              i ? r`$${n}\div${L}=${Math.floor(n / L)}$ 余り $${i}$ なので、$${i}$ 番目の $${ans}$` : r`$${n}$ は $${L}$ の倍数なので、くり返しの最後の $${ans}$`,
            ],
            v: { type: 1, a, m, n, ans },
          };
        }
        const m = R.pick([3, 4, 5, 6, 7, 8]);
        const can = [...new Set(range(0, m - 1).map((x) => (x * x) % m))].sort((x, y) => x - y);
        const cannot = range(0, m - 1).filter((x) => !can.includes(x));
        const ok = R.pick(cannot);
        return {
          q: r`整数 $n$ について、$n^2$ を $${m}$ で割った余りとして**ありえない**ものはどれか。`,
          pick: [`$${ok}$`, ...can.slice(0, 3).map((x) => [`$${x}$`, r`$n=${range(0, m - 1).find((k) => (k * k) % m === x)}$ のとき、余りが $${x}$ になります。`])],
          sol: [r`$n$ を $${m}$ で割った余りで分類し、その2乗の余りを調べる。`, r`$n^2$ の余りは $${can.join(',\\ ')}$ だけなので、$${ok}$ になることはない。`],
          solFig: table([['$n$ の余り', ...range(0, m - 1).map((x) => `$${x}$`)], ['$n^2$ の余り', ...range(0, m - 1).map((x) => `$${(x * x) % m}$`)]], { head: 'col', cls: 'tight' }),
          v: { type: 2, m, ok },
        };
      },
    },

    {
      id: 'Z06',
      title: 'n進法',
      short: 'n進法',
      min: 4,
      core: false,
      req: [],
      key: [r`abc_{(n)}=a\times n^2+b\times n+c`, '**10進法 → $n$ 進法**\n$n$ で割った余りを、**下から**読む'],
      how: [r`位の重みは、下から $1,\ n,\ n^2,\ n^3,\ \cdots$。小数なら $\frac1n,\ \frac1{n^2},\ \cdots$。`, r`$n$ 進法で使える数字は $0$ から $n-1$ まで。`],
      miss: r`余りは、割り算をした順とは**逆**に並べる。`,
      gen(R, lv) {
        if (lv === 1) {
          const b = R.pick([2, 2, 3, 4, 5, 6, 7]);
          const n = R.until(() => R.int(12, 400), (x) => toBase(x, b).length >= 3 && toBase(x, b).length <= (b === 2 ? 6 : 4));
          const s = toBase(n, b);
          if (R.bool()) {
            const k = s.length;
            return {
              q: r`$${inBase(s, b)}$ を10進法で表せ。`,
              ask: mk`${n}`,
              sol: [r`位の重みは、下から $${range(0, k - 1).map((i) => b ** i).join(',\\ ')}$`, r`$$${[...s].map((c, i) => `${c}\\times${b ** (k - 1 - i)}`).join('+')}=${n}$$`],
              v: { type: 0, s, b, n },
            };
          }
          const steps = [];
          for (let x = n; x > 0; x = Math.floor(x / b)) steps.push([x, Math.floor(x / b), x % b]);
          return {
            q: r`10進法の $${n}$ を${b}進法で表せ。`,
            ask: mk`${Number(s)}${`{}_{(${b})}`}`,
            traps: [...s].reverse().join('') !== s && s.at(-1) !== '0' ? [[[Number([...s].reverse().join(''))], r`余りを並べる順番が逆です。最後に出た余りが、いちばん上の位になります。`]] : [],
            sol: [r`$${b}$ で割り、余りを書いていく。$$\begin{aligned}${steps.map(([x, q, m]) => r`${x}\div${b}&=${q}\ \cdots\ ${m}`).join('\\\\')}\end{aligned}$$`, r`余りを下から順に読んで $${inBase(s, b)}$`],
            v: { type: 1, s, b, n },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const { n, d } = R.until(() => ({ n: R.int(4, 12), d: [R.int(1, 6), R.int(0, 8), R.int(0, 8)] }), (t) => t.d.every((x) => x < t.n) && t.d[1] > 0);
          const [a, b, c] = d;
          const N = a * n * n + b * n + c;
          // a n^2 + b n + c - N = 0 の因数分解 (n - n0)(a n + a n0 + b)
          return {
            q: r`10進法の $${N}$ を $n$ 進法で表すと $${inBase(d.join(''), 'n')}$ になる。自然数 $n$ の値を求めよ。`,
            ask: mk`n=${n}`,
            sol: [r`位の重みを使って、式に表す。$$${co(a, 'n^2')}${sco(b, 'n')}${c ? sg(c) : ''}=${N}$$`, r`移項して因数分解する。$$${co(a, 'n^2')}${sco(b, 'n')}${sg(c - N)}=0\ \Rightarrow\ (n-${n})(${co(a, 'n')}+${a * n + b})=0$$`, r`$n$ は自然数なので $n=${n}$`],
            v: { type: 2, n, d, N },
          };
        }
        if (kind === 1) {
          const b = R.pick([2, 3, 4, 5]);
          const k = b === 2 ? R.pick([3, 4]) : 2;
          const num = R.until(() => R.int(1, b ** k - 1), (x) => gcd(x, b) === 1);
          const s = toBase(num, b).padStart(k, '0');
          return {
            q: r`$0.${s}_{(${b})}$ を10進法の分数で表せ。`,
            ask: mk`\dfrac{${num}}{${b ** k}}`,
            sol: [r`小数点以下の位の重みは、上から $${range(1, k).map((i) => `\\frac{1}{${b ** i}}`).join(',\\ ')}$`, r`$$${eqs([...s].map((c, i) => (c === '0' ? '' : `\\dfrac{${c}}{${b ** (i + 1)}}`)).filter(Boolean).join('+'), `\\dfrac{${num}}{${b ** k}}`)}$$`],
            v: { type: 3, s, b, num, den: b ** k },
          };
        }
        const [b, k] = R.pick([[2, 4], [2, 5], [2, 6], [2, 7], [3, 3], [3, 4], [4, 3], [4, 4], [5, 3], [5, 4], [6, 3], [7, 3]]);
        return {
          q: r`${b}進法で表すと${k}けたになる自然数は、全部で何個あるか。`,
          ask: mk`${b ** k - b ** (k - 1)}\text{ 個}`,
          traps: [[[b ** k - b ** (k - 1) - 1], r`両端をふくめて数えます。$${b}^{${k - 1}}$ 以上 $${b}^{${k}}$ 未満の個数です。`]],
          sol: [r`${b}進法で${k}けたの数 $N$ は $${b}^{${k - 1}}\leqq N<${b}^{${k}}$ を満たす。`, r`$${b ** (k - 1)}\leqq N<${b ** k}$ なので $${b ** k}-${b ** (k - 1)}=${b ** k - b ** (k - 1)}$（個）`],
          v: { type: 4, b, k },
        };
      },
    },
  ],
};
