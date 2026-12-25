// 数と式
import { r, gcd, fr, sg, co, sco, poly, root, minus, simplifyRoot, reduce } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { numline } from '../lib/fig.js';
import { abs, pm, factorsAsk } from './common.js';

/** たすきがけの表。c() は y つきの項（係数 ±1 は省略）か数だけの項 */
const cross = (p, q, s, t, y = '') => {
  const c = (n) => (y ? co(n, y) : n);
  return r`\begin{array}{ccccr}${p}&&${c(q)}&\longrightarrow&${c(q * s)}\\[-4pt]&\times&&&\\[-4pt]${s}&&${c(t)}&\longrightarrow&${c(p * t)}\\\hline&&&&${c(q * s + p * t)}\end{array}`;
};

export default {
  id: 'N',
  name: '数と式',
  sub: '数学I',
  skills: [
    {
      id: 'N01',
      title: '展開と乗法公式',
      short: '展開',
      min: 4,
      core: true,
      req: [],
      key: [r`(a\pm b)^2=a^2\pm 2ab+b^2`, r`(a+b)(a-b)=a^2-b^2`, r`\begin{aligned}&(ax+b)(cx+d)\\&=acx^2+(ad+bc)x+bd\end{aligned}`],
      how: [
        r`$x$ の係数は「外どうしの積＋内どうしの積」。暗算で一気に書く。`,
        r`かっこが3つ以上なら、かける順番を選ぶ。和と差の形や、同じ形が出る組を先にかける。`,
      ],
      miss: r`$(2x-3)^2$ の真ん中は $2\times2x\times3=12x$。2倍を忘れて $6x$ としない。`,
      gen(R, lv) {
        if (lv === 1) {
          if (R.bool()) {
            const [a, b] = R.until(() => [R.int(2, 5), R.int(2, 5)], ([p, q]) => gcd(p, q) === 1);
            const s = R.sign();
            const op = pm(s);
            return {
              q: r`次の式を展開せよ。$$(${a}x${op}${b}y)^2$$`,
              ask: mk`${a * a}x^2${op}${2 * a * b}xy+${b * b}y^2`,
              traps: [
                [[a * a, a * b, b * b], r`真ん中の項は $2ab$ です。2倍を忘れています。`],
                [[a, 2 * a * b, b], r`$(${a}x)^2=${a * a}x^2$ です。係数も2乗します。`],
              ],
              sol: [
                r`公式 $(a${s > 0 ? '+' : '-'}b)^2=a^2${op}2ab+b^2$ の形。$a=${a}x,\ b=${b}y$ とみる。`,
                r`真ん中の項は $2\times ${a}x\times ${b}y=${2 * a * b}xy$`,
                r`$$(${a}x${op}${b}y)^2=${a * a}x^2${op}${2 * a * b}xy+${b * b}y^2$$`,
              ],
              v: { f: (x, y) => (a * x + s * b * y) ** 2, g: (x, y) => a * a * x * x + s * 2 * a * b * x * y + b * b * y * y },
            };
          }
          const [a, b, c, d] = R.until(
            () => [R.int(1, 4), R.nz(-7, 7), R.int(2, 5), R.nz(-7, 7)],
            ([p, q, s, t]) => abs(p * t + q * s) >= 2 && !(p === s && q === t) && gcd(p, q) === 1 && gcd(s, t) === 1,
          );
          const m = a * d + b * c;
          const n = b * d;
          return {
            q: r`次の式を展開せよ。$$(${co(a, 'x')}${sg(b)})(${c}x${sg(d)})$$`,
            ask: mk`${a * c}x^2${pm(m)}${abs(m)}x${pm(n)}${abs(n)}`,
            traps: [[[a * c, abs(a * d - b * c), abs(n)], r`$x$ の係数は、外どうしの積と内どうしの積の「和」です。符号をつけたまま計算しましょう。`]],
            sol: [
              r`$x^2$ の係数は $${a}\times${c}=${a * c}$、定数項は $${b < 0 ? `(${b})` : b}\times${d < 0 ? `(${d})` : d}=${n}$`,
              r`$x$ の係数は外どうし＋内どうし。$$${a}\times${d < 0 ? `(${d})` : d}+${b < 0 ? `(${b})` : b}\times${c}=${m}$$`,
              r`よって $${poly([a * c, m, n])}$`,
            ],
            v: { f: (x) => (a * x + b) * (c * x + d), g: (x) => a * c * x * x + m * x + n },
          };
        }
        const type = R.int(0, 2);
        if (type === 0) {
          const [a, b, c, d] = R.until(
            () => {
              const s = R.nz(-6, 6);
              const p = R.nz(-6, 6);
              const q = R.nz(-6, 6);
              return [p, q, s - q, s - p].sort((x, y) => x - y);
            },
            ([p, q, s, t]) => {
              const S = p + t;
              const [P, Q] = [p * t, q * s];
              return (
                new Set([p, q, s, t]).size === 4 && [p, q, s, t].every((x) => x && abs(x) <= 6) && S !== 0 && P + Q !== 0 &&
                abs(S * S + P + Q) >= 2 && abs(S * (P + Q)) >= 2 && abs(P * Q) <= 200
              );
            },
          );
          const S = a + d;
          const [P, Q] = [a * d, b * c];
          const k = [1, 2 * S, S * S + P + Q, S * (P + Q), P * Q];
          const X = poly([1, S, 0]);
          return {
            q: r`次の式を展開せよ。$$(${minus('x', -a)})(${minus('x', -b)})(${minus('x', -c)})(${minus('x', -d)})$$`,
            ask: mk`x^4${pm(k[1])}${abs(k[1])}x^3${pm(k[2])}${abs(k[2])}x^2${pm(k[3])}${abs(k[3])}x${pm(k[4])}${abs(k[4])}`,
            sol: [
              r`定数項の和が等しくなる組を先にかけると、$x$ を含む部分がそろう。$$(${minus('x', -a)})(${minus('x', -d)})=${poly([1, S, P])}$$$$(${minus('x', -b)})(${minus('x', -c)})=${poly([1, S, Q])}$$`,
              r`$X=${X}$ とおくと $$(X${sg(P)})(X${sg(Q)})=X^2${sco(P + Q, 'X')}${sg(P * Q)}$$`,
              r`$X$ をもどして展開する。$$(${X})^2${sco(P + Q, `(${X})`)}${sg(P * Q)}$$$$=${poly(k)}$$`,
            ],
            v: { f: (x) => (x + a) * (x + b) * (x + c) * (x + d), g: (x) => k.reduce((s, t) => s * x + t, 0) },
          };
        }
        if (type === 1) {
          const [a, b] = R.until(() => [R.int(1, 3), R.int(1, 5)], ([p, q]) => gcd(p, q) === 1 && p + q > 2);
          const [A, B] = [a * a, b * b];
          const ax = co(a, 'x');
          return {
            q: r`次の式を展開せよ。$$(${ax}+${b})^2(${ax}-${b})^2$$`,
            ask: a === 1 ? mk`x^4-${2 * B}x^2+${B * B}` : mk`${A * A}x^4-${2 * A * B}x^2+${B * B}`,
            traps: [[a === 1 ? [B, B * B] : [A * A, A * B, B * B], r`$(${co(A, 'x^2')}-${B})^2$ の真ん中は $2\times ${co(A, 'x^2')}\times ${B}$。2倍を忘れています。`]],
            sol: [
              r`それぞれ2乗してからかけると大変。先に $(${ax}+${b})(${ax}-${b})$ をまとめる。`,
              r`$$\{(${ax}+${b})(${ax}-${b})\}^2=(${co(A, 'x^2')}-${B})^2$$`,
              r`$$=${poly([A * A, 0, -2 * A * B, 0, B * B])}$$`,
            ],
            v: { f: (x) => (a * x + b) ** 2 * (a * x - b) ** 2, g: (x) => A * A * x ** 4 - 2 * A * B * x * x + B * B },
          };
        }
        const [a, b] = R.until(() => [R.nz(-4, 4), R.nz(-5, 5)], ([p, q]) => abs(p) >= 2 && abs(q) >= 2);
        return {
          q: r`次の式を展開せよ。$$(x${sco(a, 'y')}${sg(b)})^2$$`,
          ask: mk`x^2+${a * a}y^2${pm(a)}${2 * abs(a)}xy${pm(b)}${2 * abs(b)}x${pm(a * b)}${2 * abs(a * b)}y+${b * b}`,
          sol: [
            r`3つの項の2乗は $$(a+b+c)^2=a^2+b^2+c^2+2ab+2bc+2ca$$`,
            r`それぞれの2乗: $x^2,\ ${a * a}y^2,\ ${b * b}$`,
            r`2つずつの積の2倍: $2\cdot x\cdot(${a}y)=${2 * a}xy$、$2\cdot x\cdot(${b})=${2 * b}x$、$2\cdot(${a}y)\cdot(${b})=${2 * a * b}y$`,
          ],
          v: {
            f: (x, y) => (x + a * y + b) ** 2,
            g: (x, y) => x * x + a * a * y * y + 2 * a * x * y + 2 * b * x + 2 * a * b * y + b * b,
          },
        };
      },
    },

    {
      id: 'N02',
      title: '因数分解の基本',
      short: '因数分解',
      min: 4,
      core: true,
      req: ['N01'],
      key: [r`x^2+(a+b)x+ab=(x+a)(x+b)`, r`a^2-b^2=(a+b)(a-b)`],
      how: [
        r`見る順番は決まっている。①共通因数をくくる　②2乗の差か　③かけて定数項、たして $x$ の係数になる2数を探す。`,
        r`定数項が正なら2数は同符号、負なら異符号。`,
      ],
      miss: r`分解できるところまで分解する。$x^4-16=(x^2+4)(x^2-4)$ で止めない。`,
      gen(R, lv) {
        if (lv === 1) {
          if (R.next() < 0.3) {
            const [a, b] = R.until(() => [R.int(2, 7), R.int(2, 9)], ([p, q]) => gcd(p, q) === 1);
            return {
              q: r`次の式を因数分解せよ。$$${a * a}x^2-${b * b}y^2$$`,
              ask: mk`(${a}x+${b}y)(${a}x-${b}y)`,
              sol: [r`2乗の差の形。$$(${a}x)^2-(${b}y)^2$$`, r`$a^2-b^2=(a+b)(a-b)$ より $$(${a}x+${b}y)(${a}x-${b}y)$$`],
              traps: [[[a * a, b * b, a * a, b * b], r`$${a * a}=${a}^2$、$${b * b}=${b}^2$ です。2乗する前の数を入れます。`]],
              v: { f: (x, y) => a * a * x * x - b * b * y * y, g: (x, y) => (a * x + b * y) * (a * x - b * y) },
            };
          }
          const [a, b] = R.until(() => [R.nz(-9, 9), R.nz(-9, 9)], ([p, q]) => p < q && p + q !== 0);
          const { ask, alt } = factorsAsk([a, b]);
          const traps = a * b < 0 && abs(a) !== abs(b) ? [[[abs(a), abs(b)], r`かけると $${a * b}$ ですが、たすと $${-(a + b)}$ になってしまいます。符号が逆です。`]] : [];
          return {
            q: r`次の式を因数分解せよ。$$${poly([1, a + b, a * b])}$$`,
            ask,
            alt,
            traps,
            sol: [
              r`かけて $${a * b}$、たして $${a + b}$ になる2数を探す。`,
              r`$${b}\times(${a})=${a * b}$、$${b}+(${a})=${a + b}$ だから、2数は $${b}$ と $${a}$`,
              r`$$${poly([1, a + b, a * b])}=(x${sg(b)})(x${sg(a)})$$`,
            ],
            v: { f: (x) => x * x + (a + b) * x + a * b, g: (x) => (x + a) * (x + b) },
          };
        }
        const type = R.int(0, 2);
        if (type === 0) {
          const [k, a, b] = R.until(() => [R.int(2, 6), R.nz(-7, 7), R.nz(-7, 7)], ([, p, q]) => p < q && p + q !== 0);
          const { ask, alt } = factorsAsk([a, b], { head: [{ n: k }] });
          return {
            q: r`次の式を因数分解せよ。$$${poly([k, k * (a + b), k * a * b])}$$`,
            ask,
            alt,
            sol: [
              r`まず共通因数 $${k}$ をくくる。$$${k}(${poly([1, a + b, a * b])})$$`,
              r`かけて $${a * b}$、たして $${a + b}$ になる2数は $${b}$ と $${a}$`,
              r`$$${k}(x${sg(b)})(x${sg(a)})$$`,
            ],
            v: { f: (x) => k * x * x + k * (a + b) * x + k * a * b, g: (x) => k * (x + a) * (x + b) },
          };
        }
        if (type === 1) {
          const [a, b] = R.until(() => [R.int(1, 3), R.int(2, 5)], ([p, q]) => gcd(p, q) === 1);
          const ax = co(a, 'x');
          const [A, B] = [a * a, b * b];
          return {
            q: r`次の式を、係数が整数の範囲で因数分解せよ。$$${poly([A * A, 0, 0, 0, -B * B])}$$`,
            ask: a === 1 ? mk`(x^2+${B})(x+${b})(x-${b})` : mk`{(${A}x^2+${B})}\allowbreak{(${a}x+${b})}\allowbreak{(${a}x-${b})}`,
            sol: [
              r`2乗の差とみる。$$(${co(A, 'x^2')})^2-${B}^2=(${co(A, 'x^2')}+${B})(${co(A, 'x^2')}-${B})$$`,
              r`$${co(A, 'x^2')}-${B}$ はもう一度2乗の差になっている。$$${co(A, 'x^2')}-${B}=(${ax}+${b})(${ax}-${b})$$`,
              r`$${co(A, 'x^2')}+${B}$ はこれ以上分解できない。`,
            ],
            v: { f: (x) => A * A * x ** 4 - B * B, g: (x) => (A * x * x + B) * (a * x + b) * (a * x - b) },
          };
        }
        const [a, b] = R.until(() => [R.int(1, 5), R.int(2, 6)], ([p, q]) => p < q);
        const [A, B] = [a * a, b * b];
        return {
          q: r`次の式を因数分解せよ。$$${poly([1, 0, -(A + B), 0, A * B])}$$`,
          ask: mk`(x+${a})(x-${a})(x+${b})(x-${b})`,
          alt: [[b, b, a, a], [a, b, b, a], [b, a, a, b]],
          sol: [
            r`$X=x^2$ とおくと $$X^2-${A + B}X+${A * B}=(X-${A})(X-${B})$$`,
            r`$X$ をもどすと $(x^2-${A})(x^2-${B})$。どちらも2乗の差なので、さらに分解する。`,
            r`$$(x+${a})(x-${a})(x+${b})(x-${b})$$`,
          ],
          v: { f: (x) => x ** 4 - (A + B) * x * x + A * B, g: (x) => (x * x - A) * (x * x - B) },
        };
      },
    },

    {
      id: 'N03',
      title: 'たすきがけ',
      short: 'たすきがけ',
      min: 5,
      core: true,
      req: ['N02'],
      key: [r`\begin{aligned}&acx^2+(ad+bc)x+bd\\&=(ax+b)(cx+d)\end{aligned}`, cross(2, 3, 3, -1)],
      how: [
        r`左の列に $x^2$ の係数、右の列に定数項を、それぞれ積の形で書く。`,
        r`ななめにかけてたした値が $x$ の係数になれば当たり。上の図は $6x^2+7x-3=(2x+3)(3x-1)$`,
      ],
      miss: r`かっこの中は「横」に読む。上の段が1つめ、下の段が2つめのかっこ。`,
      gen(R, lv) {
        const [p, q, s, t] =
          lv === 1
            ? R.until(
                () => [1, R.nz(-6, 6), R.pick([2, 3, 5]), R.nz(-7, 7)],
                ([a, b, c, d]) => gcd(c, d) === 1 && a * d + b * c !== 0 && abs(b * d) >= 2,
              )
            : R.until(
                () => [R.int(2, 4), R.nz(-5, 5), R.int(2, 5), R.nz(-7, 7)],
                ([a, b, c, d]) => gcd(a, b) === 1 && gcd(c, d) === 1 && a * d + b * c !== 0 && (a !== c || b !== d) && a <= c && abs(b) >= 2 && abs(d) >= 2,
              );
        const [A, B, C] = [p * s, p * t + q * s, q * t];
        const two = lv === 2 && R.bool();
        const y = two ? 'y' : '';
        const expr = two ? `${co(A, 'x^2')}${sco(B, 'xy')}${sco(C, 'y^2')}` : poly([A, B, C]);
        // 符号が違うときは ＋ のかっこを先に置く
        const flip = q < 0 && t > 0 && p > 1;
        const [a, b, c, d] = flip ? [s, t, p, q] : [p, q, s, t];
        const ask =
          a === 1
            ? [`(x${pm(b)}`, { n: abs(b) }, `${y})(`, { n: c }, `x${pm(d)}`, { n: abs(d) }, `${y})`]
            : ['(', { n: a }, `x${pm(b)}`, { n: abs(b) }, `${y})(`, { n: c }, `x${pm(d)}`, { n: abs(d) }, `${y})`];
        const alt = a > 1 && b * d > 0 ? [[c, abs(d), a, abs(b)]] : [];
        const traps =
          a === 1 && b * d > 0 && b !== d
            ? [[[abs(d), c, abs(b)], r`ななめに読んでいます。たすきがけの表は横に読むと $(x${sg(b)})(${c}x${sg(d)})$ になります。`]]
            : a > 1 && b * d > 0
              ? [[[a, abs(d), c, abs(b)], r`ななめに読んでいます。表は横に読みます。`]]
              : [];
        return {
          q: r`次の式を因数分解せよ。$$${expr}$$`,
          ask,
          alt,
          traps,
          sol: [
            r`$x^2$ の係数 $${A}=${a}\times${c}$、${two ? r`$y^2$ の係数` : '定数項'} $${C}=${b < 0 ? `(${b})` : b}\times${d < 0 ? `(${d})` : d}$ に分ける。`,
            r`ななめにかけてたすと、真ん中の係数 $${B}$ に一致する。$$${cross(a, b, c, d, y)}$$`,
            r`横に読んで $$(${co(a, 'x')}${sg(b)}${y})(${co(c, 'x')}${sg(d)}${y})$$`,
          ],
          v: {
            f: (x, yy) => A * x * x + B * x * (two ? yy : 1) + C * (two ? yy * yy : 1),
            g: (x, yy) => (a * x + b * (two ? yy : 1)) * (c * x + d * (two ? yy : 1)),
          },
        };
      },
    },

    {
      id: 'N04',
      title: '置き換えと2文字の因数分解',
      short: '置き換え',
      min: 6,
      core: false,
      req: ['N03'],
      key: ['同じかたまりは**1つの文字に置きかえる**\n$(x+y)^2-3(x+y)-10$\n$=A^2-3A-10\\quad(A=x+y)$', '2文字の式は **$x$ について整理**して、たすきがけ'],
      how: [
        r`同じかたまりがあれば1文字におきかえる。`,
        r`文字が2つ以上なら、次数のいちばん低い文字で整理する。次数が同じなら $x$ で整理し、残りを先に因数分解してからたすきがけ。`,
      ],
      miss: r`おきかえた文字は最後にもどす。もどしたあと、さらに分解できないかも確認する。`,
      gen(R, lv) {
        if (lv === 1) {
          const [k, a, b] = R.until(() => [R.int(1, 3), R.nz(-8, 8), R.nz(-8, 8)], ([, p, q]) => p < q && p + q !== 0);
          const T = `x+${co(k, 'y')}`;
          const { ask, alt } = factorsAsk([a, b], { v: T });
          return {
            q: r`次の式を因数分解せよ。$$(${T})^2${sco(a + b, `(${T})`)}${sg(a * b)}$$`,
            ask,
            alt,
            sol: [
              r`$A=${T}$ とおく。$$A^2${sco(a + b, 'A')}${sg(a * b)}$$`,
              r`かけて $${a * b}$、たして $${a + b}$ になる2数は $${b}$ と $${a}$。$$(A${sg(b)})(A${sg(a)})$$`,
              r`$A$ をもどす。$$(${T}${sg(b)})(${T}${sg(a)})$$`,
            ],
            v: {
              f: (x, y) => (x + k * y) ** 2 + (a + b) * (x + k * y) + a * b,
              g: (x, y) => (x + k * y + a) * (x + k * y + b),
            },
          };
        }
        if (R.next() < 0.35) {
          // (x^2+sx)^2 + p(x^2+sx) + q
          const [a, b, c, d] = R.until(
            () => {
              const s = R.nz(-5, 5);
              const p = R.nz(-6, 6);
              const q = R.nz(-6, 6);
              return [p, s - p, q, s - q];
            },
            (t) => t.every((x) => x && abs(x) <= 6) && t[0] < t[1] && t[2] < t[3] && t[0] < t[2] && t[0] * t[1] + t[2] * t[3] !== 0,
          );
          const s = a + b;
          const [P, Q] = [a * b, c * d];
          const { ask, alt } = factorsAsk([a, b, c, d]);
          const X = poly([1, s, 0]);
          return {
            q: r`次の式を因数分解せよ。$$(${X})^2${sco(P + Q, `(${X})`)}${sg(P * Q)}$$`,
            ask,
            alt,
            sol: [
              r`$A=${X}$ とおくと $$A^2${sco(P + Q, 'A')}${sg(P * Q)}=(A${sg(P)})(A${sg(Q)})$$`,
              r`もどすと $(${poly([1, s, P])})(${poly([1, s, Q])})$。どちらもまだ分解できる。`,
              r`$$(x${sg(a)})(x${sg(b)})(x${sg(c)})(x${sg(d)})$$`,
            ],
            v: {
              f: (x) => (x * x + s * x) ** 2 + (P + Q) * (x * x + s * x) + P * Q,
              g: (x) => (x + a) * (x + b) * (x + c) * (x + d),
            },
          };
        }
        const [q, m, n] = R.until(
          () => [R.pick([2, 3, -2, -3]), R.nz(-5, 5), R.nz(-5, 5)],
          ([a, b, c]) => b + c !== 0 && c + a * b !== 0 && b !== c,
        );
        // (x + y + m)(x + qy + n)
        const cy = n + q * m;
        const expr = `x^2${sco(1 + q, 'xy')}${sco(q, 'y^2')}${sco(m + n, 'x')}${sco(cy, 'y')}${sg(m * n)}`;
        return {
          q: r`次の式を因数分解せよ。$$${expr}$$`,
          ask: mk`(x+y${pm(m)}${abs(m)})(x${pm(q)}${abs(q)}y${pm(n)}${abs(n)})`,
          sol: [
            r`$x$ について整理する。$$x^2+(${co(1 + q, 'y')}${sg(m + n)})x+(${co(q, 'y^2')}${sco(cy, 'y')}${sg(m * n)})$$`,
            r`$y$ だけの部分を先に因数分解する。$$${co(q, 'y^2')}${sco(cy, 'y')}${sg(m * n)}=(y${sg(m)})(${co(q, 'y')}${sg(n)})$$`,
            r`2つの和 $(y${sg(m)})+(${co(q, 'y')}${sg(n)})$ が $x$ の係数と一致するので $$(x+y${sg(m)})(x${sco(q, 'y')}${sg(n)})$$`,
          ],
          v: {
            f: (x, y) => x * x + (1 + q) * x * y + q * y * y + (m + n) * x + cy * y + m * n,
            g: (x, y) => (x + y + m) * (x + q * y + n),
          },
        };
      },
    },

    {
      id: 'N05',
      title: '根号の計算',
      short: '根号の計算',
      min: 4,
      core: true,
      req: ['N01'],
      key: [r`\sqrt a\,\sqrt b=\sqrt{ab}`, r`\sqrt{k^2a}=k\sqrt a\quad(k>0)`, r`\sqrt{a^2}=|a|`],
      how: [r`まず根号の中を小さくする（2乗の因数を外へ出す）。中身がそろえば、文字式と同じように係数だけをたし引きする。`],
      miss: r`$\sqrt2+\sqrt3=\sqrt5$ は誤り。また $\sqrt{(-3)^2}=3$ で、$-3$ ではない。`,
      gen(R, lv) {
        if (lv === 1) {
          const m = R.pick([2, 3, 5, 6, 7]);
          const [ks, s] = R.until(
            () => [R.sample([2, 3, 4, 5, 6], 3), [1, R.sign(), R.sign()]],
            ([k, g]) => {
              const t = k.reduce((x, y, i) => x + y * g[i], 0);
              return t >= 2 && !g.every((z) => z === 1) && Math.max(...k) ** 2 * m <= 180;
            },
          );
          const tot = ks.reduce((x, y, i) => x + y * s[i], 0);
          const show = ks.map((k, i) => `${i ? (s[i] < 0 ? '-' : '+') : ''}\\sqrt{${k * k * m}}`).join('');
          const simp = ks.map((k, i) => `${i ? (s[i] < 0 ? '-' : '+') : ''}${k}\\sqrt{${m}}`).join('');
          return {
            q: r`次の計算をせよ。$$${show}$$`,
            ask: mk`${tot}\sqrt{${m}}`,
            sol: [
              r`根号の中から2乗の因数を外に出す。${ks.map((k) => r`$$\sqrt{${k * k * m}}=\sqrt{${k}^2\times${m}}=${k}\sqrt{${m}}$$`).join('')}`,
              r`係数だけを計算する。$$${simp}=${root(tot, m)}$$`,
            ],
            v: { value: ks.reduce((x, k, i) => x + s[i] * Math.sqrt(k * k * m), 0), ans: tot * Math.sqrt(m) },
          };
        }
        const type = R.int(0, 2);
        if (type === 0) {
          const [a, b] = R.until(() => [R.pick([2, 3, 5, 7, 11]), R.pick([2, 3, 5, 7])], ([p, q]) => p > q);
          const s = R.sign();
          return {
            q: r`次の計算をせよ。$$(\sqrt{${a}}${pm(s)}\sqrt{${b}})^2$$`,
            ask: mk`${a + b}${pm(s)}${2}\sqrt{${a * b}}`,
            sol: [
              r`$(a${pm(s)}b)^2=a^2${pm(s)}2ab+b^2$ を使う。$$(\sqrt{${a}})^2${pm(s)}2\sqrt{${a}}\sqrt{${b}}+(\sqrt{${b}})^2$$`,
              r`$$=${a}${pm(s)}2\sqrt{${a * b}}+${b}=${a + b}${pm(s)}2\sqrt{${a * b}}$$`,
            ],
            v: { value: (Math.sqrt(a) + s * Math.sqrt(b)) ** 2, ans: a + b + s * 2 * Math.sqrt(a * b) },
          };
        }
        if (type === 1) {
          const [a, b, p, q, u, w] = R.until(
            () => [R.pick([2, 3, 5, 7]), R.pick([2, 3, 5, 7]), R.int(1, 3), R.nz(-3, 3), R.int(1, 3), R.nz(-3, 3)],
            ([x, y, c, d, e, g]) => x !== y && c * e * x + d * g * y !== 0 && abs(c * g + d * e) >= 2 && !(c === e && d === g),
          );
          const I = p * u * a + q * w * b;
          const K = p * w + q * u;
          return {
            q: r`次の計算をせよ。$$(${root(p, a)}${sco(q, `\\sqrt{${b}}`)})(${root(u, a)}${sco(w, `\\sqrt{${b}}`)})$$`,
            ask: mk`${I < 0 ? '-' : ''}${abs(I)}${pm(K)}${abs(K)}\sqrt{${a * b}}`,
            sol: [
              r`文字式と同じように展開する。根号のない部分は $$${p * u}\times${a}${sg(q * w)}\times${b}=${I}$$`,
              r`$\sqrt{${a * b}}$ の係数は外どうし＋内どうし。$$${p}\times${w < 0 ? `(${w})` : w}+${q < 0 ? `(${q})` : q}\times${u}=${K}$$`,
              r`よって $${I}${sco(K, `\\sqrt{${a * b}}`)}$`,
            ],
            v: {
              value: (p * Math.sqrt(a) + q * Math.sqrt(b)) * (u * Math.sqrt(a) + w * Math.sqrt(b)),
              ans: I + K * Math.sqrt(a * b),
            },
          };
        }
        const m = R.pick([2, 3, 5, 6, 7, 10, 11, 13]);
        const n = Math.ceil(Math.sqrt(m)) + R.int(0, 2);
        return {
          q: r`次の式を簡単にせよ。$$\sqrt{(\sqrt{${m}}-${n})^2}$$`,
          ask: mk`${n}-\sqrt{${m}}`,
          sol: [
            r`$\sqrt{a^2}=|a|$ だから、$|\sqrt{${m}}-${n}|$ を考える。`,
            r`$${n}=\sqrt{${n * n}}>\sqrt{${m}}$ なので $\sqrt{${m}}-${n}$ は負。`,
            r`負の数の絶対値は符号を変える。$$|\sqrt{${m}}-${n}|=-(\sqrt{${m}}-${n})=${n}-\sqrt{${m}}$$`,
          ],
          v: { value: Math.sqrt((Math.sqrt(m) - n) ** 2), ans: n - Math.sqrt(m) },
        };
      },
    },

    {
      id: 'N06',
      title: '分母の有理化',
      short: '有理化',
      min: 4,
      core: true,
      req: ['N05'],
      key: [r`\dfrac{a}{\sqrt b}=\dfrac{a\sqrt b}{b}`, r`\dfrac{c}{\sqrt a-\sqrt b}=\dfrac{c(\sqrt a+\sqrt b)}{a-b}`],
      how: [r`分母が $\sqrt a\pm\sqrt b$ の形なら、真ん中の符号を変えた式を分子と分母にかける。和と差の積で根号が消える。`],
      miss: r`分子にも同じ式をかける。最後の約分は、分子のすべての項でそろって割れるときだけ。`,
      gen(R, lv) {
        if (lv === 1) {
          const [c, m] = R.until(() => [R.int(2, 15), R.pick([2, 3, 5, 6, 7, 10])], ([a, b]) => reduce(a, b)[0] >= 2 || b === 6);
          const [k, d] = reduce(c, m);
          const ask =
            d === 1 ? (k === 1 ? mk`\sqrt{${m}}` : mk`${k}\sqrt{${m}}`) : k === 1 ? mk`\dfrac{\sqrt{${m}}}{${d}}` : mk`\dfrac{${k}\sqrt{${m}}}{${d}}`;
          return {
            q: r`分母を有理化せよ。$$\dfrac{${c}}{\sqrt{${m}}}$$`,
            ask,
            traps: d === 1 ? [[k === 1 ? [m] : [c, m], r`分母の $${m}$ で割るのを忘れています。`]] : [],
            sol: [
              r`分子と分母に $\sqrt{${m}}$ をかける。$$\dfrac{${c}\times\sqrt{${m}}}{\sqrt{${m}}\times\sqrt{${m}}}=\dfrac{${c}\sqrt{${m}}}{${m}}$$`,
              gcd(c, m) > 1 ? r`$${gcd(c, m)}$ で約分して $${d === 1 ? root(k, m) : `\\dfrac{${root(k, m)}}{${d}}`}$` : r`これ以上約分できない。`,
            ],
            v: { value: c / Math.sqrt(m), ans: (k * Math.sqrt(m)) / d },
          };
        }
        if (R.bool()) {
          const [a, b] = R.until(() => [R.pick([3, 5, 6, 7, 10, 11]), R.pick([2, 3, 5, 6, 7])], ([p, q]) => p > q && gcd(p, q) === 1);
          const s = R.sign();
          // (√a + s√b)/(√a - s√b) = (a+b + 2s√ab)/(a-b)
          const g = gcd(gcd(a + b, 2), a - b);
          const [P, Q, D] = [(a + b) / g, 2 / g, (a - b) / g];
          const op = pm(s);
          const body = Q === 1 ? mk`${P}${op}\sqrt{${a * b}}` : mk`${P}${op}${Q}\sqrt{${a * b}}`;
          return {
            q: r`分母を有理化せよ。$$\dfrac{\sqrt{${a}}${op}\sqrt{${b}}}{\sqrt{${a}}${pm(-s)}\sqrt{${b}}}$$`,
            ask: D === 1 ? body : [String.raw`\dfrac{`, ...body, '}{', { n: D }, '}'],
            sol: [
              r`分母の符号を変えた $\sqrt{${a}}${op}\sqrt{${b}}$ を分子と分母にかける。$$\dfrac{(\sqrt{${a}}${op}\sqrt{${b}})^2}{(\sqrt{${a}}${pm(-s)}\sqrt{${b}})(\sqrt{${a}}${op}\sqrt{${b}})}$$`,
              r`分子は $${a}${op}2\sqrt{${a * b}}+${b}=${a + b}${op}2\sqrt{${a * b}}$、分母は $${a}-${b}=${a - b}$`,
              g > 1
                ? r`分子の2つの項も分母も $${g}$ で割れるので約分する。`
                : a - b === 1
                  ? r`分母は $1$ なので、分子がそのまま答え。`
                  : r`分子と分母に共通の約数はないので、これで終わり。`,
            ],
            v: {
              value: (Math.sqrt(a) + s * Math.sqrt(b)) / (Math.sqrt(a) - s * Math.sqrt(b)),
              ans: (P + s * Q * Math.sqrt(a * b)) / D,
            },
          };
        }
        const [a, b, k] = R.until(
          () => [R.pick([3, 5, 6, 7, 10, 11, 13]), R.pick([2, 3, 5, 6, 7]), R.int(1, 4)],
          ([p, q, t]) => p > q && (p - q) * t >= 2 && (p - q) * t <= 24,
        );
        const c = (a - b) * k;
        const s = R.sign();
        return {
          q: r`分母を有理化せよ。$$\dfrac{${c}}{\sqrt{${a}}${pm(s)}\sqrt{${b}}}$$`,
          ask: k === 1 ? mk`\sqrt{${a}}${pm(-s)}\sqrt{${b}}` : mk`${k}(\sqrt{${a}}${pm(-s)}\sqrt{${b}})`,
          sol: [
            r`符号を変えた $\sqrt{${a}}${pm(-s)}\sqrt{${b}}$ を分子と分母にかける。$$\dfrac{${c}(\sqrt{${a}}${pm(-s)}\sqrt{${b}})}{(\sqrt{${a}})^2-(\sqrt{${b}})^2}$$`,
            a - b === 1 ? r`分母は $${a}-${b}=1$` : r`分母は $${a}-${b}=${a - b}$ なので約分できる。$$\dfrac{${c}}{${a - b}}=${k}$$`,
          ],
          v: { value: c / (Math.sqrt(a) + s * Math.sqrt(b)), ans: k * (Math.sqrt(a) - s * Math.sqrt(b)) },
        };
      },
    },

    {
      id: 'N07',
      title: '対称式の値',
      short: '対称式',
      min: 4,
      core: true,
      req: ['N06'],
      key: [r`x^2+y^2=(x+y)^2-2xy`, r`x^2+\dfrac{1}{x^2}=\left(x+\dfrac{1}{x}\right)^2-2`],
      how: [
        r`$x$ と $y$ を入れかえても変わらない式は、和 $x+y$ と積 $xy$ だけで表せる。`,
        r`複雑な $x,\ y$ が与えられたら、先に $x+y$ と $xy$ を計算してから代入する。`,
      ],
      miss: r`引くのは $2xy$。$xy$ が負なら $-2xy$ はプラスになる。`,
      gen(R, lv) {
        if (lv === 1) {
          const [s, p] = R.until(() => [R.int(2, 8), R.nz(-9, 9)], ([a, b]) => a * a - 4 * b > 0 && b !== 1);
          return {
            q: r`$x+y=${s},\ xy=${p}$ のとき、次の式の値を求めよ。`,
            ask: [mk`x^2+y^2=${s * s - 2 * p}`, mk`x^2y+xy^2=${s * p}`],
            traps: [
              [[s * s - p, s * p], r`$(x+y)^2=x^2+2xy+y^2$ なので、引くのは $xy$ ではなく $2xy$ です。`],
              [[s * s + 2 * p, s * p], r`$2xy$ は「引く」です。符号を確認しましょう。`],
              [[s * s, s * p], r`$(x+y)^2$ には $2xy$ がふくまれています。それを引きます。`],
            ],
            sol: [
              r`$$x^2+y^2=(x+y)^2-2xy=${s}^2-2\times${p < 0 ? `(${p})` : p}=${s * s - 2 * p}$$`,
              r`共通因数 $xy$ をくくる。$$x^2y+xy^2=xy(x+y)=${p}\times${s}=${s * p}$$`,
            ],
            v: { s, p, ans: [s * s - 2 * p, s * p] },
          };
        }
        if (R.next() < 0.4) {
          const k = R.int(3, 7);
          const t = k * k - 2;
          return {
            q: r`$x+\dfrac{1}{x}=${k}$ のとき、次の式の値を求めよ。`,
            ask: [mk`x^2+\dfrac{1}{x^2}=${t}`, mk`x^4+\dfrac{1}{x^4}=${t * t - 2}`],
            traps: [[[k * k, k ** 4], r`2乗すると真ん中に $2\cdot x\cdot\dfrac{1}{x}=2$ が出ます。それを引きます。`]],
            sol: [
              r`$x\cdot\dfrac{1}{x}=1$ なので、積が $1$ の対称式とみる。$$x^2+\dfrac{1}{x^2}=\left(x+\dfrac{1}{x}\right)^2-2=${k}^2-2=${t}$$`,
              r`もう一度同じことをする。$$x^4+\dfrac{1}{x^4}=\left(x^2+\dfrac{1}{x^2}\right)^2-2=${t}^2-2=${t * t - 2}$$`,
            ],
            v: { k, ans: [t, t * t - 2] },
          };
        }
        if (R.next() < 0.45) {
          const [a, b] = R.until(() => [R.pick([3, 5, 6, 7, 10, 11, 13]), R.pick([2, 3, 5, 6, 7, 10])], ([p, q]) => p > q && p - q >= 2);
          const [n, d] = reduce(2 * (a + b), a - b);
          const cut = gcd(2 * (a + b), a - b) > 1;
          return {
            q: r`$x=\sqrt{${a}}+\sqrt{${b}},\ y=\sqrt{${a}}-\sqrt{${b}}$ のとき、次の式の値を求めよ。`,
            ask: [mk`x^2+y^2=${2 * (a + b)}`, d === 1 ? mk`\dfrac yx+\dfrac xy=${n}` : mk`\dfrac yx+\dfrac xy=\dfrac{${n}}{${d}}`],
            sol: [
              r`和と積を先に求める。$$x+y=2\sqrt{${a}},\quad xy=${a}-${b}=${a - b}$$`,
              r`$$x^2+y^2=(x+y)^2-2xy=${4 * a}-${2 * (a - b)}=${2 * (a + b)}$$`,
              r`通分して $$\dfrac yx+\dfrac xy=\dfrac{x^2+y^2}{xy}=\dfrac{${2 * (a + b)}}{${a - b}}${cut ? `=${fr(n, d)}` : ''}$$`,
            ],
            v: { a, b, two: true, ans: [2 * (a + b), n / d] },
          };
        }
        const [a, b] = R.pick([[5, 3], [3, 2], [7, 5], [7, 3], [6, 5], [7, 6], [6, 2], [6, 3], [10, 5], [10, 6]]);
        const S = (2 * (a + b)) / (a - b);
        const inv = R.bool();
        const den = a - b;
        return {
          q: r`$x=\dfrac{\sqrt{${a}}+\sqrt{${b}}}{\sqrt{${a}}-\sqrt{${b}}},\ y=\dfrac{\sqrt{${a}}-\sqrt{${b}}}{\sqrt{${a}}+\sqrt{${b}}}$ のとき、次の式の値を求めよ。`,
          ask: [mk`x+y=${S}`, inv ? mk`\dfrac yx+\dfrac xy=${S * S - 2}` : mk`x^2+y^2=${S * S - 2}`],
          sol: [
            r`$x$ と $y$ は逆数どうしなので $xy=1$`,
            r`通分して和を求める。$$x+y=\dfrac{(\sqrt{${a}}+\sqrt{${b}})^2+(\sqrt{${a}}-\sqrt{${b}})^2}{${a}-${b}}=\dfrac{2(${a}+${b})}{${den}}=${S}$$`,
            inv
              ? r`$$\dfrac yx+\dfrac xy=\dfrac{x^2+y^2}{xy}=\dfrac{(x+y)^2-2xy}{xy}=${S}^2-2=${S * S - 2}$$`
              : r`$$x^2+y^2=(x+y)^2-2xy=${S}^2-2=${S * S - 2}$$`,
          ],
          v: { a, b, ans: [S, S * S - 2] },
        };
      },
    },

    {
      id: 'N08',
      title: '整数部分と小数部分',
      short: '整数部分',
      min: 4,
      core: false,
      req: ['N06'],
      key: [r`(\text{小数部分})=(\text{もとの数})-(\text{整数部分})`, r`2\sqrt7=\sqrt{28},\quad \sqrt{25}<\sqrt{28}<\sqrt{36}`],
      how: [
        r`2乗して、整数の2乗ではさむと整数部分が決まる。`,
        r`係数がついた根号は、係数を中に入れてからはさむ。上の例なら $2\sqrt7$ の整数部分は $5$。`,
      ],
      miss: r`$\sqrt7$ の整数部分は $2$ だが、$2\sqrt7$ の整数部分は $4$ ではない。`,
      gen(R, lv) {
        if (lv === 1) {
          const [k, m] = R.until(() => [R.int(2, 4), R.pick([2, 3, 5, 6, 7, 10, 11, 13])], ([a, b]) => a * a * b < 200);
          const N = k * k * m;
          const n = Math.floor(Math.sqrt(N));
          const wrong = k * Math.floor(Math.sqrt(m));
          return {
            q: r`$${k}\sqrt{${m}}$ の整数部分を $a$、小数部分を $b$ とするとき、次の値を求めよ。`,
            ask: [mk`a=${n},\ \ b=${String(k)}\sqrt{${String(m)}}-${n}`, mk`b^2+2ab=${N - n * n}`],
            traps:
              wrong === n
                ? []
                : [[[wrong, wrong, N - wrong ** 2], r`$\sqrt{${m}}$ の整数部分を $${k}$ 倍しています。$${k}\sqrt{${m}}=\sqrt{${N}}$ としてから考えます。`]],
            sol: [
              r`$${k}$ を根号の中に入れる。$${k}\sqrt{${m}}=\sqrt{${N}}$ で、$${n}^2=${n * n}<${N}<${(n + 1) ** 2}=${n + 1}^2$ だから $a=${n}$`,
              r`小数部分は、もとの数から整数部分を引いて $b=${k}\sqrt{${m}}-${n}$`,
              r`$b^2+2ab=b(b+2a)$ に代入する。$$(${k}\sqrt{${m}}-${n})(${k}\sqrt{${m}}+${n})=${N}-${n * n}=${N - n * n}$$`,
            ],
            v: { x: k * Math.sqrt(m), a: n, form: (a, b) => b * b + 2 * a * b, val: N - n * n },
          };
        }
        // c/(p-√m) = p+√m  または c/(√m-p) = √m+p
        const [p, m] = R.until(() => [R.int(2, 5), R.pick([2, 3, 5, 6, 7, 8, 10, 11, 13, 14, 15])], ([a, b]) => abs(a * a - b) >= 2 && simplifyRoot(b)[0] === 1);
        const c = abs(p * p - m);
        const f0 = Math.floor(Math.sqrt(m));
        const big = p * p > m;
        const den = big ? `${p}-\\sqrt{${m}}` : `\\sqrt{${m}}-${p}`;
        const conj = big ? `${p}+\\sqrt{${m}}` : `\\sqrt{${m}}+${p}`;
        return {
          q: r`$\dfrac{${c}}{${den}}$ の整数部分を $a$、小数部分を $b$ とするとき、次の値を求めよ。`,
          ask: [mk`a=${p + f0},\ \ b=\sqrt{${m}}-${f0}`, mk`b^2+${String(2 * f0 === 1 ? '' : 2 * f0)}b=${m - f0 * f0}`],
          sol: [
            r`まず有理化する。$$\dfrac{${c}(${conj})}{(${den})(${conj})}=\dfrac{${c}(${conj})}{${c}}=${conj}$$`,
            r`$${f0}<\sqrt{${m}}<${f0 + 1}$ だから $${p + f0}<${conj}<${p + f0 + 1}$。よって $a=${p + f0}$`,
            r`$$b=(${conj})-${p + f0}=\sqrt{${m}}-${f0}$$`,
            r`$b+${f0}=\sqrt{${m}}$ の両辺を2乗すると $b^2+${2 * f0}b+${f0 * f0}=${m}$ なので $$b^2+${2 * f0}b=${m - f0 * f0}$$`,
          ],
          v: { x: c / (big ? p - Math.sqrt(m) : Math.sqrt(m) - p), a: p + f0, form: (a, b) => b * b + 2 * f0 * b, val: m - f0 * f0 },
        };
      },
    },

    {
      id: 'N09',
      title: '1次不等式',
      short: '1次不等式',
      min: 4,
      core: true,
      req: [],
      key: [r`-2x<6\quad\Longrightarrow\quad x>-3`],
      how: [
        r`$x$ を左、数を右に集めて、最後に $x$ の係数で割る。負の数で割るときだけ、不等号の向きが変わる。`,
        r`連立不等式は、1つずつ解いてから数直線で重なりをとる。`,
      ],
      miss: r`$<$ と $>$ は端の値を含まない。整数解を数えるときは、端の値を含むかどうかを確かめる。`,
      gen(R, lv) {
        const OPS = { '<': '>', '>': '<', '\\leqq ': '\\geqq ', '\\geqq ': '\\leqq ' };
        if (lv === 1) {
          const op = R.pick(Object.keys(OPS));
          const [a, c, s, b] = R.until(
            () => [R.nz(-5, 5), R.nz(-3, 8), R.nz(-6, 6), R.nz(-9, 9)],
            ([p, q, , ]) => p - q <= -2 && p - q >= -8,
          );
          const k = a - c;
          const d = b + k * s;
          if (d === 0) return this.gen(R, lv);
          const flip = OPS[op];
          return {
            q: r`次の不等式を解け。$$${co(a, 'x')}${sg(b)}${op}${co(c, 'x')}${sg(d)}$$`,
            pick: [
              r`$x${flip}${s}$`,
              [r`$x${op}${s}$`, r`$${k}$ で割るときに、不等号の向きを変え忘れています。`],
              [r`$x${flip}${-s}$`, r`数の符号を確認しましょう。$${k * s}\div(${k})=${s}$ です。`],
              [r`$x${op}${-s}$`, r`符号も不等号の向きも逆になっています。$${co(k, 'x')}${op}${k * s}$ から落ち着いて割りましょう。`],
            ],
            sol: [
              r`$x$ を左、数を右に集める。$$${co(a, 'x')}${sco(-c, 'x')}${op}${d}${sg(-b)}$$$$${co(k, 'x')}${op}${k * s}$$`,
              r`両辺を負の数 $${k}$ で割るので、不等号の向きが変わる。$$x${flip}${s}$$`,
            ],
            v: { l: (x) => a * x + b, r: (x) => c * x + d, op, sol: { op: flip, s } },
          };
        }
        if (R.bool()) {
          const [lo, hi] = R.until(() => [R.int(-6, 3), R.int(-2, 8)], ([p, q]) => q - p >= 3 && q - p <= 9 && p !== 0 && q !== 0);
          const [oL, oH] = [R.bool(), R.bool()]; // true: 含まない
          // 1つめ: (a-c)x + ... → x > lo 、2つめ: x < hi
          const [a, c, b] = R.until(() => [R.int(2, 6), R.int(1, 4), R.nz(-7, 7)], ([p, q]) => p - q >= 1 && p - q <= 4);
          const d = b + (a - c) * lo;
          const [e, g, h] = R.until(() => [R.int(1, 4), R.int(2, 6), R.nz(-7, 7)], ([p, q]) => q - p >= 1 && q - p <= 4);
          const i = h + (e - g) * hi;
          if (!d || !i) return this.gen(R, lv);
          const op1 = oL ? '>' : '\\geqq ';
          const op2 = oH ? '>' : '\\geqq ';
          const L = oL ? '<' : '\\leqq ';
          const H = oH ? '<' : '\\leqq ';
          const count = hi - lo - 1 + (oL ? 0 : 1) + (oH ? 0 : 1);
          return {
            q: r`次の連立不等式を解け。また、これを満たす整数 $x$ は何個あるか。$$\begin{cases}${co(a, 'x')}${sg(b)}${op1}${co(c, 'x')}${sg(d)}\\${co(e, 'x')}${sg(h)}${op2}${co(g, 'x')}${sg(i)}\end{cases}$$`,
            ask: [mk`${lo}${L}x${H}${hi}`, mk`\text{整数は }${count}\text{ 個}`],
            traps: [-1, 1].map((e0) => [[lo, hi, count + e0], r`範囲は合っています。端の値を含むかどうかに注意して、整数を1つずつ書き出しましょう。`]),
            sol: [
              r`1つめ: $${co(a - c, 'x')}${op1}${(a - c) * lo}$ より $x${op1}${lo}$`,
              r`2つめ: $${co(e - g, 'x')}${op2}${(e - g) * hi}$。負の数で割るので $x${H}${hi}$`,
              r`重なる部分は $${lo}${L}x${H}${hi}$。含まれる整数は $${lo + (oL ? 1 : 0)}$ から $${hi - (oH ? 1 : 0)}$ までの $${count}$ 個。`,
            ],
            solFig: numline({
              marks: [[lo, String(lo)], [hi, String(hi)]],
              spans: [
                { a: lo, b: Infinity, oa: oL, lv: 1 },
                { a: -Infinity, b: hi, ob: oH, lv: 2 },
              ],
              common: [lo, hi],
            }),
            v: {
              test: (x) => (oL ? a * x + b > c * x + d : a * x + b >= c * x + d) && (oH ? e * x + h > g * x + i : e * x + h >= g * x + i),
              count, lo, hi, oL, oH,
            },
          };
        }
        // 最大の整数
        const [a, c, e, strict] = R.until(
          () => [R.int(4, 9), R.int(2, 3), R.int(1, 5), R.bool()],
          ([p, q]) => p - q >= 2,
        );
        const k = a - c;
        const x0 = R.int(2, 9);
        const rem = R.int(0, k - 1);
        // k x < c e - b = k x0 + rem
        const B = c * e - (k * x0 + rem);
        if (B === 0 || abs(B) > 25) return this.gen(R, lv);
        const rhs = k * x0 + rem;
        const max = rem === 0 && strict ? x0 - 1 : x0;
        const op = strict ? '<' : '\\leqq ';
        return {
          q: r`不等式 $${a}x${sg(B)}${op}${c}(x+${e})$ を満たす最大の整数 $x$ を求めよ。`,
          ask: mk`x=${max}`,
          traps: [
            [[max + 1], rem === 0 ? r`$x=${max + 1}$ を代入すると両辺が等しくなり、$<$ は成り立ちません。` : r`$x<\dfrac{${rhs}}{${k}}$ を超えていないか、代入して確かめましょう。`],
            [[max - 1], r`もう1つ大きい整数も、代入すると不等式を満たします。`],
          ],
          sol: [
            r`かっこを外して整理する。$$${a}x${sg(B)}${op}${c}x+${c * e}$$$$${k}x${op}${rhs}$$`,
            rem === 0
              ? r`$x${op}${x0}$。$x=${x0}$ は${strict ? '含まない' : '含む'}ので、最大の整数は $${max}$`
              : r`$x${op}\dfrac{${rhs}}{${k}}$ で、$${x0}<\dfrac{${rhs}}{${k}}<${x0 + 1}$ だから、最大の整数は $${max}$`,
          ],
          v: { test: (x) => (strict ? a * x + B < c * (x + e) : a * x + B <= c * (x + e)), max },
        };
      },
    },

    {
      id: 'N10',
      title: '絶対値の方程式・不等式',
      short: '絶対値',
      min: 5,
      core: true,
      req: ['N09'],
      key: [r`|X|=c\ \Leftrightarrow\ X=\pm c`, r`|X|<c\ \Leftrightarrow\ -c<X<c`, r`|X|>c\ \Leftrightarrow\ X<-c,\ c<X`],
      how: [
        r`右辺が正の数なら、上の3つですぐ外せる（$c>0$）。`,
        r`右辺に $x$ があるときや絶対値が2つあるときは、中身が $0$ になる値で場合分けして外す。`,
      ],
      miss: r`場合分けで出た解は、その場合の範囲に入っているかを必ず確かめる。`,
      gen(R, lv) {
        if (lv === 1) {
          const type = R.int(0, 2);
          const [a, p, q] = R.until(() => [R.int(1, 3), R.int(-8, 4), R.int(-3, 9)], ([k, s, t]) => t - s >= 2 && (k * (s + t)) % 2 === 0 && s + t !== 0 && s !== 0 && t !== 0);
          const b = (-a * (p + q)) / 2;
          const c = (a * (q - p)) / 2;
          const X = `${co(a, 'x')}${sg(b)}`;
          const base = { v: { type, a, b, c, p, q } };
          if (type === 0)
            return {
              ...base,
              q: r`方程式 $|${X}|=${c}$ を解け。ただし、小さい順に答えること。`,
              ask: mk`x=${p},\ ${q}`,
              alt: [],
              traps: [[[q, p], r`値は合っています。小さい順に並べましょう。`]],
              sol: [r`絶対値を外す。$$${X}=\pm${c}$$`, r`$${X}=${c}$ から $x=${q}$、$${X}=-${c}$ から $x=${p}$`],
            };
          const strict = R.bool();
          const lt = strict ? '<' : '\\leqq ';
          if (type === 1)
            return {
              ...base,
              q: r`不等式 $|${X}|${lt}${c}$ を解け。`,
              ask: mk`${p}${lt}x${lt}${q}`,
              sol: [r`$|X|<c$ は「$0$ からの距離が $c$ より小さい」だから、間にはさむ。$$-${c}${lt}${X}${lt}${c}$$`, r`各辺に $${-b}$ をたして${a > 1 ? `、$${a}$ で割る` : ''}。$$${p}${lt}x${lt}${q}$$`],
            };
          const gt = strict ? '>' : '\\geqq ';
          return {
            ...base,
            q: r`不等式 $|${X}|${gt}${c}$ を解け。`,
            ask: mk`x${lt}${p},\ ${q}${lt}x`,
            sol: [r`$|X|>c$ は「$0$ からの距離が $c$ より大きい」だから、外側になる。$$${X}${lt}-${c},\quad ${c}${lt}${X}$$`, r`それぞれ解いて $$x${lt}${p},\quad ${q}${lt}x$$`],
          };
        }
        if (R.bool()) {
          const [a, b, c] = R.until(() => [R.int(-5, 3), R.int(-1, 7), R.int(4, 14)], ([p, q, t]) => p < q && p !== 0 && q !== 0 && t > q - p && (p + q + t) % 2 === 0 && (p + q - t) !== 0 && p + q + t !== 0);
          const [x1, x2] = [(a + b - c) / 2, (a + b + c) / 2];
          return {
            q: r`方程式 $|${minus('x', a)}|+|${minus('x', b)}|=${c}$ を解け。ただし、小さい順に答えること。`,
            ask: mk`x=${x1},\ ${x2}`,
            traps: [[[x2, x1], r`値は合っています。小さい順に並べましょう。`]],
            sol: [
              r`中身が $0$ になる $x=${a},\ ${b}$ で3つに分ける。`,
              r`$x<${a}$ のとき $$-(${minus('x', a)})-(${minus('x', b)})=${c}\ \Rightarrow\ x=${x1}$$これは $x<${a}$ を満たす。`,
              r`$${a}\leqq x<${b}$ のとき、左辺は $(${minus('x', a)})-(${minus('x', b)})=${b - a}$ で一定。$${c}$ にならないので解はない。`,
              r`$${b}\leqq x$ のとき $$(${minus('x', a)})+(${minus('x', b)})=${c}\ \Rightarrow\ x=${x2}$$これは $${b}\leqq x$ を満たす。`,
            ],
            v: { eq: (x) => abs(x - a) + abs(x - b) - c, roots: [x1, x2] },
          };
        }
        // |x-a| = kx+m（解は1つ）
        const [a, k, x0, y0] = R.until(
          () => {
            const A = R.nz(-5, 6);
            const K = R.int(2, 4);
            const right = R.bool();
            const X = right ? A + R.int(1, 5) : A - R.int(1, 5);
            const M = abs(X - A) - K * X;
            // もう一方の場合分けで出る値（範囲外になる）
            const Y = right ? (A - M) / (K + 1) : (-A - M) / (K - 1);
            return [A, K, X, Y, M];
          },
          ([A, , X, Y, M]) => Number.isInteger(Y) && Y !== X && Y !== A && X !== 0 && M !== 0 && abs(M) <= 20,
        );
        const m = abs(x0 - a) - k * x0;
        const right = x0 >= a;
        const rhs = `${k}x${sg(m)}`;
        const c1 = [r`$x\geqq${a}$ のとき $$${minus('x', a)}=${rhs}\ \Rightarrow\ x=${right ? x0 : y0}$$${right ? `これは $x\\geqq${a}$ を満たす。` : `これは $x\\geqq${a}$ を満たさないので解ではない。`}`];
        const c2 = [r`$x<${a}$ のとき $$-(${minus('x', a)})=${rhs}\ \Rightarrow\ x=${right ? y0 : x0}$$${right ? `これは $x<${a}$ を満たさないので解ではない。` : `これは $x<${a}$ を満たす。`}`];
        return {
          q: r`方程式 $|${minus('x', a)}|=${rhs}$ を解け。`,
          ask: mk`x=${x0}`,
          traps: [[[y0], r`$x=${y0}$ は${right ? `$x<${a}$` : `$x\\geqq${a}$`} の場合に出た値ですが、その範囲に入っていません。もとの式に代入すると右辺が負になります。`]],
          sol: [r`右辺に $x$ があるので、中身が $0$ になる $x=${a}$ で場合分けする。`, ...c1, ...c2],
          v: { eq: (x) => abs(x - a) - (k * x + m), roots: [x0] },
        };
      },
    },
  ],
};
