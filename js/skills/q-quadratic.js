// 2次関数
import { r, gcd, fr, sg, co, sco, poly, par, root, minus, vertexForm, simplifyRoot, isSquare } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { plane, parabView, numline } from '../lib/fig.js';
import { abs, pm, LE, GE, eqs } from './common.js';


/** y=a(x-p)^2+q のグラフ（頂点つき） */
function graph(a, p, q, { xs = [], ys = [], label = true } = {}) {
  const g = plane(parabView(a, p, q, xs, ys));
  g.parab(a, -2 * a * p, a * p * p + q);
  if (label) g.point(p, q, { t: `(${fr2(p)},\\,${fr2(q)})`, d: a > 0 ? 's' : 'n' });
  return g;
}
/** 0.5 刻みなどの数を分数の TeX にする */
function fr2(v) {
  if (Number.isInteger(v)) return String(v);
  for (const d of [2, 3, 4, 6, 8, 12]) if (abs(v * d - Math.round(v * d)) < 1e-9) return fr(Math.round(v * d), d).replace(/dfrac/g, 'tfrac');
  return v.toFixed(2);
}

/** 定義域つきのグラフ。端点と頂点を示す */
function domainGraph(a, p, q, s, t, { maxAt, minAt }) {
  const f = (x) => a * (x - p) ** 2 + q;
  const g = plane(parabView(a, p, q, [s, t]));
  g.band(s, t);
  g.parab(a, -2 * a * p, a * p * p + q, { cls: 'f-main2' });
  g.parab(a, -2 * a * p, a * p * p + q, { lo: s, hi: t });
  g.xt(s, s, f(s) < 0).xt(t, t, f(t) < 0);
  // 端の点のラベルは、曲線が通らない内側に置く
  const side = (x, v) => (x === p ? v : v + (x === s ? 'e' : 'w'));
  g.point(maxAt, f(maxAt), { t: `\\text{最大}\\,{${f(maxAt)}}`, d: side(maxAt, 'n') });
  g.point(minAt, f(minAt), { t: `\\text{最小}\\,{${f(minAt)}}`, d: side(minAt, 's') });
  return g.done('定義域つきの放物線');
}

/** 2次方程式の解 (P±K√M)/Q を約分した形にする */
export function roots(a, b, c) {
  const D = b * b - 4 * a * c;
  const [k, M] = simplifyRoot(D);
  const g = gcd(gcd(b, k), 2 * a);
  return { D, P: -b / g, K: k / g, M, Q: (2 * a) / g };
}

