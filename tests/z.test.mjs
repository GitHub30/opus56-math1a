// 数学と人間の活動（整数）。小さい順にすべて調べて答えを探す。
import assert from 'node:assert/strict';
import { verifyUnit, fill, dispatch, onlyOne } from './lib/run.mjs';
import { val, holds, range } from './lib/ev.mjs';

const eq = (a, b, msg) => assert.deepEqual([a].flat(), [b].flat(), msg);
const divisors = (n) => range(1, n).filter((d) => n % d === 0);
const common = (ns) => Math.max(...divisors(Math.min(...ns)).filter((d) => ns.every((n) => n % d === 0)));
const multiple = (ns) => {
  let x = Math.max(...ns);
  while (!ns.every((n) => x % n === 0)) x += Math.max(...ns);
  return x;
};
const first = (ok) => {
  for (let n = 1; n < 1e6; n++) if (ok(n)) return n;
  throw new Error('見つからない');
};
const isSquare = (n) => Number.isInteger(n) && Math.round(Math.sqrt(n)) ** 2 === n;
const factorial = (n) => {
  let x = 1n;
  for (let i = 2n; i <= BigInt(n); i++) x *= i;
  return x;
};
const intPow = (a, n) => BigInt(a) ** BigInt(n);

const checks = {
  Z01: (p, lv, vals, text) =>
    dispatch(text, [
      [/^(\d+) の正の約数の個数と、その総和/, (n) => {
        const d = divisors(+n);
        eq(vals, [d.length, d.reduce((a, b) => a + b, 0)]);
      }],
      [/^(\d+)! を計算すると、末尾には 0 が連続して何個/, (n) => eq(vals, String(factorial(n)).match(/0*$/)[0].length)],
      [/^(\d+)! が (\d+)\^k で割り切れるような、最大の自然数 k/, (n, a) => {
        const f = factorial(n);
        eq(vals, first((k) => f % intPow(a, k + 1) !== 0n));
        assert.equal(f % intPow(a, vals[0]), 0n);
      }],
      [/^\\sqrt\{\\dfrac\{(\d+)\}\{n\}\} が自然数になるような、最小の自然数 n/, (N) => eq(vals, first((n) => isSquare(N / n)))],
      [/^\\sqrt\{(\d+)n\} が自然数になるような、最小の自然数 n/, (N) => {
        const n = first((x) => isSquare(N * x));
        eq(vals, [n, Math.round(Math.sqrt(N * n))]);
      }],
    ]),
  Z02: (p, lv, vals, text) =>
    dispatch(text, [
      [/^([\d, ]+) の最大公約数と最小公倍数/, (l) => {
        const ns = l.split(', ').map(Number);
        eq(vals, [common(ns), multiple(ns)]);
      }],
      [/^最大公約数が (\d+)、最小公倍数が (\d+) である2つの自然数 a, b（(\d+)<a<b）/, (g, l, m) => {
        const ds = divisors(+l);
        const ok = ds.flatMap((a) => ds.filter((b) => +m < a && a < b && common([a, b]) === +g && multiple([a, b]) === +l).map((b) => [a, b]));
        assert.equal(ok.length, 1, `答えが1組に決まらない: ${JSON.stringify(ok)}`);
        eq(vals, ok[0]);
      }],
      [/電車は (\d+) 分おき、バスは (\d+) 分おきに出発する。.*から(\d+)時間後まで（.*をふくむ）/, (a, b, h) => {
        const both = range(0, h * 60).filter((t) => t % a === 0 && t % b === 0);
        eq(vals, [both[1], both.length]);
      }],
      [/^縦 (\d+) cm、横 (\d+) cm の長方形/, (w, h) => {
        const g = common([+w, +h]);
        eq(vals, [g, (w * h) / g / g]);
      }],
    ]),
  Z03: (p, lv, vals, text) =>
    dispatch(text, [
      [/^互除法を用いて、(\d+) と (\d+) の最大公約数/, (a, b) => eq(vals, common([+a, +b]))],
      [/^(\d+) と (\d+) の最大公約数 g を求めよ。また、最小公倍数は g の何倍か/, (a, b) => {
        const g = common([+a, +b]);
        eq(vals, [g, multiple([+a, +b]) / g]);
      }],
      [/^分数 \\dfrac\{(\d+)\}\{(\d+)\} を約分/, (a, b) => {
        const g = common([+a, +b]);
        assert.ok(g > 1);
        eq(vals, [a / g, b / g]);
      }],
    ]),
  Z04: (p, lv, vals, text) =>
    dispatch(text, [
      [/^方程式 (.*?) を満たす整数 x, y の組のうち、x が最小の自然数/, (e) => {
        const [x, y] = vals;
        assert.ok(holds(e, { x, y }));
        const [l, r] = e.split('=');
        const b = val(l, { x: 0, y: 1 });
        range(1, x - 1).forEach((t) => assert.ok(!Number.isInteger((r - val(l, { x: t, y: 0 })) / b), `x=${t} のほうが小さい`));
      }],
      [/^方程式 (.*?) を満たす自然数 x, y の組は何組あるか/, (e) => {
        const ok = range(1, 400).flatMap((x) => {
          const [l, r] = e.split('=');
          const y = (r - val(l, { x, y: 0 })) / val(l, { x: 0, y: 1 });
          return Number.isInteger(y) && y > 0 ? [[x, y]] : [];
        });
        assert.ok(ok.at(-1)[0] < 400);
        eq(vals, [ok.length, ...ok.at(-1)]);
      }],
      [/^(\d+) で割ると (\d+) 余り、(\d+) で割ると (\d+) 余るような自然数のうち、(?:最小の|(\d)けたで最小の)もの/, (p1, s, q, t, d) => eq(vals, first((n) => n % p1 === +s && n % q === +t && (!d || String(n).length >= +d)))],
    ]),
  Z05: (p, lv, vals, text) =>
    dispatch(text, [
      [/^整数 a, b を (\d+) で割った余りが、それぞれ (\d+), (\d+) である。次の数を (\d+) で割った余り/, (m, a, b, m2) => {
        assert.equal(m, m2);
        // あてはまる a, b をいくつか入れて、どれでも同じ余りになること
        for (const i of [0, 1, 3])
          for (const j of [0, 2, 5]) {
            const env = { a: +a + i * m, b: +b + j * m };
            eq(vals, p.lines.map((l) => val(l.filter((x) => typeof x === 'string').join('').replace(/\\text\{.*/, ''), env) % m));
          }
      }],
      [/^(\d+)\^\{?(\d+)\}? を (\d+) で割った余り/, (a, n, m) => eq(vals, Number(intPow(a, n) % BigInt(m)))],
      [/^(\d+)\^\{?(\d+)\}? の一の位/, (a, n) => eq(vals, Number(intPow(a, n) % 10n))],
      [/^整数 n について、n\^2 を (\d+) で割った余りとしてありえないものはどれか/, (m) => {
        const can = new Set(range(0, 50).map((n) => (n * n) % m));
        onlyOne(p, (t) => {
          const v = Number(t.replace(/\$/g, ''));
          assert.ok(v < +m);
          return !can.has(v);
        });
      }],
    ]),
  Z06: (p, lv, vals, text) =>
    dispatch(text, [
      [/^(\d+)_\{\((\d)\)\} を10進法で表せ/, (s, b) => eq(vals, parseInt(s, +b))],
      [/^10進法の (\d+) を(\d)進法で表せ/, (n, b) => {
        eq(String(vals[0]), Number(n).toString(+b));
        assert.ok(p.lines[0].at(-1).includes(`(${b})`));
      }],
      [/^(\d)進法で表すと(\d)けたになる自然数/, (b, k) => eq(vals, range(1, b ** k).filter((n) => n.toString(+b).length === +k).length)],
      [/^10進法の (\d+) を n 進法で表すと (\d+)_\{\(n\)\} になる/, (N, s) => {
        const ok = range(2, 60).filter((n) => [...s].every((c) => +c < n) && [...s].reduce((a, c) => a * n + +c, 0) === +N);
        eq(vals, ok);
      }],
      [/^0\.(\d+)_\{\((\d)\)\} を10進法の分数で表せ/, (s, b) => {
        const v = [...s].reduce((a, c, i) => a + c / b ** (i + 1), 0);
        assert.ok(Math.abs(vals[0] / vals[1] - v) < 1e-12);
        assert.equal(common([vals[0], vals[1]]), 1);
      }],
    ]),
};

verifyUnit('Z', checks);
