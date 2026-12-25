// 図形の性質
import { r, gcd, fr, root, reduce, isSquare, simplifyRoot } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { Geo, triBySides, polar, lerp, meet, dist } from '../lib/fig.js';
import { abs, fracAsk, surdAsk, eqs } from './common.js';

const RAD = Math.PI / 180;
const deg = (d) => `${d}^\\circ`;
const TRI = r`\triangle\mathrm{ABC}`;
const ratio = (a, b) => {
  const g = gcd(a, b);
  return [a / g, b / g];
};
/** 3つの角から三角形をつくる（BC が底辺） */
const triByAngles = (A, B, C) => triBySides(...[A, B, C].map((x) => 10 * Math.sin(x * RAD)));
const centroid = (t) => [(t.A[0] + t.B[0] + t.C[0]) / 3, (t.A[1] + t.B[1] + t.C[1]) / 3];
function incenter(t) {
  const [a, b, c] = [dist(t.B, t.C), dist(t.C, t.A), dist(t.A, t.B)];
  const p = a + b + c;
  return [0, 1].map((i) => (a * t.A[i] + b * t.B[i] + c * t.C[i]) / p);
}
function circumcenter(t) {
  const [[ax, ay], [bx, by], [cx, cy]] = [t.A, t.B, t.C];
  const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  const [a2, b2, c2] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
  return [(a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d];
}
/** 垂線の足 */
function foot(p, a, b) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return lerp(a, b, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy));
}