export default {
  id: 'Q',
  name: '2次関数',
  sub: '数学I',
  skills: [
    {
      id: 'Q01',
      title: '平方完成と頂点',
      short: '平方完成',
      min: 5,
      core: true,
      req: ['N01'],
      widget: 'vertex',
      key: [r`y=a(x-p)^2+q`, r`\text{頂点}\ (p,\ q)\qquad\text{軸}\ x=p`],
      how: [
        ['① $x^2$ の係数で、$x$ の項までくくる', '② $x$ の係数の半分で $(\\ \\ )^2$ をつくる', '③ 余分にたした分を引く'].join('\n'),
        r`例: $x^2-6x=(x-3)^2-9$。$6$ の半分の $3$ で2乗をつくり、余分な $3^2=9$ を引く。`,
      ],
      miss: r`引いた数をかっこの外に出すとき、前の $a$ をかけ忘れない。`,
      gen(R, lv) {
        if (lv === 1) {
          const [a, p, q] = R.until(
            () => [R.pick([1, 1, -1, 2, -2, 3]), R.nz(-5, 5), R.int(-9, 9)],
            ([k, m, n]) => abs(k * m * m + n) <= 40,
          );
          const c = a * p * p + q;
          const traps = [];
          traps.push([[-p, q], r`$x$ 座標の符号が逆です。$(x${sg(-p)})^2$ が $0$ になるのは $x=${p}$ のとき。`]);
          if (abs(a) > 1 || a === -1) traps.push([[p, c - p * p], r`かっこの外に出すときに $${a}$ をかけ忘れています。`]);
          const inner = `x^2${sco(-2 * p, 'x')}`;
          return {
            q: r`放物線 $y=${poly([a, -2 * a * p, c])}$ の頂点の座標を求めよ。`,
            ask: mk`\text{頂点}\ (${p},\ ${q})`,
            traps,
            sol: [
              ...(a === 1 ? [] : [r`$x$ の項までを $${a}$ でくくる。$$y=${co(a, `(${inner})`)}${c ? sg(c) : ''}$$`]),
              r`$x$ の係数 $${-2 * p}$ の半分 $${-p}$ を使って2乗をつくり、たしすぎた $${p * p}$ を引く。$$${inner}=(${minus('x', p)})^2-${p * p}$$`,
              a === 1
                ? r`${c ? '定数項をまとめる。' : 'これが求める形。'}$$${eqs('y', `(${minus('x', p)})^2-${p * p}${c ? sg(c) : ''}`, vertexForm(1, p, q))}$$`
                : r`$-${p * p}$ を外に出すときに $${a}$ をかける。$$${eqs('y', `${co(a, `(${minus('x', p)})^2`)}${sg(-a * p * p)}${c ? sg(c) : ''}`, vertexForm(a, p, q))}$$`,
            ],
            solFig: graph(a, p, q).done('放物線'),
            v: { a, b: -2 * a * p, c, p, q },
          };
        }
        const [a, b, c] = R.until(
          () => [R.pick([1, 1, 2, 3, -1, -2]), R.nz(-7, 7), R.int(-5, 6)],
          ([k, m, n]) => m % (2 * k) !== 0 && (4 * k * n - m * m) % (4 * k) !== 0,
        );
        const [pn, pd] = red(-b, 2 * a);
        const [qn, qd] = red(4 * a * c - b * b, 4 * a);
        const h = fr(b, 2 * a); // x + h
        const hs = b * a > 0 ? `+${h}` : h;
        const inner = a === 1 ? `x^2${sco(b, 'x')}` : `x^2${b * a > 0 ? '+' : '-'}${co1(abs(b), abs(a))}x`;
        const sq = fr(b * b, 4 * a * a);
        return {
          q: r`放物線 $y=${poly([a, b, c])}$ の頂点の座標を求めよ。`,
          ask: mk`\text{頂点}\left(\dfrac{${pn}}{${pd}},\ \dfrac{${qn}}{${qd}}\right)`,
          traps: [[[-pn, pd, qn, qd], r`$x$ 座標の符号が逆です。軸は $x=-\dfrac{b}{2a}$`]],
          sol: [
            ...(a === 1 ? [] : [r`$${a}$ でくくる。$$y=${co(a, `\\left(${inner}\\right)`)}${c ? sg(c) : ''}$$`]),
            r`$x$ の係数の半分を使って2乗をつくる。$$${inner}=\left(x${hs}\right)^2-${sq}$$`,
            r`$$${eqs('y', `${co(a, `\\left(x${hs}\\right)^2`)}${sgf(-b * b, 4 * a)}${c ? sg(c) : ''}`, `${co(a, `\\left(x${hs}\\right)^2`)}${sgf(qn, qd)}`)}$$`,
          ],
          solFig: graph(a, pn / pd, qn / qd).done('放物線'),
          v: { a, b, c, p: pn / pd, q: qn / qd },
        };
      },
    },

    {
      id: 'Q02',
      title: 'グラフの平行移動・対称移動',
      short: '平行移動',
      min: 4,
      core: false,
      req: ['Q01'],
      key: [r`x\text{方向に}\,p,\ y\text{方向に}\,q:\ \ y-q=f(x-p)`, r`x\text{軸対称}:\ -y=f(x)`, r`y\text{軸対称}:\ y=f(-x)`],
      how: [
        r`放物線は「頂点」だけを動かせばよい。$x^2$ の係数は平行移動では変わらない。`,
        r`$x$ 軸や原点について対称に移すと上下が逆になるので、$x^2$ の係数の符号が変わる。`,
      ],
      miss: r`式に代入するときは $x-p$。「右に $3$ 動かす」のは $x$ を $x-3$ にすること。`,
      gen(R, lv) {
        if (lv === 1) {
          const [a, p0, q0, dx, dy] = R.until(
            () => [R.pick([1, 1, 2, -1, -2]), R.nz(-3, 3), R.int(-5, 5), R.nz(-4, 4), R.nz(-6, 6)],
            ([k, m, n, x, y]) => {
              const [p, q] = [m + x, n + y];
              return p !== 0 && abs(2 * k * p) >= 2 && k * p * p + q !== 0 && k * m * m + n !== 0 && abs(k * p * p + q) <= 40;
            },
          );
          const [p, q] = [p0 + dx, q0 + dy];
          const [b, c] = [-2 * a * p, a * p * p + q];
          const [pw, qw] = [p0 - dx, q0 + dy];
          const [bw, cw] = [-2 * a * pw, a * pw * pw + qw];
          const lead = co(a, 'x^2');
          return {
            q: r`放物線 $y=${poly([a, -2 * a * p0, a * p0 * p0 + q0])}$ を、$x$ 軸方向に $${dx}$、$y$ 軸方向に $${dy}$ だけ平行移動した放物線の方程式を求めよ。`,
            ask: mk`y=${lead}${pm(b)}${abs(b)}x${pm(c)}${abs(c)}`,
            traps: bw * b > 0 && cw * c > 0 && bw !== b ? [[[abs(bw), abs(cw)], r`$x$ 軸方向に逆向きに動かしています。頂点の $x$ 座標には $${dx}$ を「たす」。`]] : [],
            sol: [
              r`平方完成して頂点を出す。$$y=${vertexForm(a, p0, q0)}\quad\to\quad\text{頂点}\ (${p0},\ ${q0})$$`,
              r`頂点を動かす。$$(${p0}${sg(dx)},\ ${q0}${sg(dy)})=(${p},\ ${q})$$`,
              r`$x^2$ の係数は $${a}$ のまま。$$y=${vertexForm(a, p, q)}=${poly([a, b, c])}$$`,
            ],
            v: { a, b0: -2 * a * p0, c0: a * p0 * p0 + q0, dx, dy, b, c },
          };
        }
        if (R.bool()) {
          const [a, p0, q0, p1, q1] = R.until(
            () => [R.pick([1, 1, 2, -1]), R.int(-4, 4), R.int(-6, 6), R.int(-4, 4), R.int(-6, 6)],
            ([k, m, n, s, t]) => m !== s && n !== t && (m !== 0 || s !== 0) && m * s !== 0 && abs(k * m * m + n) < 30 && abs(k * s * s + t) < 30,
          );
          return {
            q: r`放物線 $y=${poly([a, -2 * a * p0, a * p0 * p0 + q0])}$ を平行移動して、放物線 $y=${poly([a, -2 * a * p1, a * p1 * p1 + q1])}$ に重ねたい。どのように移動すればよいか。`,
            ask: [mk`x\text{ 軸方向に }${p1 - p0}`, mk`y\text{ 軸方向に }${q1 - q0}`],
            traps: [
              [[p0 - p1, q0 - q1], r`向きが逆です。「移動後 − 移動前」で計算します。`],
              [[p0 - p1, q1 - q0], r`$x$ 軸方向の向きが逆です。「移動後 − 移動前」で計算します。`],
            ],
            sol: [
              r`2つの頂点をくらべる。$$y=${vertexForm(a, p0, q0)}\ \to\ (${p0},\ ${q0})$$$$y=${vertexForm(a, p1, q1)}\ \to\ (${p1},\ ${q1})$$`,
              r`「移動後 − 移動前」が移動の量。$$x:\ ${p1}-${par(p0)}=${p1 - p0},\qquad y:\ ${q1}-${par(q0)}=${q1 - q0}$$`,
            ],
            v: { a, from: [p0, q0], to: [p1, q1] },
          };
        }
        const [a, b, c] = R.until(() => [R.pick([1, 2, 3, -2]), R.nz(-6, 6), R.nz(-7, 7)], ([, m]) => abs(m) >= 2);
        const forms = {
          x: { t: poly([-a, -b, -c]), n: r`$x$ 軸`, how: r`$y$ を $-y$ におきかえる。$$-y=${poly([a, b, c])}$$すべての符号が変わる。` },
          y: { t: poly([a, -b, c]), n: r`$y$ 軸`, how: r`$x$ を $-x$ におきかえる。$$y=${poly([a, b, c], '(-x)')}$$$x$ の係数だけ符号が変わる。`.replace(/(\d?)\(-x\)\^2/, '$1(-x)^2') },
          o: { t: poly([-a, b, -c]), n: '原点', how: r`$x$ を $-x$、$y$ を $-y$ におきかえる。$$-y=${poly([a, b, c], '(-x)')}$$$x^2$ の係数と定数項の符号が変わる。` },
        };
        const k = R.pick(['x', 'y', 'o']);
        return {
          q: r`放物線 $y=${poly([a, b, c])}$ を、${forms[k].n}に関して対称移動した放物線の方程式はどれか。`,
          pick: [
            r`$y=${forms[k].t}$`,
            ...Object.keys(forms)
              .filter((n) => n !== k)
              .map((n) => [r`$y=${forms[n].t}$`, `これは${forms[n].n}に関して対称移動したものです。`]),
            [r`$y=${poly([-a, -b, c])}$`, r`$y$ 切片は $${c}$ のままです。どの対称移動にもあてはまりません。`],
          ],
          sol: [forms[k].how, r`よって $y=${forms[k].t}$`],
          v: { a, b, c, k, ans: { x: [-a, -b, -c], y: [a, -b, c], o: [-a, b, -c] }[k] },
        };
      },
    },

    {
      id: 'Q03',
      title: '最大・最小（定義域あり）',
      short: '最大・最小',
      min: 5,
      core: true,
      req: ['Q01'],
      key: ['**頂点**と**定義域の両端**の高さをくらべる'],
      how: [
        ['① 平方完成して、軸を出す', '② 簡単なグラフをかき、定義域の部分だけを見る', '③ いちばん高い点と低い点を読む'].join('\n'),
        r`上に開く放物線では、軸から**遠い**端で最大、軸に**近い**ところで最小になる。`,
      ],
      miss: r`端の値だけで決めない。軸が定義域の中にあれば、頂点が最大か最小になる。`,
      gen(R, lv) {
        if (lv === 1 || R.next() < 0.45) {
          const outside = lv === 2;
          const [a, p, q, s, t] = R.until(
            () => [lv === 1 ? R.pick([1, 1, 2]) : R.pick([1, 2, -1, -2]), R.nz(-3, 4), R.int(-6, 7), R.int(-4, 3), R.int(0, 7)],
            ([k, m, n, lo, hi]) => {
              if (hi - lo < 2 || hi - lo > 5 || abs(k * m * m + n) > 30) return false;
              if (m - lo === hi - m) return false;
              const inside = lo < m && m < hi;
              if (lv === 1) return inside;
              return outside && (k > 0 ? m < lo || m > hi : inside);
            },
          );
          const f = (x) => a * (x - p) ** 2 + q;
          const cand = [s, t, ...(s < p && p < t ? [p] : [])];
          const maxAt = cand.reduce((x, y) => (f(y) > f(x) ? y : x));
          const minAt = cand.reduce((x, y) => (f(y) < f(x) ? y : x));
          const inside = s < p && p < t;
          return {
            q: r`関数 $y=${poly([a, -2 * a * p, a * p * p + q])}\ (${s}\leqq x\leqq${t})$ の最大値と最小値を求めよ。`,
            ask: [mk`x=${maxAt}\text{ で最大値 }${f(maxAt)}`, mk`x=${minAt}\text{ で最小値 }${f(minAt)}`],
            traps: !inside
              ? [[a > 0 ? [maxAt, f(maxAt), p, q] : [p, q, minAt, f(minAt)], r`頂点 $x=${p}$ は定義域 $${s}\leqq x\leqq${t}$ の外にあります。`]]
              : [[a > 0 ? [maxAt, f(maxAt), maxAt === s ? t : s, f(maxAt === s ? t : s)] : [minAt === s ? t : s, f(minAt === s ? t : s), minAt, f(minAt)], r`両端だけをくらべています。軸 $x=${p}$ が定義域の中にあるので、頂点の値もくらべます。`]],
            sol: [
              r`平方完成する。$$y=${vertexForm(a, p, q)}$$軸は $x=${p}$、${a > 0 ? '下に凸' : '上に凸'}。`,
              inside
                ? r`軸が定義域の中にあるので、頂点で${a > 0 ? '最小' : '最大'}。$x=${p}$ のとき $y=${q}$`
                : r`軸 $x=${p}$ は定義域の外にあるので、グラフは${(p < s) === a > 0 ? '右上がり' : '右下がり'}。両端で最大・最小になる。`,
              inside
                ? r`軸から遠いほうの端 $x=${a > 0 ? maxAt : minAt}$ で${a > 0 ? '最大' : '最小'}。$y=${a > 0 ? f(maxAt) : f(minAt)}$`
                : r`$x=${s}$ のとき $y=${f(s)}$、$x=${t}$ のとき $y=${f(t)}$`,
            ],
            solFig: domainGraph(a, p, q, s, t, { maxAt, minAt }),
            v: { f, s, t, maxAt, minAt, max: f(maxAt), min: f(minAt) },
          };
        }
        // 最大値（最小値）から定数を決める
        const [a, p, s, t, c] = R.until(
          () => [R.pick([1, 1, 2, -1]), R.nz(-3, 4), R.int(-4, 2), R.int(1, 7), R.nz(-8, 9)],
          ([, m, lo, hi]) => hi - lo >= 3 && hi - lo <= 6 && lo < m && m < hi && m - lo !== hi - m,
        );
        const g = (x) => a * (x - p) ** 2 - a * p * p; // c を除いた部分
        const far = p - s > t - p ? s : t;
        const [top, bottom] = a > 0 ? [far, p] : [p, far];
        const askMax = a > 0;
        const known = g(askMax ? top : bottom) + c;
        const other = g(askMax ? bottom : top) + c;
        return {
          q: r`関数 $y=${poly([a, -2 * a * p, 0])}+c\ (${s}\leqq x\leqq${t})$ の${askMax ? '最大値' : '最小値'}が $${known}$ であるとき、定数 $c$ の値と、この関数の${askMax ? '最小値' : '最大値'}を求めよ。`,
          ask: [mk`c=${c}`, mk`\text{${askMax ? '最小値' : '最大値'} }${other}`],
          sol: [
            r`$c$ を残したまま平方完成する。$$y=${vertexForm(a, p, 0)}${sg(-a * p * p)}+c$$軸は $x=${p}$`,
            r`${askMax ? '下に凸' : '上に凸'}なので、軸から遠い端 $x=${far}$ で${askMax ? '最大' : '最小'}。$$${g(far)}+c=${known}\ \Rightarrow\ c=${c}$$`,
            r`${askMax ? '最小' : '最大'}は頂点 $x=${p}$ のとき。$$${-a * p * p}+c=${-a * p * p}${sg(c)}=${other}$$`,
          ],
          solFig: domainGraph(a, p, -a * p * p + c, s, t, { maxAt: top, minAt: bottom }),
          v: { f0: g, s, t, c, askMax, known, other },
        };
      },
    },

    {
      id: 'Q04',
      title: '最大・最小の場合分け',
      short: '場合分け',
      min: 7,
      core: false,
      req: ['Q03'],
      widget: 'moving',
      key: ['下に凸の**最小値**\n軸が定義域の 左・中・右 の3通り', '下に凸の**最大値**\n軸が定義域の中央より 左・右 の2通り'],
      how: [
        r`文字を含んでいても、やることは同じ。軸と定義域の位置関係だけで場合を分ける。`,
        r`最小は「軸が定義域に入るか」、最大は「どちらの端が軸から遠いか」で決まる。`,
      ],
      miss: r`最大と最小では、場合の分かれ目が違う。一度に両方やらず、別々に考える。`,
      gen(R, lv) {
        if (lv === 1) {
          const L = R.pick([1, 2, 3, 4]);
          const c = R.int(2, 9);
          return {
            q: r`関数 $f(x)=x^2-2ax+${c}\ (0\leqq x\leqq${L})$ の最小値を、$a$ の値で場合分けして求めよ。`,
            ask: [
              mk`a<0\text{ のとき }\ ${c}`,
              mk`0\leqq a\leqq${L}\text{ のとき }\ -a^2+${c}`,
              mk`${String(L)}<a\text{ のとき }\ -${2 * L}a+${L * L + c}`,
            ],
            sol: [
              r`平方完成する。$$f(x)=(x-a)^2-a^2+${c}$$軸は $x=a$。これが定義域 $0\leqq x\leqq${L}$ の左・中・右のどこにあるかで分ける。`,
              r`$a<0$（軸が左）: 左端で最小。$$f(0)=${c}$$`,
              r`$0\leqq a\leqq${L}$（軸が中）: 頂点で最小。$$f(a)=-a^2+${c}$$`,
              r`$${L}<a$（軸が右）: 右端で最小。$$f(${L})=${L * L}-${2 * L}a+${c}=-${2 * L}a+${L * L + c}$$`,
            ],
            solFig: threeCases(),
            v: { type: 'min', L, c },
          };
        }
        if (R.bool()) {
          const L = R.pick([2, 4, 6]);
          const c = R.int(2, 9);
          return {
            q: r`関数 $f(x)=x^2-2ax+${c}\ (0\leqq x\leqq${L})$ の最大値を、$a$ の値で場合分けして求めよ。`,
            ask: [mk`a<${L / 2}\text{ のとき }\ -${2 * L}a+${L * L + c}`, mk`${String(L / 2)}\leqq a\text{ のとき }\ ${c}`],
            sol: [
              r`$f(x)=(x-a)^2-a^2+${c}$ で、軸は $x=a$。下に凸だから、軸から遠いほうの端で最大になる。`,
              r`どちらの端が遠いかは、軸が定義域の中央 $x=${L / 2}$ より左か右かで決まる。`,
              r`$a<${L / 2}$（軸が中央より左）: 右端が遠い。$$f(${L})=${L * L}-${2 * L}a+${c}=-${2 * L}a+${L * L + c}$$`,
              r`$${L / 2}\leqq a$（軸が中央か、それより右）: 左端が最大。$$f(0)=${c}$$`,
            ],
            solFig: twoCases(),
            v: { type: 'max', L, c },
          };
        }
        const [p, w] = R.until(() => [R.int(2, 5), R.int(1, 2)], ([m, d]) => m - d >= 1);
        const base = 2 * p * w - w * w;
        const c = base + R.int(2, 8);
        const lin = 2 * p - 2 * w;
        const k = w * w - 2 * p * w + c;
        return {
          q: r`関数 $f(x)=x^2-${2 * p}x+${c}\ (t\leqq x\leqq t+${w})$ の最小値を、$t$ の値で場合分けして求めよ。`,
          ask: [
            mk`t<${p - w}\text{ のとき }\ t^2-${lin}t+${k}`,
            mk`${String(p - w)}\leqq t\leqq${p}\text{ のとき }\ ${c - p * p}`,
          ].concat([[`${p}<t\\text{ のとき }\\ t^2-${2 * p}t+`, { n: c }]]),
          sol: [
            r`平方完成する。$$f(x)=(x-${p})^2${sg(c - p * p)}$$軸は $x=${p}$。定義域のほうが動く。`,
            r`$t+${w}<${p}$、つまり $t<${p - w}$（定義域が軸より左）: 右端で最小。$$f(t+${w})=(t+${w})^2-${2 * p}(t+${w})+${c}=t^2-${lin}t+${k}$$`,
            r`$t\leqq${p}\leqq t+${w}$、つまり $${p - w}\leqq t\leqq${p}$（軸をふくむ）: 頂点で最小。$$f(${p})=${c - p * p}$$`,
            r`$${p}<t$（定義域が軸より右）: 左端で最小。$$f(t)=t^2-${2 * p}t+${c}$$`,
          ],
          v: { type: 'slide', p, w, c },
        };
      },
    },

    {
      id: 'Q05',
      title: '2次関数の決定',
      short: '式の決定',
      min: 4,
      core: true,
      req: ['Q01'],
      key: [
        r`\text{頂点や軸}\ \to\ y=a(x-p)^2+q`,
        r`x\text{ 軸との交点}\ \to\ y=a(x-\alpha)(x-\beta)`,
        r`\text{通る3点}\ \to\ y=ax^2+bx+c`,
      ],
      how: [r`条件に合う形の式からはじめると、求める文字が減って計算が速い。通る点の座標を代入して残りの文字を決める。`],
      miss: r`頂点が $(p,\ q)$ のとき、かっこの中は $x-p$。頂点 $(-2,\ 1)$ なら $a(x+2)^2+1$`,
      gen(R, lv) {
        const type = lv === 1 ? 0 : R.int(1, 3);
        if (type === 0) {
          const [a, p, q, x1] = R.until(
            () => [R.pick([2, 3, -2, -3]), R.nz(-4, 4), R.nz(-6, 8), R.int(-4, 5)],
            ([k, m, n, x]) => x !== m && abs(x - m) <= 3 && abs(k * (x - m) ** 2 + n) <= 30,
          );
          const y1 = a * (x1 - p) ** 2 + q;
          return {
            q: r`頂点が点 $(${p},\ ${q})$ で、点 $(${x1},\ ${y1})$ を通る放物線をグラフとする2次関数を求めよ。`,
            ask: mk`y=${a}(x${pm(-p)}${abs(p)})^2${pm(q)}${abs(q)}`,
            sol: [
              r`頂点がわかっているので $y=a(x-p)^2+q$ の形ではじめる。$$y=a(${minus('x', p)})^2${sg(q)}$$`,
              r`点 $(${x1},\ ${y1})$ を代入する。$$${y1}=a(${x1}${sg(-p)})^2${sg(q)}=${co((x1 - p) ** 2, 'a')}${sg(q)}$$`,
              r`これを解いて $a=${a}$。よって $$y=${vertexForm(a, p, q)}$$`,
            ],
            v: { a, p, q, pts: [[x1, y1]] },
          };
        }
        const [a, b, c] =
          type === 2
            ? R.until(
                () => {
                  const k = R.pick([1, 2, -1, -2, 3]);
                  const [s, t] = [R.nz(-4, 3), R.nz(-3, 5)];
                  return [k, -k * (s + t), k * s * t, s, t];
                },
                ([, m, n, s, t]) => s < t && m !== 0 && abs(n) <= 30,
              )
            : R.until(() => [R.pick([1, 2, -1, -2, 3]), R.nz(-6, 6), R.nz(-7, 7)], ([k, m]) => type !== 3 || m % (2 * k) === 0);
        const f = (x) => a * x * x + b * x + c;
        const ask = [abs(a) === 1 ? `y=${a < 0 ? '-' : ''}x^2${pm(b)}` : 'y=', ...(abs(a) === 1 ? [] : [{ n: a }, `x^2${pm(b)}`]), ...(abs(b) === 1 ? [] : [{ n: abs(b) }]), `x${pm(c)}`, { n: abs(c) }];
        const eqv = { a, b, c };
        if (type === 1) {
          const xs = R.pick([[-1, 0, 2], [-1, 1, 2], [0, 1, 3], [-2, 0, 1], [1, 2, 3], [-1, 0, 1], [-2, -1, 1]]);
          const pts = xs.map((x) => [x, f(x)]);
          const row = ([x, y]) => `${x === 0 ? '' : `${co(x * x, 'a')}${sco(x, 'b')}+`}c=${y}`;
          return {
            q: r`3点 $${pts.map(([x, y]) => `(${x},\\ ${y})`).join(',\\ ')}$ を通る放物線をグラフとする2次関数を求めよ。`,
            ask,
            sol: [
              r`$y=ax^2+bx+c$ に3点を代入する。$$\begin{cases}${pts.map(row).join('\\\\')}\end{cases}$$`,
              xs.includes(0) ? r`$x=0$ の式から $c=${c}$。残りの2式に入れて $a,\ b$ を求める。` : r`2式ずつ引いて $c$ を消し、$a,\ b$ の連立方程式にする。`,
              r`$a=${a},\ b=${b},\ c=${c}$ より $$y=${poly([a, b, c])}$$`,
            ],
            v: { ...eqv, pts },
          };
        }
        if (type === 2) {
          // x軸との交点
          const D = Math.sqrt(b * b - 4 * a * c);
          const [s, t] = [(-b - D) / (2 * a), (-b + D) / (2 * a)].sort((x, y) => x - y);
          const x1 = R.until(() => R.int(-4, 5), (x) => x !== s && x !== t && abs(f(x)) <= 40);
          return {
            q: r`$x$ 軸と2点 $(${s},\ 0),\ (${t},\ 0)$ で交わり、点 $(${x1},\ ${f(x1)})$ を通る放物線をグラフとする2次関数を求めよ。`,
            ask,
            sol: [
              r`$x$ 軸との交点がわかっているので $$y=a(${minus('x', s)})(${minus('x', t)})$$`,
              r`点 $(${x1},\ ${f(x1)})$ を代入する。$$${f(x1)}=${co((x1 - s) * (x1 - t), 'a')}\ \Rightarrow\ a=${a}$$`,
              r`展開して $$y=${co(a, `(${minus('x', s)})(${minus('x', t)})`)}=${poly([a, b, c])}$$`,
            ],
            v: { ...eqv, pts: [[s, 0], [t, 0], [x1, f(x1)]] },
          };
        }
        const p = -b / (2 * a);
        const [x1, x2] = R.until(() => [R.int(-4, 5), R.int(-4, 5)], ([x, y]) => x < y && abs(x - p) !== abs(y - p) && abs(f(x)) <= 40 && abs(f(y)) <= 40);
        const [m1, m2] = [(x1 - p) ** 2, (x2 - p) ** 2];
        const q = f(p);
        const rowq = (m, y) => `${m ? `${co(m, 'a')}+` : ''}q=${y}`;
        return {
          q: r`軸が直線 $x=${p}$ で、2点 $(${x1},\ ${f(x1)}),\ (${x2},\ ${f(x2)})$ を通る放物線をグラフとする2次関数を求めよ。`,
          ask,
          sol: [
            r`軸が $x=${p}$ なので $$y=a(${minus('x', p)})^2+q$$`,
            r`2点を代入する。$$\begin{cases}${rowq(m1, f(x1))}\\${rowq(m2, f(x2))}\end{cases}$$`,
            r`解いて $a=${a},\ q=${q}$。展開して $$y=${vertexForm(a, p, q)}=${poly([a, b, c])}$$`,
          ],
          v: { ...eqv, pts: [[x1, f(x1)], [x2, f(x2)]], axis: p },
        };
      },
    },

    {
      id: 'Q06',
      title: '2次方程式の解き方',
      short: '2次方程式',
      min: 4,
      core: true,
      req: ['N03', 'N05'],
      key: [r`x=\dfrac{-b\pm\sqrt{b^2-4ac}}{2a}`, r`b=2b'\ \text{のとき}\quad x=\dfrac{-b'\pm\sqrt{b'^2-ac}}{a}`],
      how: [
        r`まず因数分解を試し、だめなら解の公式。`,
        r`$x$ の係数が偶数なら、下の公式のほうが数が小さく、最後の約分もいらない。`,
      ],
      miss: r`$-b$ の符号に注意。$b$ が負なら $-b$ は正になる。`,
      gen(R, lv) {
        if (lv === 1) {
          const [q, s, t] = R.until(
            () => [R.nz(-6, 6), R.pick([2, 3, 4, 5]), R.nz(-7, 7)],
            ([m, n, k]) => gcd(n, k) === 1 && k + m * n !== 0 && abs(m * k) <= 30,
          );
          const [A, B, C] = [s, t + q * s, q * t];
          return {
            q: r`次の2次方程式を解け。$$${poly([A, B, C])}=0$$`,
            ask: mk`x=${-q},\ \dfrac{${-t}}{${s}}`,
            traps: [[[q, t, s], r`符号が逆です。$x${sg(q)}=0$ の解は $x=${-q}$`]],
            sol: [
              r`左辺を因数分解する。$$(x${sg(q)})(${s}x${sg(t)})=0$$`,
              r`どちらかのかっこが $0$。$$x=${-q},\quad x=${fr(-t, s)}$$`,
            ],
            v: { co: [A, B, C], roots: [-q, -t / s] },
          };
        }
        const even = R.bool();
        const [a, b, c] = R.until(
          () => [R.int(1, 3), even ? 2 * R.nz(-5, 5) : 2 * R.int(-4, 3) + 1, R.nz(-7, 7)],
          ([p, q, s]) => {
            const D = q * q - 4 * p * s;
            return D > 0 && !isSquare(D) && gcd(gcd(p, q), s) === 1;
          },
        );
        const { D, P, K, M, Q } = roots(a, b, c);
        const head = Q === 1 ? [] : ['\\dfrac{'];
        const tail = Q === 1 ? [] : ['}{', { n: Q }, '}'];
        const body = K === 1 ? mk`${P}\pm\sqrt{${M}}` : mk`${P}\pm${K}\sqrt{${M}}`;
        const b2 = b / 2;
        const E = b2 * b2 - a * c;
        const same = (k, m, d) => root(1, k) === `\\sqrt{${k}}` && gcd(gcd(m, 1), d) === 1;
        return {
          q: r`次の2次方程式を解け。$$${poly([a, b, c])}=0$$`,
          ask: ['x=', ...head, ...body, ...tail],
          traps: [[[-P, ...(K === 1 ? [] : [K]), M, ...(Q === 1 ? [] : [Q])], r`$-b$ の符号が逆です。$b=${b}$ なので $-b=${-b}$`]],
          sol: even
            ? [
                r`因数分解できないので解の公式。$x$ の係数が偶数なので $b'=${b2}$ として使う。`,
                r`$$x=\dfrac{-${par(b2)}\pm\sqrt{${par(b2)}^2-${a}\times${par(c)}}}{${a}}=${a === 1 ? `${-b2}\\pm\\sqrt{${E}}` : `\\dfrac{${-b2}\\pm\\sqrt{${E}}}{${a}}`}$$`,
                same(E, b2, a) ? r`これ以上簡単にならない。` : r`根号の中を簡単にして $$x=${Q === 1 ? `${P}\\pm${root(K, M)}` : `\\dfrac{${P}\\pm${root(K, M)}}{${Q}}`}$$`,
              ]
            : [
                r`因数分解できないので解の公式に $a=${a},\ b=${b},\ c=${c}$ を代入する。`,
                r`$$x=\dfrac{-${par(b)}\pm\sqrt{${par(b)}^2-4\times${a}\times${par(c)}}}{2\times${a}}=\dfrac{${-b}\pm\sqrt{${D}}}{${2 * a}}$$`,
                K === 1 ? r`これ以上簡単にならない。` : r`$\sqrt{${D}}=${root(1, D)}$ なので $$x=\dfrac{${P}\pm${root(K, M)}}{${Q}}$$`,
              ],
          v: { co: [a, b, c], roots: [(P - K * Math.sqrt(M)) / Q, (P + K * Math.sqrt(M)) / Q] },
        };
      },
    },

    {
      id: 'Q07',
      title: '判別式と実数解の個数',
      short: '判別式',
      min: 4,
      core: true,
      req: ['Q06', 'Q01'],
      widget: 'discriminant',
      key: [r`D=b^2-4ac`, r`\begin{array}{c|c|c}D>0&D=0&D<0\\\hline 2\text{個}&1\text{個（重解）}&0\text{個}\end{array}`],
      how: [
        r`放物線と $x$ 軸の共有点の個数も、実数解の個数と同じ $D$ の符号で決まる。`,
        r`$b=2b'$ なら $\dfrac D4=b'^2-ac$ を使うと計算が軽い。重解は $x=-\dfrac{b}{2a}$`,
      ],
      miss: r`「実数解をもつ」は重解もふくむので $D\geqq0$。「異なる2つの実数解」は $D>0$`,
      gen(R, lv) {
        if (lv === 1) {
          if (R.bool()) {
            const [a, h] = R.until(() => [R.pick([1, 1, 2, 3]), R.nz(-6, 6)], ([k, m]) => abs(k * m) <= 12);
            // a(x-h)^2 = ax^2-2ahx+ah^2
            const b = -2 * a * h;
            const k = a * h * h;
            return {
              q: r`2次方程式 $${co(a, 'x^2')}${sco(b, 'x')}+k=0$ が重解をもつとき、定数 $k$ の値と、そのときの重解を求めよ。`,
              ask: mk`k=${k},\quad x=${h}`,
              traps: [[[k, -h], r`重解の符号が逆です。$x=-\dfrac{b}{2a}$ に $b=${b}$ を代入しましょう。`]],
              sol: [
                r`重解をもつ条件は $D=0$。$x$ の係数が偶数なので $\dfrac D4$ を使う。$$\dfrac D4=${par(b / 2)}^2-${co(a, 'k')}=${(b * b) / 4}-${co(a, 'k')}=0$$`,
                r`よって $k=${k}$`,
                r`重解は $x=-\dfrac{b}{2a}=-\dfrac{${b}}{${2 * a}}=${h}$`,
              ],
              v: { a, b, k, h },
            };
          }
          const want = R.int(0, 2);
          const [a, b, c] = R.until(
            () => {
              if (want === 1) {
                const [m, n] = [R.pick([1, 2, 3]), R.nz(-4, 4)];
                return [m * m, 2 * m * n, n * n];
              }
              return [R.pick([1, 2, 3, -1, -2]), R.nz(-7, 7), R.nz(-6, 6)];
            },
            ([p, q, s]) => Math.sign(q * q - 4 * p * s) === want - 1 && gcd(gcd(p, q), s) === 1,
          );
          const D = b * b - 4 * a * c;
          return {
            q: r`放物線 $y=${poly([a, b, c])}$ と $x$ 軸の共有点の個数はいくつか。`,
            pick: ['$0$ 個', '$1$ 個', '$2$ 個'],
            fixed: true,
            ans: want,
            sol: [
              r`$y=0$ とおいた2次方程式の判別式を調べる。$$D=${par(b)}^2-4\times${par(a)}\times${par(c)}=${D}$$`,
              [r`$D<0$ なので共有点はない。`, r`$D=0$ なので、頂点で $x$ 軸に接する。共有点は $1$ 個。`, r`$D>0$ なので、異なる2点で交わる。`][want],
            ],
            v: { a, b, c, n: want },
          };
        }
        if (R.bool()) {
          const [m, n, x0] = R.until(
            () => {
              const s = R.pick([1, 2, 3, -1, -2, -3]);
              const t = R.nz(-6, 6);
              return [s, -s * t, t]; // D/4 = -(mk+n) = -m(k - t)
            },
            ([, q]) => q !== 0,
          );
          const kind = R.pick(['two', 'real', 'none']);
          const say = { two: '異なる2つの実数解をもつ', real: '実数解をもつ', none: '実数解をもたない' }[kind];
          const cond = { two: '>', real: GE, none: '<' }[kind];
          // -m(k-t) cond 0
          const flipOp = { '>': '<', '<': '>', [GE]: LE };
          const op = m > 0 ? flipOp[cond] : cond;
          const opp = { '<': '>', '>': '<', [LE]: GE, [GE]: LE }[op];
          const eqSwap = { '<': LE, '>': GE, [LE]: '<', [GE]: '>' };
          return {
            q: r`2次方程式 $x^2-2kx+k^2${sco(m, 'k')}${sg(n)}=0$ が${say}ような定数 $k$ の値の範囲はどれか。`,
            pick: [
              r`$k${op}${x0}$`,
              [r`$k${opp}${x0}$`, r`不等号の向きが逆です。$\dfrac D4$ の計算と、負の数で割るときの向きを確認しましょう。`],
              [r`$k${eqSwap[op]}${x0}$`, kind === 'real' ? r`「実数解をもつ」には重解もふくまれるので、等号が必要です。` : r`$D=0$（重解）の場合はふくみません。等号はつきません。`],
              [r`$k${eqSwap[opp]}${x0}$`, r`不等号の向きと、等号の有無の両方を確認しましょう。`],
            ],
            sol: [
              r`$x$ の係数が偶数なので $$\dfrac D4=(-k)^2-(k^2${sco(m, 'k')}${sg(n)})=${co(-m, 'k')}${sg(-n)}$$`,
              r`「${say}」条件は $\dfrac D4${cond}0$`,
              r`$${co(-m, 'k')}${sg(-n)}${cond}0$ を解いて $k${op}${x0}$`,
            ],
            v: { m, n, op, x0, kind },
          };
        }
        const [al, be] = R.until(() => [2 * R.int(-6, 3), 2 * R.int(-3, 7)], ([p, q]) => p < q && p !== 0 && q !== 0 && (p + q) % 4 === 0 && p + q !== 0);
        const m = (al + be) / 4;
        const n = (-al * be) / 4;
        return {
          q: r`2次方程式 $x^2+kx${sco(m, 'k')}${sg(n)}=0$ が重解をもつような定数 $k$ の値を求めよ。ただし、小さい順に答えること。`,
          ask: mk`k=${al},\ ${be}`,
          alt: [],
          traps: [[[be, al], r`値は合っています。小さい順に並べましょう。`]],
          sol: [
            r`定数項は $${co(m, 'k')}${sg(n)}$ 全体。重解をもつ条件は $D=0$ だから $$D=k^2-4(${co(m, 'k')}${sg(n)})=k^2${sco(-4 * m, 'k')}${sg(-4 * n)}=0$$`,
            r`因数分解して $$(${minus('k', al)})(${minus('k', be)})=0$$`,
            r`よって $k=${al},\ ${be}$`,
          ],
          v: { m, n, ks: [al, be] },
        };
      },
    },

    {
      id: 'Q08',
      title: '2次不等式',
      short: '2次不等式',
      min: 6,
      core: true,
      req: ['Q07', 'N09'],
      key: [r`(x-\alpha)(x-\beta)<0\ \Rightarrow\ \alpha<x<\beta`, r`(x-\alpha)(x-\beta)>0\ \Rightarrow\ x<\alpha,\ \beta<x`],
      how: [
        r`$x^2$ の係数を正にしてから、$=0$ の解 $\alpha<\beta$ を求める。グラフが $x$ 軸より**下なら間、上なら外側**。`,
        r`解が1つ（$D=0$）や、ない（$D<0$）ときは、公式ではなくグラフをかいて考える。`,
      ],
      miss: r`$x^2>9$ を $x>\pm3$ としない。正しくは $x<-3,\ 3<x$`,
      gen(R, lv) {
        const strictOf = (op) => op === '<' || op === '>';
        if (lv === 1) {
          const [al, be] = R.until(() => [R.int(-7, 4), R.int(-3, 8)], ([p, q]) => p < q && p + q !== 0 && p !== 0 && q !== 0);
          const op = R.pick(['<', '>', LE, GE]);
          const lt = strictOf(op) ? '<' : LE;
          const inside = op === '<' || op === LE;
          const IN = (p, q) => r`$${p}${lt}x${lt}${q}$`;
          const OUT = (p, q) => r`$x${lt}${p},\ ${q}${lt}x$`;
          const right = inside ? IN(al, be) : OUT(al, be);
          return {
            q: r`次の2次不等式を解け。$$${poly([1, -(al + be), al * be])}${op}0$$`,
            pick: [
              right,
              [inside ? OUT(al, be) : IN(al, be), inside ? r`$0$ より小さいのは、グラフが $x$ 軸より下にある「間」の部分です。` : r`$0$ より大きいのは、グラフが $x$ 軸より上にある「外側」の部分です。`],
              [inside ? IN(-be, -al) : OUT(-be, -al), r`解の符号が逆です。$${minus('x', al)}=0$ の解は $x=${al}$`],
              [inside ? OUT(-be, -al) : IN(-be, -al), r`解の符号と、間か外側かの両方を確認しましょう。`],
            ],
            sol: [
              r`左辺を因数分解する。$$(${minus('x', al)})(${minus('x', be)})${op}0$$`,
              r`$=0$ の解は $x=${al},\ ${be}$。グラフが $x$ 軸より${inside ? '下' : '上'}にあるのは、この2つの${inside ? '間' : '外側'}。`,
              `よって ${right}`,
            ],
            solFig: signGraph(al, be, inside, !strictOf(op)),
            v: { co: [1, -(al + be), al * be], op, in: inside, al, be },
          };
        }
        const type = R.int(0, 3);
        if (type === 0) {
          const [p, M] = R.until(() => [R.int(1, 5), R.pick([2, 3, 5, 6, 7, 10, 11])], ([h, m]) => h * h !== m);
          const c = p * p - M;
          const lo = p - Math.sqrt(M);
          const hi = p + Math.sqrt(M);
          const [i0, i1] = [Math.ceil(lo), Math.floor(hi)];
          const f0 = Math.floor(Math.sqrt(M));
          return {
            q: r`2次不等式 $${poly([1, -2 * p, c])}<0$ を解け。また、これを満たす整数 $x$ は何個あるか。`,
            ask: [mk`${p}-\sqrt{${M}}<x<${p}+\sqrt{${M}}`, mk`\text{整数は }${i1 - i0 + 1}\text{ 個}`],
            sol: [
              r`因数分解できないので、$=0$ の解を公式で求める。$$x=${p}\pm\sqrt{${p * p}${sg(-c)}}=${p}\pm\sqrt{${M}}$$`,
              r`$0$ より小さいので2つの解の間。$$${p}-\sqrt{${M}}<x<${p}+\sqrt{${M}}$$`,
              r`$${f0}<\sqrt{${M}}<${f0 + 1}$ より、左端は $${p - f0 - 1}$ と $${p - f0}$ の間、右端は $${p + f0}$ と $${p + f0 + 1}$ の間。整数は $${i0}$ から $${i1}$ までの $${i1 - i0 + 1}$ 個。`,
            ],
            v: { co: [1, -2 * p, c], count: i1 - i0 + 1, lo, hi },
          };
        }
        if (type === 1) {
          const touch = R.bool();
          const [p, q] = R.until(() => [R.nz(-5, 5), touch ? 0 : R.int(1, 6)], () => true);
          const op = R.pick(['>', '<', GE, LE]);
          const all = 'すべての実数';
          const none = '解はない';
          const only = r`$x=${p}$ のみ`;
          const but = r`$x=${p}$ 以外のすべての実数`;
          const ansIdx = touch ? { '>': 3, [GE]: 0, '<': 1, [LE]: 2 }[op] : { '>': 0, [GE]: 0, '<': 1, [LE]: 1 }[op];
          const g = plane({ x: [p - 3, p + 3], y: [-1, 7], h: 130, axes: false });
          g.line(p - 2.9, 0, p + 2.9, 0, 'f-axis').parab(1, -2 * p, p * p + (touch ? 0 : 1.6));
          g.label(p, 0, `x=${p}`, 's', 'sm');
          if (touch) g.point(p, 0);
          return {
            q: r`次の2次不等式を解け。$$${poly([1, -2 * p, p * p + q])}${op}0$$`,
            pick: [all, none, only, but],
            fixed: true,
            ans: ansIdx,
            sol: [
              r`平方完成する。$$${poly([1, -2 * p, p * p + q])}=${vertexForm(1, p, q)}$$`,
              touch
                ? r`グラフは $x=${p}$ で $x$ 軸に接する。左辺は $x=${p}$ のときだけ $0$ で、それ以外では正。`
                : r`グラフは $x$ 軸より上にある（$D<0$）。左辺はどんな $x$ でも正。`,
              r`$${op}0$ になるのは「${[all, none, only, but][ansIdx]}」`,
            ],
            solFig: g.done('放物線とx軸'),
            v: { co: [1, -2 * p, p * p + q], op, p, ansIdx },
          };
        }
        if (type === 2) {
          const [al, be, k] = R.until(() => [R.int(-6, 3), R.int(-2, 7), R.pick([1, 2])], ([p, q]) => p < q && p + q !== 0 && p * q !== 0);
          const strict = R.bool();
          const [op, back, lt] = strict ? ['>', '<', '<'] : [GE, LE, LE];
          return {
            q: r`次の2次不等式を解け。$$${poly([-k, k * (al + be), -k * al * be])}${op}0$$`,
            ask: mk`${al}${lt}x${lt}${be}`,
            sol: [
              r`$x^2$ の係数が負なので、両辺を $${-k}$ で割る。不等号の向きが変わる。$$${poly([1, -(al + be), al * be])}${back}0$$`,
              r`因数分解して $$(${minus('x', al)})(${minus('x', be)})${back}0$$`,
              r`$0$ より小さいので2つの解の間。$$${al}${lt}x${lt}${be}$$`,
            ],
            v: { co: [-k, k * (al + be), -k * al * be], op, al, be },
          };
        }
        const [a1, a2, b1, b2, right] = R.until(
          () => [R.int(-6, 2), R.int(0, 8), R.int(-9, 5), R.int(-3, 9), R.bool()],
          ([p, q, s, t, rt]) =>
            p < q && s < t && [p, q, s, t].every((x) => x !== 0) && p + q !== 0 && s + t !== 0 &&
            // (p<x<q) と (x≦s, t≦x) の共通部分が1つの範囲になる
            (rt ? s <= p && p < t && t < q : p < s && s < q && t >= q),
        );
        const ans = right ? mk`${b2}\leqq x<${a2}` : mk`${a1}<x\leqq${b1}`;
        return {
          q: r`次の連立不等式を解け。$$\begin{cases}${poly([1, -(a1 + a2), a1 * a2])}<0\\${poly([1, -(b1 + b2), b1 * b2])}\geqq0\end{cases}$$`,
          ask: ans,
          sol: [
            r`1つめ: $(${minus('x', a1)})(${minus('x', a2)})<0$ より $${a1}<x<${a2}$`,
            r`2つめ: $(${minus('x', b1)})(${minus('x', b2)})\geqq0$ より $x\leqq${b1},\ ${b2}\leqq x$`,
            r`数直線で重なりをとって $$${right ? `${b2}\\leqq x<${a2}` : `${a1}<x\\leqq${b1}`}$$`,
          ],
          solFig: numline({
            marks: [...new Set([a1, a2, b1, b2])].map((x) => [x, String(x)]),
            spans: [
              { a: a1, b: a2, oa: true, ob: true, lv: 1 },
              { a: -Infinity, b: b1, lv: 2 },
              { a: b2, b: Infinity, lv: 2 },
            ].map((s, i) => ({ ...s, k: i })),
            common: right ? [b2, a2] : [a1, b1],
          }),
          v: {
            test: (x) => x * x - (a1 + a2) * x + a1 * a2 < 0 && x * x - (b1 + b2) * x + b1 * b2 >= 0,
            range: right ? [b2, a2, true, false] : [a1, b1, false, true],
          },
        };
      },
    },

    {
      id: 'Q09',
      title: 'つねに成り立つ2次不等式',
      short: '絶対不等式',
      min: 5,
      core: false,
      req: ['Q08'],
      key: ['すべての実数 $x$ で $ax^2+bx+c>0$', r`\Longleftrightarrow\quad a>0\ \text{ かつ }\ D<0`],
      how: [
        r`「つねに正」は、グラフが $x$ 軸に触れずに全部上にあること。だから上に開いていて（$a>0$）、共有点がない（$D<0$）。`,
        r`$\geqq0$ なら接してもよいので $D\leqq0$。「つねに負」なら $a<0$ かつ $D<0$`,
      ],
      miss: r`「つねに正」だから $D>0$、ではない。$D>0$ は $x$ 軸と2点で交わるという意味。`,
      gen(R, lv) {
        if (lv === 1) {
          const m = R.int(2, 7);
          const strict = R.bool();
          const lt = strict ? '<' : LE;
          const dbl = R.bool();
          const ans = dbl ? m : 2 * m;
          return {
            q: r`すべての実数 $x$ について $x^2+${dbl ? '2k' : 'k'}x+${m * m}${strict ? '>' : GE}0$ が成り立つような定数 $k$ の値の範囲を求めよ。`,
            ask: mk`${-ans}${lt}k${lt}${ans}`,
            sol: [
              r`$x^2$ の係数は $1>0$ なので、上に開く放物線。$x$ 軸${strict ? 'と共有点をもたなければ' : 'と共有点が1個以下なら'}よいので $D${lt}0$`,
              dbl ? r`$$\dfrac D4=k^2-${m * m}${lt}0$$` : r`$$D=k^2-4\times${m * m}=k^2-${4 * m * m}${lt}0$$`,
              r`$(k+${ans})(k-${ans})${lt}0$ より $$-${ans}${lt}k${lt}${ans}$$`,
            ],
            solFig: aboveGraph(strict),
            v: { type: 0, m, dbl, ans, strict },
          };
        }
        if (R.bool()) {
          const [al, be] = R.until(() => [2 * R.int(-6, 3), 2 * R.int(-3, 7)], ([p, q]) => p < q && p !== 0 && q !== 0 && (p + q) % 4 === 0 && p + q !== 0);
          const m = (al + be) / 4;
          const n = (-al * be) / 4;
          return {
            q: r`すべての実数 $x$ について $x^2+kx${sco(m, 'k')}${sg(n)}>0$ が成り立つような定数 $k$ の値の範囲を求めよ。`,
            ask: mk`${al}<k<${be}`,
            sol: [
              r`$x^2$ の係数が正なので、条件は $D<0$。$$D=k^2-4(${co(m, 'k')}${sg(n)})=k^2${sco(-4 * m, 'k')}${sg(-4 * n)}<0$$`,
              r`$$(${minus('k', al)})(${minus('k', be)})<0$$`,
              r`よって $${al}<k<${be}$`,
            ],
            solFig: aboveGraph(),
            v: { type: 1, m, n, al, be },
          };
        }
        const [be, ga, m] = R.pick([[1, 4, 2], [4, 1, 2], [2, 8, 4], [8, 2, 4], [1, 9, 3], [9, 1, 3], [3, 12, 6], [4, 9, 6], [9, 4, 6], [12, 3, 6]]);
        const n = ga - be;
        return {
          q: r`すべての実数 $x$ について $kx^2+${2 * m}x+k${sg(n)}>0$ が成り立つような定数 $k$ の値の範囲を求めよ。ただし、$k\neq0$ とする。`,
          ask: mk`k>${be}`,
          sol: [
            r`$x^2$ の係数が文字なので、「上に開く」条件も必要。$$k>0\quad\cdots①$$`,
            r`$x$ 軸と共有点をもたないので $$\dfrac D4=${m}^2-k(k${sg(n)})<0$$$$k^2${sco(n, 'k')}-${m * m}>0\ \Rightarrow\ (k-${be})(k+${ga})>0$$$$k<-${ga},\ ${be}<k\quad\cdots②$$`,
            r`①と②の共通範囲をとって $k>${be}$`,
          ],
          solFig: numline({ marks: [[-ga, `-${ga}`], [0, '0'], [be, String(be)]], spans: [{ a: 0, b: Infinity, oa: true, lv: 1 }, { a: be, b: Infinity, oa: true, lv: 2 }, { a: -Infinity, b: -ga, ob: true, lv: 2 }], common: [be, 1e9], v: 'k' }),
          v: { type: 2, m, n, be },
        };
      },
    },

    {
      id: 'Q10',
      title: '解の配置',
      short: '解の配置',
      min: 7,
      core: false,
      req: ['Q08'],
      key: ['① $D$ の符号\n② 軸の位置\n③ 境目での $f(x)$ の符号'],
      how: [
        r`「解がどこにあるか」は、$y=f(x)$ のグラフと $x$ 軸の交点の位置で考える。上の3つを連立させる。`,
        r`$p$ をはさんで両側に解があるとき（異符号の解など）は、$f(p)<0$ だけでよい。`,
      ],
      miss: r`「異なる2つの正の解」を $D>0$ だけで済ませない。軸 $>0$ と $f(0)>0$ も必要。`,
      gen(R, lv) {
        if (lv === 1) {
          const [p, s, x0] = R.until(
            () => {
              const h = R.pick([0, 0, 1, 2, -1]);
              const k = R.pick([1, 2, 3]);
              return [h, k, R.nz(-5, 7)];
            },
            () => true,
          );
          // f(x) = x^2 - 2kx + (s+2p)k + n,  f(p) = p^2 + s k + n = s(k - x0) → n = -s x0 - p^2
          const ck = s + 2 * p;
          const n = -s * x0 - p * p;
          if (ck === 0 || n === 0) return this.gen(R, lv);
          return {
            q: r`2次方程式 $x^2-2kx${sco(ck, 'k')}${sg(n)}=0$ が${p === 0 ? '正の解と負の解を1つずつ' : `、$${p}$ より大きい解と $${p}$ より小さい解を1つずつ`}もつような定数 $k$ の値の範囲を求めよ。`,
            ask: mk`k<${x0}`,
            sol: [
              r`$f(x)=x^2-2kx${sco(ck, 'k')}${sg(n)}$ とおく。グラフは下に凸。`,
              r`$x=${p}$ の両側で $x$ 軸と交わるのは、$x=${p}$ のところでグラフが $x$ 軸より下にあるとき。条件は $f(${p})<0$ だけでよい。`,
              r`$$f(${p})=${p === 0 ? '' : `${p * p}${sco(-2 * p, 'k')}`}${p === 0 ? co(ck, 'k') : sco(ck, 'k')}${sg(n)}${p === 0 ? '' : `=${co(s, 'k')}${sg(-s * x0)}`}<0$$よって $k<${x0}$`,
            ],
            solFig: straddle(p),
            v: { type: 0, p, ck, n, x0 },
          };
        }
        const b = R.int(3, 6);
        const m = b * (b - 1);
        const flip = R.bool(); // x^2+2kx+... のときは軸が -k
        const positive = R.bool();
        // f = x^2 ∓2kx + k + m （flip のときは k→-k: x^2+2kx - k + m）
        const s = flip ? -1 : 1;
        const word = positive ? '正' : '負';
        // u = s k とおくと D/4 = u^2 - u - m > 0 → u<-(b-1), b<u。positive: u>b、negative: -m<u<-(b-1)
        const [lo, hi] = positive ? (flip ? [null, -b] : [b, null]) : flip ? [b - 1, m] : [-m, -(b - 1)];
        const ask = positive ? (flip ? mk`k<${-b}` : mk`k>${b}`) : mk`${lo}<k<${hi}`;
        const axis = flip ? '-k' : 'k';
        const D = r`\dfrac D4=k^2-(${co(s, 'k')}+${m})=(${minus('k', flip ? -b : b)})(${minus('k', flip ? b - 1 : -(b - 1))})>0`;
        const outer = flip ? [-b, b - 1] : [-(b - 1), b];
        const ax = positive ? `${axis}>0` : `${axis}<0`;
        const axk = positive === !flip ? 'k>0' : 'k<0';
        return {
          q: r`2次方程式 $x^2${flip ? '+' : '-'}2kx${sco(s, 'k')}+${m}=0$ が異なる2つの${word}の解をもつような定数 $k$ の値の範囲を求めよ。`,
          ask,
          sol: [
            r`$f(x)=x^2${flip ? '+' : '-'}2kx${sco(s, 'k')}+${m}$ とおき、3つの条件を連立させる。`,
            r`① $D>0$（2点で交わる）: $$${D}$$$$k<${outer[0]},\ ${outer[1]}<k$$`,
            r`② 軸が $x${positive ? '>' : '<'}0$ の側: 軸は $x=${axis}$ なので $${ax}$${flip ? r`、つまり $${axk}$` : ''}`,
            r`③ $f(0)>0$: $${co(s, 'k')}+${m}>0$ より $k${flip ? '<' : '>'}${flip ? m : -m}$`,
            r`3つの共通範囲をとって $$${positive ? (flip ? `k<${-b}` : `k>${b}`) : `${lo}<k<${hi}`}$$`,
          ],
          solFig: placement(positive),
          v: { type: 1, s, m, positive, lo, hi },
        };
      },
    },
  ],
};

