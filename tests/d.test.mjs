// データの分析。定義どおりに計算し直す。箱ひげ図は、同じ図になるデータをいろいろ作って調べる。
import assert from 'node:assert/strict';
import { verifyUnit, fill, dispatch, onlyOne } from './lib/run.mjs';
import { val, close, holdsAll, range } from './lib/ev.mjs';

const near = (a, b, msg = '') => assert.ok(close(a, b), `${a} ≠ ${b} ${msg}`);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => sum(a) / a.length;
const variance = (a) => mean(a.map((x) => (x - mean(a)) ** 2));
const cov = (a, b) => mean(a.map((x, i) => (x - mean(a)) * (b[i] - mean(b))));
const corr = (a, b) => cov(a, b) / Math.sqrt(variance(a) * variance(b));
const median = (s) => (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2);
const five = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const h = Math.floor(s.length / 2);
  return [s[0], median(s.slice(0, h)), median(s), median(s.slice(-h)), s.at(-1)];
};
/** 「12,\ 15,\ …」という、数だけの行 */
const listIn = (q) => q.split('\n').map((l) => l.match(/^\$((?:-?\d+,\\ )+-?\d+)\$/)).find(Boolean)[1].split(',\\ ').map(Number);
const allHold = (p, vals, env) => fill(p, vals).forEach((l) => assert.ok(holdsAll(l, env), `成り立たない: ${l} ${JSON.stringify(env)}`));
const cell = (c) => Number(c.replace(/[$\\, ]/g, ''));

/** 五数 d になる N 人のデータを、かたよりを変えていくつも作る */
function datasets(d, N) {
  const h = N / 4;
  const out = [];
  for (let bits = 0; bits < 16; bits++)
    for (const gap of [0, 1]) {
      const xs = [];
      for (let k = 0; k < 4; k++) {
        const fillWith = d[k + ((bits >> k) & 1)];
        for (let i = 0; i < h; i++) xs.push(i === 0 ? d[k] : i === h - 1 ? d[k + 1] : fillWith);
      }
      if (gap) {
        // 中央値・第3四分位数の点数の人がいない場合
        for (const k of [2, 3]) {
          xs.forEach((x, i) => {
            if (x === d[k]) xs[i] = i < k * h ? x - 1 : x + 1;
          });
        }
      }
      xs.sort((a, b) => a - b);
      assert.deepEqual(five(xs), d);
      out.push(xs);
    }
  return out;
}

