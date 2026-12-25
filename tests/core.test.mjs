// ルート計算・復習間隔・診断・保存の検査
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKILLS, byId } from '../js/skills/index.js';
import { targets, closure, remaining, todayPlan, perDay, nextPace, minutes, basePace } from '../js/core/route.js';
import { learned, skipAll, reviewed, dueList, nextDue, reviewsWithin, STEPS } from '../js/core/srs.js';
import * as dx from '../js/core/diagnose.js';
import { parseDay, isoDay, dayText, minText, today, studyDay } from '../js/core/day.js';
import { clean, blank } from '../js/core/store.js';
import { makeRng } from '../js/core/rng.js';
import * as drill from '../js/core/drill.js';
import { wrapEq } from '../js/lib/tex.js';

const goal = (o = {}) => ({ range: 'kyotsu', units: [], express: false, again: false, date: null, ...o });

test('ルートは前提が必ず先に来る', () => {
  for (const g of [goal(), goal({ range: 'all' }), goal({ express: true }), goal({ range: 'all', express: true }), ...'NSQTDCPGZ'.split('').flatMap((u) => [goal({ range: 'units', units: [u] }), goal({ range: 'units', units: [u], express: true })])]) {
    const list = targets(g);
    assert.ok(list.length);
    list.forEach((id, i) => byId[id].req.forEach((q) => assert.ok(list.indexOf(q) >= 0 && list.indexOf(q) < i, `${id} の前提 ${q}`)));
  }
  assert.equal(targets(goal({ range: 'all' })).length, 70);
  assert.equal(targets(goal()).length, 64);
  assert.ok(targets(goal()).every((id) => byId[id].u !== 'Z'));
  assert.ok(targets(goal({ range: 'all', express: true })).every((id) => byId[id].core));
  // 2次関数だけを選んでも、数と式の前提が入る
  const q = targets(goal({ range: 'units', units: ['Q'] }));
  assert.ok(['N01', 'N03', 'N05', 'N09'].every((id) => q.includes(id)) && !q.includes('N10') && q.includes('Q10'));
});

test('習得した駅は残りから消える', () => {
  assert.deepEqual(remaining(goal(), { N01: { st: 'done' }, N02: { st: 'skip' }, N03: { ok: 1, ng: 0 } }).slice(0, 2), ['N03', 'N04']);
});

test('復習の間隔', () => {
  let r = learned({ ok: 2, ng: 0 }, 100);
  assert.deepEqual([r.st, r.due], ['done', 101]);
  const seen = [];
  for (let day = r.due, i = 0; i < 7; i++) {
    const prev = day;
    r = reviewed(r, true, day);
    day = r.due;
    seen.push(day - prev);
  }
  assert.deepEqual(seen, [3, 7, 16, 35, 90, 90, 90]);
  r = reviewed({ ...r, box: 4 }, false, 500);
  assert.deepEqual([r.st, r.box, r.due], ['done', 2, 501]);
  // 診断で通過した駅は、日を分けて確かめる。まちがえたら、学ぶ駅に戻る
  const all = SKILLS.map((x) => x.id);
  for (const [n, days] of [[1, null], [5, 3], [44, 23], [64, null], [70, 1], [0, 10]]) {
    const sk = { N01: { ok: 1, ng: 2 } };
    const per = skipAll(sk, all.slice(0, n), 100, days);
    const due = all.slice(0, n).map((id) => sk[id].due);
    const count = Object.values(due.reduce((m, d) => ({ ...m, [d]: (m[d] || 0) + 1 }), {}));
    assert.ok(due.every((d) => d >= 102 && d <= 116) && (!days || days < 4 || due.every((d) => d < 100 + days)), `${n}駅 ${days}日: ${due}`);
    assert.ok(count.every((c) => c <= per), `1日に${Math.max(...count)}問`);
    if (n) assert.deepEqual([sk.N01.ok, sk.N01.ng, sk.N01.st], [1, 2, 'skip']);
  }
  const s = { ok: 1, ng: 0, st: 'skip', box: 1, due: 103, at: 100 };
  assert.deepEqual(reviewed(s, false, 103), { ok: 1, ng: 0 });
  assert.equal(reviewed(s, true, 103).st, 'done');
  const sk = { A: { st: 'done', due: 5, box: 1 }, B: { st: 'done', due: 3, box: 0 }, C: { ok: 1 }, D: { st: 'skip', due: 9, box: 1 }, E: { st: 'done', due: 9, box: 1 } };
  assert.deepEqual(dueList(sk, 5), ['B', 'A']);
  assert.deepEqual(nextDue(sk, 5), { day: 9, n: 2 });
  assert.equal(nextDue({}, 5), null);
  assert.deepEqual([0, 1, 4, 11, 27].map(reviewsWithin), [0, 1, 2, 3, 4]);
  assert.equal(STEPS.length, 6);
});