// ---- 下請け ------------------------------------------------------------

function red(n, d) {
  if (d < 0) [n, d] = [-n, -d];
  const g = gcd(n, d);
  return [n / g, d / g];
}
/** 係数の分数。b/a が整数ならそのまま */
function co1(b, a) {
  const [n, d] = red(b, a);
  return d === 1 ? (n === 1 ? '' : String(n)) : `\\dfrac{${n}}{${d}}`;
}
/** 符号つきの分数 +3/2, -1/4 */
function sgf(n, d) {
  const [a, b] = red(n, d);
  if (a === 0) return '';
  return a > 0 ? `+${fr(a, b)}` : fr(a, b);
}

/** 符号と範囲を示す簡単なグラフ */
function signGraph(al, be, inside, closed) {
  const m = (be - al) * 0.45 + 0.5;
  const [x0, x1] = [al - m, be + m];
  const g = plane({ x: [x0, x1], y: [-1.5, 1.7], h: 130, axes: false });
  const k = 4 / (be - al) ** 2;
  g.line(x0, 0, x1, 0, 'f-axis');
  g.parab(k, -k * (al + be), k * al * be, { cls: 'f-main' });
  if (inside) g.span(al, be, { o0: !closed, o1: !closed });
  else {
    g.span(-1e9, al, { o1: !closed });
    g.span(be, 1e9, { o0: !closed });
  }
  g.label(al, 0, String(al), 's', 'sm');
  g.label(be, 0, String(be), 's', 'sm');
  return g.done('放物線とx軸の位置関係');
}

