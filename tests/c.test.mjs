// 場合の数。公式は使わず、実際にすべて数え上げて答えとくらべる。
import assert from 'node:assert/strict';
import { verifyUnit, dispatch } from './lib/run.mjs';
import { range } from './lib/ev.mjs';

const eq = (a, b, msg) => assert.deepEqual([a].flat(), [b].flat(), msg);
const memo = new Map();
const once = (key, f) => (memo.has(key) ? memo.get(key) : memo.set(key, f()).get(key));

/** 並べ方をすべて作る */
function* perms(a, k = a.length) {
  if (!k) return void (yield []);
  for (let i = 0; i < a.length; i++) for (const t of perms([...a.slice(0, i), ...a.slice(i + 1)], k - 1)) yield [a[i], ...t];
}
/** 選び方をすべて作る */
function* combs(a, k) {
  if (!k) return void (yield []);
  for (let i = 0; i + k <= a.length; i++) for (const t of combs(a.slice(i + 1), k - 1)) yield [a[i], ...t];
}
const count = (it, ok = () => true) => {
  let n = 0;
  for (const x of it) if (ok(x)) n++;
  return n;
};
/** 大人・子どものような2種類の並び（人は区別する）。型の並びを列挙し、同じ型どうしの入れかえを掛ける */
const twoKinds = (a, b, ok) => {
  const swaps = (n) => count(perms(range(1, n)));
  return count(combs(range(0, a + b - 1), a), (pos) => ok(range(0, a + b - 1).map((i) => (pos.includes(i) ? 'a' : 'b')).join(''))) * swaps(a) * swaps(b);
};
const dice = (n) => (n ? dice(n - 1).flatMap((t) => range(1, 6).map((x) => [...t, x])) : [[]]);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const prod = (a) => a.reduce((x, y) => x * y, 1);
const people = (n) => range(0, n - 1);
/** k けたの整数のうち、使ってよい数字だけでできているもの */
const numbers = (digits, k, distinct, ok = () => true) =>
  once(`num ${digits} ${k} ${distinct} ${ok}`, () => {
    let n = 0;
    for (let x = 10 ** (k - 1); x < 10 ** k; x++) {
      const s = String(x);
      if ([...s].every((c) => digits.includes(+c)) && (!distinct || new Set(s).size === k) && ok(x)) n++;
    }
    return n;
  });
