// 集合と命題。条件を、たくさんの数で実際に確かめる。
import assert from 'node:assert/strict';
import { verifyUnit, fill, dispatch, onlyOne } from './lib/run.mjs';
import { val, holds, splitTop, range } from './lib/ev.mjs';

const nums = (t) => t.split(/,\\ |,/).map(Number);
const U = range(1, 9);

/** \{…\} の中身 */
const setOf = (q, name) => nums(q.match(new RegExp(`${name}=\\\\\\{([^}]*)\\\\\\}`))[1]);

/** 条件の否定を、文のまま作る */
function negate(s) {
  let m;
  if ((m = s.match(/^すべての実数 \$x\$ について \$(.*)\$$/))) return `ある実数 $x$ について $${flip(m[1])}$`;
  if ((m = s.match(/^ある実数 \$x\$ について \$(.*)\$$/))) return `すべての実数 $x$ について $${flip(m[1])}$`;
  if (s.includes(' または ')) return s.split(' または ').map(negate).join(' かつ ');
  if (s.includes(' かつ ')) return s.split(' かつ ').map(negate).join(' または ');
  if (/の倍数でない$/.test(s)) return s.replace(/でない$/, '');
  if (/の倍数$/.test(s)) return `${s}でない`;
  if (/は偶数$/.test(s)) return s.replace(/偶数$/, '奇数');
  if (/は奇数$/.test(s)) return s.replace(/奇数$/, '偶数');
  m = s.match(/^\$(.*)\$$/);
  if (!m) throw new Error(`否定が作れない: ${s}`);
  return `$${flip(m[1])}$`;
}
const FLIP = { '=': '\\neq', '\\neq': '=', '<': '\\geqq', '\\geqq': '<', '>': '\\leqq', '\\leqq': '>' };
function flip(t) {
  const { parts, ops } = splitTop(t, Object.keys(FLIP).sort((a, b) => b.length - a.length));
  assert.equal(ops.length, 1);
  return `${parts[0]}${FLIP[ops[0]]} ${parts[1]}`;
}
const norm = (s) => s.replace(/\s/g, '');

/** 「$x>1$ かつ $y\leqq2$」や「$m,\ n$ はともに偶数である」を、(x, y) の真偽にする */
function truth(s) {
  let m;
  if ((m = s.match(/^\$(\w),\\ (\w)\$ (はともに|の少なくとも一方は|の一方だけが)(.*?)である$/))) {
    const is = {
      正: (v) => v > 0,
      負: (v) => v < 0,
      '$0$ 以下': (v) => v <= 0,
      偶数: (v) => v % 2 === 0,
      奇数: (v) => v % 2 !== 0,
    }[m[4].trim()];
    assert.ok(is, `読めない条件: ${s}`);
    return (x, y) => {
      const n = [x, y].filter(is).length;
      return { はともに: n === 2, の少なくとも一方は: n >= 1, の一方だけが: n === 1 }[m[3]];
    };
  }
  if ((m = s.match(/^\$mn\$ は(奇数|偶数)である$/))) return (x, y) => (x * y) % 2 !== (m[1] === '偶数' ? 1 : 0) && ((x * y) % 2 === 0) === (m[1] === '偶数');
  if (s.includes(' かつ ')) return ((fs) => (x, y) => fs.every((f) => f(x, y)))(s.split(' かつ ').map(truth));
  if (s.includes(' または ')) return ((fs) => (x, y) => fs.some((f) => f(x, y)))(s.split(' または ').map(truth));
  const t = s.replace(/\$/g, '');
  return (x, y) => holds(t, { x, y });
}

/** S03 の条件 p, q。変数は x, y（整数の問題では m, n） */
function cond(t) {
  const m = t.match(/^(.*?)\\text\{ は(?:ともに)?(偶数|奇数|整数)\}$/);
  if (m) {
    const is = { 偶数: (v) => v % 2 === 0, 奇数: (v) => Math.abs(v % 2) === 1, 整数: (v) => Math.abs(v - Math.round(v)) < 1e-9 }[m[2]];
    const parts = splitTop(m[1].replace(/\\ /g, ' '), [',']).parts;
    return (env) => parts.every((p) => is(val(p, env)));
  }
  const parts = t.split(/\\ \\text\{かつ\}\\ /);
  return (env) => parts.every((p) => holds(p, env));
}
const PLACES = [
  ['四角形ABCDはひし形', '四角形ABCDの対角線は直交する'],
  ['△ABCは正三角形', '△ABCは二等辺三角形'],
  ['△ABCは鋭角三角形', '∠Aは鋭角'],
];
const REAL2 = [];
for (const x of range(-6, 6, 0.5)) for (const y of range(-6, 6, 0.5)) REAL2.push({ x, y });
for (const x of range(-1.2, 1.2, 0.1)) for (const y of range(-1.2, 1.2, 0.1)) REAL2.push({ x, y });
REAL2.push({ x: 1 + Math.SQRT2, y: 1 - Math.SQRT2 });
const INT2 = [];
for (const m of range(-5, 5)) for (const n of range(-5, 5)) INT2.push({ m, n });
const REAL1 = range(-20, 20, 0.25).map((x) => ({ x }));