test('1日の予定は、試験日に間に合う量になる', () => {
  // 毎日、予定どおりに進めると、復習用の日を残して終わる
  for (const [days, g] of [[23, goal()], [10, goal({ express: true })], [3, goal()], [60, goal({ range: 'all' })], [1, goal({ range: 'units', units: ['D'] })]]) {
    const state = { goal: g, skills: {} };
    let d = 0;
    for (; d < days && remaining(g, state.skills).length; d++) {
      const { next, got } = todayPlan(state, 1000 + d, days - d);
      assert.equal(got.length, 0);
      assert.ok(next.length, '予定がない日がある');
      next.forEach((id) => (state.skills[id] = learned({}, 1000 + d)));
      // 終えたあとも予定の駅数は変わらず、「今日の分は終わり」になる
      const after = todayPlan(state, 1000 + d, days - d);
      assert.deepEqual([after.got.length, after.next.length], [next.length, 0]);
    }
    assert.equal(remaining(g, state.skills).length, 0, `${days}日で終わらない`);
  }
  assert.equal(todayPlan({ goal: goal(), skills: {} }, 1000, null).next.length, 3);
});

test('時間の見積もり', () => {
  const ids = targets(goal());
  assert.ok(minutes(ids, 1) > 200 && minutes(ids, 1) < 400);
  // 復習もふくむので、単純に割った値より多く、2倍までにはならない
  const plain = minutes(ids, 1) / 23;
  assert.ok(perDay(ids, 1, 23) > plain && perDay(ids, 1, 23) < plain * 2.2);
  assert.equal(perDay([], 1, 23), 0);
  assert.ok(basePace(goal()) > basePace(goal({ again: true })));
  // 予定どおりの速さなら変わらず、速ければ短くなり、極端な値でも範囲をこえない
  assert.ok(Math.abs(nextPace(1, 'N01', byId.N01.min * 6e4) - 1) < 1e-9);
  assert.ok(nextPace(1, 'N01', 1000) < 1 && nextPace(1, 'N01', 1e9) > 1);
  let p = 1;
  for (let i = 0; i < 200; i++) p = nextPace(p, 'N01', 1e9);
  assert.ok(p <= 2.5);
});

/** 模擬の生徒に診断を受けさせる。slip はうっかりまちがえる確率、luck はできないのに当たる確率 */
function run(ids, knows, R, slip = 0, luck = 0) {
  let st = dx.begin(ids);
  for (let id = dx.next(st); id; id = dx.next(st)) {
    assert.ok(!st.log.some((l) => l.id === id), '同じ駅を2回きいた');
    st = dx.answer(st, id, knows(id) ? R.next() >= slip : R.next() < luck);
    assert.ok(st.log.length <= dx.MAX_Q);
    assert.equal(new Set([...st.yes, ...st.no]).size, st.yes.length + st.no.length);
  }
  return st;
}

test('診断: 解くのに使う駅は、必ず先に学ぶ駅の中にある', () => {
  for (const [id, us] of Object.entries(dx.USES)) {
    const before = closure([id]);
    us.forEach((u) => assert.ok(u !== id && before.has(u), `${id} が使う ${u}`));
  }
});

test('診断: 全部できる人・何もできない人', () => {
  const ids = targets(goal());
  const R = makeRng(1);
  const all = run(ids, () => true, R);
  assert.ok(all.yes.length >= 35, `全部できる人の通過 ${all.yes.length}`);
  assert.equal(all.no.length, 0);
  const none = run(ids, () => false, R);
  assert.equal(none.yes.length, 0);
  assert.ok(none.log.length <= 12, `何もできない人の問題数 ${none.log.length}`);
  if (process.env.SHOW) console.log('all', all.yes.length, all.log.length, minutes(all.yes, 1), all.log.map((l) => l.id).join(' '), '\nnone', none.log.length, none.log.map((l) => l.id).join(' '));
});

test('診断: 途中まで習った人では、できない駅を通過にせず、時間が短くなる', () => {
  const ids = targets(goal());
  const N = 300;
  // [できる駅の割合の下限, 上限, うっかり, まぐれ, 1問あたりに短縮したい分数]
  for (const [lo, hi, slip, luck, want] of [[0.45, 0.95, 0, 0, 3], [0.45, 0.95, 0.08, 0.05, 3], [0.8, 1, 0.05, 0.05, 5], [0.1, 0.5, 0.05, 0.05, 1.2]]) {
    const t = { asked: 0, saved: 0, truth: 0, bad: 0, pass: 0 };
    for (let seed = 1; seed <= N; seed++) {
      const R = makeRng(seed * 77);
      // 解くのに使う駅がそろっている駅だけを、ある確率で「できる」とする
      const q = lo + R.next() * (hi - lo);
      const know = new Set();
      SKILLS.forEach((s) => (dx.USES[s.id] || []).every((r) => know.has(r)) && R.next() < q && know.add(s.id));
      const st = run(ids, (id) => know.has(id), R, slip, luck);
      t.asked += st.log.length;
      t.saved += minutes(st.yes.filter((id) => know.has(id)), 1);
      t.truth += minutes(ids.filter((id) => know.has(id)), 1);
      t.pass += st.yes.length;
      t.bad += st.yes.filter((id) => !know.has(id)).length;
    }
    if (process.env.SHOW) console.log({ lo, hi, slip, luck, asked: t.asked / N, saved: t.saved / N, rate: t.saved / t.truth, pass: t.pass / N, bad: t.bad / N });
    if (!luck) assert.equal(t.bad, 0, 'できない駅を通過にした');
    assert.ok(t.bad / N < 1, `できない駅を通過にした数 1人あたり${(t.bad / N).toFixed(2)}駅`);
    assert.ok(t.saved / t.asked > want, `1問あたりの短縮 ${(t.saved / t.asked).toFixed(1)}分`);
  }
});

