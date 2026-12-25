// 教材全体のつくりの検査。数式の書きまちがい、前提の順序、文の体裁など。
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadKatex } from '../tools/node-katex.mjs';
import { makeRng } from '../js/core/rng.js';
import { compile } from '../js/core/problem.js';
import { UNITS, SKILLS, byId } from '../js/skills/index.js';

await loadKatex();
const { rich, keyHtml, figHtml, markTex, tex } = await import('../js/lib/tex.js');

/** 数式の誤りがあると例外になる。KaTeX の赤い表示（katex-error）も見つける */
function renders(html, where) {
  assert.ok(!html.includes('katex-error'), `${where}: 数式が読めない`);
  const text = html.replace(/<span class="katex-mathml">.*?<\/math><\/span>/gs, '').replace(/<[^>]*>/g, '');
  assert.ok(!/undefined|NaN|\[object|\$/.test(text), `${where}: ${text.slice(0, 160)}`);
}

test('スキルの番号・前提・必須項目', () => {
  const ids = SKILLS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, '番号が重なっている');
  assert.equal(SKILLS.length, 70);
  SKILLS.forEach((s, i) => {
    assert.ok(s.id.startsWith(s.u), s.id);
    assert.ok(s.title && s.short && s.key.length && s.how.length && s.miss, `${s.id} の項目が足りない`);
    assert.ok(s.min >= 2 && s.min <= 10 && typeof s.core === 'boolean', s.id);
    s.req.forEach((q) => {
      assert.ok(byId[q], `${s.id} の前提 ${q} がない`);
      assert.ok(ids.indexOf(q) < i, `${s.id} の前提 ${q} が後ろにある`);
      assert.ok(!s.core || byId[q].core, `基礎の ${s.id} が、基礎でない ${q} を前提にしている`);
    });
  });
  assert.deepEqual(UNITS.map((u) => u.id), ['N', 'S', 'Q', 'T', 'D', 'C', 'P', 'G', 'Z']);
});

for (const u of UNITS)
  test(`${u.name} の要点・問題・解説が表示できる`, () => {
    for (const s of u.skills) {
      s.key.forEach((k) => renders(keyHtml(k), `${s.id} 要点`));
      if (s.keyFig) renders(figHtml(s.keyFig()), `${s.id} 要点の図`);
      [...s.how, s.miss, s.title, s.short].forEach((t) => renders(rich(t), `${s.id} 解き方`));
      for (const lv of [1, 2])
        for (let seed = 1; seed <= 40; seed++) {
          const R = makeRng(seed * 7919 + lv);
          const p = compile(s.gen(R, lv), R);
          const at = `${s.id} lv${lv} seed${seed}`;
          renders(rich(p.q), at);
          p.sol.forEach((t) => renders(rich(t), `${at} 解説`));
          if (p.fig) renders(figHtml(p.fig), `${at} 図`);
          if (p.solFig) renders(figHtml(p.solFig), `${at} 解説の図`);
          if (p.kind === 'pick') p.options.forEach((o) => [o.t, o.why || ''].forEach((t) => renders(rich(t), `${at} 選択肢`)));
          else {
            p.traps.forEach((t) => renders(rich(t.msg), `${at} 指摘`));
            for (const cells of [p.key.map(() => ({ ch: null, cls: '' })), p.key.map((ch) => ({ ch, cls: 'ok' }))])
              p.lines.forEach((l) => renders(tex(markTex(l, cells, p.label), true), `${at} 解答欄`));
          }
        }
    }
  });

/** 数式を、いちばん外側の = で分けて、同じ式が続いているところを返す */
function repeated(t) {
  const out = [];
  for (const m of String(t).matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g))
    for (const line of (m[1] || m[2]).replace(/\\(begin|end)\{aligned\}/g, '').split('\\\\')) {
      let deep = 0;
      const seg = [''];
      for (const c of line) {
        if (c === '{' || c === '(') deep++;
        if (c === '}' || c === ')') deep--;
        if (c === '=' && !deep) seg.push('');
        else seg[seg.length - 1] += c;
      }
      const same = seg.map((x) => x.replace(/\\[dt]frac/g, '\\frac').replace(/\\[,;! ]|\s|&/g, ''));
      if (same.some((x, i) => i && x && x === same[i - 1])) out.push(line);
    }
  return out;
}

test('「= 1/6 = 1/6」のように、同じ式を2回書いていない', () => {
  assert.deepEqual(repeated('$$a=b=b$$ と $x=1$'), ['a=b=b']);
  for (const s of SKILLS)
    for (const lv of [1, 2])
      for (let seed = 1; seed <= 150; seed++) {
        const R = makeRng(seed * 104729 + lv);
        const p = compile(s.gen(R, lv), R);
        const texts = [p.q, ...p.sol, ...(p.traps || []).map((t) => t.msg), ...(p.options || []).map((o) => o.t)];
        texts.forEach((t) => assert.deepEqual(repeated(t), [], `${s.id} lv${lv} seed${seed}`));
      }
});

test('同じ種から同じ問題ができる', () => {
  for (const s of SKILLS) {
    const make = () => {
      const R = makeRng(12345);
      return JSON.stringify({ ...compile(s.gen(R, 2), R), v: null });
    };
    assert.equal(make(), make(), s.id);
  }
});