/** 軸と定義域の位置（最小値の3通り） */
function threeCases() {
  return [-1.1, 0.5, 2.1].map((p, i) => {
    const g = plane({ x: [-2.4, 3.4], y: [-0.9, 3.4], w: 150, h: 112, axes: false, pad: 8 });
    g.band(0, 1);
    g.line(-2.4, 0, 3.4, 0, 'f-axis');
    g.parab(1, -2 * p, p * p + 0.35, { cls: 'f-main2' });
    g.parab(1, -2 * p, p * p + 0.35, { lo: 0, hi: 1 });
    const x = [0, 0.5, 1][i];
    g.point(x, (x - p) ** 2 + 0.35);
    g.label(0.5, 0, `\\text{${['軸が左', '軸が中', '軸が右'][i]}}`, 's', 'sm');
    return { ...g.done(['軸が左', '軸が中', '軸が右'][i]), inline: true };
  });
}
/** 軸と定義域の中央の位置（最大値の2通り） */
function twoCases() {
  return [0.2, 0.8].map((p, i) => {
    const g = plane({ x: [-1.4, 2.4], y: [-0.7, 2.6], w: 150, h: 112, axes: false, pad: 8 });
    g.band(0, 1);
    g.line(-1.4, 0, 2.4, 0, 'f-axis');
    g.parab(1.6, -3.2 * p, 1.6 * p * p + 0.4, { cls: 'f-main2' });
    g.parab(1.6, -3.2 * p, 1.6 * p * p + 0.4, { lo: 0, hi: 1 });
    const x = [1, 0][i];
    g.point(x, 1.6 * (x - p) ** 2 + 0.4);
    const t = ['軸が中央より左', '軸が中央より右'][i];
    g.label(0.5, 0, `\\text{${t}}`, 's', 'sm');
    return { ...g.done(t), inline: true };
  });
}

