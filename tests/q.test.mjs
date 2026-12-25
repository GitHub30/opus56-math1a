// 2次関数。問題文の式をそのまま計算し、最大・最小や解の個数は数を動かして確かめる。
import assert from 'node:assert/strict';
import { verifyUnit, fill, dispatch, onlyOne } from './lib/run.mjs';
import { cval, val, close, holds, holdsAny, range } from './lib/ev.mjs';

const near = (a, b, msg = '') => assert.ok(close(a, b), `${a} ≠ ${b} ${msg}`);
const bare = (t) => t.replace(/\$/g, '');
const eqOf = (q, n = 0) => [...q.matchAll(/\$y=([^$]*?)(?:\\ \(.*?\))?\$/g)][n][1];
const points = (q) => [...q.matchAll(/\((-?\d+),\\ (-?\d+)\)/g)].map((m) => [+m[1], +m[2]]);
const XS = [-3.7, -1.2, 0, 0.45, 1.9, 4.3];

/** f(x) が2次式のとき、係数を値から求める */
function coef(f) {
  const [m, z, q] = [f(-1), f(0), f(1)];
  return [(m + q) / 2 - z, (q - m) / 2, z];
}
/** 実数解（小さい順） */
function roots(f) {
  const [a, b, c] = coef(f);
  if (Math.abs(a) < 1e-9) throw new Error('2次式ではない');
  const D = b * b - 4 * a * c;
  if (D < -1e-9) return [];
  if (D < 1e-9) return [-b / 2 / a];
  return [(-b - Math.sqrt(D)) / 2 / a, (-b + Math.sqrt(D)) / 2 / a].sort((x, y) => x - y);
}
/** 区間での最大・最小と、それをとる x */
function extremes(f, s, t) {
  const [a, b] = coef(f);
  const xs = [s, t, ...(-b / 2 / a > s && -b / 2 / a < t ? [-b / 2 / a] : [])];
  const at = (w) => [...new Set(xs.filter((x) => close(f(x), w)).map((x) => +x.toFixed(9)))];
  const [max, min] = [Math.max(...xs.map(f)), Math.min(...xs.map(f))];
  return { max, min, maxAt: at(max), minAt: at(min) };
}
const same = (f, g, xs) => xs.forEach((x) => assert.equal(f(x), g(x), `${x} で食いちがう`));
const GRID = range(-60, 60, 0.125);
const KS = range(-90, 90, 0.25);

/** 選択肢の範囲の文 → 真偽 */
function rangeOf(t, v) {
  if (t === 'すべての実数') return () => true;
  if (t === '解はない') return () => false;
  let m = t.match(/^\$(.*)\$ のみ$/);
  if (m) return (x) => holds(m[1], { [v]: x });
  m = t.match(/^\$(.*)\$ 以外のすべての実数$/);
  if (m) return (x) => !holds(m[1], { [v]: x });
  return (x) => holdsAny(bare(t), { [v]: x });
}