/** 区別のない組に分ける方法 */
function split(rest, sizes) {
  if (!rest.length) return 1;
  const [first, ...others] = rest;
  let n = 0;
  for (const s of new Set(sizes)) {
    const left = [...sizes];
    left.splice(left.indexOf(s), 1);
    for (const g of combs(others, s - 1)) n += split(others.filter((x) => !g.includes(x)), left);
  }
  return n;
}
const splitN = (n, sizes) => once(`split ${n} ${sizes}`, () => split(people(n), sizes));
/** 名前のある部屋に k 人ずつ入れる */
function rooms(rest, k) {
  if (!rest.length) return 1;
  let n = 0;
  for (const g of combs(rest, k)) n += rooms(rest.filter((x) => !g.includes(x)), k);
  return n;
}
/** 道の図から、横・縦の区画数と A・B・P の位置を読む */
function readStreets(fig) {
  const ls = [...fig.svg.matchAll(/class="f-street" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  const xs = [...new Set(ls.filter((l) => l[0] === l[2]).map((l) => l[0]))].sort((a, b) => a - b);
  const ys = [...new Set(ls.filter((l) => l[1] === l[3]).map((l) => l[1]))].sort((a, b) => b - a);
  const dots = [...fig.svg.matchAll(/class="f-dot" cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [xs.indexOf(+m[1]), ys.indexOf(+m[2])]);
  const at = {};
  fig.labels.forEach((l) => {
    const name = l.t.match(/\\mathrm\{(\w)\}/)[1];
    at[name] = dots.map((d) => [Math.hypot(xs[d[0]] - l.x, ys[d[1]] - l.y), d]).sort((a, b) => a[0] - b[0])[0][1];
  });
  assert.equal(Object.keys(at).length, dots.length);
  return { nx: xs.length - 1, ny: ys.length - 1, at };
}
function paths([x0, y0], [x1, y1]) {
  if (x0 > x1 || y0 > y1) return 0;
  if (x0 === x1 && y0 === y1) return 1;
  return paths([x0 + 1, y0], [x1, y1]) + paths([x0, y0 + 1], [x1, y1]);
}
const isPrime = (n) => n > 1 && range(2, n - 1).every((k) => n < 3 || n % k);
const digitsOf = (text) => text.match(/^([\d, ]+) の \d+ 個の数字/)[1].split(', ').map(Number);

/** 円に並べる方法。回して重なるものは同じとみなす。flip なら裏返しも同じ */
const circular = (n, ok = () => true, flip = false) =>
  once(`circ ${n} ${ok} ${flip}`, () => {
    // 0 番の人を固定すれば、回転で重なる並べ方は1回ずつ数えられる
    const all = [...perms(range(1, n - 1))].map((t) => [0, ...t]).filter(ok);
    if (!flip) return all.length;
    return new Set(all.map((t) => [t.join(), [0, ...t.slice(1).reverse()].join()].sort()[0])).size;
  });

const checks = {
  C01(p, lv, vals, text) {
    if (lv === 1)
      return dispatch(text, [
        [/^(\d+) 人の.*?人は (\d+) 人、.*?人は (\d+) 人、両方にあてはまる人は (\d+) 人/, (U, a, b, ab) => {
          // 両方・片方だけ・どちらでもない人を実際に並べて数える
          const all = [...range(1, +ab).map(() => 'ab'), ...range(1, a - ab).map(() => 'a'), ...range(1, b - ab).map(() => 'b')];
          assert.ok(all.length <= +U);
          eq(vals, [all.length, U - all.length]);
        }],
        [/^(\d+) 人の.*?人は (\d+) 人、.*?人は (\d+) 人、どちらにもあてはまらない人は (\d+) 人/, (U, a, b, out) => {
          const ok = range(0, Math.min(+a, +b)).filter((ab) => +a + +b - ab + +out === +U);
          eq(vals, ok);
        }],
      ]);
    const [, from, to] = text.match(/^(\d+) から (\d+) までの整数/).map(Number);
    const [m, n] = p.lines[0].filter((x) => typeof x === 'string').join('').match(/(\d+)\\text\{ または \}(\d+)/).slice(1).map(Number);
    const hit = range(from, to).filter((x) => x % m === 0 || x % n === 0).length;
    return eq(vals, [hit, to - from + 1 - hit]);
  },
  C02(p, lv, vals, text) {
    if (lv === 1) {
      const cond = text.match(/目の和が ?(.*?) ?になる場合/)[1].replace(/ /g, '');
      const ok = dispatch(cond, [
        [/^(\d+)または(\d+)$/, (a, b) => (s) => s === +a || s === +b],
        [/^素数$/, () => isPrime],
        [/^(\d+)の約数$/, (a) => (s) => a % s === 0],
        [/^(\d+)以下$/, (a) => (s) => s <= +a],
        [/^(\d+)以上$/, (a) => (s) => s >= +a],
        [/^(\d+)の倍数または(\d+)$/, (a, b) => (s) => s % a === 0 || s === +b],
        [/^(\d+)の倍数$/, (a) => (s) => s % a === 0],
      ]);
      return eq(vals, dice(2).filter((d) => ok(sum(d))).length);
    }
    return dispatch(text, [
      [/^次の式を展開すると、項は/, () => {
        const fs = [...p.q.match(/\$\$(.*)\$\$/)[1].matchAll(/\(([^)]*)\)/g)].map((m) => m[1].split('+'));
        const terms = fs.reduce((acc, f) => acc.flatMap((t) => f.map((x) => t + x)), ['']);
        eq(vals, new Set(terms.map((t) => [...t].sort().join(''))).size);
      }],
      [/^(\d+) の正の約数は/, (n) => {
        const ds = range(1, +n).filter((d) => n % d === 0);
        eq(vals, [ds.length, ds.filter((d) => d % 2 === 0).length]);
      }],
      [/^大(中)?小\d個のさいころを投げるとき、目の積が ?(偶数|(\d+) の倍数)になる/, (three, w, k) => eq(vals, dice(three ? 3 : 2).filter((d) => prod(d) % (k ? +k : 2) === 0).length)],
    ]);
  },
  C03: (p, lv, vals, text) =>
    dispatch(text, [
      [/^大人 (\d+) 人と子ども (\d+) 人が1列に並ぶとき、両端が大人/, (a, b) => eq(vals, twoKinds(+a, +b, (s) => s[0] === 'a' && s.at(-1) === 'a'))],
      [/^大人 (\d+) 人と子ども (\d+) 人が1列に並ぶとき、子ども \d+ 人が続いて/, (a, b) => eq(vals, twoKinds(+a, +b, (s) => s.includes('b'.repeat(+b))))],
      [/^男子 (\d+) 人と女子 (\d+) 人が1列に並ぶとき、女子どうしが隣り合わない/, (a, b) => eq(vals, twoKinds(+a, +b, (s) => !s.includes('bb')))],
      [/^(\d+) 人から (\d+) 人を選んで1列に/, (n, k) => eq(vals, count(perms(people(+n), +k)))],
      [/^(\d+) 人の中から、部長と副部長を/, (n) => eq(vals, count(perms(people(+n), 2)))],
      [/^(\d+) 人の中から、部長・副部長・会計を/, (n) => eq(vals, count(perms(people(+n), 3)))],
      [/^(\d+) から (\d+) までの数字から異なる (\d+) 個を選んでつくれる(\d+)けたの整数/, (a, b, k, k2) => {
        assert.equal(k, k2);
        eq(vals, numbers(range(+a, +b), +k, true));
      }],
      [/の \d+ 個の数字から異なる (\d+) 個を並べて (\d+) けたの整数をつくる。(全部で|偶数は全部で|奇数は全部で|(\d+) の倍数は全部で)/, (k, k2, w, m) => {
        assert.equal(k, k2);
        const ok = m ? new Function('x', `return x % ${m} === 0`) : w[0] === '偶' ? (x) => x % 2 === 0 : w[0] === '奇' ? (x) => x % 2 === 1 : () => true;
        eq(vals, numbers(digitsOf(text), +k, true, ok));
      }],
    ]),
  C04: (p, lv, vals, text) =>
    dispatch(text, [
      [/^(\d+) 人が円形のテーブルのまわりに座る/, (n) => eq(vals, circular(+n))],
      [/^色の異なる (\d+) 個の玉に糸を通して首かざり/, (n) => eq(vals, circular(+n, undefined, true))],
      [/^A, B をふくむ (\d+) 人が、円形のテーブルに等間隔に座るとき、A と B が向かい合う/, (n) => eq(vals, circular(+n, new Function('t', `return t[${n / 2}] === 1`)))],
      [/^A, B をふくむ (\d+) 人が円形のテーブルに座るとき、A と B が隣り合う/, (n) => eq(vals, circular(+n, (t) => t[1] === 1 || t.at(-1) === 1))],
      [/^男子 (\d+) 人と女子 (\d+) 人が円形のテーブルに座るとき、男女が交互/, (a, b) => {
        assert.equal(a, b);
        eq(vals, circular(+a + +b, new Function('t', `return t.every((x, i) => (x < ${a}) === (i % 2 === 0))`)));
      }],
    ]),
  C05: (p, lv, vals, text) =>
    dispatch(text, [
      [/^(\d+) 個の異なるものから、いくつか選ぶ/, (n) => eq(vals, sum(range(0, +n).map((k) => count(combs(people(+n), k)))))],
      [/^(\d+) 人が、それぞれ (\d+) 種類の.*から1つずつ選ぶ/, (n, m) => {
        const go = (k) => (k ? range(1, +m).reduce((s) => s + go(k - 1), 0) : 1);
        eq(vals, once(`rep ${n} ${m}`, () => go(+n)));
      }],
      [/の \d+ 個の数字をくり返し使ってよいとき、(\d+) けたの整数/, (k) => eq(vals, numbers(digitsOf(text), +k, false))],
      [/^(\d+) 人を A, B, C の3部屋に入れる。どの部屋にも少なくとも1人/, (n) => eq(vals, once(`r3 ${n}`, () => count(range(0, 3 ** n - 1), (x) => new Set(x.toString(3).padStart(+n, '0')).size === 3)))],
      [/^(\d+) 人を、A, B の2部屋に分ける。どちらの部屋にも少なくとも1人/, (n) => eq(vals, once(`r2 ${n}`, () => count(range(0, 2 ** n - 1), (x) => new Set(x.toString(2).padStart(+n, '0')).size === 2)))],
      [/^(\d+) 人を、区別のない2つの組に分ける。どちらの組にも少なくとも1人/, (n) => eq(vals, sum(range(1, Math.floor(n / 2)).map((a) => splitN(+n, [a, n - a]))))],
    ]),
  C06: (p, lv, vals, text) =>
    dispatch(text, [
      [/^男子 (\d+) 人、女子 (\d+) 人の中から、男子 (\d+) 人と女子 (\d+) 人を選ぶ/, (a, b, x, y) => eq(vals, count(combs(people(+a + +b), +x + +y), (s) => s.filter((i) => i < +a).length === +x))],
      [/^男子 (\d+) 人、女子 (\d+) 人の中から (\d+) 人を選ぶとき、女子が少なくとも1人/, (a, b, k) => eq(vals, count(combs(people(+a + +b), +k), (s) => s.some((i) => i >= +a)))],
      [/^(\d+) 人から (\d+) 人の代表/, (n, k) => eq(vals, count(combs(people(+n), +k)))],
      [/^異なる (\d+) 冊の本から (\d+) 冊/, (n, k) => eq(vals, count(combs(people(+n), +k)))],
      [/^円周上に異なる (\d+) 個の点がある。このうち (\d) 個を(?:結んでできる|頂点とする)(線分|三角形|四角形)/, (n, k, w) => {
        assert.equal({ 線分: 2, 三角形: 3, 四角形: 4 }[w], +k);
        eq(vals, count(combs(people(+n), +k)));
      }],
      [/^正 (\d+) 角形の3つの頂点を結んでできる三角形のうち、正 \d+ 角形と辺を共有しない/, (n) => eq(vals, count(combs(people(+n), 3), (t) => t.every((x) => !t.includes((x + 1) % n))))],
      [/^(\d+) 本の平行線と、それらに交わる (\d+) 本の平行線/, (a, b) => eq(vals, count(combs(people(+a), 2)) * count(combs(people(+b), 2)))],
      [/^正 (\d+) 角形の対角線/, (n) => eq(vals, count(combs(people(+n), 2), ([x, y]) => (x + 1) % n !== y && (y + 1) % n !== x))],
    ]),
  C07(p, lv, vals, text) {
    if (lv === 1) {
      const [, n, names, m, k, k2, g] = text.match(/^(\d+) 人を次のように分ける方法は、それぞれ何通りあるか。 \(1\) ([A-D, ]+) の(\d)つの部屋に (\d+) 人ずつ \(2\) (\d+) 人ずつの(\d)組$/);
      assert.equal(names.split(', ').length, +m);
      assert.deepEqual([k, m, m * k], [k2, g, +n]);
      return eq(vals, [once(`rooms ${n} ${k}`, () => rooms(people(+n), +k)), splitN(+n, range(1, +m).map(() => +k))]);
    }
    const [n, ...sizes] = text.match(/^(\d+) 人を、(\d+) 人、(\d+) 人、(\d+) 人の3組に/).slice(1).map(Number);
    assert.equal(sum(sizes), n);
    return eq(vals, splitN(n, sizes));
  },
  C08: (p, lv, vals, text) =>
    dispatch(text, [
      [/^([a-d, ]+) の (\d+) 文字をすべて使って1列/, (ls, n) => {
        const a = ls.split(', ');
        assert.equal(a.length, +n);
        const go = (c) => (Object.values(c).every((v) => !v) ? 1 : Object.keys(c).reduce((s, k) => s + (c[k] ? go({ ...c, [k]: c[k] - 1 }) : 0), 0));
        eq(vals, go(Object.fromEntries([...new Set(a)].map((x) => [x, a.filter((y) => y === x).length]))));
      }],
      [/^図のような道がある。A から B まで行く最短経路(は|のうち、P を(通る|通らない)もの)/, (w, k) => {
        const { nx, ny, at } = readStreets(p.fig);
        assert.deepEqual([at.A, at.B], [[0, 0], [nx, ny]]);
        const all = paths(at.A, at.B);
        if (!k) return eq(vals, all);
        const via = paths(at.A, at.P) * paths(at.P, at.B);
        assert.ok(via > 0);
        return eq(vals, k === '通る' ? via : all - via);
      }],
      [/^([A-G, ]+) の (\d+) 文字を1列に並べるとき、左から ([A-C, ]+) がこの順/, (ls, n, o) => {
        const a = ls.split(', ');
        assert.equal(a.length, +n);
        eq(vals, once(`ord ${n} ${o}`, () => count(perms(a), (t) => t.filter((x) => o.includes(x)).join(', ') === o)));
      }],
    ]),
  C09: (p, lv, vals, text) => {
    const ways = (k, total, min) => (k === 1 ? +(total >= min) : range(min, total - min * (k - 1)).reduce((s, x) => s + ways(k - 1, total - x, min), 0));
    dispatch(text, [
      [/^(.+)の (\d) 種類の果物から (\d+) 個を選んで買う。選ばない種類があってもよい/, (names, k, n) => {
        assert.equal(names.split('、').length, +k);
        eq(vals, ways(+k, +n, 0));
      }],
      [/^([xyzw+]+)=(\d+) を満たす(自然数（正の整数）|0 以上の整数)の組/, (l, n, w) => eq(vals, ways(l.split('+').length, +n, w[0] === '0' ? 0 : 1))],
    ]);
  },
};

verifyUnit('C', checks);