/** x軸より上にある放物線 */
function aboveGraph(strict = true) {
  const g = plane({ x: [-3, 3], y: [-1, 6], h: 140, axes: false });
  g.line(-2.9, 0, 2.9, 0, 'f-axis').parab(1, 0, strict ? 1 : 0);
  g.label(2.9, 0, 'x', 's', 'sm');
  g.label(0, strict ? 4.4 : 3.6, strict ? r`\text{共有点なし}` : r`\text{接してもよい}`, 'c', 'sm');
  g.label(0, strict ? 3 : 2.2, strict ? 'D<0' : r`D\leqq0`, 'c', 'sm');
  return g.done('x軸より上にある放物線');
}

/** p の両側に解があるグラフ */
function straddle(p) {
  const g = plane({ x: [p - 3, p + 4], y: [-3, 3.5], h: 140, axes: false });
  g.line(p - 2.9, 0, p + 3.9, 0, 'f-axis').parab(0.6, -1.2 * (p + 0.5), 0.6 * (p + 0.5) ** 2 - 2.2);
  g.line(p, 0, p, 0.6 * 0.25 - 2.2, 'f-dash');
  g.point(p, 0.6 * 0.25 - 2.2, { t: `f(${p})<0`, d: 'sw' });
  g.label(p, 0, String(p), 'n', 'sm');
  return g.done(`x=${p}の両側で交わる放物線`);
}

/** 2つの正（負）の解の3条件 */
function placement(positive) {
  const s = positive ? 1 : -1;
  const g = plane({ x: positive ? [-1.6, 5.6] : [-5.6, 1.6], y: [-2.2, 4.6], h: 170 });
  g.parab(0.7, -1.4 * 2.4 * s, 0.7 * 2.4 ** 2 - 1.5);
  g.line(2.4 * s, 4.4, 2.4 * s, -1.5, 'f-dash');
  g.point(0, 0.7 * 2.4 ** 2 - 1.5, { t: r`\text{③}\,f(0)>0`, d: positive ? 'w' : 'e', cls: 'f-dot' });
  g.point(2.4 * s, -1.5, { t: r`\text{①}\,D>0`, d: 's' });
  g.label(2.4 * s, 3.4, r`\text{② 軸}`, positive ? 'e' : 'w', 'sm');
  return g.done('解の配置の3条件');
}
