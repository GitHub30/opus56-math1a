// 単元ごとの検算の共通部分。check(p, lv, vals, tex) は、まちがいがあれば例外を投げる。
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../js/core/rng.js';
import { compile, grade } from '../../js/core/problem.js';
import { UNITS } from '../../js/skills/index.js';
import { gcd } from './ev.mjs';

/** 問題文を、記号を読みやすくした1行の文にする */
export const plain = (q) =>
  q
    .replace(/\\mathrm\{([^{}]*)\}/g, '$1')
    .replace(/\\mathrm ?([A-Z])/g, '$1')
    .replace(/\\text\{([^{}]*)\}/g, '$1')
    .replace(/\$|\*\*/g, '')
    .replace(/\^\\circ/g, '°')
    .replace(/\\triangle\s?/g, '△')
    .replace(/\\angle\s?/g, '∠')
    .replace(/\\leqq\s?/g, '≦')
    .replace(/\\geqq\s?/g, '≧')
    .replace(/\\ /g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** 解答欄に値を入れた TeX（値はかっこでくくる） */
export function fill(p, vals) {
  let i = 0;
  return p.lines.map((line) => line.map((x) => (typeof x === 'string' ? x : `{(${vals[i++]})}`)).join(''));
}

/** 正規表現の一覧から、問題文に合うものを探して実行する。どれにも合わなければ失敗 */
export function dispatch(text, table) {
  for (const [re, fn] of table) {
    const m = text.match(re);
    if (m) return fn(...m.slice(1), m);
  }
  throw new Error(`検算が用意されていない問題文: ${text}`);
}

/** √ の中に平方数の約数が残っていないか、分数が約分できないか */
function checkForm(p) {
  p.lines.forEach((line) => {
    const t = line.map((x) => (typeof x === 'string' ? x : `[${x.value}]`)).join('');
    for (const m of t.matchAll(/\\sqrt\{\[(\d+)\]\}/g)) {
      const n = Number(m[1]);
      assert.ok(n > 1, `√${n}: ${t}`);
      for (let k = 2; k * k <= n; k++) assert.ok(n % (k * k), `√ の中が簡単になっていない: ${t}`);
    }
    for (const m of t.matchAll(/\\dfrac\{((?:[^{}]|\{[^{}]*\})*)\}\{\[(\d+)\]\}/g)) {
      const den = Number(m[2]);
      assert.ok(den > 1, `分母が ${den}: ${t}`);
      const terms = m[1].replace(/\\sqrt\{[^{}]*\}/g, 'R').split(/(?=[+-]|\\pm)/).filter(Boolean);
      const cs = terms.map((x) => (x.match(/\[(-?\d+)\]/) ? Math.abs(Number(x.match(/\[(-?\d+)\]/)[1])) : 1));
      assert.equal(cs.reduce(gcd, den), 1, `約分できる: ${t}`);
    }
  });
}

export function verifyUnit(uid, checks, { n = 260, free = [] } = {}) {
  const unit = UNITS.find((u) => u.id === uid);
  for (const s of unit.skills)
    for (const lv of [1, 2])
      test(`${s.id} ${s.title} lv${lv}`, () => {
        const check = checks[s.id];
        assert.ok(check, `${s.id} の検算がない`);
        const done = new Set();
        for (let seed = 1; seed <= n; seed++) {
          const R = makeRng(seed * 104729 + lv * 31);
          const p = compile(s.gen(R, lv), R);
          const id = p.q + JSON.stringify(p.key || p.options.map((o) => o.t)) + JSON.stringify(p.fig || 0);
          if (done.has(id)) continue;
          done.add(id);
          try {
            assert.ok(p.sol.length, '解説がない');
            if (p.kind === 'pick') {
              assert.equal(p.options.filter((o) => o.ok).length, 1, '正解は1つ');
              assert.equal(new Set(p.options.map((o) => o.t)).size, p.options.length, '同じ選択肢がある');
              assert.ok(p.options.length >= 3, '選択肢が少ない');
              assert.ok(grade(p, p.answer).ok);
              check(p, lv, null, plain(p.q));
            } else {
              const vals = p.groups.map((g) => g.value);
              checkForm(p);
              check(p, lv, vals, plain(p.q));
              assert.ok(grade(p, p.key).ok);
              for (const t of p.traps) {
                assert.ok(t.msg, '指摘がない');
                assert.ok(!grade(p, t.chars).ok, `誤答として登録した答えが正解になっている: ${t.chars.join('')}`);
              }
              const read = (chars) => p.groups.map((g) => Number(chars.slice(g.start, g.start + g.len).join('')));
              for (const a of p.alts) check(p, lv, read(a), plain(p.q));
              // 検算そのものの検査: わざとまちがえた答えは、必ず見やぶれること
              for (const t of p.traps) mustFail(check, p, lv, read(t.chars));
              if (done.size <= 25) vals.forEach((v, i) => mustFail(check, p, lv, vals.map((x, j) => (j === i ? v + 1 : x))));
              if (free.includes(s.id)) checkOrder(p, lv, vals, check);
            }
          } catch (e) {
            e.message = `[${s.id} lv${lv} seed=${seed}] ${e.message}\n問題: ${p.q}\n解答: ${p.kind === 'pick' ? p.options[p.answer].t : fill(p, p.groups.map((g) => g.value)).join(' / ')}`;
            throw e;
          }
        }
      });
}

function mustFail(check, p, lv, vals) {
  let caught = false;
  try {
    check(p, lv, vals, plain(p.q));
  } catch (e) {
    // 検算がこわれて止まっただけのものは、見やぶったことにしない
    if (e.code !== 'ERR_ASSERTION') throw e;
    caught = true;
  }
  assert.ok(caught, `検算がまちがいを見のがした: ${vals}`);
}

/** 選択式の検算。judge(選択肢の文) が正しいと答えるものが、正解の1つだけであること */
export function onlyOne(p, judge) {
  p.options.forEach((o) => assert.equal(!!judge(o.t), o.ok, `選択肢「${o.t}」の正誤がちがう`));
}

/** 数を並べかえても正しい式になるなら（因数の順番ちがいなど）、それも正解として採点されるか */
function checkOrder(p, lv, vals, check) {
  const seen = new Set();
  const go = (rest, acc) => {
    if (!rest.length) {
      const id = acc.join();
      if (seen.has(id)) return;
      seen.add(id);
      if (acc.some((v, i) => String(v).length !== p.groups[i].len)) return;
      let ok = true;
      try {
        check(p, lv, acc, plain(p.q));
      } catch {
        ok = false;
      }
      if (ok) assert.ok(grade(p, acc.flatMap((v) => [...String(v)])).ok, `正しい並べかえが不正解になる: ${acc}`);
      return;
    }
    rest.forEach((v, i) => go([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, v]));
  };
  if (vals.length <= 5) go(vals, []);
}