export default {
  id: 'G',
  name: '図形の性質',
  sub: '数学A',
  skills: [
    {
      id: 'G01',
      title: '角の二等分線と比',
      short: '角の二等分線',
      min: 4,
      core: true,
      req: [],
      key: [r`\mathrm{BD}:\mathrm{DC}=\mathrm{AB}:\mathrm{AC}`],
      keyFig: () => [bisector(6, 4, 7.5, {}), exterior(6, 3.6, 4.2, {})],
      how: [
        r`角の二等分線は、向かいの辺を**両どなりの辺の比**に分ける。外角の二等分線でも、比は同じ $\mathrm{AB}:\mathrm{AC}$ になる。`,
        r`内心 $\mathrm I$ があるときは、三角形 $\mathrm{ABD}$ でもう一度二等分線の性質を使うと $\mathrm{AI}:\mathrm{ID}=\mathrm{AB}:\mathrm{BD}$。`,
      ],
      miss: r`比の順番に注意。$\mathrm{BD}$ に対応するのは、$\mathrm B$ をふくむ辺 $\mathrm{AB}$。`,
      gen(R, lv) {
        const okTri = (a, b, c) => a < b + c && b < a + c && c < a + b;
        if (lv === 1) {
          const [a, b, c] = R.until(() => [R.int(4, 12), R.int(3, 12), R.int(3, 12)], ([x, y, z]) => okTri(x + 1, y, z) && okTri(x, y, z) && y !== z && reduce(x * z, y + z)[1] <= 5 && Math.max(x, y, z) < 0.92 * (x + y + z - Math.max(x, y, z)));
          const [n, d] = reduce(a * c, b + c);
          const swap = reduce(a * b, b + c);
          const [p, q] = ratio(c, b);
          return {
            q: r`$${TRI}$ で $\mathrm{AB}=${c},\ \mathrm{BC}=${a},\ \mathrm{CA}=${b}$ である。$\angle\mathrm A$ の二等分線と辺 $\mathrm{BC}$ の交点を $\mathrm D$ とするとき、線分 $\mathrm{BD}$ の長さを求めよ。`,
            fig: bisector(c, b, a, { c: String(c), b: String(b) }),
            ask: ['\\mathrm{BD}=', ...fracAsk(n, d)],
            traps: [[swap, r`$\mathrm{DC}$ の長さになっています。$\mathrm{BD}$ に対応するのは $\mathrm{AB}$ です。`]].filter(([f]) => fracAsk(...f).length === fracAsk(n, d).length).map(([[x, y], m]) => [y === 1 ? [x] : [x, y], m]),
            sol: [r`$$\mathrm{BD}:\mathrm{DC}=\mathrm{AB}:\mathrm{AC}=${c}:${b}${p !== c ? `=${p}:${q}` : ''}$$`, r`$\mathrm{BC}=${a}$ を $${p}:${q}$ に分けるので $$\mathrm{BD}=${a}\times${fr(p, p + q)}=${fr(n, d)}$$`],
            v: { type: 0, a, b, c, bd: n / d },
          };
        }
        if (R.bool()) {
          const [a, b, c] = R.until(
            () => [R.int(3, 10), R.int(3, 12), R.int(3, 12)],
            ([x, y, z]) => okTri(x, y, z) && y !== z && (x * Math.min(y, z)) % abs(y - z) === 0 && (x * Math.min(y, z)) / abs(y - z) <= 2.2 * x,
          );
          const beyondC = c > b; // E は C の側の延長上
          const val = (a * Math.min(b, c)) / abs(c - b);
          const nm = beyondC ? 'CE' : 'BE';
          const [p, q] = ratio(c, b);
          return {
            q: r`$${TRI}$ で $\mathrm{AB}=${c},\ \mathrm{BC}=${a},\ \mathrm{CA}=${b}$ である。$\angle\mathrm A$ の**外角**の二等分線と直線 $\mathrm{BC}$ の交点を $\mathrm E$ とするとき、線分 $\mathrm{${nm}}$ の長さを求めよ。`,
            fig: exterior(c, b, a, { c: String(c), b: String(b), a: String(a) }),
            ask: mk`\mathrm{${nm}}=${val}`,
            sol: [
              r`外角の二等分線でも比は同じ。$$\mathrm{BE}:\mathrm{EC}=\mathrm{AB}:\mathrm{AC}=${c}:${b}${p !== c ? `=${p}:${q}` : ''}$$`,
              r`$\mathrm{${nm}}=x$ とおくと、もう一方は $x+${a}$。$$${beyondC ? `(x+${a}):x=${p}:${q}` : `x:(x+${a})=${p}:${q}`}$$`,
              r`$${Math.max(p, q)}x=${Math.min(p, q) === 1 ? `x+${a}` : `${Math.min(p, q)}(x+${a})`}$ を解いて $x=${val}$`,
            ],
            v: { type: 1, a, b, c, val, nm },
          };
        }
        const [a, b, c] = R.until(
          () => [R.int(4, 12), R.int(4, 12), R.int(4, 12)],
          ([x, y, z]) => okTri(x + 1, y, z) && y !== z && reduce(x * z, y + z)[1] <= 3 && Math.max(x, y, z) < 0.92 * (x + y + z - Math.max(x, y, z)),
        );
        const [n, d] = reduce(a * c, b + c);
        const [p, q] = ratio(b + c, a);
        const t = triBySides(a, b, c);
        const D = lerp(t.B, t.C, c / (b + c));
        const I = incenter(t);
        return {
          q: r`$${TRI}$ で $\mathrm{AB}=${c},\ \mathrm{BC}=${a},\ \mathrm{CA}=${b}$ である。内心を $\mathrm I$、直線 $\mathrm{AI}$ と辺 $\mathrm{BC}$ の交点を $\mathrm D$ とするとき、次の値を求めよ。ただし、比は最も簡単な整数の比で答えること。`,
          fig: new Geo({ ...t, D, I }, { maxH: 210 }).poly('ABC').seg('A', 'D').seg('B', 'I', 'f-dash').dot('I').name({ A: 0, B: 0, C: 0, D: 's', I: 'e' }).len('A', 'B', String(c)).len('A', 'C', String(b)).done('内心と角の二等分線'),
          ask: [['\\mathrm{BD}=', ...fracAsk(n, d)], mk`\mathrm{AI}:\mathrm{ID}=${p}:${q}`],
          sol: [
            r`$\mathrm{AD}$ は $\angle\mathrm A$ の二等分線なので $\mathrm{BD}:\mathrm{DC}=${c}:${b}$。$$\mathrm{BD}=${a}\times${fr(c, b + c)}=${fr(n, d)}$$`,
            r`$\mathrm{BI}$ は $\angle\mathrm B$ の二等分線なので、$\triangle\mathrm{BAD}$ で $$\mathrm{AI}:\mathrm{ID}=\mathrm{BA}:\mathrm{BD}=${eqs(`${c}:${fr(n, d)}`, `${p}:${q}`)}$$`,
          ],
          v: { type: 2, a, b, c, bd: n / d, ai: p, id: q },
        };
      },
    },

    {
      id: 'G02',
      title: '三角形の五心',
      short: '五心',
      min: 5,
      core: true,
      req: ['G01'],
      key: [
        '**重心** 中線の交点。中線を $2:1$ に分ける\n**内心** 角の二等分線の交点。3辺から等距離\n**外心** 垂直二等分線の交点。3頂点から等距離\n**垂心** 頂点から対辺への垂線の交点',
      ],
      how: [
        r`**内心**が出たら、角を半分ずつの $\circ$ と $\times$ に分ける。**外心**が出たら、頂点と結んで二等辺三角形を3つつくる。`,
        r`残る1つは**傍心**。1つの内角と、ほかの2つの外角の二等分線の交点。`,
      ],
      miss: r`重心が分ける比 $2:1$ は、**頂点に近いほうが** $2$。`,
      gen(R, lv) {
        if (lv === 1) {
          if (R.bool()) {
            const [b, c] = R.until(() => [R.int(15, 45), R.int(15, 45)], ([x, y]) => x !== y && x + y >= 45 && x + y <= 72);
            const A = 180 - 2 * (b + c);
            const t = triByAngles(A, 2 * b, 2 * c);
            const I = incenter(t);
            const which = R.bool();
            return {
              q: which
                ? r`点 $\mathrm I$ は $${TRI}$ の内心で、$\angle\mathrm{IBC}=${deg(b)},\ \angle\mathrm{ICB}=${deg(c)}$ である。$\angle\mathrm{BAC}$ の大きさを求めよ。`
                : r`点 $\mathrm I$ は $${TRI}$ の内心で、$\angle\mathrm{IBC}=${deg(b)},\ \angle\mathrm{BAC}=${deg(A)}$ である。$\angle\mathrm{ICB}$ の大きさを求めよ。`,
              fig: new Geo({ ...t, I }, { maxH: 200 }).poly('ABC').seg('I', 'B').seg('I', 'C').dot('I').name({ A: 0, B: 0, C: 0, I: 'n' }).ang('IBC', deg(b)).ang('ICB', which ? deg(c) : 'x').ang('BAC', which ? 'x' : deg(A), { rad: 13 }).done('内心'),
              ask: which ? mk`\angle\mathrm{BAC}=${A}^\circ` : mk`\angle\mathrm{ICB}=${c}^\circ`,
              traps: which ? [[[180 - b - c], r`これは $\angle\mathrm{BIC}$ です。$\angle\mathrm B$ と $\angle\mathrm C$ は、それぞれ2倍して考えます。`]] : [],
              sol: which
                ? [r`内心は角の二等分線の交点なので $\angle\mathrm B=2\times${deg(b)}=${deg(2 * b)}$、$\angle\mathrm C=2\times${deg(c)}=${deg(2 * c)}$`, r`$$\angle\mathrm{BAC}=180^\circ-${deg(2 * b)}-${deg(2 * c)}=${deg(A)}$$`]
                : [r`内心は角の二等分線の交点なので $\angle\mathrm{ABC}=2\times${deg(b)}=${deg(2 * b)}$`, r`$\angle\mathrm{ACB}=180^\circ-${deg(A)}-${deg(2 * b)}=${deg(2 * c)}$。その半分なので $\angle\mathrm{ICB}=${deg(c)}$`],
              v: { type: 0, A, B: 2 * b, C: 2 * c, ans: which ? A : c, which },
            };
          }
          const [x, y] = R.until(() => [R.int(15, 45), R.int(15, 45)], ([p, q]) => p !== q && p + q >= 35 && p + q <= 72);
          const z = 90 - x - y;
          const [A, B, C] = [x + z, x + y, y + z]; // ∠OAB=x, ∠OBC=y, ∠OCA=z
          const t = triByAngles(A, B, C);
          const O = circumcenter(t);
          const which = R.pick(['z', 'BOC']);
          return {
            q: r`点 $\mathrm O$ は $${TRI}$ の外心で、$\angle\mathrm{OAB}=${deg(x)},\ \angle\mathrm{OBC}=${deg(y)}$ である。$\angle\mathrm{${which === 'z' ? 'OCA' : 'BOC'}}$ の大きさを求めよ。`,
            fig: new Geo({ ...t, O }, { maxH: 210 }).poly('ABC').seg('O', 'A').seg('O', 'B').seg('O', 'C').dot('O').name({ A: 0, B: 0, C: 0, O: 'ne' }).ang('OAB', deg(x), { rad: 20 }).ang('OBC', deg(y), { rad: 20 }).done('外心'),
            ask: which === 'z' ? mk`\angle\mathrm{OCA}=${z}^\circ` : mk`\angle\mathrm{BOC}=${180 - 2 * y}^\circ`,
            sol:
              which === 'z'
                ? [r`外心から頂点までの距離は等しいので、$\triangle\mathrm{OAB},\ \triangle\mathrm{OBC},\ \triangle\mathrm{OCA}$ は二等辺三角形。`, r`三角形の内角の和は、$${deg(x)},\ ${deg(y)},\ \angle\mathrm{OCA}$ が2つずつ。$$2(${deg(x)}+${deg(y)}+\angle\mathrm{OCA})=180^\circ$$`, r`$\angle\mathrm{OCA}=90^\circ-${deg(x)}-${deg(y)}=${deg(z)}$`]
                : [r`$\mathrm{OB}=\mathrm{OC}$ なので $\angle\mathrm{OCB}=\angle\mathrm{OBC}=${deg(y)}$`, r`$$\angle\mathrm{BOC}=180^\circ-2\times${deg(y)}=${deg(180 - 2 * y)}$$（$\angle\mathrm{OAB}=${deg(x)}$ は使わない）`],
            v: { type: 1, A, B, C, x, y, z, which, ans: which === 'z' ? z : 180 - 2 * y },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const k = R.int(2, 9);
          const giveMedian = R.bool();
          const S = 6 * R.int(3, 12);
          const t = triBySides(9, 7, 8);
          const M = lerp(t.B, t.C, 0.5);
          const Gp = centroid(t);
          return {
            q: r`$${TRI}$ の重心を $\mathrm G$、辺 $\mathrm{BC}$ の中点を $\mathrm M$ とする。$${giveMedian ? `\\mathrm{AM}=${3 * k}` : `\\mathrm{GM}=${k}`}$、$${TRI}$ の面積が $${S}$ のとき、$\mathrm{AG}$ の長さと $\triangle\mathrm{GBC}$ の面積を求めよ。`,
            fig: new Geo({ ...t, M, G: Gp }, { maxH: 200 }).poly('ABC').seg('A', 'M').seg('G', 'B', 'f-dash').seg('G', 'C', 'f-dash').dot('G').tick('B', 'M').tick('M', 'C').name({ A: 0, B: 0, C: 0, M: 's', G: 'ne' }).done('重心'),
            ask: mk`\mathrm{AG}=${2 * k},\quad\triangle\mathrm{GBC}=${S / 3}`,
            traps: [[[2 * k, S / 2], r`$\triangle\mathrm{GBC}$ と $${TRI}$ は底辺 $\mathrm{BC}$ が共通なので、面積の比は高さの比 $\mathrm{GM}:\mathrm{AM}=1:3$ です。`]],
            sol: [r`重心は中線を $2:1$ に分けるので $\mathrm{AG}:\mathrm{GM}=2:1$。よって $\mathrm{AG}=${giveMedian ? `${3 * k}\\times\\dfrac23` : `2\\times${k}`}=${2 * k}$`, r`$\triangle\mathrm{GBC}$ と $${TRI}$ は底辺 $\mathrm{BC}$ が共通で、高さの比は $\mathrm{GM}:\mathrm{AM}=1:3$。$$\triangle\mathrm{GBC}=${S}\times\dfrac13=${S / 3}$$`],
            v: { type: 2, am: 3 * k, S },
          };
        }
        if (kind === 1) {
          const A = 2 * R.int(20, 45);
          const [B, C] = R.until(() => {
            const u = R.int(35, 85);
            return [u, 180 - A - u];
          }, ([u, w]) => w >= 35 && w <= 85 && u !== w);
          const t = triByAngles(A, B, C);
          const which = R.pick(['I', 'O', 'H']);
          const val = { I: 90 + A / 2, O: 2 * A, H: 180 - A }[which];
          const P = { I: incenter(t), O: circumcenter(t), H: null }[which] || meet(t.B, foot(t.B, t.C, t.A), t.C, foot(t.C, t.A, t.B));
          const nm = { I: '内心', O: '外心', H: '垂心' }[which];
          const pts = { ...t, [which]: P };
          const g = new Geo(pts, { maxH: 200 }).poly('ABC').name({ A: 0, B: 0, C: 0, [which]: 'n' }).ang('BAC', deg(A), { rad: 13 }).dot(which);
          if (which === 'H') {
            const [E, F] = [foot(t.B, t.C, t.A), foot(t.C, t.A, t.B)];
            g.seg('B', E).seg('C', F);
            g.pts.E = E;
            g.pts.F = F;
            g.right('BEC').right('CFB');
          } else g.seg(which, 'B').seg(which, 'C');
          return {
            q: r`鋭角三角形 $\mathrm{ABC}$ で $\angle\mathrm A=${deg(A)}$ である。$${TRI}$ の${nm}を $\mathrm{${which}}$ とするとき、$\angle\mathrm{B${which}C}$ の大きさを求めよ。`,
            fig: g.done(nm),
            ask: mk`\angle\mathrm{B${which}C}=${val}^\circ`,
            sol: {
              I: [r`$\angle\mathrm B+\angle\mathrm C=180^\circ-${deg(A)}=${deg(180 - A)}$`, r`内心は角の二等分線の交点なので $\angle\mathrm{IBC}+\angle\mathrm{ICB}=${deg((180 - A) / 2)}$`, r`$$\angle\mathrm{BIC}=180^\circ-${deg((180 - A) / 2)}=${deg(val)}$$`],
              O: [r`外心は3つの頂点を通る円（外接円）の中心。`, r`$\angle\mathrm{BAC}$ は弧 $\mathrm{BC}$ の円周角、$\angle\mathrm{BOC}$ は中心角なので $$\angle\mathrm{BOC}=2\times${deg(A)}=${deg(val)}$$`],
              H: [r`垂線の足を $\mathrm E$（$\mathrm{CA}$ 上）、$\mathrm F$（$\mathrm{AB}$ 上）とすると、四角形 $\mathrm{AFHE}$ の $\angle\mathrm E$ と $\angle\mathrm F$ は $90^\circ$。`, r`四角形の内角の和は $360^\circ$ なので $$\angle\mathrm{FHE}=360^\circ-90^\circ\times2-${deg(A)}=${deg(val)}$$`, r`対頂角は等しいので $\angle\mathrm{BHC}=${deg(val)}$`],
            }[which],
            v: { type: 3, A, B, C, which, ans: val },
          };
        }
        const [t1, right] = R.pick([
          ['3辺から等しい距離にある', '内心'],
          ['3つの頂点から等しい距離にある', '外心'],
          ['中線を $2:1$ に分ける', '重心'],
          ['3つの頂点から対辺に下ろした垂線が交わる', '垂心'],
          ['直角三角形では斜辺の中点になる', '外心'],
          ['直角三角形では直角の頂点と一致する', '垂心'],
          ['外接円の中心である', '外心'],
          ['内接円の中心である', '内心'],
        ]);
        const why = { 内心: '内心は角の二等分線の交点で、3辺から等距離にある点（内接円の中心）です。', 外心: '外心は垂直二等分線の交点で、3頂点から等距離にある点（外接円の中心）です。', 重心: '重心は3本の中線の交点です。', 垂心: '垂心は、頂点から対辺に下ろした垂線の交点です。' };
        return {
          q: `三角形の「${t1}」点は、次のうちどれか。`,
          pick: [right, ...Object.keys(why).filter((x) => x !== right).map((x) => [x, why[x]])],
          sol: [why[right], ...(t1.startsWith('直角三角形では斜辺') ? [r`斜辺を直径とする円は直角の頂点も通るので、斜辺の中点が外接円の中心になる。`] : t1.startsWith('直角三角形では直角') ? [r`直角をはさむ2辺がそのまま垂線になるので、垂線は直角の頂点で交わる。`] : [])],
          v: { type: 4, t1, right },
        };
      },
    },

    {
      id: 'G03',
      title: 'チェバの定理・メネラウスの定理',
      short: 'チェバ',
      min: 6,
      core: true,
      req: ['G01'],
      key: [r`\dfrac{\mathrm{BP}}{\mathrm{PC}}\times\dfrac{\mathrm{CQ}}{\mathrm{QA}}\times\dfrac{\mathrm{AR}}{\mathrm{RB}}=1`],
      keyFig: () => [cevaFig([1, 1.4], [1, 1.2], {}, 150), menelausFig(150)],
      how: [
        r`どちらも同じ形の式。**チェバ**は3本の線が1点で交わるとき、**メネラウス**は1本の直線が三角形を横切るとき。`,
        r`頂点から出発し、「頂点 → 分ける点 → 頂点 → 分ける点…」と三角形を1周して分数をつくる。`,
      ],
      miss: r`メネラウスでは、延長線上の点 $\mathrm P$ も「分ける点」。$\mathrm B\to\mathrm P\to\mathrm C$ のように、いったん外へ出てからもどる。`,
      gen(R, lv) {
        if (lv === 1) {
          const [p, q, s, t] = R.until(() => [R.int(1, 5), R.int(1, 5), R.int(1, 5), R.int(1, 5)], ([a, b, c, d]) => gcd(a, b) === 1 && gcd(c, d) === 1 && a * c !== b * d && a !== b && c !== d);
          // AR:RB = p:q, BP:PC = s:t → CQ:QA = qt : ps
          const [x, y] = ratio(q * t, p * s);
          return {
            q: r`$${TRI}$ の辺 $\mathrm{AB}$ を $${p}:${q}$ に分ける点を $\mathrm R$、辺 $\mathrm{BC}$ を $${s}:${t}$ に分ける点を $\mathrm P$ とする。$\mathrm{AP}$ と $\mathrm{CR}$ の交点を $\mathrm O$、直線 $\mathrm{BO}$ と辺 $\mathrm{CA}$ の交点を $\mathrm Q$ とするとき、$\mathrm{CQ}:\mathrm{QA}$ を最も簡単な整数の比で答えよ。`,
            fig: cevaFig([p, q], [s, t], { AR: p, RB: q, BP: s, PC: t }),
            ask: mk`\mathrm{CQ}:\mathrm{QA}=${x}:${y}`,
            traps: x !== y ? [[[y, x], r`比が逆です。どちらが分子になるかを確かめましょう。`]] : [],
            sol: [
              r`3本の線が点 $\mathrm O$ で交わるので、チェバの定理。$$\dfrac{\mathrm{BP}}{\mathrm{PC}}\times\dfrac{\mathrm{CQ}}{\mathrm{QA}}\times\dfrac{\mathrm{AR}}{\mathrm{RB}}=1$$`,
              r`$$\dfrac{${s}}{${t}}\times\dfrac{\mathrm{CQ}}{\mathrm{QA}}\times\dfrac{${p}}{${q}}=1\ \Rightarrow\ \dfrac{\mathrm{CQ}}{\mathrm{QA}}=${fr(q * t, p * s)}$$`,
              r`$\mathrm{CQ}:\mathrm{QA}=${x}:${y}$`,
            ],
            v: { type: 0, p, q, s, t, x, y },
          };
        }
        const [p, q, s, t] = R.until(() => [R.int(1, 5), R.int(1, 5), R.int(1, 5), R.int(1, 5)], ([a, b, c, d]) => gcd(a, b) === 1 && gcd(c, d) === 1 && !(a === b && c === d));
        // BD:DC = p:q, CE:EA = s:t。AP:PD = (p+q)t : ps … メネラウス: AP/PD × DB/BC × CE/EA = 1
        const [x, y] = ratio((p + q) * t, p * s);
        const tri = triBySides(9, 7.5, 7.5);
        const D = lerp(tri.B, tri.C, p / (p + q));
        const E = lerp(tri.C, tri.A, s / (s + t));
        const P = meet(tri.A, D, tri.B, E);
        const area = reduce(y, x + y);
        return {
          q: r`$${TRI}$ の辺 $\mathrm{BC}$ を $${p}:${q}$ に分ける点を $\mathrm D$、辺 $\mathrm{CA}$ を $${s}:${t}$ に分ける点を $\mathrm E$ とし、$\mathrm{AD}$ と $\mathrm{BE}$ の交点を $\mathrm P$ とする。次の値を求めよ。ただし、比は最も簡単な整数の比で答えること。`,
          fig: new Geo({ ...tri, D, E, P }, { maxH: 220 }).poly('ABC').seg('A', 'D').seg('B', 'E').dot('P').name({ A: 0, B: 0, C: 0, D: 's', E: 'ne', P: gapDir(P, [tri.A, tri.B, D, E]) }).len('B', 'D', String(p)).len('D', 'C', String(q)).len('C', 'E', String(s)).len('E', 'A', String(t)).done('三角形と2本の線分'),
          ask: [mk`\mathrm{AP}:\mathrm{PD}=${x}:${y}`, ['\\triangle\\mathrm{PBC}\\text{ は }\\triangle\\mathrm{ABC}\\text{ の }', ...fracAsk(...area), '\\text{ 倍}']],
          sol: [
            r`$\triangle\mathrm{ADC}$ と直線 $\mathrm{BE}$ にメネラウスの定理を使う。$$\dfrac{\mathrm{AP}}{\mathrm{PD}}\times\dfrac{\mathrm{DB}}{\mathrm{BC}}\times\dfrac{\mathrm{CE}}{\mathrm{EA}}=1$$`,
            r`$$\dfrac{\mathrm{AP}}{\mathrm{PD}}\times\dfrac{${p}}{${p + q}}\times\dfrac{${s}}{${t}}=1\ \Rightarrow\ \dfrac{\mathrm{AP}}{\mathrm{PD}}=${fr((p + q) * t, p * s)}$$`,
            r`よって $\mathrm{AP}:\mathrm{PD}=${x}:${y}$`,
            r`$\triangle\mathrm{PBC}$ と $${TRI}$ は底辺 $\mathrm{BC}$ が共通なので、面積の比は $\mathrm{PD}:\mathrm{AD}=${y}:${x + y}$`,
          ],
          v: { type: 1, p, q, s, t, x, y },
        };
      },
    },

    {
      id: 'G04',
      title: '円周角と内接四角形',
      short: '円周角',
      min: 5,
      core: true,
      req: [],
      widget: 'circle',
      key: ['同じ弧に対する**円周角は等しく**、中心角の**半分**', '円に内接する四角形\n向かい合う角の和は **$180^\\circ$**'],
      keyFig: () => [inscribedFig(), cyclicFig()],
      how: [
        r`直径に対する円周角は $90^\circ$。直径を見たら直角三角形をさがす。`,
        r`内接四角形では「外角 ＝ 向かいの内角」も使える。`,
      ],
      miss: r`同じ弦でも、反対側の弧に立つ円周角は等しくない。和が $180^\circ$ になる。`,
      gen(R, lv) {
        if (lv === 1) {
          const kind = R.int(0, 2);
          if (kind === 0) {
            const x = R.int(25, 75);
            const toC = R.bool();
            const pts = { A: polar(1, 270 - x), B: polar(1, 270 + x), P: polar(1, 90 + R.pick([-25, 20, 30])), O: [0, 0] };
            return {
              q: r`図の点 $\mathrm O$ は円の中心である。$\angle\mathrm{${toC ? 'APB' : 'AOB'}}=${deg(toC ? x : 2 * x)}$ のとき、$\angle\mathrm{${toC ? 'AOB' : 'APB'}}$ の大きさを求めよ。`,
              fig: new Geo(pts, { w: 230, maxH: 230 }).circ('O', 1, 'f-sub').seg('P', 'A').seg('P', 'B').seg('O', 'A').seg('O', 'B').dot('O').name({ A: 0, B: 0, P: 'n', O: 'n' }).ang('AOB', toC ? '' : deg(2 * x), { rad: 12 }).ang('APB', toC ? deg(x) : '').done('円周角と中心角'),
              ask: toC ? mk`\angle\mathrm{AOB}=${2 * x}^\circ` : mk`\angle\mathrm{APB}=${x}^\circ`,
              sol: [r`弧 $\mathrm{AB}$ に対する円周角は、中心角の半分。`, toC ? r`$\angle\mathrm{AOB}=2\times${deg(x)}=${deg(2 * x)}$` : r`$\angle\mathrm{APB}=${deg(2 * x)}\div2=${deg(x)}$`],
              v: { type: 0, x, toC },
            };
          }
          if (kind === 1) {
            const x = R.int(20, 70);
            const pts = { A: [-1, 0], B: [1, 0], C: polar(1, 2 * x), O: [0, 0] }; // ∠CAB = x
            return {
              q: r`図で、$\mathrm{AB}$ は円の直径である。$\angle\mathrm{CAB}=${deg(x)}$ のとき、$\angle\mathrm{ABC}$ の大きさを求めよ。`,
              fig: new Geo(pts, { w: 230, maxH: 230 }).circ('O', 1, 'f-sub').poly('ABC').dot('O').name({ A: 'w', B: 'e', C: 0, O: 's' }).ang('CAB', deg(x), { rad: 20 }).done('直径と円周角'),
              ask: mk`\angle\mathrm{ABC}=${90 - x}^\circ`,
              sol: [r`直径に対する円周角なので $\angle\mathrm{ACB}=90^\circ$`, r`$\angle\mathrm{ABC}=180^\circ-90^\circ-${deg(x)}=${deg(90 - x)}$`],
              v: { type: 1, x },
            };
          }
          const [a, b, c, d] = R.until(() => [R.int(50, 130), R.int(50, 130), R.int(50, 130), 0], (t) => ((t[3] = 360 - t[0] - t[1] - t[2]), t[3] >= 50 && t[3] <= 130 && (t[1] + t[2]) % 2 === 0));
          const A = (b + c) / 2; // 弧 BC + 弧 CD の半分
          const at = [160, 160 + a, 160 + a + b, 160 + a + b + c];
          const pts = Object.fromEntries(['A', 'B', 'C', 'D'].map((n, i) => [n, polar(1, at[i])]));
          return {
            q: r`四角形 $\mathrm{ABCD}$ は円に内接し、$\angle\mathrm{BAD}=${deg(A)}$ である。$\angle\mathrm{BCD}$ の大きさを求めよ。`,
            fig: new Geo({ ...pts, O: [0, 0] }, { w: 230, maxH: 230 }).circ('O', 1, 'f-sub').poly('ABCD').name({ A: 0, B: 0, C: 0, D: 0 }).ang('BAD', deg(A)).ang('BCD').done('円に内接する四角形'),
            ask: mk`\angle\mathrm{BCD}=${180 - A}^\circ`,
            sol: [r`円に内接する四角形の向かい合う角の和は $180^\circ$`, r`$\angle\mathrm{BCD}=180^\circ-${deg(A)}=${deg(180 - A)}$`],
            v: { type: 2, A, arcs: [a, b, c, d] },
          };
        }
        const kind = R.int(0, 3);
        if (kind === 0) {
          const x = R.int(20, 65);
          // AB: 直径、C は上、D は下
          const pts = { A: [-1, 0], B: [1, 0], C: polar(1, 2 * x), D: polar(1, R.pick([-70, -90, -55])), O: [0, 0] };
          return {
            q: r`図で、$\mathrm{AB}$ は円の直径である。$\angle\mathrm{CAB}=${deg(x)}$ のとき、$\angle\mathrm{ADC}$ の大きさを求めよ。`,
            fig: new Geo(pts, { w: 240, maxH: 240 }).circ('O', 1, 'f-sub').seg('A', 'B').seg('A', 'C').seg('A', 'D').seg('C', 'D').dot('O').name({ A: 'w', B: 'e', C: 0, D: 0, O: 'ne' }).ang('CAB', deg(x), { rad: 20 }).ang('ADC').done('直径と円周角'),
            ask: mk`\angle\mathrm{ADC}=${90 - x}^\circ`,
            traps: [[[x], r`$\angle\mathrm{CAB}$ は弧 $\mathrm{BC}$ の円周角です。$\angle\mathrm{ADC}$ は弧 $\mathrm{AC}$ の円周角なので等しくありません。`]],
            sol: [r`$\mathrm{BC}$ を結ぶ。直径に対する円周角なので $\angle\mathrm{ACB}=90^\circ$`, r`$\angle\mathrm{ABC}=180^\circ-90^\circ-${deg(x)}=${deg(90 - x)}$`, r`$\angle\mathrm{ADC}$ と $\angle\mathrm{ABC}$ は、同じ弧 $\mathrm{AC}$ の円周角なので等しい。$\angle\mathrm{ADC}=${deg(90 - x)}$`],
            v: { type: 3, x },
          };
        }
        if (kind === 1) {
          const x = R.int(50, 80); // ∠BAD
          const pts = { B: polar(1, 270 - x), D: polar(1, 270 + x), A: polar(1, 90 + R.pick([-20, 25])), C: polar(1, 270 + R.pick([-15, 10, 20])), O: [0, 0] };
          return {
            q: r`点 $\mathrm O$ を中心とする円に四角形 $\mathrm{ABCD}$ が内接し、$\angle\mathrm{BOD}=${deg(2 * x)}$ である。$\angle\mathrm{BAD}$ と $\angle\mathrm{BCD}$ の大きさを求めよ。`,
            fig: new Geo(pts, { w: 240, maxH: 240 }).circ('O', 1, 'f-sub').poly('ABCD').seg('O', 'B').seg('O', 'D').dot('O').name({ A: 0, B: 0, C: 0, D: 0, O: 'n' }).ang('BOD', deg(2 * x), { rad: 12 }).done('中心角と内接四角形'),
            ask: [mk`\angle\mathrm{BAD}=${x}^\circ`, mk`\angle\mathrm{BCD}=${180 - x}^\circ`],
            traps: [[[x, x], r`$\mathrm A$ と $\mathrm C$ は弦 $\mathrm{BD}$ の反対側にあるので、円周角は等しくなりません。`]].filter(() => String(180 - x).length === 2),
            sol: [r`$\angle\mathrm{BAD}$ は中心角 $\angle\mathrm{BOD}$ と同じ弧の円周角なので、半分の $${deg(x)}$`, r`内接四角形の向かい合う角の和は $180^\circ$ なので $\angle\mathrm{BCD}=180^\circ-${deg(x)}=${deg(180 - x)}$`],
            v: { type: 4, x },
          };
        }
        if (kind === 2) {
          const [x, y] = R.until(() => [R.int(22, 60), R.int(22, 60)], ([p, q]) => p !== q && p + q <= 105 && p + q >= 60);
          // 弧 BC = 2x (∠BAC=x), 弧 AD = 2y (∠ABD=y)
          const rest = 360 - 2 * x - 2 * y;
          const ab = rest * R.pick([0.45, 0.55]);
          const at = { A: 200, B: 200 + ab, C: 200 + ab + 2 * x, D: 200 - 2 * y };
          const pts = Object.fromEntries(Object.entries(at).map(([n, d]) => [n, polar(1, d)]));
          const E = meet(pts.A, pts.C, pts.B, pts.D);
          return {
            q: r`円周上に4点 $\mathrm A,\ \mathrm B,\ \mathrm C,\ \mathrm D$ がこの順にあり、$\mathrm{AC}$ と $\mathrm{BD}$ の交点を $\mathrm E$ とする。$\angle\mathrm{BAC}=${deg(x)},\ \angle\mathrm{ABD}=${deg(y)}$ のとき、$\angle\mathrm{BDC}$ と $\angle\mathrm{AED}$ の大きさを求めよ。`,
            fig: new Geo({ ...pts, E, O: [0, 0] }, { w: 240, maxH: 240 }).circ('O', 1, 'f-sub').poly('ABCD').seg('A', 'C').seg('B', 'D').name({ A: 0, B: 0, C: 0, D: 0, E: 'n' }).ang('BAC', deg(x), { rad: 18 }).ang('ABD', deg(y), { rad: 18 }).done('円に内接する四角形と対角線'),
            ask: [mk`\angle\mathrm{BDC}=${x}^\circ`, mk`\angle\mathrm{AED}=${x + y}^\circ`],
            sol: [r`$\angle\mathrm{BDC}$ と $\angle\mathrm{BAC}$ は、同じ弧 $\mathrm{BC}$ の円周角なので等しい。$\angle\mathrm{BDC}=${deg(x)}$`, r`$\angle\mathrm{AED}$ は $\triangle\mathrm{ABE}$ の外角なので $${deg(x)}+${deg(y)}=${deg(x + y)}$`],
            v: { type: 5, x, y },
          };
        }
        const [A, E] = R.until(() => [R.int(50, 80), R.int(22, 45)], ([p, q]) => 180 - p - q >= 62 && 180 - p - q <= 105);
        const D = 180 - A - E;
        // A を原点、AB を x 軸方向。円に内接する四角形 ABCD を、E から見た図でつくる
        const pts = quadWithE(A, D);
        return {
          q: r`四角形 $\mathrm{ABCD}$ は円に内接している。辺 $\mathrm{AB}$ と辺 $\mathrm{DC}$ を延長した直線の交点を $\mathrm E$ とする。$\angle\mathrm A=${deg(A)},\ \angle\mathrm E=${deg(E)}$ のとき、$\angle\mathrm D$ と $\angle\mathrm{CBE}$ の大きさを求めよ。`,
          fig: new Geo(pts, { w: 300, maxH: 240 }).circ('O', dist(pts.O, pts.A), 'f-sub').poly('ABCD').seg('B', 'E').seg('C', 'E').name({ A: 'sw', B: 's', C: 'n', D: 0, E: 'e' }).ang('BAD', deg(A)).ang('AED', deg(E), { rad: 20 }).done('内接四角形と延長線の交点'),
          ask: [mk`\angle\mathrm D=${D}^\circ`, mk`\angle\mathrm{CBE}=${D}^\circ`],
          sol: [r`$\triangle\mathrm{AED}$ の内角の和より $\angle\mathrm D=180^\circ-${deg(A)}-${deg(E)}=${deg(D)}$`, r`内接四角形では、外角は向かいの内角に等しい。$\angle\mathrm{CBE}=\angle\mathrm D=${deg(D)}$`],
          v: { type: 6, A, E, D },
        };
      },
    },

    {
      id: 'G05',
      title: '接線の長さと接弦定理',
      short: '接線',
      min: 5,
      core: true,
      req: ['G04'],
      key: ['円の外の点から引いた\n**2本の接線の長さは等しい**', '**接弦定理**\n接線と弦の間の角は、\n内側の弧に対する**円周角に等しい**'],
      keyFig: () => [twoTangents(60, {}), tangentChord(50, 60, {})],
      how: [
        r`三角形の内接円では、頂点から接点までの長さが2本ずつ等しい。1つを $x$ とおき、ほかを $x$ で表す。`,
        r`接線と接点を通る半径は垂直。中心と結んで直角三角形をつくる。`,
      ],
      miss: r`接弦定理で等しくなるのは、接線と弦の**間にはさまれた弧**の円周角。反対側の角ではない。`,
      gen(R, lv) {
        if (lv === 1) {
          if (R.bool()) {
            const [x, y] = R.until(() => [R.int(35, 80), R.int(35, 80)], ([p, q]) => p !== q && p + q >= 90 && p + q <= 140);
            const z = 180 - x - y;
            return {
              q: r`図で、直線 $\mathrm{AT}$ は点 $\mathrm A$ で円に接している。$\angle\mathrm{BAT}=${deg(x)},\ \angle\mathrm{ABC}=${deg(y)}$ のとき、$\angle\mathrm{ACB}$ と $\angle\mathrm{BAC}$ の大きさを求めよ。`,
              fig: tangentChord(x, z, { x: deg(x), y: deg(y) }, 250),
              ask: mk`\angle\mathrm{ACB}=${x}^\circ,\quad\angle\mathrm{BAC}=${z}^\circ`,
              traps: [[[y, z], r`$\angle\mathrm{BAT}$ の内側の弧は $\mathrm{AB}$ です。その円周角は $\angle\mathrm{ACB}$ です。`]],
              sol: [r`接弦定理より $\angle\mathrm{ACB}=\angle\mathrm{BAT}=${deg(x)}$`, r`$\angle\mathrm{BAC}=180^\circ-${deg(y)}-${deg(x)}=${deg(z)}$`],
              v: { type: 0, x, y, z },
            };
          }
          const [p, q, s] = R.until(() => [R.int(1, 8), R.int(1, 8), R.int(1, 8)], ([a, b, c]) => new Set([a, b, c]).size === 3 && Math.max(a, b, c) <= 3 * Math.min(a, b, c));
          const [c, a, b] = [p + q, q + s, s + p]; // AB, BC, CA
          return {
            q: r`$${TRI}$ の内接円が辺 $\mathrm{AB}$ と接する点を $\mathrm P$ とする。$\mathrm{AB}=${c},\ \mathrm{BC}=${a},\ \mathrm{CA}=${b}$ のとき、線分 $\mathrm{AP}$ の長さを求めよ。`,
            fig: incircle(a, b, c),
            ask: mk`\mathrm{AP}=${p}`,
            traps: q !== p ? [[[q], r`これは $\mathrm{BP}$ の長さです。`]] : [],
            sol: [
              r`$\mathrm{AP}=x$ とおく。$\mathrm A$ から引いた接線の長さは等しいので、$\mathrm{CA}$ 上でも $x$。`,
              r`$\mathrm{BP}=${c}-x$、$\mathrm C$ から接点までは $${b}-x$。これらの和が $\mathrm{BC}$ になる。$$(${c}-x)+(${b}-x)=${a}$$`,
              r`$2x=${b + c - a}$ より $x=${p}$`,
            ],
            solFig: incircle(a, b, c, true),
            v: { type: 1, a, b, c, ans: p },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const t = 2 * R.int(18, 40);
          return {
            q: r`点 $\mathrm P$ から円 $\mathrm O$ に引いた2本の接線の接点を $\mathrm A,\ \mathrm B$ とする。$\angle\mathrm{APB}=${deg(t)}$ のとき、$\angle\mathrm{PAB}$ と $\angle\mathrm{ACB}$ の大きさを求めよ。ただし、点 $\mathrm C$ は図の位置にある。`,
            fig: twoTangents(t, { t: deg(t), C: true }, 280),
            ask: mk`\angle\mathrm{PAB}=${90 - t / 2}^\circ,\quad\angle\mathrm{ACB}=${90 - t / 2}^\circ`,
            sol: [r`接線の長さは等しいので $\mathrm{PA}=\mathrm{PB}$。$\triangle\mathrm{PAB}$ は二等辺三角形で $$\angle\mathrm{PAB}=(180^\circ-${deg(t)})\div2=${deg(90 - t / 2)}$$`, r`接弦定理より $\angle\mathrm{ACB}=\angle\mathrm{PAB}=${deg(90 - t / 2)}$`],
            v: { type: 2, t },
          };
        }
        if (kind === 1) {
          const [a0, b0, h0] = R.pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [6, 8, 10], [9, 12, 15], [7, 24, 25], [20, 21, 29]]);
          const [p, q] = R.bool() ? [a0, b0] : [b0, a0];
          const rr = (p + q - h0) / 2;
          return {
            q: r`$\angle\mathrm C=90^\circ,\ \mathrm{BC}=${p},\ \mathrm{CA}=${q}$ の直角三角形 $\mathrm{ABC}$ がある。内接円の半径 $r$ と、外接円の半径 $R$ を求めよ。`,
            ask: ['r=', { n: rr }, ',\\quad R=', ...fracAsk(h0, 2)],
            sol: [
              r`三平方の定理より $\mathrm{AB}=\sqrt{${p}^2+${q}^2}=${h0}$`,
              r`$\mathrm C$ の角は $90^\circ$ なので、中心と接点と $\mathrm C$ で正方形ができ、$\mathrm C$ から接点までの長さは $r$。$$(${p}-r)+(${q}-r)=${h0}\ \Rightarrow\ r=${rr}$$`,
              r`直角三角形では斜辺が外接円の直径なので $R=${fr(h0, 2)}$`,
            ],
            solFig: rightIncircle(p, q, rr),
            v: { type: 3, p, q, h: h0, r: rr },
          };
        }
        const [ab, bc, cd] = R.until(() => [R.int(4, 12), R.int(4, 12), R.int(4, 12)], ([x, y, z]) => x + z - y >= 3 && x !== z && x + z - y !== y);
        const da = ab + cd - bc;
        return {
          q: r`四角形 $\mathrm{ABCD}$ の4つの辺が、すべて1つの円に接している。$\mathrm{AB}=${ab},\ \mathrm{BC}=${bc},\ \mathrm{CD}=${cd}$ のとき、辺 $\mathrm{DA}$ の長さを求めよ。`,
          fig: tangentialQuad({ ab: String(ab), bc: String(bc), cd: String(cd) }),
          ask: mk`\mathrm{DA}=${da}`,
          sol: [
            r`頂点から接点までの長さは2本ずつ等しい。$\mathrm A,\ \mathrm B,\ \mathrm C,\ \mathrm D$ からの長さを $a,\ b,\ c,\ d$ とおく。`,
            r`$\mathrm{AB}+\mathrm{CD}=(a+b)+(c+d)$、$\mathrm{BC}+\mathrm{DA}=(b+c)+(d+a)$ なので、向かい合う辺の和は等しい。`,
            r`$$${ab}+${cd}=${bc}+\mathrm{DA}\ \Rightarrow\ \mathrm{DA}=${da}$$`,
          ],
          v: { type: 4, ab, bc, cd, da },
        };
      },
    },

    {
      id: 'G06',
      title: '方べきの定理',
      short: '方べき',
      min: 4,
      core: true,
      req: ['G05', 'Q06'],
      key: [r`\mathrm{PA}\cdot\mathrm{PB}=\mathrm{PC}\cdot\mathrm{PD}`, r`\mathrm{PT}^2=\mathrm{PA}\cdot\mathrm{PB}`],
      keyFig: () => [powerIn({}, 150), powerOut({}, 150), powerTan({}, 150)],
      how: [r`**必ず点 $\mathrm P$ から測る**。交点 $\mathrm P$ が円の中でも外でも、同じ式でよい。`, r`半径 $r$ の円の中心から $\mathrm P$ までの距離が $d$ なら、この積は $|d^2-r^2|$ に等しい。`],
      miss: r`円の外のときは $\mathrm{PA}\cdot\mathrm{AB}$ としない。$\mathrm{PB}=\mathrm{PA}+\mathrm{AB}$ を先に出す。`,
      gen(R, lv) {
        if (lv === 1) {
          const kind = R.int(0, 2);
          if (kind === 0) {
            const [a, b, c] = R.until(() => [R.int(2, 9), R.int(2, 12), R.int(2, 12)], ([x, y, z]) => (x * y) % z === 0 && z !== x && z !== y && (x * y) / z <= 18 && (x * y) / z >= 2);
            return {
              q: r`円の2つの弦 $\mathrm{AB},\ \mathrm{CD}$ が点 $\mathrm P$ で交わっている。$\mathrm{PA}=${a},\ \mathrm{PB}=${b},\ \mathrm{PC}=${c}$ のとき、$\mathrm{PD}$ の長さを求めよ。`,
              fig: powerIn({ PA: String(a), PB: String(b), PC: String(c) }),
              ask: mk`\mathrm{PD}=${(a * b) / c}`,
              sol: [r`方べきの定理より $\mathrm{PA}\cdot\mathrm{PB}=\mathrm{PC}\cdot\mathrm{PD}$`, r`$$${a}\times${b}=${c}\times\mathrm{PD}\ \Rightarrow\ \mathrm{PD}=${(a * b) / c}$$`],
              v: { type: 0, a, b, c, d: (a * b) / c },
            };
          }
          if (kind === 1) {
            const [pa, ab, pc] = R.until(() => [R.int(2, 9), R.int(1, 12), R.int(2, 9)], ([x, y, z]) => (x * (x + y)) % z === 0 && (x * (x + y)) / z > z && z !== x && (x * (x + y)) / z <= 24);
            const cd = (pa * (pa + ab)) / pc - pc;
            const bad = (pa * ab) / pc;
            return {
              q: r`円の外の点 $\mathrm P$ を通る2直線が、円とそれぞれ $\mathrm A,\ \mathrm B$ と $\mathrm C,\ \mathrm D$ で交わっている。$\mathrm{PA}=${pa},\ \mathrm{AB}=${ab},\ \mathrm{PC}=${pc}$ のとき、$\mathrm{CD}$ の長さを求めよ。`,
              fig: powerOut({ PA: String(pa), AB: String(ab), PC: String(pc) }),
              ask: mk`\mathrm{CD}=${cd}`,
              traps: [
                [[cd + pc], r`これは $\mathrm{PD}$ の長さです。$\mathrm{PC}$ を引きます。`],
                ...(Number.isInteger(bad) && bad !== cd ? [[[bad], r`$\mathrm{PA}\cdot\mathrm{AB}$ としています。$\mathrm P$ から測って $\mathrm{PA}\cdot\mathrm{PB}$ とします。`]] : []),
              ],
              sol: [r`$\mathrm{PB}=${pa}+${ab}=${pa + ab}$`, r`方べきの定理より $$${pa}\times${pa + ab}=${pc}\times\mathrm{PD}\ \Rightarrow\ \mathrm{PD}=${cd + pc}$$`, r`$\mathrm{CD}=${cd + pc}-${pc}=${cd}$`],
              v: { type: 1, pa, ab, pc, cd },
            };
          }
          const [pa, ab] = R.until(() => [R.int(1, 9), R.int(1, 24)], ([x, y]) => x * (x + y) <= 200 && simplifyRoot(x * (x + y))[1] <= 15);
          const n = pa * (pa + ab);
          return {
            q: r`円の外の点 $\mathrm P$ から円に接線を引き、接点を $\mathrm T$ とする。また、$\mathrm P$ を通る直線が円と2点 $\mathrm A,\ \mathrm B$ で交わり、$\mathrm{PA}=${pa},\ \mathrm{AB}=${ab}$ である。$\mathrm{PT}$ の長さを求めよ。`,
            fig: powerTan({ PA: String(pa), AB: String(ab) }),
            ask: ['\\mathrm{PT}=', ...surdAsk(1, n)],
            sol: [r`$\mathrm{PB}=${pa}+${ab}=${pa + ab}$`, r`方べきの定理より $$\mathrm{PT}^2=\mathrm{PA}\cdot\mathrm{PB}=${pa}\times${pa + ab}=${n}$$`, r`$\mathrm{PT}>0$ なので $\mathrm{PT}=${root(1, n)}$`],
            v: { type: 2, pa, ab, pt: Math.sqrt(n) },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const [x, k, pa] = R.until(() => [R.int(2, 9), R.int(1, 12), R.int(2, 9)], ([p, q, s]) => (p * (p + q)) % s === 0 && (p * (p + q)) / s > s && s !== p && (p * (p + q)) / s <= 30);
          const n = x * (x + k);
          const ab = n / pa - pa;
          return {
            q: r`円の外の点 $\mathrm P$ を通る2直線が、円とそれぞれ $\mathrm A,\ \mathrm B$ と $\mathrm C,\ \mathrm D$ で交わっている。$\mathrm{PA}=${pa},\ \mathrm{AB}=${ab},\ \mathrm{CD}=${k}$ のとき、$\mathrm{PC}$ の長さを求めよ。`,
            fig: powerOut({ PA: String(pa), AB: String(ab), PC: 'x', CD: String(k) }),
            ask: mk`\mathrm{PC}=${x}`,
            sol: [r`$\mathrm{PC}=x$ とおくと $\mathrm{PD}=x+${k}$。方べきの定理より $$x(x+${k})=${pa}\times${pa + ab}$$`, r`整理して $$x^2+${k === 1 ? '' : k}x-${n}=0\ \Rightarrow\ (x-${x})(x+${x + k})=0$$`, r`$x>0$ なので $\mathrm{PC}=${x}$`],
            v: { type: 3, x, k, pa, ab },
          };
        }
        if (kind === 1) {
          const [x, k] = R.until(() => [R.int(1, 9), R.int(1, 24)], ([p, q]) => isSquare(p * (p + q)));
          const t = Math.sqrt(x * (x + k));
          return {
            q: r`円の外の点 $\mathrm P$ から円に接線 $\mathrm{PT}$ を引く。また、$\mathrm P$ を通る直線が円と2点 $\mathrm A,\ \mathrm B$ で交わっている（$\mathrm{PA}<\mathrm{PB}$）。$\mathrm{PT}=${t},\ \mathrm{AB}=${k}$ のとき、$\mathrm{PA}$ の長さを求めよ。`,
            fig: powerTan({ PT: String(t), PA: 'x', AB: String(k) }),
            ask: mk`\mathrm{PA}=${x}`,
            sol: [r`$\mathrm{PA}=x$ とおくと $\mathrm{PB}=x+${k}$。方べきの定理より $$x(x+${k})=${t}^2$$`, r`整理して $$x^2+${k === 1 ? '' : k}x-${t * t}=0\ \Rightarrow\ (x-${x})(x+${x + k})=0$$`, r`$x>0$ なので $\mathrm{PA}=${x}$`],
            v: { type: 4, x, k, t },
          };
        }
        const [rr, d, pa] = R.until(() => [R.int(4, 12), R.int(1, 16), R.int(2, 12)], ([p, q, s]) => {
          const w = abs(p * p - q * q);
          return p !== q && w % s === 0 && w / s <= 20 && w / s !== s && (q < p ? s + w / s <= 2 * p && s >= p - q && s <= p + q : s < w / s && w / s - s <= 2 * p && s >= q - p);
        });
        const inside = d < rr;
        const w = abs(rr * rr - d * d);
        return {
          q: r`半径 $${rr}$ の円 $\mathrm O$ と、$\mathrm{OP}=${d}$ である点 $\mathrm P$ がある。$\mathrm P$ を通る直線が円と2点 $\mathrm A,\ \mathrm B$ で交わり、$\mathrm{PA}=${pa}$ のとき、$\mathrm{PB}$ の長さを求めよ。`,
          ask: mk`\mathrm{PB}=${w / pa}`,
          sol: [
            r`$\mathrm P$ と中心 $\mathrm O$ を通る直線を引き、円との交点を $\mathrm C,\ \mathrm D$ とする。`,
            inside ? r`$\mathrm P$ は円の中にあり、$\mathrm{PC}=${rr}-${d}=${rr - d}$、$\mathrm{PD}=${rr}+${d}=${rr + d}$` : r`$\mathrm P$ は円の外にあり、$\mathrm{PC}=${d}-${rr}=${d - rr}$、$\mathrm{PD}=${d}+${rr}=${rr + d}$`,
            r`方べきの定理より $$${pa}\times\mathrm{PB}=${abs(rr - d)}\times${rr + d}=${w}\ \Rightarrow\ \mathrm{PB}=${w / pa}$$`,
          ],
          solFig: powerCenter(rr, d, pa, w / pa),
          v: { type: 5, rr, d, pa, pb: w / pa },
        };
      },
    },

    {
      id: 'G07',
      title: '2つの円と共通接線',
      short: '2円と接線',
      min: 4,
      core: false,
      req: ['G05'],
      key: ['中心間の距離 $d$ を、半径の**和**・**差**とくらべる', r`\text{交わる}\ \Leftrightarrow\ |r_1-r_2|<d<r_1+r_2`],
      how: [r`$d=r_1+r_2$ なら外接、$d=|r_1-r_2|$ なら内接。`, r`共通接線の長さは、小さい円の中心を通り接線に平行な線を引き、**直角三角形**をつくって三平方の定理で求める。`],
      miss: r`共通**外**接線では半径の**差**、共通**内**接線では半径の**和**が直角三角形の1辺になる。`,
      gen(R, lv) {
        if (lv === 1) {
          const [r1, r2] = R.until(() => [R.int(3, 9), R.int(1, 7)], ([p, q]) => p - q >= 2);
          if (R.next() < 0.35) {
            return {
              q: r`半径 $${r1}$ の円と半径 $${r2}$ の円が、異なる2点で交わるとき、中心間の距離 $d$ の範囲を求めよ。`,
              ask: mk`${r1 - r2}<d<${r1 + r2}`,
              sol: [r`外接するとき $d=${r1}+${r2}=${r1 + r2}$、内接するとき $d=${r1}-${r2}=${r1 - r2}$`, r`2点で交わるのは、その間のとき。$$${r1 - r2}<d<${r1 + r2}$$`],
              v: { type: 0, r1, r2 },
            };
          }
          const names = ['離れている（共通接線は $4$ 本）', '外接する（共通接線は $3$ 本）', '2点で交わる（共通接線は $2$ 本）', '内接する（共通接線は $1$ 本）', '一方が他方の内部にある（共通接線はない）'];
          const k = R.int(0, 4);
          const d = [r1 + r2 + R.int(1, 4), r1 + r2, R.int(r1 - r2 + 1, r1 + r2 - 1), r1 - r2, R.int(1, r1 - r2 - 1)][k];
          return {
            q: r`半径 $${r1}$ の円と半径 $${r2}$ の円があり、中心間の距離は $${d}$ である。2つの円の位置関係として正しいものはどれか。`,
            pick: names,
            fixed: true,
            ans: k,
            sol: [r`半径の和は $${r1 + r2}$、差は $${r1 - r2}$`, [r`$${d}>${r1 + r2}$ で、和より大きいので、離れている。`, r`$d$ が半径の和に等しいので、外接する。`, r`$${r1 - r2}<${d}<${r1 + r2}$ なので、2点で交わる。`, r`$d$ が半径の差に等しいので、内接する。`, r`$${d}<${r1 - r2}$ で、差より小さいので、小さい円は大きい円の内部にある。`][k]],
            solFig: twoCircles(r1, r2, d),
            v: { type: 1, r1, r2, d, k },
          };
        }
        const outer = R.next() < 0.6;
        const [r1, r2, d] = R.until(
          () => [R.int(3, 9), R.int(2, 7), R.int(6, 20)],
          ([p, q, s]) => p > q && s > p + q - (outer ? 1 : 0) && simplifyRoot(s * s - (outer ? p - q : p + q) ** 2)[1] <= 10,
        );
        const e = outer ? r1 - r2 : r1 + r2;
        const n = d * d - e * e;
        return {
          q: r`半径 $${r1}$ の円 $\mathrm O$ と半径 $${r2}$ の円 $\mathrm{O'}$ の中心間の距離は $${d}$ である。図のように、共通${outer ? '外' : '内'}接線と2円の接点を $\mathrm A,\ \mathrm B$ とするとき、線分 $\mathrm{AB}$ の長さを求めよ。`,
          fig: commonTangent(r1, r2, d, outer),
          ask: ['\\mathrm{AB}=', ...surdAsk(1, n)],
          traps: (() => {
            const f = outer ? r1 + r2 : r1 - r2;
            const m = d * d - f * f;
            if (m <= 0) return [];
            const [a, b] = [surdAsk(1, m), surdAsk(1, n)];
            const sh = (x) => x.map((p) => (typeof p === 'object' ? '#' : p)).join('');
            return sh(a) === sh(b) ? [[a.filter((p) => typeof p === 'object').map((p) => p.n), r`共通${outer ? '外' : '内'}接線では、半径の${outer ? '差' : '和'}を使います。`]] : [];
          })(),
          sol: [
            outer
              ? r`$\mathrm{O'}$ から $\mathrm{OA}$ に垂線 $\mathrm{O'H}$ を引くと、$\mathrm{AB}=\mathrm{HO'}$、$\mathrm{OH}=${r1}-${r2}=${e}$`
              : r`$\mathrm{O'}$ から直線 $\mathrm{OA}$ に垂線 $\mathrm{O'H}$ を引くと、$\mathrm{AB}=\mathrm{HO'}$、$\mathrm{OH}=${r1}+${r2}=${e}$`,
            r`直角三角形 $\mathrm{OO'H}$ で三平方の定理。$$\mathrm{AB}=\sqrt{${d}^2-${e}^2}=${isSquare(n) || root(1, n) !== `\\sqrt{${n}}` ? `\\sqrt{${n}}=` : ''}${root(1, n)}$$`,
          ],
          solFig: commonTangent(r1, r2, d, outer, true),
          v: { type: 2, r1, r2, d, outer, ab: Math.sqrt(n) },
        };
      },
    },

    {
      id: 'G08',
      title: '多面体とオイラーの定理',
      short: '多面体',
      min: 4,
      core: false,
      req: [],
      key: ['凸多面体の頂点・辺・面の数 $v,\\ e,\\ f$ について', r`v-e+f=2`],
      how: [
        r`辺の数: 全部の面の辺を数えて $2$ で割る（1本の辺を2つの面が共有）。`,
        r`頂点の数: 全部の面の頂点を数え、1つの頂点に集まる面の数で割る。または $v=e-f+2$ で出す。`,
      ],
      miss: r`正多面体は、正四面体・正六面体（立方体）・正八面体・正十二面体・正二十面体の**5種類だけ**。`,
      gen(R, lv) {
        const SOL = [
          { n: '正四面体', s: 3, m: 3, f: 4 },
          { n: '立方体', s: 4, m: 3, f: 6 },
          { n: '正八面体', s: 3, m: 4, f: 8 },
          { n: '正十二面体', s: 5, m: 3, f: 12 },
          { n: '正二十面体', s: 3, m: 5, f: 20 },
        ].map((o) => ({ ...o, e: (o.s * o.f) / 2, v: (o.s * o.f) / o.m }));
        const poly = { 3: '正三角形', 4: '正方形', 5: '正五角形' };
        if (lv === 1) {
          if (R.bool()) {
            const o = R.pick(SOL.slice(2).concat(SOL[1]));
            return {
              q: r`${o.n}は、$${o.f}$ 個の合同な${poly[o.s]}で囲まれ、1つの頂点に面が $${o.m}$ 個ずつ集まっている。辺の数 $e$ と頂点の数 $v$ を求めよ。`,
              ask: mk`e=${o.e},\quad v=${o.v}`,
              traps: [[[o.s * o.f, o.v], r`1本の辺は2つの面に共有されているので、$2$ で割ります。`]],
              sol: [r`面の辺をすべて数えると $${o.s}\times${o.f}=${o.s * o.f}$。1本の辺を2つの面が共有するので $e=${o.s * o.f}\div2=${o.e}$`, r`オイラーの定理 $v-e+f=2$ より $$v=${o.e}-${o.f}+2=${o.v}$$（$${o.s * o.f}\div${o.m}=${o.v}$ でも求められる）`],
              v: { type: 0, ...o },
            };
          }
          const n = R.int(3, 10);
          const prism = R.bool();
          const [v, e, f] = prism ? [2 * n, 3 * n, n + 2] : [n + 1, 2 * n, n + 1];
          const miss = R.int(0, 2);
          const L = ['v', 'e', 'f'];
          const val = [v, e, f];
          const give = [0, 1, 2].filter((i) => i !== miss);
          const nm = ['頂点', '辺', '面'];
          return {
            q: r`ある凸多面体の${nm[give[0]]}の数は $${val[give[0]]}$、${nm[give[1]]}の数は $${val[give[1]]}$ である。${nm[miss]}の数を求めよ。`,
            ask: mk`${val[miss]}`,
            sol: [r`オイラーの定理 $v-e+f=2$ に代入する。$$${miss === 0 ? 'v' : v}-${miss === 1 ? 'e' : e}+${miss === 2 ? 'f' : f}=2$$`, r`$${L[miss]}=${val[miss]}$`],
            v: { type: 1, v, e, f, miss },
          };
        }
        if (R.bool()) {
          const o = R.pick(SOL);
          const mid = R.bool();
          const [V, E, F] = mid ? [o.e, 2 * o.e, o.f + o.v] : [2 * o.e, 3 * o.e, o.f + o.v];
          return {
            q: r`${o.n}（面 $${o.f}$、辺 $${o.e}$、頂点 $${o.v}$）の各辺の${mid ? '**中点**' : '**3等分点**'}をとり、1つの頂点に集まる辺の、その頂点に近い点を通る平面で、すべてのかどを切り取る。できる立体の面の数 $f$、辺の数 $e$、頂点の数 $v$ を求めよ。`,
            ask: mk`f=${F},\ e=${E},\ v=${V}`,
            sol: [
              r`面: もとの面が $${o.f}$ 個残り、かど（頂点）$${o.v}$ か所に新しい面ができるので $f=${o.f}+${o.v}=${F}$`,
              mid ? r`頂点: もとの辺の中点が、そのまま新しい頂点になるので $v=${V}$` : r`頂点: もとの辺1本につき3等分点が2つずつあるので $v=${o.e}\times2=${V}$`,
              r`オイラーの定理 $v-e+f=2$ より $e=${V}+${F}-2=${E}$`,
            ],
            v: { type: 2, base: o, mid, V, E, F },
          };
        }
        // どれも実際にある立体（角柱・角錐・反柱・半正多面体・ジョンソンの立体）
        const [a, b] = R.pick([[2, 3], [4, 1], [8, 2], [8, 6], [8, 18], [32, 6], [4, 3], [4, 5], [6, 3], [8, 4], [4, 4], [8, 10], [8, 12], [20, 6], [6, 2], [24, 2]]);
        const e = (3 * a + 4 * b) / 2;
        const f = a + b;
        return {
          q: r`$${a}$ 個の正三角形と $${b}$ 個の正方形で囲まれた凸多面体がある。辺の数 $e$ と頂点の数 $v$ を求めよ。`,
          ask: mk`e=${e},\quad v=${e - f + 2}`,
          traps: [[[2 * e, 2 * e - f + 2], r`1本の辺は2つの面に共有されています。面の辺の合計を $2$ で割ります。`]],
          sol: [r`面の辺の合計は $3\times${a}+4\times${b}=${2 * e}$。$2$ で割って $e=${e}$`, r`面の数は $f=${a}+${b}=${f}$。オイラーの定理より $$v=e-f+2=${e}-${f}+2=${e - f + 2}$$`],
          v: { type: 3, a, b, e, vv: e - f + 2 },
        };
      },
    },
  ],
};

// ---- 図 ----------------------------------------------------------------

/** 内角の二等分線 AD */
function bisector(c, b, a, lab) {
  const t = triBySides(a, b, c);
  const D = lerp(t.B, t.C, c / (b + c));
  const g = new Geo({ ...t, D }, { maxH: 200 }).poly('ABC').seg('A', 'D', 'f-main').name({ A: 0, B: 0, C: 0, D: 's' }).ang('BAD', r`\circ`).ang('DAC', r`\circ`);
  if (lab.c) g.len('A', 'B', lab.c);
  if (lab.b) g.len('A', 'C', lab.b);
  return g.done('角の二等分線');
}

/** 外角の二等分線 AE */
function exterior(c, b, a, lab) {
  const t = triBySides(a, b, c);
  const beyondC = c > b;
  const E = beyondC ? lerp(t.B, t.C, c / (c - b)) : lerp(t.C, t.B, b / (b - c));
  const [from, near] = beyondC ? ['B', 'C'] : ['C', 'B'];
  const X = lerp(t[from], t.A, 1 + (0.32 * a) / dist(t[from], t.A));
  const g = new Geo({ ...t, E, X }, { maxH: 200 }).poly('ABC').seg(near, 'E').seg('A', 'E', 'f-main').seg('A', 'X', 'f-dash').name({ A: 'n', B: 's', C: 's', E: 's' }).ang(`${near}AE`, r`\circ`).ang('EAX', r`\circ`);
  if (lab.c) g.len('A', 'B', lab.c, beyondC ? 1 : -1);
  if (lab.b) g.len('A', 'C', lab.b, beyondC ? -1 : 1);
  if (lab.a) g.len('B', 'C', lab.a);
  return g.done('外角の二等分線');
}

/** 点 o から ps へ引いた線のうち、いちばん広いすき間の向き（ラベルを置く場所） */
function gapDir(o, ps) {
  const a = ps.map((p) => Math.atan2(p[1] - o[1], p[0] - o[0])).sort((x, y) => x - y);
  let [wide, dir] = [0, 0];
  a.forEach((t, i) => {
    const next = i + 1 < a.length ? a[i + 1] : a[0] + 2 * Math.PI;
    if (next - t > wide) [wide, dir] = [next - t, (t + next) / 2];
  });
  const k = Math.min(2.2, Math.max(1, (7 / Math.tan(Math.min(wide / 2, 1.5)) + 5) / 11));
  return [k * Math.cos(dir), -k * Math.sin(dir)];
}

function cevaFig([p, q], [s, t], lab, w = 300) {
  const tri = triBySides(9, 7.6, 7.2);
  const R0 = lerp(tri.A, tri.B, p / (p + q));
  const P = lerp(tri.B, tri.C, s / (s + t));
  const O = meet(tri.A, P, tri.C, R0);
  const Q = meet(tri.B, O, tri.C, tri.A);
  const g = new Geo({ ...tri, R: R0, P, O, Q }, { w, maxH: w > 200 ? 220 : 150, pad: w > 200 ? 26 : 18 }).poly('ABC').seg('A', 'P').seg('B', 'Q').seg('C', 'R').dot('O').name({ A: 0, B: 0, C: 0, P: 's', Q: 'ne', R: 'nw' });
  if (lab.AR) g.name({ O: gapDir(O, [tri.A, tri.B, tri.C, P, Q, R0]) }).len('A', 'R', String(lab.AR)).len('R', 'B', String(lab.RB)).len('B', 'P', String(lab.BP)).len('P', 'C', String(lab.PC));
  return g.done('チェバの定理');
}
function menelausFig(w) {
  const t = triBySides(6, 6.4, 6);
  const P = lerp(t.B, t.C, 1.45);
  const R0 = lerp(t.A, t.B, 0.38);
  const Q = meet(P, R0, t.C, t.A);
  return new Geo({ ...t, P, Q, R: R0 }, { w, maxH: 150, pad: 18 }).poly('ABC').seg('C', 'P', 'f-dash').seg('P', 'R', 'f-main').name({ A: 0, B: 's', C: 's', P: 's', Q: 'ne', R: 'nw' }).done('メネラウスの定理');
}

function inscribedFig() {
  const pts = { A: polar(1, 215), B: polar(1, 325), P: polar(1, 105), Q: polar(1, 60), O: [0, 0] };
  return new Geo(pts, { w: 150, maxH: 150, pad: 16 }).circ('O', 1, 'f-sub').seg('P', 'A').seg('P', 'B').seg('Q', 'A', 'f-dash').seg('Q', 'B', 'f-dash').seg('O', 'A').seg('O', 'B').dot('O').ang('APB', '', { rad: 11 }).ang('AQB', '', { rad: 11 }).name({ A: 0, B: 0, O: 's' }).done('円周角と中心角');
}
function cyclicFig() {
  const pts = { A: polar(1, 130), B: polar(1, 215), C: polar(1, 320), D: polar(1, 40), O: [0, 0] };
  return new Geo(pts, { w: 150, maxH: 150, pad: 16 }).circ('O', 1, 'f-sub').poly('ABCD').ang('BAD', '', { rad: 11 }).ang('BCD', '', { rad: 11 }).name({ A: 0, B: 0, C: 0, D: 0 }).done('円に内接する四角形');
}

/** 点 P からの2本の接線。∠APB = t 度 */
function twoTangents(t, lab, w = 150) {
  const d = 1 / Math.sin((t / 2) * RAD);
  const half = 90 - t / 2;
  const pts = { O: [0, 0], P: [-d, 0], A: polar(1, 180 - half), B: polar(1, 180 + half) };
  if (lab.C) pts.C = polar(1, 18);
  const g = new Geo(pts, { w, maxH: w > 200 ? 210 : 150, pad: w > 200 ? 24 : 16 }).circ('O', 1, 'f-sub').ray('P', 'A', 1.12).ray('P', 'B', 1.12).name({ P: 'w', A: 'n', B: 's' });
  if (lab.C) g.seg('A', 'B').seg('A', 'C').seg('B', 'C').name({ C: 'e' });
  else g.tick('P', 'A').tick('P', 'B').seg('O', 'A', 'f-dash').seg('O', 'B', 'f-dash').right('PAO').right('PBO').dot('O');
  if (lab.t) g.ang('APB', lab.t, { rad: 20 });
  return g.done('円の外の点から引いた2本の接線');
}

/** 接弦定理。∠BAT = x、∠BAC = z */
function tangentChord(x, z, lab, w = 150) {
  const pts = { O: [0, 0], A: [0, -1], B: polar(1, 270 + 2 * x), C: polar(1, 270 + 2 * x + 2 * z), T: [1.35, -1], S: [-1.35, -1] };
  const small = w < 200;
  return new Geo(pts, { w, maxH: small ? 150 : 240, pad: small ? 16 : 24 }).circ('O', 1, 'f-sub').poly('ABC').seg('S', 'T').ang('TAB', lab.x || '', { rad: small ? 13 : 18 }).ang('ACB', lab.y ? '' : '', { rad: small ? 13 : 17 }).ang('ABC', lab.y || '', lab.y ? {} : { rad: 0.01 }).name({ A: 's', B: 0, C: 0, T: small ? 'n' : 'n' }).done('接弦定理');
}

function incircle(a, b, c, parts = false) {
  const t = triBySides(a, b, c);
  const I = incenter(t);
  const [P, Q, S] = [foot(I, t.A, t.B), foot(I, t.B, t.C), foot(I, t.C, t.A)];
  const g = new Geo({ ...t, I, P, Q, S }, { maxH: 220 }).poly('ABC').circ('I', I[1], 'f-main').dot('PQS').name({ A: 0, B: 0, C: 0 });
  if (!parts) return g.name({ P: 'nw' }).done('三角形の内接円');
  const [y, z] = [`${c}-x`, `${b}-x`];
  return g.len('A', 'P', 'x').len('A', 'S', 'x').len('P', 'B', y).len('B', 'Q', y).len('Q', 'C', z).len('S', 'C', z).done('接線の長さを x で表した図');
}
function rightIncircle(p, q, rr) {
  const pts = { C: [0, 0], B: [p, 0], A: [0, q], I: [rr, rr], X: [rr, 0], Y: [0, rr] };
  const flip = q > 1.6 * p; // 縦に長いときは横向きにする
  if (flip) Object.keys(pts).forEach((k) => (pts[k] = [pts[k][1], pts[k][0]]));
  return new Geo(pts, { maxH: 210 }).poly('ABC').circ('I', rr, 'f-main').seg('I', 'X', 'f-dash').seg('I', 'Y', 'f-dash').dot('I').right('ACB').len('B', 'C', String(p)).len('C', 'A', String(q)).len('I', 'X', 'r', flip ? [0, -1] : [1, 0]).name({ A: 0, B: 0, C: 0 }).done('直角三角形の内接円');
}
function tangentialQuad(lab) {
  // 単位円に接する四角形
  const ds = [100, 185, 262, 15]; // 接点の角度: AB, …（左上から反時計回り）
  const corner = (u, w) => {
    const m = (u + w) / 2;
    return polar(1 / Math.cos(((w - u) / 2) * RAD), m);
  };
  const pts = { O: [0, 0], A: corner(ds[3], ds[0]), B: corner(ds[0], ds[1]), C: corner(ds[1], ds[2]), D: corner(ds[2], ds[3] + 360) };
  return new Geo(pts, { w: 250, maxH: 230 }).poly('ABCD').circ('O', 1, 'f-main').name({ A: 0, B: 0, C: 0, D: 0 }).len('A', 'B', lab.ab).len('B', 'C', lab.bc).len('C', 'D', lab.cd).done('円に外接する四角形');
}

/** 内接四角形 ABCD と、AB・DC の延長の交点 E */
function quadWithE(A, D) {
  const E = 180 - A - D;
  // △AED: AE を x 軸。AE = 10
  const ad = (10 * Math.sin(E * RAD)) / Math.sin(D * RAD);
  const a = [0, 0];
  const e = [10, 0];
  const d = polar(ad, A);
  const de = dist(d, e);
  // 方べき EB·EA = EC·ED。B を決めて C を出す
  const eb = 10 * Math.max(0.42, Math.min(0.6, 1 - (0.95 * ad) / 10));
  const ec = (eb * 10) / de;
  const b = [10 - eb, 0];
  const c = lerp(e, d, ec / de);
  const O = circumcenter({ A: a, B: b, C: d });
  return { A: a, B: b, C: c, D: d, E: e, O };
}

const small = (w) => ({ w, maxH: w < 200 ? 150 : 220, pad: w < 200 ? 15 : 22 });
function powerIn(lab, w = 240) {
  const pts = { A: polar(1, 155), B: polar(1, -20), C: polar(1, 60), D: polar(1, 235), O: [0, 0] };
  const P = meet(pts.A, pts.B, pts.C, pts.D);
  const g = new Geo({ ...pts, P }, small(w)).circ('O', 1, 'f-sub').seg('A', 'B').seg('C', 'D').dot('P').name({ A: 0, B: 0, C: 0, D: 0, P: 'se' });
  if (lab.PA) g.len('P', 'A', lab.PA, [-0.2, -1]).len('P', 'B', lab.PB, [0.2, -1]).len('P', 'C', lab.PC, [-1, -0.2]);
  return g.done('円の中で交わる2つの弦');
}
/** 円外の点 P からの割線。dir は OP 方向からの振れ角 */
function secant(P, dirDeg) {
  const [dx, dy] = polar(1, dirDeg);
  const bq = P[0] * dx + P[1] * dy;
  const s = Math.sqrt(bq * bq - (P[0] ** 2 + P[1] ** 2 - 1));
  return [-bq - s, -bq + s].map((k) => [P[0] + dx * k, P[1] + dy * k]);
}
function powerOut(lab, w = 280) {
  const P = [-2.5, -0.35];
  const [A, B] = secant(P, 25);
  const [C, D] = secant(P, -7);
  const g = new Geo({ P, A, B, C, D, O: [0, 0] }, small(w)).circ('O', 1, 'f-sub').seg('P', 'B').seg('P', 'D').dot('ABCD').name({ P: 'w', A: 'nw', B: 'ne', C: 'sw', D: 'se' });
  if (lab.PA) g.len('P', 'A', lab.PA, [-0.4, -1]).len('A', 'B', lab.AB, [-0.4, -1]);
  if (lab.PC) g.len('P', 'C', lab.PC, [0, 1]);
  if (lab.CD) g.len('C', 'D', lab.CD, [0, 1]);
  return g.done('円の外の点を通る2直線');
}
function powerTan(lab, w = 280) {
  const P = [-2.3, 0.2];
  const L = Math.hypot(...P);
  const base = Math.atan2(P[1], P[0]) / RAD;
  const T = polar(1, base - Math.acos(1 / L) / RAD);
  const [A, B] = secant(P, -16);
  const g = new Geo({ P, T, A, B, O: [0, 0] }, small(w)).circ('O', 1, 'f-sub').ray('P', 'T', 1.15).seg('P', 'B').dot('TAB').name({ P: 'w', T: 'n', A: 'sw', B: 'se' });
  if (lab.PT) g.len('P', 'T', lab.PT, [-0.4, -1]);
  if (lab.PA) g.len('P', 'A', lab.PA, [0, 1]);
  if (lab.AB) g.len('A', 'B', lab.AB, [0, 1]);
  return g.done('接線と割線');
}
function powerCenter(rr, d, pa, pb) {
  const inside = d < rr;
  const P = [-d, 0];
  // PA=pa となる方向を余弦定理で求める: |P + pa·u| = r（u と PO のなす角 th）
  const cos = (pa * pa + d * d - rr * rr) / (2 * pa * d);
  const th = Math.acos(Math.max(-1, Math.min(1, cos))) / RAD;
  const [A, B] = [polar(pa, th, P), polar(pb, inside ? th + 180 : th, P)];
  const g = new Geo({ O: [0, 0], P, A, B, C: [-rr, 0], D: [rr, 0] }, { w: 280, maxH: 240 }).circ('O', rr, 'f-sub').seg('P', 'D', 'f-dash').seg('P', 'C', 'f-dash').seg('P', 'B').seg('P', 'A').dot('OPABCD');
  return g.name({ O: 's', P: inside ? 's' : 'w', C: inside ? 'w' : 's', D: 'e', A: 0, B: 0 }).done('中心を通る直線と方べき');
}

function twoCircles(r1, r2, d) {
  const g = new Geo({ O: [0, 0], X: [d, 0] }, { w: 260, maxH: 170, pad: 10 }).circ('O', r1, 'f-line').circ('X', r2, 'f-main').seg('O', 'X', 'f-dash').dot('OX');
  return g.len('O', 'X', String(d), [0, 1]).done('2つの円');
}
function commonTangent(r1, r2, d, outer, help = false) {
  // O(半径r1) を左、O'(半径r2) を右に置く
  const e = outer ? r1 - r2 : r1 + r2;
  const th = Math.acos(e / d) / RAD; // OA の向き
  const A = polar(r1, th);
  const B = outer ? polar(r2, th, [d, 0]) : polar(r2, th + 180, [d, 0]);
  const pts = { O: [0, 0], X: [d, 0], A, B };
  const H = polar(e, th);
  if (help) pts.H = H;
  const g = new Geo(pts, { w: 290, maxH: 210, pad: 16 }).circ('O', r1, 'f-sub').circ('X', r2, 'f-sub').seg('O', 'X', 'f-dash').seg('O', 'A').seg('X', 'B').dot('OX');
  const ext = (p, q, k) => lerp(p, q, k);
  g.seg(ext(A, B, -0.12), ext(A, B, 1.12), 'f-main').right('OAB').right('XBA');
  const k = Math.min(258 / (r1 + d + r2), 178 / (2 * r1)); // 図の倍率のめやす
  const small = r2 * k < 27;
  const gap = d - r1 - r2;
  g.text('O', r`\mathrm{O}`, 'sw');
  if (small) g.text([d + r2, 0], r`\mathrm{O'}`, 'e');
  else g.text('X', r`\mathrm{O'}`, 's');
  g.name({ A: help && !outer ? 'w' : 'n', B: outer ? 'n' : 's' });
  g.len('O', 'X', String(d), [0, 1], (gap * k > 24 ? r1 + gap / 2 : r1 * 0.55) / d);
  if (help) {
    g.seg('X', 'H', 'f-dash').right('OHX').name({ H: outer ? 'w' : 'n' });
    if (!outer) g.seg('A', 'H', 'f-dash');
  } else {
    g.len('O', 'A', String(r1), [-1, -0.2]);
    if (!small) g.len('X', 'B', String(r2), [1, 0]);
  }
  return g.done('2つの円の共通接線');
}
