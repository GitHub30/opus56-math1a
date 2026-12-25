// 確率。起こりうる場合をすべて並べて数えるか、1回ずつの結果をたどって計算する。
import assert from 'node:assert/strict';
import { verifyUnit, dispatch, onlyOne } from './lib/run.mjs';
import { val, close, range } from './lib/ev.mjs';

const near = (a, b, msg = '') => assert.ok(close(a, b), `${a} ≠ ${b} ${msg}`);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const cell = (c) => Number(c.replace(/[$\\, 円]/g, ''));
const memo = new Map();
const once = (key, f) => (memo.has(key) ? memo.get(key) : memo.set(key, f()).get(key));

function* combs(a, k) {
  if (!k) return void (yield []);
  for (let i = 0; i + k <= a.length; i++) for (const t of combs(a.slice(i + 1), k - 1)) yield [a[i], ...t];
}
const dice = (n) => (n ? dice(n - 1).flatMap((t) => range(1, 6).map((x) => [...t, x])) : [[]]);
const D = [null, dice(1), dice(2), dice(3), dice(4), dice(5)];
const ratio = (all, ok) => all.filter(ok).length / all.length;
const product = (a) => a.reduce((x, y) => x * y, 1);

/** 袋から同時に k 個取り出すすべての場合。色ごとの個数を返す */
const draw = (bag, k) =>
  once(`draw ${JSON.stringify(bag)} ${k}`, () => {
    const balls = Object.entries(bag).flatMap(([c, n]) => range(1, n).map((i) => c + i));
    return [...combs(balls, k)].map((s) => Object.fromEntries(Object.keys(bag).map((c) => [c, s.filter((b) => b[0] === c).length])));
  });
/** 1回の確率が p の試行を n 回くり返す。1回ずつたどって、状態の分布を求める */
function walk(n, p, start, win, lose) {
  let m = new Map([[start, 1]]);
  for (let i = 0; i < n; i++) {
    const next = new Map();
    for (const [s, q] of m) for (const [t, r] of [[win(s), p], [lose(s), 1 - p]]) next.set(t, (next.get(t) || 0) + q * r);
    m = next;
  }
  return m;
}
/** 「3 の倍数」「4 以下」「5」などの目の条件 → 1回の確率 */
const face = (t) =>
  dispatch(t.replace(/ /g, ''), [
    [/^(\d)の倍数$/, (k) => ratio(D[1], ([x]) => x % k === 0)],
    [/^(\d)以下$/, (k) => ratio(D[1], ([x]) => x <= +k)],
    [/^偶数$/, () => ratio(D[1], ([x]) => x % 2 === 0)],
    [/^(\d)$/, (k) => ratio(D[1], ([x]) => x === +k)],
  ]);
const frac = (vals) => vals[0] / vals[1];