const checks = {
  S01(p, lv, vals) {
    if (lv === 1) {
      const [A, B] = [setOf(p.q, 'A'), setOf(p.q, 'B')];
      const want = (t) => {
        const f = {
          'A\\cap B': (x) => A.includes(x) && B.includes(x),
          '\\overline{A\\cup B}': (x) => !(A.includes(x) || B.includes(x)),
          '\\overline A\\cap\\overline B': (x) => !A.includes(x) && !B.includes(x),
          '\\overline A\\cap B': (x) => !A.includes(x) && B.includes(x),
          'A\\cap\\overline B': (x) => A.includes(x) && !B.includes(x),
        }[t];
        assert.ok(f, `読めない集合: ${t}`);
        return U.filter(f);
      };
      assert.deepEqual(setOf(p.q, 'U'), U);
      const got = fill(p, vals).map((l) => l.match(/^(.*)=\\\{(.*)\\\}$/));
      return got.forEach((m) => assert.deepEqual(m[2].split(',').map((x) => Number(x.replace(/[^\d-]/g, ''))), want(m[1])));
    }
    const line = (n) => p.q.match(new RegExp(`${n}=\\\\\\{x\\\\mid(.*?)\\\\\\}`))[1];
    const [a, b] = [line('A'), line('B')];
    return fill(p, vals).forEach((l) => {
      const m = l.match(/^(.*?)=\\\{x\\mid (.*)\\\}$/);
      range(-30, 30, 0.25).forEach((x) => {
        const [A, B] = [holds(a, { x }), holds(b, { x })];
        const w = { 'A\\cap B': A && B, 'A\\cup B': A || B, 'A\\cap\\overline B': A && !B, '\\overline A\\cap B': !A && B }[m[1]];
        assert.equal(holds(m[2], { x }), w, `${m[1]} x=${x}`);
      });
    });
  },
  S02(p, lv, vals, text) {
    if (lv === 1) {
      const m = p.q.match(/^命題「(.*?) ならば (.*?)」の\*\*(逆|裏|対偶)\*\*はどれか。/);
      const [P, Q] = [m[1], m[2]];
      const [a, b] = { 逆: [Q, P], 裏: [negate(P), negate(Q)], 対偶: [negate(Q), negate(P)] }[m[3]];
      return onlyOne(p, (t) => norm(t) === norm(`${a} ならば ${b}`));
    }
    const s = p.q.match(/「(.*)」$/)[1];
    if (/^(すべての|ある)/.test(s)) return onlyOne(p, (t) => norm(t) === norm(negate(s)));
    const f = truth(s);
    const pts = /m,/.test(s) ? INT2.map(({ m, n }) => [m, n]) : REAL2.map(({ x, y }) => [x, y]);
    return onlyOne(p, (t) => {
      const g = truth(t);
      return pts.every(([x, y]) => g(x, y) === !f(x, y));
    });
  },
  S03(p, lv, vals, text) {
    const [, a, b] = p.q.match(/p:&\\ (.*?)\\\\ ?q:&\\ (.*?)\\end\{aligned\}/s).map((x) => x.trim());
    let pq;
    let qp;
    if (/ABC|∠A/.test(a)) {
      const strip = (t) => t.replace(/\\text\{(.*)\}/, '$1');
      const hit = PLACES.find((x) => x.includes(strip(a)) && x.includes(strip(b)));
      assert.ok(hit, `図形の条件が表にない: ${a} / ${b}`);
      [pq, qp] = [hit[0] === strip(a), hit[0] === strip(b)];
    } else {
      const [f, g] = [cond(a), cond(b)];
      const pts = /整数とする/.test(text) ? INT2 : /x, y/.test(text) ? REAL2 : REAL1;
      pq = pts.every((e) => !f(e) || g(e));
      qp = pts.every((e) => !g(e) || f(e));
    }
    const want = pq && qp ? '必要十分条件である' : pq ? '十分条件であるが、必要条件ではない' : qp ? '必要条件であるが、十分条件ではない' : '必要条件でも十分条件でもない';
    onlyOne(p, (t) => t === want);
  },
};

verifyUnit('S', checks);
