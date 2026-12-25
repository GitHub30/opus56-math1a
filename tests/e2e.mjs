// 実際のブラウザ（Chromium）で、画面を操作して確かめる。
//   npm install --no-save playwright && npx playwright install chromium
//   npm run e2e            すべて
//   npm run e2e -- 復習    名前に「復習」がつくものだけ
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from '../tools/serve.mjs';
import { makeProblem } from '../js/core/drill.js';
import { studyDay, isoDay } from '../js/core/day.js';
import { SKILLS, UNITS } from '../js/skills/index.js';

const { chromium } = createRequire(import.meta.url)('playwright');
process.env.TZ = 'Asia/Tokyo';

const PHONE = { width: 390, height: 844 };
const SMALL = { width: 360, height: 640 };
const PC = { width: 1280, height: 860 };
const server = await serve(0);
const URL0 = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch();

/** 1つの画面と、よく使う操作 */
async function open(viewport, { dark = false, url = URL0 } = {}) {
  const ctx = await browser.newContext({ viewport, locale: 'ja-JP', timezoneId: 'Asia/Tokyo', colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce', acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(5000);
  const errors = [];
  pg.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text()));
  pg.on('pageerror', (e) => errors.push(e.stack || e.message));
  await pg.goto(url);
  const at = (hash) => pg.evaluate((h) => (location.hash = h), hash).then(() => pg.waitForTimeout(60));
  const store = () => pg.evaluate(() => JSON.parse(localStorage.getItem('math1a-route')));
  const seed = async (o) => {
    await pg.evaluate((s) => { sessionStorage.clear(); localStorage.setItem('math1a-route', JSON.stringify(s)); }, { v: 1, goal: { range: 'kyotsu', units: [], express: false, again: false, date: isoDay(studyDay() + 30) }, skills: {}, days: {}, ...o });
    await pg.goto(`${url}#/`);
    await pg.reload();
    await pg.waitForSelector('html[data-ready]');
  };
  const problem = async () => {
    const [id, lv, s] = (await pg.getAttribute('.prob', 'data-pid')).split('-');
    return { id, lv: Number(lv), ...makeProblem(id, Number(lv), Number(s)) };
  };
  /** 画面のボタンだけで答えて、採点する */
  const solve = async (right = true) => {
    const p = await problem();
    if (p.kind === 'pick') await pg.click(`.opts li:nth-child(${(right ? p.answer : (p.answer + 1) % p.options.length) + 1}) button`);
    else for (const c of right ? p.key : p.key.map((x) => (x === '-' ? '1' : String((Number(x) + 1) % 10)))) await pg.click(`.pad button[aria-label="${c === '-' ? 'マイナス' : c}"]`);
    await pg.click('.dock .btn');
    // 符号ちがいなど、たまたま別の正しい書き方になることがあるので、まちがえる側は画面の判定を返す
    const ok = (await pg.locator('.res.ok').count()) === 1;
    if (right) assert.ok(ok, `${p.id} 標準${p.lv}: 正しい答えが不正解になった`);
    return { ...p, ok };
  };
  const next = () => pg.click('.dock .btn');
  const fits = async (name) => {
    assert.ok((await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${name} が横にはみ出している`);
    const long = await pg.evaluate(() => [...document.querySelectorAll('.dm, .ask, .key')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.dataset.src || e.textContent));
    assert.deepEqual(long, [], `${name} の数式が横にはみ出している`);
  };
  return { ctx, pg, errors, at, store, seed, problem, solve, next, fits };
}

const rec = (st, box, due) => ({ ok: 2, ng: 0, st, box, due, at: due - 3 });

const SCENES = {
  '目標を決めて、1つの駅を習得する': async (v) => {
    const { pg, solve, next, store, fits } = v;
    await fits('はじめの画面');
    await pg.click('text=このルートで始める');
    assert.match(await pg.textContent('.board'), /64駅/);
    await pg.click('text=この駅を学ぶ');
    await fits('要点');
    await pg.click('text=問題を解く');
    assert.equal((await solve(true)).lv, 1);
    await next();
    assert.equal((await solve(true)).lv, 2);
    await next();
    assert.match(await pg.textContent('h1'), /習得しました/);
    await fits('習得');
    const s = await store();
    assert.deepEqual([s.skills.N01.st, s.skills.N01.due], ['done', studyDay() + 1]);
    await pg.click('text=次の駅へ進む');
    assert.match(await pg.textContent('.sign-name'), /因数分解/);
  },
  'まちがえたら解説が出て、連続正解がはじめにもどる': async ({ pg, seed, at, solve, next }) => {
    await seed({});
    await at('#/s/N09/q');
    await solve(true);
    await next();
    assert.equal(await pg.locator('.lamps .on').count(), 1);
    if (!(await solve(false)).ok) {
      assert.equal(await pg.locator('.lamps .on').count(), 0);
      assert.ok((await pg.locator('.sol li').count()) > 0);
      assert.equal(await pg.locator('.right-ans').count(), 1);
    }
    await next();
    await pg.click('text=要点を見る');
    await pg.waitForSelector('dialog.sheet[open]');
    await pg.keyboard.press('Escape');
    await pg.waitForSelector('dialog.sheet', { state: 'detached' });
    await pg.click('text=わからない');
    assert.match(await pg.textContent('.res h2'), /答えを確認/);
  },
  '診断で、できる駅を通過する': async ({ pg, solve, next, store, fits }) => {
    await pg.check('label:has-text("一度習った") input');
    await pg.click('text=診断をはじめる');
    let n = 0;
    for (; (await pg.locator('.prob').count()) && n < 30; n++) {
      await solve(n % 4 !== 3);
      await fits(`診断${n + 1}問目`);
      await next();
    }
    assert.ok(n >= 10 && n <= 20, `${n}問`);
    const s = await store();
    const pass = Object.values(s.skills).filter((r) => r.st === 'skip');
    assert.ok(pass.length >= 10, `${pass.length}駅`);
    assert.ok(pass.every((r) => r.due >= studyDay() + 2));
    assert.equal(s.check, null);
    assert.match(await pg.textContent('h1'), new RegExp(`${pass.length}駅を通過しました`));
    await pg.click('text=ルートを始める');
    assert.match(await pg.textContent('.board'), new RegExp(`${64 - pass.length}駅`));
  },
  '診断は途中でやめても続きからできる': async ({ pg, seed, at, solve, next }) => {
    await seed({});
    await at('#/check');
    await pg.click('text=診断をはじめる');
    await solve(true);
    await next();
    const pid = await pg.getAttribute('.prob', 'data-pid');
    await pg.goto(`${URL0}#/`);
    await pg.reload();
    await pg.click('text=続ける');
    assert.equal(await pg.getAttribute('.prob', 'data-pid'), pid);
  },
  '復習: 正解なら先へ、不正解なら明日へ': async ({ pg, seed, solve, next, store }) => {
    const day = studyDay();
    await seed({ skills: { N01: rec('done', 0, day), Q01: rec('done', 2, day), S01: rec('skip', 1, day) } });
    await pg.click('text=復習する');
    const a = await solve(false);
    await next();
    const b = await solve(true);
    await next();
    const c = await solve(false);
    await next();
    for (let i = 0; (await pg.locator('.prob').count()) && i < 4; i++) {
      await solve(true);
      await next();
    }
    assert.match(await pg.textContent('h1'), /復習が終わりました/);
    const { skills } = await store();
    for (const x of [a, b, c]) {
      if (x.ok) assert.ok(skills[x.id].due > day + 1, x.id);
      else if (x.id === 'S01') assert.equal(skills.S01.st, undefined, '通過した駅は学ぶ駅にもどる');
      else assert.equal(skills[x.id].due, day + 1);
    }
  },
  '実戦テストを解いて採点する': async ({ pg, seed, at, problem, next, fits }) => {
    await seed({});
    await at('#/test');
    await pg.click('text=テストを始める');
    for (let i = 0; i < 8; i++) {
      const p = await problem();
      // 1問目は答えない。残りはキーボードで答える
      if (i) for (const c of p.kind === 'pick' ? [String(p.answer + 1)] : p.key) await pg.keyboard.press(c === '-' ? 'Minus' : `Digit${c}`);
      await fits(`テスト${i + 1}問目`);
      await next();
    }
    assert.match(await pg.textContent('.confirm'), /1問あります/);
    await pg.click('text=採点する');
    assert.equal(await pg.textContent('.score b'), '7');
    await pg.click('.rlist li:first-child summary');
    await fits('テストの結果');
  },
  'キーボードだけで進める。読み込みなおしても続きから': async ({ pg, seed, at, problem }) => {
    await seed({});
    await at('#/s/T06/q');
    const pid = await pg.getAttribute('.prob', 'data-pid');
    await pg.reload();
    assert.equal(await pg.getAttribute('.prob', 'data-pid'), pid);
    for (let i = 0; i < 2; i++) {
      const p = await problem();
      for (const c of p.kind === 'pick' ? [String(p.answer + 1)] : p.key) await pg.keyboard.press(c === '-' ? 'Minus' : `Digit${c}`);
      await pg.keyboard.press('Enter');
      await pg.waitForSelector('.res.ok');
      await pg.waitForFunction(() => document.activeElement.closest('.dock'));
      await pg.keyboard.press('Enter');
      await pg.waitForSelector('.res.ok', { state: 'detached' });
    }
    assert.equal(await pg.locator('.stamp').count(), 1);
  },
  '動かせる図のつまみ': async ({ pg, seed, at }) => {
    await seed({});
    const list = SKILLS.filter((s) => s.widget);
    assert.equal(list.length, 5);
    for (const s of list) {
      await at(`#/s/${s.id}/k`);
      for (const input of await pg.locator('.wd input').all()) {
        await input.focus();
        const seen = new Set([await pg.innerHTML('.wd .fig')]);
        for (const k of ['Home', 'End']) {
          await pg.keyboard.press(k);
          seen.add(await pg.innerHTML('.wd .fig'));
        }
        assert.equal(seen.size, 3, s.id);
      }
    }
  },
  '公式集の検索と絞りこみ': async ({ pg, seed, at, fits }) => {
    await seed({});
    await at('#/book');
    assert.equal(await pg.locator('.card').count(), SKILLS.length);
    await fits('公式集');
    await pg.fill('input[type=search]', '余弦定理');
    assert.ok((await pg.locator('.card').count()) < 5);
    assert.match(await pg.textContent('.card h3'), /余弦定理/);
    await pg.fill('input[type=search]', 'xyzzy');
    assert.equal(await pg.locator('.none').count(), 1);
    await pg.fill('input[type=search]', '');
    await pg.click('.chip:has-text("確率")');
    assert.equal(await pg.locator('.card').count(), UNITS.find((u) => u.id === 'P').skills.length);
  },
  '記録の書き出し・読み込み・消去、画面の色': async ({ pg, seed, at, store }) => {
    await seed({ skills: { N01: rec('done', 1, studyDay() + 3) } });
    await at('#/settings');
    const [file] = await Promise.all([pg.waitForEvent('download'), pg.click('text=書き出す')]);
    const data = readFileSync(await file.path());
    await pg.click('text=すべて消す');
    await pg.click('.confirm .btn.warn');
    await pg.waitForSelector('.start');
    assert.deepEqual((await store()).skills, {});
    await at('#/settings');
    await pg.setInputFiles('.filebtn input', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from('{"v":2}') });
    await pg.waitForSelector('.notice.ng');
    await pg.setInputFiles('.filebtn input', { name: 'b.json', mimeType: 'application/json', buffer: data });
    await pg.click('.confirm .btn.warn');
    await pg.waitForTimeout(80);
    assert.equal((await store()).skills.N01.st, 'done');
    await pg.check('label:has-text("暗い") input');
    await pg.reload();
    assert.equal(await pg.evaluate(() => document.documentElement.dataset.theme), 'dark');
  },
  '目標なし・試験日すぎ・全部習得のとき': async ({ pg, seed, at, solve, next, fits }) => {
    await seed({ goal: null });
    await at('#/s/P02/q');
    for (let i = 0; i < 2; i++) {
      await solve(true);
      await next();
    }
    assert.equal(await pg.locator('.stamp').count(), 1);
    const goal = { range: 'all', units: [], express: false, again: true };
    await seed({ goal: { ...goal, date: isoDay(studyDay() - 2) } });
    assert.match(await pg.textContent('.notice'), /試験日を過ぎました/);
    await seed({ goal: { ...goal, date: isoDay(studyDay() + 3) } });
    assert.match(await pg.textContent('.today'), /急行/);
    await fits('ホーム');
    await seed({ goal: { ...goal, date: null }, skills: Object.fromEntries(SKILLS.map((s) => [s.id, rec('done', 3, studyDay() + 9)])) });
    assert.match(await pg.textContent('.goalin'), /終点に着きました/);
  },
};

// 70駅を4つに分けて、要点と問題を開き、画面のボタンで正解できることを確かめる
for (let k = 0; k < 4; k++) {
  SCENES[`全駅の要点と問題 ${k + 1}/4`] = async ({ pg, seed, at, solve, next, fits }) => {
    await seed({});
    for (const s of SKILLS.filter((_, i) => i % 4 === k)) {
      await at(`#/s/${s.id}/k`);
      assert.match(await pg.textContent('.sign-name'), new RegExp(s.title.slice(0, 2)));
      await fits(`${s.id} 要点`);
      await at('#/');
      await at(`#/s/${s.id}/q`);
      for (const lv of [1, 2]) {
        assert.equal((await solve(true)).lv, lv);
        await pg.click('text=解説を見る');
        await pg.waitForTimeout(30);
        await fits(`${s.id} ${lv === 1 ? '基本' : '標準'}`);
        await next();
      }
      assert.equal(await pg.locator('.stamp').count(), 1, s.id);
      await at('#/');
    }
  };
}

/** 通信できなくても使えるか。サーバーを止めてから開きなおす */
SCENES['オフラインでも使える'] = async () => {
  const own = await serve(0);
  const url = `http://localhost:${own.address().port}/`;
  const v = await open(PHONE, { url });
  await v.pg.evaluate(async () => {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
  });
  await v.pg.waitForFunction(() => navigator.serviceWorker.controller);
  own.closeAllConnections();
  await new Promise((ok) => own.close(ok));
  await v.pg.reload();
  await v.pg.click('text=このルートで始める');
  await v.at('#/s/Q08/q');
  await v.solve(true);
  assert.ok(await v.pg.evaluate(() => document.fonts.check('16px "BIZ UDPGothic Web"') && document.fonts.check('16px KaTeX_Main')));
  assert.deepEqual(v.errors, []);
  await v.ctx.close();
};

const only = process.argv[2] || '';
const jobs = Object.entries(SCENES)
  .filter(([name]) => name.includes(only))
  .flatMap(([name, fn]) => (/オフライン|全駅/.test(name) ? [[name, fn, name.startsWith('全駅') ? SMALL : null]] : [[`${name}［スマホ］`, fn, PHONE], [`${name}［PC・暗い色］`, fn, PC]]));
let bad = 0;
const work = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [name, fn, size] = job;
    const v = size && (await open(size, { dark: size === PC }));
    const t = Date.now();
    try {
      await fn(v);
      if (v) assert.deepEqual(v.errors, [], '画面のエラー');
      console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)}秒)`);
    } catch (e) {
      bad++;
      console.log(`NG  ${name}\n    ${String(e.message).split('\n').slice(0, 5).join('\n    ')}\n    ${v ? v.errors.slice(0, 3).join('\n    ') : ''}`);
    }
    await v?.ctx.close();
  }
};
await Promise.all(Array.from({ length: 4 }, work));
await browser.close();
server.close();
console.log(bad ? `${bad}件の失敗` : 'すべて合格');
process.exitCode = bad ? 1 : 0;