test('日付と時間の表示', () => {
  assert.equal(isoDay(parseDay('2027-01-17')), '2027-01-17');
  assert.equal(dayText(parseDay('2027-01-17')), '1月17日(日)');
  assert.deepEqual(['2027-02-30', '2027-1-7', '', null, 'abc'].map(parseDay), [null, null, null, null, null]);
  assert.deepEqual([0.2, 5.4, 59.4, 60, 61, 92, 118].map(minText), ['1分', '5分', '59分', '1時間', '1時間', '1時間30分', '2時間']);
  const night = new Date(2026, 11, 26, 1, 30).getTime();
  assert.equal(today(night) - studyDay(night), 1);
  assert.equal(today(night + 4 * 36e5), studyDay(night + 4 * 36e5));
});

test('保存データの読み込み', () => {
  for (const bad of [null, 1, 'x', [], {}, { goal: 5, skills: [1], days: 'a', pace: 'fast' }, { goal: { range: 'units', units: ['X'] } }, { skills: { __proto__: { st: 'done' }, toString: { st: 'done' }, ZZZ: { st: 'done' } } }]) assert.deepEqual(clean(bad), blank());
  const s = clean({
    v: 1,
    goal: { range: 'units', units: ['Q', 'bad', 'N'], express: true, again: true, date: '2027-01-17', evil: 1 },
    skills: { Q01: { st: 'done', box: 99, due: 20000, at: 19999, ok: 3, ng: -1, html: '<b>' }, N01: { ok: 1 } },
    days: { 20000: { ms: 1000, n: 2 }, x: {} },
    pace: 1.2,
    first: 'drill',
    theme: 'dark',
    check: { pool: ['Q01', 'no'], yes: ['Q01'], no: [], log: [{ id: 'Q01', ok: true }, { id: 'no' }] },
  });
  assert.deepEqual(s, {
    v: 1,
    goal: { range: 'units', units: ['N', 'Q'], express: true, again: true, date: '2027-01-17' },
    skills: { Q01: { ok: 3, ng: 0, st: 'done', box: 0, due: 20000, at: 19999 }, N01: { ok: 1, ng: 0 } },
    days: { 20000: { ms: 1000, n: 2 } },
    pace: 1.2,
    first: 'drill',
    theme: 'dark',
    check: { pool: ['Q01'], yes: ['Q01'], no: [], log: [{ id: 'Q01', ok: true }] },
  });
  assert.deepEqual(clean(JSON.parse(JSON.stringify(s))), s);
});

test('練習: 2問つづけて正解で習得。標準で2回まちがえたら基本に戻る', () => {
  const go = (s) => [...s].reduce((d, c) => drill.step(d, c === 'o'), drill.begin());
  assert.ok(drill.cleared(go('oo')) && !drill.cleared(go('oxo')) && drill.cleared(go('oxoo')) && drill.cleared(go('xxxoo')));
  assert.deepEqual(['', 'o', 'x', 'ox', 'oxx', 'oxxo'].map((s) => go(s).lv), [1, 2, 1, 2, 1, 2]);
  const f = (s, lv, seed) => drill.face(drill.makeProblem(s.id, lv, seed));
  for (const s of SKILLS) for (const lv of [1, 2]) assert.notEqual(f(s, lv, drill.freshSeed(s.id, lv, 5)), f(s, lv, 5), `${s.id} lv${lv} は毎回同じ問題になる`);
});

test('長い数式の折り返し: 「=」でそろえ、2つの式の並びは行を分ける', () => {
  assert.equal(wrapEq('x=1'), 'x=1');
  assert.equal(wrapEq('D=k^2-4(-4k-15)=k^2+16k+60=0'), String.raw`\begin{aligned}D&=k^2-4(-4k-15)=k^2+16k+60\\[3pt]&=0\end{aligned}`);
  assert.equal(
    wrapEq(String.raw`\mathrm{AH}=\dfrac{h}{\tan30^\circ}=\sqrt3h,\quad\mathrm{BH}=\dfrac{h}{\tan60^\circ}=\dfrac{h}{\sqrt3}`),
    String.raw`\begin{aligned}\mathrm{AH}&=\dfrac{h}{\tan30^\circ}=\sqrt3h\\[7pt]\mathrm{BH}&=\dfrac{h}{\tan60^\circ}=\dfrac{h}{\sqrt3}\end{aligned}`,
  );
});