const checks = {
  P01: (p, lv, vals, text) =>
    dispatch(text, [
      [/^赤玉 (\d+) 個、白玉 (\d+) 個が入った袋から、同時に (\d+) 個の玉を取り出すとき、(.*?)である確率/, (a, b, k, w) => {
        const all = draw({ 赤: +a, 白: +b }, +k);
        const ok = dispatch(w, [
          [/^(\d+) 個とも(赤|白)玉$/, (n, c) => (assert.equal(n, k), (s) => s[c] === +n)],
          [/^赤玉 (\d+) 個、白玉 (\d+) 個$/, (x, y) => (assert.equal(+x + +y, +k), (s) => s.赤 === +x)],
        ]);
        near(frac(vals), ratio(all, ok));
      }],
      [/^2個のさいころを同時に投げるとき、(.*?)確率/, (w) => {
        const ok = dispatch(w, [
          [/^目の和が (\d+) (以下|以上)?に?なる$/, (n, c) => ([x, y]) => (c === '以下' ? x + y <= n : c === '以上' ? x + y >= n : x + y === +n)],
          [/^目の差が (\d+) になる$/, (n) => ([x, y]) => Math.abs(x - y) === +n],
          [/^目の積が (\d+) になる$/, (n) => ([x, y]) => x * y === +n],
          [/^同じ目が出る$/, () => ([x, y]) => x === y],
        ]);
        near(frac(vals), ratio(D[2], ok));
      }],
      [/^A, B をふくむ (\d+) 人がくじ引きで順番を決めて1列に並ぶとき、(A と B が両端に|A と B が隣り合う|A が左端、B が右端に)/, (n, w) => {
        const seats = range(1, +n).flatMap((a) => range(1, +n).filter((b) => b !== a).map((b) => [a, b]));
        const ok = {
          'A と B が両端に': ([a, b]) => [a, b].sort((x, y) => x - y).join() === `1,${n}`,
          'A と B が隣り合う': ([a, b]) => Math.abs(a - b) === 1,
          'A が左端、B が右端に': ([a, b]) => a === 1 && b === +n,
        }[w];
        near(frac(vals), ratio(seats, ok));
      }],
    ]),
  P02: (p, lv, vals, text) =>
    dispatch(text, [
      [/^赤玉 (\d+) 個、白玉 (\d+) 個が入った袋から、同時に (\d+) 個の玉を取り出すとき、少なくとも1個は赤玉/, (a, b, k) => near(frac(vals), ratio(draw({ 赤: +a, 白: +b }, +k), (s) => s.赤 > 0))],
      [/^さいころを (\d+) 回投げるとき、少なくとも1回は ?(偶数|\d(?: の倍数)?) ?の目が出る/, (n, w) => {
        const q = face(w);
        near(frac(vals), 1 - (walk(+n, q, 0, (s) => s + 1, (s) => s).get(0) || 0));
      }],
      [/^赤玉 (\d+) 個、白玉 (\d+) 個、青玉 (\d+) 個が入った袋から、同時に2個の玉を取り出すとき、色が異なる/, (a, b, c) => near(frac(vals), ratio(draw({ 赤: +a, 白: +b, 青: +c }, 2), (s) => Object.values(s).every((n) => n < 2)))],
      [/^(\d+) から (\d+) までの番号をつけたカードから1枚を引くとき、番号が (\d+) の倍数または (\d+) の倍数/, (a, b, m, n) => near(frac(vals), ratio(range(+a, +b), (x) => x % m === 0 || x % n === 0))],
      [/^(\d+) 個のさいころを同時に投げるとき、出る目の(最小値|最大値)が (\d) である/, (n, w, k) => near(frac(vals), ratio(D[n], (d) => (w === '最小値' ? Math.min : Math.max)(...d) === +k))],
    ]),
  P03: (p, lv, vals, text) =>
    dispatch(text, [
      [/^袋 A には赤玉 (\d+) 個と白玉 (\d+) 個、袋 B には赤玉 (\d+) 個と白玉 (\d+) 個が入っている。それぞれの袋から1個ずつ取り出すとき、(.*?)確率/, (a, b, c, d, w) => {
        const bag = (r, n) => [...range(1, +r).map(() => '赤'), ...range(1, +n).map(() => '白')];
        const all = bag(a, b).flatMap((x) => bag(c, d).map((y) => x + y));
        const ok = { '2個の色が異なる': (s) => s[0] !== s[1], '2個とも赤玉である': (s) => s === '赤赤', '2個とも白玉である': (s) => s === '白白' }[w];
        near(frac(vals), ratio(all, ok));
      }],
      [/^A, B, C の3人が的に向かって1回ずつ矢を射る/, () => {
        const ps = p.q.match(/それぞれ \$(.*?)\$ である/)[1].split(',\\ ').map((t) => val(t));
        assert.equal(ps.length, 3);
        const hit = (k) => sum(range(0, 7).filter((b) => k(b.toString(2).replace(/0/g, '').length)).map((b) => product(ps.map((q, i) => ((b >> i) & 1 ? q : 1 - q)))));
        const want = p.lines.map((l) => {
          const m = l[0].match(/^\\text\{(少なくとも|ちょうど)(\d)人が当てる \}/);
          return hit((n) => (m[1] === 'ちょうど' ? n === +m[2] : n >= +m[2]));
        });
        near(vals[0] / vals[1], want[0]);
        near(vals[2] / vals[3], want[1]);
      }],
    ]),
  P04: (p, lv, vals, text) =>
    dispatch(text, [
      [/^1枚の硬貨を (\d+) 回投げるとき、表がちょうど (\d+) 回/, (n, k) => near(frac(vals), walk(+n, 0.5, 0, (s) => s + 1, (s) => s).get(+k))],
      [/^1個のさいころを (\d+) 回投げるとき、(.*?) ?の?目がちょうど (\d+) 回/, (n, w, k) => near(frac(vals), walk(+n, face(w), 0, (s) => s + 1, (s) => s).get(+k))],
      [/^A と B がくり返し試合をし、先に (\d) 勝したほうを優勝とする。1回の試合で A が勝つ確率は \\dfrac\{(\d+)\}\{(\d+)\} で、引き分けはない。(\d) 試合目で A の優勝/, (w, n, d, m) => {
        // 「A の勝ち数,B の勝ち数」をたどる。どちらかが w 勝した時点で終わり
        let now = new Map([['0,0', 1]]);
        for (let i = 1; i <= +m; i++) {
          const next = new Map();
          for (const [s, q] of now) {
            const [a, b] = s.split(',').map(Number);
            if (a === +w || b === +w) continue;
            for (const [t, r] of [[`${a + 1},${b}`, n / d], [`${a},${b + 1}`, 1 - n / d]]) next.set(t, (next.get(t) || 0) + q * r);
          }
          now = next;
        }
        near(frac(vals), sum([...now].filter(([s]) => +s.split(',')[0] === +w).map(([, q]) => q)));
      }],
      [/^数直線上の原点に点 P がある。(1個のさいころ|1枚の硬貨)を投げて、(.*?)が出たら正の向きに (\d+)、それ以外なら負の向きに (\d+) だけ動かす。これを (\d+) 回くり返したとき、P の座標が (-?\d+) である/, (t, w, u, v, n, x) => {
        const q = w === '表' ? 0.5 : face(w.replace(/ ?の?目$/, ''));
        assert.equal(w === '表', t === '1枚の硬貨');
        near(frac(vals), walk(+n, q, 0, (s) => s + +u, (s) => s - v).get(+x) || 0);
      }],
    ]),
  P05: (p, lv, vals, text) =>
    dispatch(text, [
      [/^(\d+) 人の内訳は次の表のとおりである。この中から1人を選ぶ。選ばれた人が(.*?)だったとき、その人が(.*?)である確率/, (n, given, want) => {
        const [head, ...rows] = p.fig.table;
        const num = rows.map((r) => r.slice(1).map(cell));
        // 合計の行と列が正しいこと
        num.slice(0, 2).forEach((r) => assert.equal(r[0] + r[1], r[2]));
        [0, 1, 2].forEach((j) => assert.equal(num[0][j] + num[1][j], num[2][j]));
        assert.equal(num[2][2], +n);
        const men = rows.slice(0, 2).flatMap((r, i) => [1, 2].flatMap((j) => range(1, num[i][j - 1]).map(() => [r[0], head[j]])));
        const g = men.filter((m) => m.includes(given));
        assert.ok(g.length > 0 && men.some((m) => m.includes(want)));
        near(frac(vals), ratio(g, (m) => m.includes(want)));
      }],
      [/^(\d+) 本のくじの中に当たりが (\d+) 本ある/, (n, w) => {
        const all = range(1, +n).flatMap((a) => range(1, +n).filter((b) => b !== a).map((b) => [a <= +w, b <= +w]));
        near(vals[0] / vals[1], ratio(all, (x) => x[1]));
        near(vals[2] / vals[3], ratio(all.filter((x) => x[1]), (x) => x[0]));
      }],
      [/^赤玉 (\d+) 個、白玉 (\d+) 個が入った袋から、玉を1個ずつ、もとに戻さずに2回取り出す。(.*?)確率/, (a, b, w) => {
        const N = +a + +b;
        const all = range(1, N).flatMap((x) => range(1, N).filter((y) => y !== x).map((y) => [x <= +a, y <= +a]));
        const ok = { '2個とも赤玉である': (t) => t[0] && t[1], '2個目が赤玉である': (t) => t[1], '1個目が赤玉、2個目が白玉である': (t) => t[0] && !t[1] }[w];
        near(frac(vals), ratio(all, ok));
      }],
    ]),
  P06: (p, lv, vals, text) => {
    const bayes = (pa, xa, xb) => (pa * xa) / (pa * xa + (1 - pa) * xb);
    dispatch(text.replace(/\\%/g, '%'), [
      [/^ある製品の (\d+)% は機械 A、(\d+)% は機械 B でつくられ、不良品の割合は A が (\d+)%、B が (\d+)% である。取り出した1個が不良品だったとき、それが機械 ([AB]) の製品/, (a, b, x, y, w) => {
        assert.equal(+a + +b, 100);
        const q = bayes(a / 100, x / 100, y / 100);
        near(frac(vals), w === 'A' ? q : 1 - q);
      }],
      [/^ある病気にかかっている人の割合は (\d+)% である。この病気の検査では、かかっている人の (\d+)% が陽性になり、かかっていない人でも (\d+)% が陽性/, (s, t, f) => near(frac(vals), bayes(s / 100, t / 100, f / 100))],
      [/^箱 A には赤玉 (\d+) 個と白玉 (\d+) 個、箱 B には赤玉 (\d+) 個と白玉 (\d+) 個が入っている。さいころを投げて ?(.*?) ?の?目が出たら A、それ以外なら B から玉を1個取り出す。取り出した玉が赤玉だったとき、箱 A/, (a, b, c, d, w) =>
        near(frac(vals), bayes(face(w), a / (+a + +b), c / (+c + +d)))],
    ]);
  },
  P07: (p, lv, vals, text) =>
    dispatch(text, [
      [/^(\d+) 本のくじの賞金と本数は/, (n) => {
        const [v, c] = p.fig.table.map((r) => r.slice(1).map(cell));
        const k = c.pop();
        assert.equal(k, +n);
        assert.equal(sum(c), k);
        near(vals[0], sum(c.map((x, i) => x * v[i])) / k);
      }],
      [/^さいころを1回投げて、(\d) の目なら (\d+) 円、(\d) か (\d) の目なら (\d+) 円がもらえ、.*?参加料が (\d+) 円のとき/, (a, va, b, c, vb, fee) => {
        assert.equal(new Set([a, b, c]).size, 3);
        const E = (+va + 2 * vb) / 6;
        assert.notEqual(E, +fee);
        onlyOne(p, (t) => {
          const m = t.replace(/\$/g, '').match(/^期待値は (\d+) 円なので、参加料とくらべて(得|損)である。$/);
          return +m[1] === E && (m[2] === '得') === E > +fee;
        });
      }],
      [/^赤玉 (\d+) 個、白玉 (\d+) 個が入った袋から、同時に (\d+) 個の玉を取り出す。取り出した赤玉の個数の期待値/, (a, b, k) => {
        const all = draw({ 赤: +a, 白: +b }, +k);
        near(vals.length === 1 ? vals[0] : frac(vals), sum(all.map((s) => s.赤)) / all.length);
      }],
    ]),
};

verifyUnit('P', checks);
