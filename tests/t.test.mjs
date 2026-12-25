// 図形と計量。三角形や四角形を座標でつくり、長さ・角・面積を測って答えとくらべる。
import assert from 'node:assert/strict';
import { verifyUnit, fill, dispatch, onlyOne } from './lib/run.mjs';
import { val, close, holds, holdsAll, range } from './lib/ev.mjs';

const RAD = Math.PI / 180;
const [sin, cos] = [(d) => Math.sin(d * RAD), (d) => Math.cos(d * RAD)];
const near = (a, b, msg = '') => assert.ok(close(a, b), `${a} ≠ ${b} ${msg}`);
const bare = (t) => t.replace(/\$/g, '');
const display = (q) => q.match(/\$\$([\s\S]*?)\$\$/)[1];
const d2 = (P, Q) => Math.hypot(...P.map((v, i) => v - Q[i]));
const cross = (P, Q, R) => Math.abs((Q[0] - P[0]) * (R[1] - P[1]) - (Q[1] - P[1]) * (R[0] - P[0])) / 2;
const angle = (P, V, Q) => {
  const [u, w] = [P.map((v, i) => v - V[i]), Q.map((v, i) => v - V[i])];
  return Math.acos(u.reduce((s, x, i) => s + x * w[i], 0) / Math.hypot(...u) / Math.hypot(...w)) / RAD;
};
/** 2辺とその間の角 → 頂点 */
const sas = (b, c, A) => ({ A: [0, 0], B: [c, 0], C: [b * cos(A), b * sin(A)] });
/** 3辺 → 頂点 */
function sss(a, b, c) {
  const x = (b * b + c * c - a * a) / 2 / c;
  assert.ok(b * b - x * x > 1e-9, '三角形にならない');
  return { A: [0, 0], B: [c, 0], C: [x, Math.sqrt(b * b - x * x)] };
}
/** 内心までの距離 */
function inradius({ A, B, C }) {
  const [a, b, c] = [d2(B, C), d2(C, A), d2(A, B)];
  const I = [0, 1].map((i) => (a * A[i] + b * B[i] + c * C[i]) / (a + b + c));
  const h = (P, Q) => (2 * cross(P, Q, I)) / d2(P, Q);
  near(h(A, B), h(B, C));
  near(h(A, B), h(C, A));
  return h(A, B);
}
/** 「a=2\sqrt{3},\ A=30^\circ」のような条件を読む */
const given = (q) => {
  const out = {};
  for (const m of q.matchAll(/(\\mathrm\{?[A-Z]{1,2}\}?|\\angle\\mathrm ?\{?[A-Z]\}?|[a-cA-CR])=([^,=$]+?)(?=,|\$)/g))
    out[m[1].replace(/\\mathrm|[{} ]/g, '').replace('\\angle', '∠')] = val(m[2]);
  return out;
};
const allHold = (p, vals, env) => fill(p, vals).forEach((l) => assert.ok(holdsAll(l, env), `成り立たない: ${l} ${JSON.stringify(env)}`));

/** 図の三角形について、頂点名と辺の長さの文字の対応を読む */
function readTriangle(fig) {
  const pts = [...fig.svg.match(/class="f-line" d="([^"]*)Z"/)[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((m) => [+m[1], +m[2]]);
  const names = {};
  const lens = {};
  const mid = (P, Q) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
  const nearest = (l, xs) => xs.map((x, i) => [d2([l.x, l.y], x), i]).sort((a, b) => a[0] - b[0])[0][1];
  for (const l of fig.labels) {
    const m = l.t.match(/^\\mathrm\{([A-Z])\}$/);
    if (m) names[m[1]] = nearest(l, pts);
    else lens[nearest(l, [mid(pts[1], pts[2]), mid(pts[2], pts[0]), mid(pts[0], pts[1])])] = val(l.t);
  }
  assert.equal(new Set(Object.values(names)).size, 3, '頂点の名前');
  const len = (P, Q) => lens[3 - names[P] - names[Q]];
  // 図の形（直角の位置と、長さの比）も数値と合っているか
  const at = (n) => pts[names[n]];
  near(Math.round(angle(at('A'), at('C'), at('B'))), 90);
  return { len, drawn: (P, Q) => d2(at(P), at(Q)) };
}

