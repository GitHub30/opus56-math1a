// 図形の性質。条件に合う図形を座標でつくり、長さ・角度・比を測って答えとくらべる。
import assert from 'node:assert/strict';
import { verifyUnit, fill, dispatch, onlyOne } from './lib/run.mjs';
import { val, close, holds, range, gcd } from './lib/ev.mjs';

const RAD = Math.PI / 180;
const near = (a, b, msg = '') => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${a} ≠ ${b} ${msg}`);
const sub = (P, Q) => [P[0] - Q[0], P[1] - Q[1]];
const len = (v) => Math.hypot(...v);
const d = (P, Q) => len(sub(P, Q));
const on = (deg, r = 1, O = [0, 0]) => [O[0] + r * Math.cos(deg * RAD), O[1] + r * Math.sin(deg * RAD)];
const ang = (P, V, Q) => {
  const [u, w] = [sub(P, V), sub(Q, V)];
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / len(u) / len(w)))) / RAD;
};
const cross = (u, v) => u[0] * v[1] - u[1] * v[0];
const area = (P, Q, R) => Math.abs(cross(sub(Q, P), sub(R, P))) / 2;
const mix = (P, Q, m, n) => [0, 1].map((i) => (n * P[i] + m * Q[i]) / (m + n)); // P→Q を m:n に内分
function meet(A, B, C, D) {
  const [u, v] = [sub(B, A), sub(D, C)];
  const t = cross(sub(C, A), v) / cross(u, v);
  return [A[0] + t * u[0], A[1] + t * u[1]];
}
/** 3辺から三角形 */
function sss(a, b, c) {
  const x = (a * a + c * c - b * b) / 2 / a; // B=(0,0), C=(a,0)
  assert.ok(c * c - x * x > 1e-9, '三角形にならない');
  return { A: [x, Math.sqrt(c * c - x * x)], B: [0, 0], C: [a, 0] };
}
/** 角から、単位円に内接する三角形 */
const byAngles = (A, B) => ({ B: on(0), C: on(2 * A), A: on(2 * A + 2 * B) });
const incenter = ({ A, B, C }) => {
  const [a, b, c] = [d(B, C), d(C, A), d(A, B)];
  return [0, 1].map((i) => (a * A[i] + b * B[i] + c * C[i]) / (a + b + c));
};
const foot = (P, A, B) => {
  const u = sub(B, A);
  const t = (sub(P, A)[0] * u[0] + sub(P, A)[1] * u[1]) / (u[0] ** 2 + u[1] ** 2);
  return [A[0] + t * u[0], A[1] + t * u[1]];
};
const mid = (P, Q) => mix(P, Q, 1, 1);
const centers = (t) => ({
  I: incenter(t),
  O: [0, 0],
  H: meet(t.A, foot(t.A, t.B, t.C), t.B, foot(t.B, t.C, t.A)),
  G: meet(t.A, mid(t.B, t.C), t.B, mid(t.C, t.A)),
});
const ratioIs = (m, n, x, y) => {
  near(m / n, x / y, '比');
  assert.equal(gcd(m, n), 1, '比が簡単になっていない');
};
const nameOf = { 内心: 'I', 外心: 'O', 垂心: 'H', 重心: 'G' };

/** 図の中の点の位置（文字ラベルにいちばん近い線の端・点） */
function readPoints(fig) {
  const ps = [];
  const lines = fig.svg.replace(/<path class="f-ang"[^>]*>/g, ''); // 角の印は点ではない
  for (const m of lines.matchAll(/(?:M|L)([-\d.]+) ([-\d.]+)/g)) ps.push([+m[1], +m[2]]);
  for (const m of fig.svg.matchAll(/class="f-dot" cx="([-\d.]+)" cy="([-\d.]+)"/g)) ps.push([+m[1], +m[2]]);
  const at = {};
  for (const l of fig.labels) {
    const m = l.t.match(/^\\mathrm\{([A-Z]'?)\}$/);
    if (m) at[m[1]] = ps.map((q) => [d(q, [l.x, l.y]), q]).sort((a, b) => a[0] - b[0])[0][1];
  }
  return at;
}
/** 図で測った角が、答えと同じか（図のかき方のまちがいを見つける） */
function drawnAngle(p, name, deg) {
  const at = readPoints(p.fig);
  const [P, V, Q] = [...name].map((n) => at[n]);
  if (!P || !V || !Q) return;
  assert.ok(Math.abs(ang(P, V, Q) - deg) < 1, `図の ∠${name} が ${ang(P, V, Q).toFixed(1)}° になっている（正しくは ${deg}°）`);
}

const F = { 正四面体: 3, 立方体: 4, 正八面体: 3, 正十二面体: 5, 正二十面体: 3 };
const M = { 正四面体: 3, 立方体: 3, 正八面体: 4, 正十二面体: 3, 正二十面体: 5 };
/** 正多面体を座標でつくり、頂点・辺・面を数える */
function solid(name) {
  const g = (1 + Math.sqrt(5)) / 2;
  const cyc = (v) => [v, [v[1], v[2], v[0]], [v[2], v[0], v[1]]];
  const signs = (v) => [1, -1].flatMap((a) => [1, -1].flatMap((b) => [1, -1].map((c) => [a * v[0], b * v[1], c * v[2]])));
  const uniq = (vs) => [...new Map(vs.map((v) => [v.map((x) => (Math.abs(x) < 1e-9 ? 0 : x).toFixed(5)).join(), v])).values()];
  const V = {
    正四面体: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
    立方体: signs([1, 1, 1]),
    正八面体: uniq(cyc([1, 0, 0]).flatMap(signs)),
    正十二面体: uniq([...signs([1, 1, 1]), ...cyc([0, 1 / g, g]).flatMap(signs)]),
    正二十面体: uniq(cyc([0, 1, g]).flatMap(signs)),
  }[name];
  const D3 = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
  const L = Math.min(...V.slice(1).map((v) => D3(V[0], v)));
  const E = V.flatMap((a, i) => V.slice(i + 1).filter((b) => Math.abs(D3(a, b) - L) < 1e-6).map((b) => [a, b]));
  return { V: V.length, E: E.length, deg: E.filter((e) => e.includes(V[0])).length };
}

const checks = {
  G01(p, lv, vals, text) {
    const [, c, a, b] = text.match(/AB=(\d+), BC=(\d+), CA=(\d+)/).map(Number);
    const t = sss(a, b, c);
    const I = incenter(t);
    const D = meet(t.A, I, t.B, t.C);
    near(ang(t.B, t.A, D), ang(D, t.A, t.C));
    dispatch(text, [
      [/^.*∠A の二等分線と辺 BC の交点を D とするとき、線分 BD/, () => near(vals.length === 2 ? vals[0] / vals[1] : vals[0], d(t.B, D))],
      [/∠A の外角の二等分線と直線 BC の交点を E とするとき、線分 ([BC])E/, (X) => {
        const u = sub(I, t.A);
        const E = meet(t.A, [t.A[0] - u[1], t.A[1] + u[0]], t.B, t.C);
        near(vals[0], d(t[X], E));
      }],
      [/内心を I、直線 AI と辺 BC の交点を D とするとき/, () => {
        near(vals.length === 4 ? vals[0] / vals[1] : vals[0], d(t.B, D));
        ratioIs(vals.at(-2), vals.at(-1), d(t.A, I), d(I, D));
      }],
    ]);
  },
  G02(p, lv, vals, text) {
    dispatch(text, [
      [/^点 I は △ABC の内心で、∠IBC=(\d+)°, ∠(ICB|BAC)=(\d+)° である。∠(BAC|ICB)/, (x, w, y) => {
        const B = 2 * x;
        const A = w === 'BAC' ? +y : 180 - B - 2 * y;
        const t = byAngles(A, B);
        const I = incenter(t);
        near(ang(I, t.B, t.C), +x);
        near(vals[0], w === 'BAC' ? ang(I, t.C, t.B) : ang(t.B, t.A, t.C));
      }],
      [/^点 O は △ABC の外心で、∠OAB=(\d+)°, ∠OBC=(\d+)° である。∠(BOC|OCA)/, (x, y, w) => {
        // OA=OB=OC から、中心角を並べて点を置く
        const [A, B, C] = [on(0), on(180 - 2 * x), on(180 - 2 * x + 180 - 2 * y)];
        const O = [0, 0];
        near(ang(O, A, B), +x);
        near(ang(O, B, C), +y);
        near(vals[0], w === 'BOC' ? ang(B, O, C) : ang(O, C, A));
        assert.ok(180 - 2 * x + 180 - 2 * y > 180, '外心が三角形の外にある');
      }],
      [/^△ABC の重心を G、辺 BC の中点を M とする。(GM|AM)=(\d+)、△ABC の面積が (\d+) のとき/, (w, l, S) => {
        const t = { A: [1, 5], B: [0, 0], C: [4, 0] };
        const G = centers(t).G;
        const Mm = mid(t.B, t.C);
        const k = l / (w === 'GM' ? d(G, Mm) : d(t.A, Mm));
        near(vals[0], k * d(t.A, G));
        near(vals[1], (S * area(G, t.B, t.C)) / area(t.A, t.B, t.C));
      }],
      [/^鋭角三角形 ABC で ∠A=(\d+)° である。△ABC の(内心|外心|垂心)を ([IOH]) とするとき/, (A, w, n) => {
        assert.equal(nameOf[w], n);
        for (const B of [89, 80, 70].filter((x) => 180 - A - x < 90)) {
          const t = byAngles(+A, B);
          near(vals[0], ang(t.B, centers(t)[n], t.C));
        }
      }],
      [/^三角形の「(.*?)」点は、次のうちどれか/, (w) => {
        const t = byAngles(50, 70);
        const rt = byAngles(90, 35); // A が直角
        const ok = (n) => {
          const [X, Y] = [centers(t)[n], centers(rt)[n]];
          const to = ['A', 'B', 'C'].map((v) => d(X, t[v]));
          const side = [['A', 'B'], ['B', 'C'], ['C', 'A']].map(([u, v]) => d(X, foot(X, t[u], t[v])));
          const flat = (a) => Math.max(...a) - Math.min(...a) < 1e-9;
          return dispatch(w, [
            [/^3つの頂点から等しい距離にある$|^外接円の中心である$/, () => flat(to)],
            [/^3辺から等しい距離にある$|^内接円の中心である$/, () => flat(side)],
            [/^3つの頂点から対辺に下ろした垂線が交わる$/, () => ['A', 'B', 'C'].every((v, i) => {
              const [u, s] = [['B', 'C'], ['C', 'A'], ['A', 'B']][i];
              return Math.abs(ang(t[v], X, t[u]) + 0) >= 0 && Math.abs((X[0] - t[v][0]) * (t[s][0] - t[u][0]) + (X[1] - t[v][1]) * (t[s][1] - t[u][1])) < 1e-9;
            })],
            [/^直角三角形では斜辺の中点になる$/, () => d(Y, mid(rt.B, rt.C)) < 1e-9],
            [/^直角三角形では直角の頂点と一致する$/, () => d(Y, rt.A) < 1e-9],
            [/^中線を 2:1 に分ける$/, () => d(X, mix(t.A, mid(t.B, t.C), 2, 1)) < 1e-9],
          ]);
        };
        onlyOne(p, (o) => ok(nameOf[o]));
      }],
    ]);
  },
  G03(p, lv, vals, text) {
    const t = { A: [1.3, 4.1], B: [0, 0], C: [5, 0.4] };
    dispatch(text, [
      [/^△ABC の辺 AB を (\d+):(\d+) に分ける点を R、辺 BC を (\d+):(\d+) に分ける点を P とする。AP と CR の交点を O、直線 BO と辺 CA の交点を Q とするとき、CQ:QA/, (a, b, c, e) => {
        const [R, P] = [mix(t.A, t.B, +a, +b), mix(t.B, t.C, +c, +e)];
        const Q = meet(t.B, meet(t.A, P, t.C, R), t.C, t.A);
        ratioIs(...vals, d(t.C, Q), d(Q, t.A));
      }],
      [/^△ABC の辺 BC を (\d+):(\d+) に分ける点を D、辺 CA を (\d+):(\d+) に分ける点を E とし、AD と BE の交点を P とする/, (a, b, c, e) => {
        const [D, E] = [mix(t.B, t.C, +a, +b), mix(t.C, t.A, +c, +e)];
        const P = meet(t.A, D, t.B, E);
        ratioIs(vals[0], vals[1], d(t.A, P), d(P, D));
        near(vals[2] / vals[3], area(P, t.B, t.C) / area(t.A, t.B, t.C));
      }],
    ]);
  },
  G04(p, lv, vals, text) {
    const O = [0, 0];
    dispatch(text, [
      [/^四角形 ABCD は円に内接し、∠BAD=(\d+)° である。∠BCD/, (x) => {
        const [B, D] = [on(0), on(2 * x)];
        near(ang(B, on(2 * x + 70), D), +x);
        near(vals[0], ang(B, on(x * 0.9), D));
        if (p.fig) (drawnAngle(p, 'BAD', +x), drawnAngle(p, 'BCD', vals[0]));
      }],
      [/^図で、AB は円の直径である。∠CAB=(\d+)° のとき、∠(ABC|ADC)/, (x, w) => {
        const [A, B, C] = [on(180), on(0), on(2 * x)];
        near(ang(C, A, B), +x);
        // D は、弧 AC について B と同じ側にある
        const D = on(-60);
        near(vals[0], w === 'ABC' ? ang(A, B, C) : ang(A, D, C));
        drawnAngle(p, w, vals[0]);
        drawnAngle(p, 'CAB', +x);
        if (w === 'ADC') {
          const at = readPoints(p.fig);
          const side = (P) => Math.sign(cross(sub(at.C, at.A), sub(P, at.A)));
          assert.equal(side(at.B), side(at.D), '図の D の位置');
        }
      }],
      [/^図の点 O は円の中心である。∠(APB|AOB)=(\d+)° のとき、∠(AOB|APB)/, (g, x, w) => {
        const c = g === 'AOB' ? +x : 2 * x;
        const [A, B, P] = [on(0), on(c), on(c + (360 - c) / 2.3)];
        near(ang(g === 'AOB' ? A : A, g === 'AOB' ? O : P, B), +x);
        near(vals[0], w === 'AOB' ? ang(A, O, B) : ang(A, P, B));
        drawnAngle(p, w, vals[0]);
        drawnAngle(p, g, +x);
      }],
      [/^円周上に4点 A, B, C, D がこの順にあり、AC と BD の交点を E とする。∠BAC=(\d+)°, ∠ABD=(\d+)°/, (x, y) => {
        // 弧 BC=2x、弧 AD=2y（DA 側）
        const rest = 360 - 2 * x - 2 * y;
        const [A, B, C] = [on(0), on(rest * 0.45), on(rest * 0.45 + 2 * x)];
        const D = on(-2 * y);
        const E = meet(A, C, B, D);
        near(ang(B, A, C), +x);
        near(ang(A, B, D), +y);
        near(vals[0], ang(B, D, C));
        near(vals[1], ang(A, E, D));
        if (p.fig) (drawnAngle(p, 'BAC', +x), drawnAngle(p, 'ABD', +y), drawnAngle(p, 'BDC', vals[0]));
      }],
      [/^四角形 ABCD は円に内接している。辺 AB と辺 DC を延長した直線の交点を E とする。∠A=(\d+)°, ∠E=(\d+)°/, (x, e) => {
        // A=(0,0), E=(1,0) とし、D から順に決める。4点 A,B,C,D が同じ円周上になるように B, C を取る
        const [A, E] = [[0, 0], [1, 0]];
        const D = meet(A, on(+x), E, [1 - Math.cos(e * RAD), Math.sin(e * RAD)]);
        const B = [0.55, 0];
        // 方べきの定理 EB·EA = EC·ED で C を決める
        const C = mix(E, D, (d(E, B) * d(E, A)) / d(E, D), d(E, D) - (d(E, B) * d(E, A)) / d(E, D));
        near(ang(D, A, B), +x);
        near(ang(B, E, C), +e);
        near(ang(D, A, B) + ang(D, C, B), 180, '円に内接しない');
        near(vals[0], ang(A, D, C));
        near(vals[1], ang(C, B, E));
      }],
      [/^点 O を中心とする円に四角形 ABCD が内接し、∠BOD=(\d+)° である/, (c) => {
        const at = readPoints(p.fig);
        near(Math.round(ang(at.B, at.O, at.D)), +c, '図の ∠BOD');
        // 図で A, C がどちらの弧にあるかを読み、測る
        near(vals[0], Math.round(ang(at.B, at.A, at.D)), '図の ∠BAD');
        near(vals[1], Math.round(ang(at.B, at.C, at.D)), '図の ∠BCD');
        const s = vals[0] < 90 ? [c / 2, 180 - c / 2] : [180 - c / 2, c / 2];
        assert.deepEqual(vals, s);
      }],
    ]);
  },
  G05(p, lv, vals, text) {
    dispatch(text, [
      [/^△ABC の内接円が辺 AB と接する点を P とする。AB=(\d+), BC=(\d+), CA=(\d+)/, (c, a, b) => {
        const t = sss(+a, +b, +c);
        near(vals[0], d(t.A, foot(incenter(t), t.A, t.B)));
      }],
      [/^図で、直線 AT は点 A で円に接している。∠BAT=(\d+)°, ∠ABC=(\d+)°/, (x, y) => {
        // 接線を x 軸の正の向き、A=(0,0) とし、弦 AB・BC を順に引く
        const O = [0, 1];
        const A = [0, 0];
        const B = [2 * Math.sin(x * RAD) * Math.cos(x * RAD), 2 * Math.sin(x * RAD) ** 2];
        near(d(O, B), 1);
        near(ang(B, A, [1, 0]), +x);
        // ∠ABC=y となる円周上の点 C を探す
        const C = range(0, 359.75, 0.25).map((g) => on(g, 1, O)).filter((q) => d(q, A) > 1e-3 && d(q, B) > 1e-3 && Math.abs(ang(A, B, q) - y) < 1e-6 && cross(sub(B, A), sub(q, A)) > 0);
        assert.equal(C.length, 1, 'C が1つに決まらない');
        near(vals[0], ang(A, C[0], B));
        near(vals[1], ang(B, A, C[0]));
        drawnAngle(p, 'ACB', vals[0]);
        drawnAngle(p, 'BAC', vals[1]);
      }],
      [/^四角形 ABCD の4つの辺が、すべて1つの円に接している。AB=(\d+), BC=(\d+), CD=(\d+)/, (a, b, c) => {
        // 接点までの長さを w, x, y, z とすると AB=w+x, BC=x+y, CD=y+z, DA=z+w
        const ws = range(0.25, Math.min(+a, 40) - 0.25, 0.25).map((w) => ({ w, x: a - w, y: b - (a - w), z: c - (b - (a - w)) })).filter((t) => Object.values(t).every((v) => v > 0));
        assert.ok(ws.length, 'この四角形はつくれない');
        ws.forEach((t) => near(t.z + t.w, vals[0]));
      }],
      [/^点 P から円 O に引いた2本の接線の接点を A, B とする。∠APB=(\d+)° のとき/, (x) => {
        const c = 180 - x;
        const [A, B] = [on(-c / 2), on(c / 2)];
        const P = [1 / Math.cos((c / 2) * RAD), 0];
        near(ang(A, P, B), +x);
        near(vals[0], ang(P, A, B));
        const at = readPoints(p.fig);
        near(Math.round(ang(at.A, at.C, at.B)), vals[1], '図の ∠ACB');
        near(vals[1], ang(A, on(180), B));
        near(Math.round(ang(at.A, at.P, at.B)), +x, '図の ∠APB');
      }],
      [/^∠C=90°, BC=(\d+), CA=(\d+) の直角三角形 ABC がある。内接円の半径 r と、外接円の半径 R/, (a, b) => {
        const t = { C: [0, 0], B: [+a, 0], A: [0, +b] };
        near(vals[0], d(incenter(t), foot(incenter(t), t.B, t.C)));
        const O = mid(t.A, t.B);
        near(d(O, t.C), d(O, t.A));
        near(vals.length === 3 ? vals[1] / vals[2] : vals[1], d(O, t.A));
      }],
    ]);
  },
  G06(p, lv, vals, text) {
    /** 点 P と円の交点までの距離の組を、方べきの値 k から実際の円で確かめる */
    const chord = (r, OP, th) => {
      // P=(OP,0)、向き th の直線と円 x²+y²=r² の交点までの距離
      const b = OP * Math.cos(th * RAD);
      const D = b * b - (OP * OP - r * r);
      return D < 0 ? null : [-b - Math.sqrt(D), -b + Math.sqrt(D)];
    };
    /** 弦の両端までの距離が (x, y) になる向きがあるような円をとる */
    const circleFor = (x, y, outside) => {
      const k = x * y;
      const s = outside ? 1 : -1;
      for (let r = 0.5; r < 200; r += 0.5) {
        const OP2 = r * r + s * k;
        if (OP2 <= 0) continue;
        const need = (outside ? x + y : Math.abs(x - y)) / 2; // |b| の値
        if (need <= Math.sqrt(OP2)) return { r, OP: Math.sqrt(OP2) };
      }
      throw new Error('円がとれない');
    };
    const hits = (c, x, y, outside) => {
      const need = (outside ? x + y : Math.abs(x - y)) / 2;
      const th = 180 - Math.acos(Math.min(1, need / c.OP)) / RAD;
      const ts = chord(c.r, c.OP, th);
      assert.ok(ts, '直線が円と交わらない');
      return ts.map(Math.abs).sort((a, b) => a - b);
    };
    const pairOk = (c, x, y, outside) => {
      const h = hits(c, x, y, outside);
      near(h[0], Math.min(x, y));
      near(h[1], Math.max(x, y));
    };
    const big = (list, outside) => {
      // すべての弦が引ける大きさの円
      const [x, y] = list[0];
      const c = circleFor(x, y, outside);
      let r = c.r;
      for (const [u, v] of list) while (circleFor(u, v, outside).r > r) r += 0.5;
      const OP = Math.sqrt(r * r + (outside ? 1 : -1) * x * y);
      return { r, OP };
    };
    dispatch(text, [
      [/^円の2つの弦 AB, CD が点 P で交わっている。PA=(\d+), PB=(\d+), PC=(\d+)/, (a, b, c) => {
        const C = big([[+a, +b], [+c, vals[0]]], false);
        pairOk(C, +a, +b, false);
        pairOk(C, +c, vals[0], false);
      }],
      [/^円の外の点 P を通る2直線が、円とそれぞれ A, B と C, D で交わっている。PA=(\d+), AB=(\d+), PC=(\d+) のとき、CD/, (a, b, c) => {
        const C = big([[+a, +a + +b], [+c, +c + vals[0]]], true);
        pairOk(C, +a, +a + +b, true);
        pairOk(C, +c, +c + vals[0], true);
      }],
      [/^円の外の点 P から円に接線を引き、接点を T とする。.*PA=(\d+), AB=(\d+) である。PT/, (a, b) => {
        const C = big([[+a, +a + +b]], true);
        pairOk(C, +a, +a + +b, true);
        near(val(fill(p, vals)[0].replace(/^\\mathrm\{PT\}=/, '')), Math.sqrt(C.OP ** 2 - C.r ** 2));
      }],
      [/^円の外の点 P を通る2直線が、円とそれぞれ A, B と C, D で交わっている。PA=(\d+), AB=(\d+), CD=(\d+) のとき、PC/, (a, b, c) => {
        const C = big([[+a, +a + +b], [vals[0], vals[0] + +c]], true);
        pairOk(C, +a, +a + +b, true);
        pairOk(C, vals[0], vals[0] + +c, true);
      }],
      [/^円の外の点 P から円に接線 PT を引く。.*PT=(\d+), AB=(\d+) のとき、PA/, (t, k) => {
        const C = big([[vals[0], vals[0] + +k]], true);
        near(Math.sqrt(C.OP ** 2 - C.r ** 2), +t);
        pairOk(C, vals[0], vals[0] + +k, true);
      }],
      [/^半径 (\d+) の円 O と、OP=(\d+) である点 P がある。P を通る直線が円と2点 A, B で交わり、PA=(\d+) のとき、PB/, (r, o, a) => {
        const out = +o > +r;
        const near2 = Math.abs(o - r) - 1e-9 <= +a && +a <= +o + +r + 1e-9;
        assert.ok(near2, 'PA の長さがありえない');
        pairOk({ r: +r, OP: +o }, +a, vals[0], out);
      }],
    ]);
  },
  G07(p, lv, vals, text) {
    dispatch(text, [
      [/^半径 (\d+) の円と半径 (\d+) の円があり、中心間の距離は (\d+) である/, (r, s, l) => {
        const [R, S, L] = [+r, +s, +l];
        // 小さい円の周上の点が、大きい円の内側・外側のどちらにあるかを調べる
        const D = range(0, 360, 0.25).map((g) => len(on(g, S, [L, 0])) - R);
        const [lo, hi] = [Math.min(...D), Math.max(...D)];
        const kind = lo > 1e-9 ? '離れている' : lo > -1e-9 ? '外接する' : hi > 1e-9 ? '2点で交わる' : hi > -1e-9 ? '内接する' : '一方が他方の内部にある';
        const tan = { 離れている: 4, 外接する: 3, '2点で交わる': 2, 内接する: 1, 一方が他方の内部にある: 0 }[kind];
        onlyOne(p, (t) => t.startsWith(kind) && (tan ? t.includes(`$${tan}$ 本`) : t.includes('共通接線はない')));
      }],
      [/^半径 (\d+) の円と半径 (\d+) の円が、異なる2点で交わるとき、中心間の距離 d の範囲/, (r, s) => {
        range(0.125, 60, 0.125).forEach((x) => {
          const D = range(0, 360, 1).map((g) => len(on(g, +s, [x, 0])) - r);
          assert.equal(holds(fill(p, vals)[0], { d: x }), Math.min(...D) < -1e-9 && Math.max(...D) > 1e-9, `d=${x}`);
        });
      }],
      [/^半径 (\d+) の円 O と半径 (\d+) の円 O' の中心間の距離は (\d+) である。図のように、共通(外|内)接線/, (r, s, l, w) => {
        const [R, S, L] = [+r, +s, +l];
        assert.ok(w === '外' ? L > Math.abs(R - S) : L > R + S, 'その接線は引けない');
        // 接点 A=(R cosθ, R sinθ) での接線が、もう1つの円にも接する θ
        const k = (R - (w === '外' ? S : -S)) / L;
        const th = Math.acos(k) / RAD;
        const [A, B] = [on(th, R), on(w === '外' ? th : th + 180, S, [L, 0])];
        near(ang([0, 0], A, B), 90);
        near(ang([L, 0], B, A), 90);
        near(val(fill(p, vals)[0].replace(/^\\mathrm\{AB\}=/, '')), d(A, B));
        // 図の接点も、本当に半径と垂直に交わっているか
        const [a, b] = [...p.fig.svg.matchAll(/class="f-line" d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)"/g)].map((m) => [[+m[1], +m[2]], [+m[3], +m[4]]]);
        assert.ok(Math.abs(ang(a[0], a[1], b[1]) - 90) < 0.5 && Math.abs(ang(b[0], b[1], a[1]) - 90) < 0.5, '図の接線');
        assert.ok(Math.abs(d(a[1], b[1]) / d(a[0], b[0]) - d(A, B) / L) < 0.01, '図の比率');
      }],
    ]);
  },
  G08(p, lv, vals, text) {
    dispatch(text, [
      [/^(正四面体|立方体|正八面体|正十二面体|正二十面体)は、(\d+) 個の合同な(正三角形|正方形|正五角形)で囲まれ、1つの頂点に面が (\d) 個/, (n, f, w, m) => {
        const s = solid(n);
        assert.equal({ 正三角形: 3, 正方形: 4, 正五角形: 5 }[w], F[n]);
        assert.deepEqual([+m, s.deg], [M[n], M[n]]);
        assert.equal((F[n] * f) / 2, s.E);
        assert.deepEqual(vals, [s.E, s.V]);
      }],
      [/^ある凸多面体の(頂点|辺)の数は (\d+)、(辺|面)の数は (\d+) である。(頂点|辺|面)の数/, (a, x, b, y, c) => {
        const t = { [a]: +x, [b]: +y, [c]: vals[0] };
        assert.equal(Object.keys(t).length, 3);
        assert.equal(t.頂点 - t.辺 + t.面, 2);
        // 多面体としてありうる数か
        assert.ok(3 * t.面 <= 2 * t.辺 && 3 * t.頂点 <= 2 * t.辺, 'ありえない多面体');
      }],
      [/^(正四面体|立方体|正八面体|正十二面体|正二十面体)（面 (\d+)、辺 (\d+)、頂点 (\d+)）の各辺の(中点|3等分点)を/, (n, f, e, v, w) => {
        const s = solid(n);
        assert.deepEqual([+e, +v, +v - e + +f], [s.E, s.V, 2]);
        const half = w === '中点';
        // 新しい頂点は辺の上の点。面は、もとの面と切り口
        const V = half ? s.E : 2 * s.E;
        const Fn = +f + s.V;
        const E = half ? F[n] * f : s.E + s.V * M[n];
        assert.equal(V - E + Fn, 2);
        assert.deepEqual(vals, [Fn, E, V]);
      }],
      [/^(\d+) 個の正三角形と (\d+) 個の正方形で囲まれた凸多面体/, (a, b) => {
        const E = (3 * a + 4 * b) / 2;
        assert.deepEqual(vals, [E, E - a - b + 2]);
        // 実際にある立体だけを出す（面がすべて正多角形の凸多面体は分類がすんでいる）
        const known = {
          '2,3': '正三角柱', '4,1': '正四角錐', '8,2': '正四角反柱', '8,6': '立方八面体', '8,18': '斜方立方八面体', '32,6': '変形立方体',
          '4,3': '正三角錐柱', '4,5': '正四角錐柱', '6,3': '双三角錐柱', '8,4': '双四角錐柱', '4,4': '異相双三角柱', '8,10': '双四角台塔',
          '8,12': '双三角台塔柱', '20,6': '双三角台塔反柱', '6,2': '側錐三角柱', '24,2': '変形四角反柱',
        };
        assert.ok(`${a},${b}` in known, `正三角形 ${a} 個と正方形 ${b} 個の立体があるか未確認`);
      }],
    ]);
  },
};

verifyUnit('G', checks);