/** 図の箱ひげ図から五数を読む */
function readBox(fig) {
  // 目盛りの数字と位置の対応
  const ticks = fig.labels.filter((l) => /^\d+$/.test(l.t)).map((l) => [l.x, +l.t]);
  const [[x0, v0], [x1, v1]] = [ticks[0], ticks.at(-1)];
  const read = (x) => Math.round(v0 + ((x - x0) * (v1 - v0)) / (x1 - x0));
  const segs = [...fig.svg.matchAll(/<path class="f-line" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  const boxes = [...fig.svg.matchAll(/<rect class="f-box[^"]*" x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  return boxes.map(([x, y, w, ht]) => {
    const mine = segs.filter((s) => Math.min(s[1], s[3]) >= y - 1 && Math.max(s[1], s[3]) <= y + ht + 1);
    const xs = mine.flatMap((s) => [s[0], s[2]]);
    const mid = [...fig.svg.matchAll(/<path class="f-(?:main|med)[^"]*" d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/g)].map((m) => m.slice(1).map(Number)).find((s) => s[0] === s[2] && Math.abs(Math.min(s[1], s[3]) - y) < 1);
    return [Math.min(...xs, x), x, mid ? mid[0] : NaN, x + w, Math.max(...xs, x + w)].map(read);
  });
}

const checks = {
  D01(p, lv, vals, text) {
    if (lv === 1) {
      const xs = listIn(p.q);
      assert.equal(xs.length, Number(text.match(/次の (\d+) 個/)[1]));
      const f = five(xs);
      return assert.deepEqual(vals, [f[1], f[2], f[3], f[3] - f[1]]);
    }
    const { A, B } = p.v;
    assert.deepEqual(readBox(p.fig), [A, B], '図がデータと合わない');
    const N = Number(text.match(/どちらも (\d+) 人/)[1]);
    const S = { A: datasets(A, N), B: datasets(B, N) };
    const F = { A, B };
    const iqr = (n) => F[n][3] - F[n][1];
    const rng = (n) => F[n][4] - F[n][0];
    const count = (xs, lo, hi = Infinity) => xs.filter((x) => x >= lo && x <= hi).length;
    return onlyOne(p, (t) =>
      dispatch(t.replace(/\$|\\mathrm\{([AB])\}/g, '$1'), [
        [/^四分位範囲は、([AB])組より ([AB])組のほうが大きい/, (a, b) => iqr(a) < iqr(b)],
        [/^範囲は、([AB])組より ([AB])組のほうが大きい/, (a, b) => rng(a) < rng(b)],
        [/^([AB])組では、(\d+) 点以上の生徒が (\d+) 人以上いる/, (n, k, m) => S[n].every((xs) => count(xs, +k) >= +m)],
        [/^どちらの組にも、(\d+) 点以上の生徒が (\d+) 人以上いる/, (k, m) => ['A', 'B'].every((n) => S[n].every((xs) => count(xs, +k) >= +m))],
        [/^平均点は、([AB])組より ([AB])組のほうが高い/, (a, b) => Math.max(...S[a].map(mean)) < Math.min(...S[b].map(mean))],
        [/^([AB])組には、得点が (\d+) 点の生徒が必ずいる/, (n, k) => S[n].every((xs) => xs.includes(+k))],
        [/^([AB])組で、(\d+) 点から (\d+) 点の生徒は、(\d+) 点から (\d+) 点の生徒より多い/, (n, a, b, c, d) => S[n].every((xs) => count(xs, +a, +b) > count(xs, +c, +d))],
      ]),
    );
  },
  D02(p, lv, vals, text) {
    if (lv === 1) {
      const [, a, b] = text.match(/Q_1=(\d+), Q_3=(\d+)/).map(Number);
      return assert.deepEqual(vals, [a - 1.5 * (b - a), b + 1.5 * (b - a)]);
    }
    const xs = listIn(p.q);
    const f = five(xs);
    const w = f[3] - f[1];
    const out = xs.filter((x) => x <= f[1] - 1.5 * w || x >= f[3] + 1.5 * w).length;
    return assert.deepEqual(vals, [f[1], f[3], out]);
  },
  D03(p, lv, vals, text) {
    if (lv === 1) {
      const xs = listIn(p.q);
      return allHold(p, vals, { xbar: mean(xs), s: Math.sqrt(variance(xs)) });
    }
    const [, a, ma, va, b, mb, vb, n] = text.match(/A グループ (\d+) 人の得点は平均 (\d+)、分散 (\d+)、B グループ (\d+) 人の得点は平均 (\d+)、分散 (\d+) である。全体の (\d+) 人/).map(Number);
    assert.equal(a + b, n);
    // 平均と分散が決まった値になるデータを実際に作って、合わせて計算する
    const make = (k, m, v) => (k % 2 ? null : range(1, k).map((i) => m + (i % 2 ? 1 : -1) * Math.sqrt(v)));
    const make3 = (k, m, v) => [...range(1, k - 1).map((i) => m + (i % 2 ? 1 : -1) * Math.sqrt((v * k) / (k - 1))), m];
    const xs = [...(make(a, ma, va) || make3(a, ma, va)), ...(make(b, mb, vb) || make3(b, mb, vb))];
    near(mean(xs), vals[0]);
    return near(variance(xs), vals[1]);
  },
  D04(p, lv, vals, text) {
    dispatch(text, [
      [
        /^次の散布図/,
        () => {
          const pts = [...p.fig.svg.matchAll(/<circle class="f-dot" cx="([\d.]+)" cy="([\d.]+)"/g)].map((m) => [+m[1], -m[2]]);
          assert.ok(pts.length >= 12);
          const c = corr(pts.map((q) => q[0]), pts.map((q) => q[1]));
          const best = p.options.map((o) => [Math.abs(val(o.t.replace(/\$/g, '')) - c), o.t]).sort((x, y) => x[0] - y[0]);
          assert.ok(best[1][0] - best[0][0] > 0.2, '一番近い値がはっきりしない');
          onlyOne(p, (t) => t === best[0][1]);
        },
      ],
      [/x の分散が (\d+)、y の分散が (\d+)、共分散が (-?\d+)/, (a, b, c) => allHold(p, vals, { r: c / Math.sqrt(a * b) })],
      [/x の標準偏差が (\d+)、y の標準偏差が (\d+)、共分散が (-?\d+)/, (a, b, c) => allHold(p, vals, { r: c / (a * b) })],
      [
        /^5人の小テスト/,
        () => {
          const [xs, ys] = p.fig.table.map((r) => r.slice(1).map(cell));
          assert.equal(xs.length, 5);
          allHold(p, vals, { s_xy: cov(xs, ys), r: corr(xs, ys) });
        },
      ],
    ]);
  },
  D05(p, lv, vals, text) {
    // 条件に合うデータを実際に作り、変換してから計算する
    const two = (m, s) => [m - s, m + s];
    dispatch(p.q, [
      [
        /平均が \$(-?\d+)\$、標準偏差が \$(\d+)\$ である。\$y=(.*?)\$ で定まる/,
        (m, s, e) => {
          const y = two(+m, +s).map((x) => val(e, { x }));
          allHold(p, vals, { ybar: mean(y), s_y: Math.sqrt(variance(y)) });
        },
      ],
      [
        /から \$u=(.*?)\$ として変量 \$u\$ をつくると、\$u\$ の平均は \$(-?\d+)\$、分散は \$(\d+)\$ だった/,
        (e, m, v) => {
          const xs = two(vals[0], vals[1]);
          const u = xs.map((x) => val(e, { x }));
          near(mean(u), +m);
          near(variance(u), +v);
        },
      ],
      [
        /の共分散は \$(-?\d+)\$、相関係数は \$(.*?)\$ である。\$z=(.*?),\\ w=(.*?)\$ とするとき/,
        (c, r, z, w) => {
          // x の標準偏差を 1 とし、共分散と相関係数が合う 4 点をつくる
          const [C, R] = [+c, val(r)];
          const sy = C / R;
          const xs = [1, 1, -1, -1];
          const ys = [1, -1, 1, -1].map((e, i) => sy * (R * xs[i] + Math.sqrt(1 - R * R) * e));
          near(cov(xs, ys), C);
          near(corr(xs, ys), R);
          const [zs, ws] = [xs.map((x) => val(z, { x })), ys.map((y) => val(w, { y }))];
          const lines = fill(p, vals)[0].split(',\\quad ');
          const num = lines.map((l) => val(l.slice(l.indexOf('=') + 1)));
          near(cov(zs, ws), num[0]);
          near(corr(zs, ws), num[1]);
        },
      ],
    ]);
  },
  D06(p, lv, vals, text) {
    const n = Number(text.match(/(\d+) (?:人に|回予想)/)[1]);
    const k = Number(text.match(/(\d+) (?:人が「|回当てた)/)[1]);
    const C = (a, b) => range(1, b).reduce((x, i) => (x * (a - b + i)) / i, 1);
    const pmf = (j) => C(n, j) / 2 ** n;
    assert.ok(k > n / 2);
    if (lv === 1) {
      const pr = Number(text.match(/確率は約 (\d+)\\%/)[1]);
      const small = pr < 5;
      return onlyOne(p, (t) => (small ? /^仮定は正しくないと考え、.*判断してよい。$/ : /^仮定は否定できず、.*判断できない。$/).test(t));
    }
    const [js, cs] = p.fig.table.map((r) => r.slice(1).map(cell));
    // 表の回数が、理論値と大きくちがわないこと
    js.forEach((j, i) => assert.ok(Math.abs(cs[i] - 1000 * pmf(j)) <= 0.1 * 1000 * pmf(j) + 1, `表の ${j} 枚の回数`));
    assert.ok(js.at(-1) < n && 1000 * range(js.at(-1) + 1, n).reduce((s, j) => s + pmf(j), 0) < 0.8, '省略した枚数の回数が無視できない');
    const total = sum(cs.filter((_, i) => js[i] >= k));
    assert.ok(Math.abs(total - 50) >= 4, '基準に近すぎる');
    return onlyOne(p, (t) => {
      const m = t.replace(/\$/g, '').match(/^確率は約 ([\d.]+)。基準より(小さい|大きい)ので、.*(判断してよい|判断できない)。$/);
      return Math.abs(m[1] - total / 1000) < 1e-9 && (m[2] === '小さい') === total < 50 && (m[3] === '判断してよい') === total < 50;
    });
  },
};

verifyUnit('D', checks);