const checks = {
  T01(p, lv, vals, text) {
    dispatch(text, [
      [
        /^図の直角三角形で、角 ([AB]) の三角比/,
        (X) => {
          const { len, drawn } = readTriangle(p.fig);
          const s = { AB: len('A', 'B'), BC: len('B', 'C'), CA: len('C', 'A') };
          assert.ok(Object.values(s).filter((v) => v !== undefined).length >= 2, '長さが足りない');
          s.AB ??= Math.sqrt(s.BC ** 2 + s.CA ** 2);
          s.BC ??= Math.sqrt(s.AB ** 2 - s.CA ** 2);
          s.CA ??= Math.sqrt(s.AB ** 2 - s.BC ** 2);
          near(s.AB ** 2, s.BC ** 2 + s.CA ** 2, '三平方');
          assert.ok(Math.abs(drawn('B', 'C') / drawn('C', 'A') / (s.BC / s.CA) - 1) < 0.25, '図の形が数値と大きくちがう');
          const t = X === 'A' ? Math.atan2(s.BC, s.CA) : Math.atan2(s.CA, s.BC);
          allHold(p, vals, { [X]: t / RAD });
        },
      ],
      [
        /^∠C=90° の直角三角形 ABC で/,
        () => {
          const [, fn, v] = p.q.match(/\\(sin|cos) ?A=(\\dfrac\{\d+\}\{\d+\})/);
          const A = (fn === 'sin' ? Math.asin(val(v)) : Math.acos(val(v))) / RAD;
          const { AB } = given(p.q);
          allHold(p, vals, { BC: AB * sin(A), AC: AB * cos(A) });
        },
      ],
    ]);
  },
  T02(p, lv, vals) {
    if (lv === 2) return near(val(display(p.q)), val(fill(p, vals)[0].replace(/^\\text\{値は \}/, '')));
    const x = val(p.q.match(/^\$(.*?)\$/)[1]);
    return onlyOne(p, (t) => (t === 'なし' ? false : close(val(bare(t)), x)));
  },
  T03(p, lv, vals, text) {
    dispatch(p.q, [
      [
        /^\$(\d+)\^\\circ<\\theta<(\d+)\^\\circ\$ で \$\\(sin|cos|tan)\\theta=(.*?)\$ のとき/,
        (lo, hi, fn, v) => {
          const x = val(v);
          const c = { sin: [Math.asin(x) / RAD, 180 - Math.asin(x) / RAD], cos: [Math.acos(x) / RAD], tan: [Math.atan(x) / RAD, 180 + Math.atan(x) / RAD] }[fn];
          const th = c.filter((t) => t > +lo && t < +hi);
          assert.equal(th.length, 1, 'θ が1つに決まらない');
          allHold(p, vals, { theta: th[0] });
        },
      ],
      [
        /^\$\\sin\\theta([+-])\\cos\\theta=(.*?)\$ のとき/,
        (s, v) => {
          const k = val(v);
          assert.ok(Math.abs(k) <= Math.SQRT2, 'θ が存在しない');
          const th = Math.asin(k / Math.SQRT2) / RAD + (s === '+' ? -45 : 45);
          near(sin(th) + (s === '+' ? 1 : -1) * cos(th), k);
          allHold(p, vals, { theta: th });
        },
      ],
    ]);
  },
  T04(p, lv, vals) {
    const x = val(lv === 1 ? p.q.match(/^\$(.*?)\$/)[1] : display(p.q));
    onlyOne(p, (t) => close(val(bare(t)), x));
  },
  T05(p, lv, vals, text) {
    const q = display(p.q);
    const D = range(0, 180, 0.5).filter((t) => !(q.includes('tan') && t === 90));
    if (/不等式/.test(text)) {
      const line = fill(p, vals)[0];
      return D.forEach((theta) => assert.equal(holds(line, { theta }), holds(q, { theta }), `θ=${theta}`));
    }
    assert.deepEqual(D.filter((theta) => holds(q, { theta })), vals);
    // 0.5° きざみの間に、見落とした解がないか
    const [l, r] = q.split('=');
    const g = (theta) => val(l, { theta }) - val(r, { theta });
    return D.forEach((t, i) => {
      if (!i || t - D[i - 1] > 0.6) return;
      const [a, b] = [g(D[i - 1]), g(t)];
      if (Math.abs(a) > 1e-9 && Math.abs(b) > 1e-9) assert.ok(a * b > 0, `${D[i - 1]}° と ${t}° の間にも解がある`);
    });
  },
  T06(p, lv, vals, text) {
    /** 半径 R の円に内接し、角が A, B, C の三角形 */
    const inscribed = (R, A, B) => {
      const at = (d) => [R * cos(d), R * sin(d)];
      return { B: at(0), C: at(2 * A), A: at(2 * A + 2 * B) };
    };
    dispatch(text, [
      [
        /^半径 (\d+) の円に内接する △ABC で、A=(\d+)°/,
        (R, A) => {
          const t = inscribed(+R, +A, (180 - A) / 2);
          near(angle(t.B, t.A, t.C), +A);
          allHold(p, vals, { a: d2(t.B, t.C) });
        },
      ],
      [
        /外接円の半径 R を求めよ/,
        () => {
          const g = given(p.q);
          const t = inscribed(1, g.A, (180 - g.A) / 2);
          allHold(p, vals, { R: g.a / d2(t.B, t.C) });
        },
      ],
      [
        /辺 CA の長さ b を求めよ/,
        () => {
          const g = given(p.q);
          const A = g.A ?? 180 - g.B - g.C;
          assert.ok(A > 0 && A + g.B < 180);
          const t = inscribed(1, A, g.B);
          near(angle(t.C, t.B, t.A), g.B);
          allHold(p, vals, { b: (d2(t.C, t.A) * g.a) / d2(t.B, t.C) });
        },
      ],
    ]);
  },
  T07(p, lv, vals, text) {
    const g = given(p.q);
    dispatch(text, [
      [/で b=.* のとき、a を求めよ/, () => {
        const t = sas(g.b, g.c, g.A);
        allHold(p, vals, { a: d2(t.B, t.C) });
      }],
      [/のとき、c を求めよ/, () => {
        // c>0 で条件に合うものが1つだけか、細かく動かして調べる
        const f = (c) => d2([c, 0], [g.b * cos(g.A), g.b * sin(g.A)]) - g.a;
        const xs = range(0.0005, 60, 0.01);
        const n = xs.filter((c, i) => i && f(c) * f(xs[i - 1]) < 0).length;
        assert.equal(n, 1, 'c が1つに決まらない');
        near(f(vals[0]) + 1, 1);
      }],
      [/角 A の大きさ/, () => {
        const t = sss(g.a, g.b, g.c);
        near(angle(t.B, t.A, t.C), vals[0]);
      }],
      [/\\cos A の値/, () => {
        const t = sss(g.a, g.b, g.c);
        allHold(p, vals, { A: angle(t.B, t.A, t.C) });
      }],
    ]);
  },
  T08(p, lv, vals) {
    const g = given(p.q);
    const t = lv === 1 ? sas(g.b, g.c, g.A) : sss(g.a, g.b, g.c);
    allHold(p, vals, { A: angle(t.B, t.A, t.C), S: cross(t.A, t.B, t.C) });
  },
  T09(p, lv, vals) {
    if (lv === 1) {
      const [, a, b, c, S] = p.q.match(/3辺の長さが \$(\d+),\\ (\d+),\\ (\d+)\$ で面積が \$(.*?)\$/);
      const t = sss(+a, +b, +c);
      near(cross(t.A, t.B, t.C), val(S), '面積が3辺と合わない');
      return allHold(p, vals, { r: inradius(t) });
    }
    const g = given(p.q);
    const t = sas(g.b, g.c, g.A);
    return allHold(p, vals, { a: d2(t.B, t.C), S: cross(t.A, t.B, t.C), r: inradius(t) });
  },
  T10(p, lv, vals, text) {
    const g = given(p.q);
    if (lv === 1) {
      const B = g['∠B'];
      const t = sas(g.AB, g.BC, B); // 頂点 A を B とみなす
      const AC = d2(t.B, t.C);
      const m = text.match(/ただし、DA([<>])(AB|BC) とする/);
      const f = (x) => {
        const u = sas(x, g.CD, 180 - B);
        return d2(u.B, u.C) - AC;
      };
      const xs = range(0.0005, 60, 0.01);
      const sols = xs.filter((x, i) => i && f(x) * f(xs[i - 1]) < 0).filter((x) => !m || (m[1] === '<' ? x < g[m[2]] - 0.02 : x > g[m[2]] + 0.02));
      assert.equal(sols.length, 1, 'DA が1つに決まらない');
      assert.ok(Math.abs(sols[0] - vals[1]) < 0.02, `DA=${sols[0]}`);
      near(f(vals[1]) + 1, 1);
      return allHold(p, vals, { AC, DA: vals[1] });
    }
    // 向かい合う角の和が 180° になるように ∠A を動かして決める
    const bd = (A) => d2(...Object.values(sas(g.DA, g.AB, A)).slice(1));
    const h = (A) => bd(A) - d2(...Object.values(sas(g.BC, g.CD, 180 - A)).slice(1));
    let [lo, hi] = [1e-6, 180 - 1e-6];
    assert.ok(h(lo) * h(hi) < 0);
    for (let i = 0; i < 80; i++) {
      const m = (lo + hi) / 2;
      if (h(lo) * h(m) <= 0) hi = m;
      else lo = m;
    }
    const s = (g.AB + g.BC + g.CD + g.DA) / 2;
    const S = Math.sqrt((s - g.AB) * (s - g.BC) * (s - g.CD) * (s - g.DA)); // ブラーマグプタの公式
    return allHold(p, vals, { A: lo, BD: bd(lo), S });
  },
  T11(p, lv, vals, text) {
    dispatch(text, [
      [
        /地点 A では (\d+)°、塔に向かって水平に (\d+) m 進んだ地点 B では (\d+)°/,
        (al, d, be) => {
          const PH = val(fill(p, vals)[0].replace(/^\\mathrm\{PH\}=/, '').replace(/\\ \\text\{m\}/, ''));
          const top = [0, PH];
          const B = [PH / Math.tan(be * RAD), 0];
          near(angle(top, [B[0] + +d, 0], [0, 0]), +al);
        },
      ],
      [
        /^1辺の長さが (\d+) の正四面体/,
        (a) => {
          const k = a / Math.sqrt(8);
          const [P, Q, R, T] = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => v.map((x) => x * k));
          near(d2(P, Q), +a);
          const G = [0, 1, 2].map((i) => (Q[i] + R[i] + T[i]) / 3);
          allHold(p, vals, { h: d2(P, G), V: solid(P, Q, R, T) });
        },
      ],
      [
        /^AB=(\d+), AD=(\d+), AE=(\d+) の直方体/,
        (a, b, c) => {
          const [A, B, D, E] = [[0, 0, 0], [+a, 0, 0], [0, +b, 0], [0, 0, +c]];
          const s = (d2(B, D) + d2(D, E) + d2(E, B)) / 2;
          const S = Math.sqrt(s * (s - d2(B, D)) * (s - d2(D, E)) * (s - d2(E, B)));
          allHold(p, vals, { S, h: (3 * solid(A, B, D, E)) / S });
        },
      ],
    ]);
  },
};
/** 四面体の体積 */
function solid(P, Q, R, T) {
  const [u, v, w] = [Q, R, T].map((X) => X.map((x, i) => x - P[i]));
  return Math.abs(u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0])) / 6;
}

verifyUnit('T', checks);
