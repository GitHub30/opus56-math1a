// 数と式。問題文の式と、答えを入れた式を、実際に数を代入してくらべる。
import assert from 'node:assert/strict';
import { verifyUnit, fill, dispatch, onlyOne } from './lib/run.mjs';
import { cval, val, close, ceq, holds, holdsAny, holdsAll, splitTop, range, gcd } from './lib/ev.mjs';

const display = (q) => q.match(/\$\$([\s\S]*?)\$\$/)[1];
const POINTS = [
  { x: 1.37, y: -0.83 },
  { x: -2.41, y: 3.19 },
  { x: 0.59, y: 1.73 },
  { x: 5.03, y: 2.11 },
  { x: [0.3, 1.1], y: [-0.7, 0.4] },
];
const sameExpr = (a, b) => POINTS.forEach((e) => assert.ok(ceq(cval(a, e), cval(b, e)), `値がちがう: ${a} と ${b}`));

const expand = (p, lv, vals) => sameExpr(display(p.q), fill(p, vals)[0]);

/** 因数分解: もとの式と等しく、どの因数もこれ以上分解できない */
function factor(p, lv, vals) {
  sameExpr(display(p.q), fill(p, vals)[0]);
  let i = 0;
  const plainLine = p.lines[0].map((x) => (typeof x === 'string' ? x : String(vals[i++]))).join('');
  const factors = [...plainLine.matchAll(/\(([^()]*)\)/g)].map((m) => m[1]);
  assert.ok(factors.length >= 2, '因数が少ない');
  for (const f of factors) {
    const c = val(f, { x: 0, y: 0 });
    if (/x\^2/.test(f)) {
      // 2次の因数が残るのは、実数の範囲で分解できないときだけ
      range(-9, 9, 0.5).forEach((x) => assert.ok(val(f, { x, y: 0 }) > 0, `まだ分解できる: ${f}`));
      assert.equal(gcd(val(f, { x: 1, y: 0 }) - c, c), 1, `共通因数が残っている: ${f}`);
    } else assert.equal(gcd(gcd(val(f, { x: 1, y: 0 }) - c, val(f, { x: 0, y: 1 }) - c), c), 1, `共通因数が残っている: ${f}`);
  }
}

const value = (p, lv, vals) => {
  const [a, b] = [val(display(p.q)), val(fill(p, vals)[0])];
  assert.ok(close(a, b), `${a} ≠ ${b}`);
};

/** x+y=s, xy=p の解（複素数でもよい） */
const pair = (s, p) => {
  const r = cval('\\sqrt{s^2-4p}', { s, p });
  return { x: [(s + r[0]) / 2, r[1] / 2], y: [(s - r[0]) / 2, -r[1] / 2] };
};

const allHold = (p, vals, env) => fill(p, vals).forEach((line) => assert.ok(holdsAll(line, env), `成り立たない: ${line}`));

const same = (f, g, xs) => xs.forEach((x) => assert.equal(f(x), g(x), `x=${x} で食いちがう`));
const GRID = range(-80, 80, 0.125);

/** 直線をつないだ関数 f の零点を数える（折れ目は整数か有理数） */
function zeros(f) {
  const xs = range(-60, 60, 1 / 12);
  let n = 0;
  xs.forEach((x, i) => {
    const y = f(x);
    if (Math.abs(y) < 1e-9) n++;
    else if (i && Math.abs(f(xs[i - 1])) >= 1e-9 && y * f(xs[i - 1]) < 0) n++;
  });
  return n;
}

const checks = {
  N01: expand,
  N02: factor,
  N03: factor,
  N04: factor,
  N05: value,
  N06(p, lv, vals) {
    value(p, lv, vals);
    // 有理化したあとの分母に √ がないこと
    assert.ok(!/\\d?frac\{.*\}\{[^{}]*\\sqrt/.test(p.lines[0].map((x) => (typeof x === 'string' ? x : 1)).join('')));
  },
  N07: (p, lv, vals) =>
    dispatch(p.q, [
      [/^\$x\+y=(-?\d+),\\ xy=(-?\d+)\$/, (s, q) => allHold(p, vals, pair(+s, +q))],
      [/^\$x\+\\dfrac\{1\}\{x\}=(-?\d+)\$/, (k) => allHold(p, vals, pair(+k, 1))],
      [/^\$x=(.+?),\\ y=(.+?)\$ のとき/, (x, y) => allHold(p, vals, { x: val(x), y: val(y) })],
    ]),
  N08(p, lv, vals) {
    const x = val(p.q.match(/^\$(.+?)\$ の整数部分/)[1]);
    const a = Math.floor(x);
    assert.ok(x - a > 1e-6, '整数になっている');
    allHold(p, vals, { a, b: x - a });
  },
  N09: (p, lv, vals, text) =>
    dispatch(text, [
      [
        /^次の不等式を解け。/,
        () => {
          const q = (x) => holds(display(p.q), { x });
          onlyOne(p, (t) => GRID.every((x) => holds(t.replace(/\$/g, ''), { x }) === q(x)));
        },
      ],
      [
        /^次の連立不等式を解け。/,
        () => {
          const [a, b] = display(p.q).match(/\\begin\{cases\}([\s\S]*)\\end\{cases\}/)[1].split('\\\\');
          const q = (x) => holds(a, { x }) && holds(b, { x });
          same(q, (x) => holds(fill(p, vals)[0], { x }), GRID);
          assert.equal(range(-80, 80).filter(q).length, vals[2]);
        },
      ],
      [
        /^不等式 .* を満たす最大の整数/,
        () => {
          const q = p.q.match(/^不等式 \$(.*?)\$/)[1];
          const ok = range(-400, 400).filter((x) => holds(q, { x }));
          assert.ok(ok.includes(-400) && !ok.includes(400), '最大の整数が決まらない');
          assert.equal(Math.max(...ok), vals[0]);
        },
      ],
    ]),
  N10(p, lv, vals, text) {
    const q = p.q.match(/^.*? \$(.*?)\$/)[1];
    if (/^不等式/.test(text)) return same((x) => holds(q, { x }), (x) => holdsAny(fill(p, vals)[0], { x }), GRID);
    const { parts } = splitTop(q, ['=']);
    vals.forEach((x) => assert.ok(holds(q, { x }), `x=${x} は解ではない`));
    assert.deepEqual([...vals].sort((a, b) => a - b), vals, '小さい順でない');
    assert.equal(new Set(vals).size, vals.length);
    assert.equal(zeros((x) => val(parts[0], { x }) - val(parts[1], { x })), vals.length, '解の個数がちがう');
    return undefined;
  },
};

verifyUnit('N', checks, { free: ['N02', 'N03', 'N04'] });