const checks = {
  Q01(p, lv, vals) {
    const f = (x) => val(eqOf(p.q), { x });
    const [px, q] = lv === 1 ? vals : [vals[0] / vals[1], vals[2] / vals[3]];
    near(f(px), q);
    XS.forEach((h) => near(f(px + h), f(px - h), '軸がちがう'));
  },
  Q02(p, lv, vals, text) {
    const f = (x) => val(eqOf(p.q), { x });
    dispatch(p.q, [
      [
        /を、\$x\$ 軸方向に \$(-?\d+)\$、\$y\$ 軸方向に \$(-?\d+)\$ だけ平行移動/,
        (dx, dy) => XS.forEach((x) => near(val(fill(p, vals)[0].replace(/^y=/, ''), { x }), f(x - dx) + +dy)),
      ],
      [/重ねたい/, () => XS.forEach((x) => near(f(x - vals[0]) + vals[1], val(eqOf(p.q, 1), { x })))],
      [
        /を、(\$x\$ 軸|\$y\$ 軸|原点)に関して対称移動/,
        (k) => {
          const g = { '$x$ 軸': (x) => -f(x), '$y$ 軸': (x) => f(-x), 原点: (x) => -f(-x) }[k];
          onlyOne(p, (t) => XS.every((x) => close(val(bare(t).replace(/^y=/, ''), { x }), g(x))));
        },
      ],
    ]);
  },
  Q03(p, lv, vals, text) {
    const expr = eqOf(p.q);
    const [, s, t] = p.q.match(/\((-?\d+)\\leqq x\\leqq ?(-?\d+)\)/).map(Number);
    dispatch(text, [
      [
        /の(最大値|最小値)が (-?\d+) であるとき/,
        (k, v) => {
          const e = extremes((x) => val(expr, { x, c: vals[0] }), s, t);
          near(k === '最大値' ? e.max : e.min, +v);
          near(k === '最大値' ? e.min : e.max, vals[1]);
        },
      ],
      [
        /の最大値と最小値を求めよ/,
        () => {
          const e = extremes((x) => val(expr, { x }), s, t);
          assert.deepEqual([e.maxAt.length, e.minAt.length], [1, 1], '最大・最小をとる x が1つに決まらない');
          near(e.maxAt[0], vals[0]);
          near(e.max, vals[1]);
          near(e.minAt[0], vals[2]);
          near(e.min, vals[3]);
        },
      ],
    ]);
  },
  Q04(p, lv, vals, text) {
    const [, expr, lo, hi] = p.q.match(/f\(x\)=(.*?)\\ \((.*?)\\leqq x\\leqq ?(.*?)\)\$/);
    const [, kind, v] = p.q.match(/の(最大値|最小値)を、\$([at])\$ の値で場合分け/);
    const cases = fill(p, vals).map((l) => l.split(/\\text\{ のとき \}\\ /));
    range(-30, 30, 0.25).forEach((k) => {
      const env = { [v]: k };
      const e = extremes((x) => val(expr, { ...env, x }), val(lo, env), val(hi, env));
      const hit = cases.filter(([c]) => holds(c, env));
      assert.equal(hit.length, 1, `${v}=${k} の場合分けが1つに決まらない`);
      near(val(hit[0][1], env), kind === '最大値' ? e.max : e.min, `${v}=${k}`);
    });
  },
  Q05(p, lv, vals, text) {
    const f = (x) => val(fill(p, vals)[0].replace(/^y=/, ''), { x });
    const [a, b] = coef(f);
    assert.ok(Math.abs(a) > 1e-9, '2次関数ではない');
    points(p.q).forEach(([x, y]) => near(f(x), y, `点 (${x}, ${y}) を通らない`));
    dispatch(text, [
      [/^頂点が点/, () => near(-b / 2 / a, points(p.q)[0][0], '頂点がちがう')],
      [/^軸が直線 x=(-?\d+) /, (m) => near(-b / 2 / a, +m, '軸がちがう')],
      [/^(3点|x 軸と2点)/, () => assert.equal(new Set(points(p.q).map((q) => q[0])).size, 3)],
    ]);
  },
  Q06(p, lv, vals) {
    const eq = p.q.match(/\$\$(.*?)=0\$\$/)[1];
    const rs = roots((x) => val(eq, { x }));
    const line = fill(p, vals)[0].replace(/^x=/, '');
    const got = line.includes('\\pm') ? [line.replace('\\pm', '-'), line.replace('\\pm', '+')] : line.split(',\\ ');
    assert.equal(got.length, rs.length);
    got.map((t) => val(t)).sort((x, y) => x - y).forEach((x, i) => near(x, rs[i]));
  },
  Q07(p, lv, vals, text) {
    const n = (expr, k) => roots((x) => val(expr, { x, k })).length;
    dispatch(p.q, [
      [
        /^2次方程式 \$(.*?)=0\$ が重解をもつとき、/,
        (e) => {
          const r = roots((x) => val(e, { x, k: vals[0] }));
          assert.equal(r.length, 1, '重解にならない');
          near(r[0], vals[1]);
        },
      ],
      [/^放物線 \$y=(.*?)\$ と \$x\$ 軸の共有点の個数/, (e) => onlyOne(p, (t) => bare(t) === `${n(e, 0)} 個`)],
      [
        /^2次方程式 \$(.*?)=0\$ が重解をもつような/,
        (e) => {
          const ks = range(-200, 200, 0.5).filter((k) => n(e, k) === 1);
          assert.deepEqual(vals, ks);
        },
      ],
      [
        /^2次方程式 \$(.*?)=0\$ が(異なる2つの実数解をもつ|実数解をもたない|実数解をもつ)ような/,
        (e, w) => {
          const want = { 異なる2つの実数解をもつ: (c) => c === 2, 実数解をもたない: (c) => c === 0, 実数解をもつ: (c) => c >= 1 }[w];
          onlyOne(p, (t) => KS.every((k) => rangeOf(t, 'k')(k) === want(n(e, k))));
        },
      ],
    ]);
  },
  Q08(p, lv, vals, text) {
    const q = (p.q.match(/\$\$([\s\S]*?)\$\$/) || p.q.match(/^2次不等式 \$(.*?)\$ を解け/))[1];
    const m = q.match(/\\begin\{cases\}([\s\S]*)\\end\{cases\}/);
    const parts = m ? m[1].split('\\\\') : [q];
    const ok = (x) => parts.every((t) => holds(t, { x }));
    if (p.kind === 'pick') return onlyOne(p, (t) => GRID.every((x) => rangeOf(t, 'x')(x) === ok(x)));
    const lines = fill(p, vals);
    same(ok, (x) => holds(lines[0], { x }), GRID);
    if (lines[1]) assert.equal(range(-60, 60).filter(ok).length, vals.at(-1));
    // 端の値で等号になっていること（√ をふくむ端も）
    const ends = lines[0].split(/\\leqq|</).filter((t) => t.trim() !== 'x');
    return ends.forEach((t) => {
      const e = val(t);
      const zero = parts.some((s) => {
        const [l, r] = s.split(/\\leqq|\\geqq|<|>/);
        return close(val(l, { x: e }), val(r, { x: e }));
      });
      assert.ok(zero, `${t} は境目ではない`);
    });
  },
  Q09(p, lv, vals) {
    const [, l, op] = p.q.match(/について \$(.*?)(\\geqq ?|>)0\$ が成り立つ/);
    const line = fill(p, vals)[0];
    KS.forEach((k) => {
      if (/k\\neq0/.test(p.q) && k === 0) return;
      const [a, b, c] = coef((x) => val(l, { x, k }));
      const D = b * b - 4 * a * c;
      const all = a > 0 && (op === '>' ? D < -1e-9 : D < 1e-9);
      assert.equal(holds(line, { k }), all, `k=${k}`);
    });
  },
  Q10(p, lv, vals, text) {
    const [, l] = p.q.match(/^2次方程式 \$(.*?)=0\$ が/);
    const line = fill(p, vals)[0];
    const want = dispatch(text, [
      [/正の解と負の解を1つずつもつ/, () => (r) => r.length === 2 && r[0] < -1e-9 && r[1] > 1e-9],
      [/が、(-?\d+) より大きい解と (-?\d+) より小さい解を1つずつもつ/, (a, b) => {
        assert.equal(a, b);
        return (r) => r.length === 2 && r[0] < a - 1e-9 && r[1] > +a + 1e-9;
      }],
      [/異なる2つの正の解をもつ/, () => (r) => r.length === 2 && r[0] > 1e-9],
      [/異なる2つの負の解をもつ/, () => (r) => r.length === 2 && r[1] < -1e-9],
    ]);
    KS.forEach((k) => assert.equal(holds(line, { k }), want(roots((x) => val(l, { x, k }))), `k=${k}`));
  },
};

verifyUnit('Q', checks);
