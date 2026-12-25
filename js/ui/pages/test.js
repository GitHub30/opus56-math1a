// 実戦テスト。単元をまぜて、時間をはかって解く
import { html, useState, useEffect, useMemo, useRef, useStore, useStudyTime, useTop, useFit, keep, addTime, goalOf, cx, Bar, Badge, Icon, Rich, Fig } from '../kit.js';
import { update, get } from '../../core/store.js';
import { SKILLS, UNITS, byId } from '../../skills/index.js';
import { targets, isDone } from '../../core/route.js';
import { skipAll, reviewed } from '../../core/srs.js';
import { studyDay, minText } from '../../core/day.js';
import { freshSeed, makeProblem } from '../../core/drill.js';
import { makeRng, randomSeed } from '../../core/rng.js';
import { grade } from '../../core/problem.js';
import { AnswerArea, Pad, Solution, useAnswer, useAnswerKeys } from '../problem.js';
import { tex, answerTex } from '../../lib/tex.js';
import { Shell } from '../shell.js';

const N = 8;

/** 単元がかたよらないように選ぶ。1つの単元から2問までを目安にする */
function choose(ids, R) {
  const picked = [];
  for (let cap = 1; picked.length < Math.min(N, ids.length); cap++) {
    for (const id of R.shuffle(ids)) {
      if (picked.length >= N) break;
      if (!picked.includes(id) && picked.filter((x) => byId[x].u === byId[id].u).length < cap) picked.push(id);
    }
  }
  return SKILLS.filter((s) => picked.includes(s.id)).map((s) => ({ id: s.id, seed: freshSeed(s.id, 2), a: null }));
}
const limitOf = (items) => Math.ceil(items.reduce((m, q) => m + byId[q.id].min, 0) * 0.55);

export function Test() {
  const [run, set] = useState(() => keep.get('test'));
  const setRun = (r) => {
    keep.set('test', r);
    set(r);
  };
  if (!run) return html`<${Setup} setRun=${setRun} />`;
  return run.done ? html`<${Result} run=${run} setRun=${setRun} />` : html`<${Exam} run=${run} setRun=${setRun} />`;
}

function Setup({ setRun }) {
  const state = useStore();
  const list = targets(goalOf(state));
  const done = SKILLS.map((s) => s.id).filter((id) => isDone(state.skills, id));
  const [src, setSrc] = useState(done.length >= N ? 'done' : 'all');
  useTop();
  const start = () => {
    const items = choose(src === 'done' ? done : list, makeRng(randomSeed()));
    setRun({ items, i: 0, end: Date.now() + limitOf(items) * 6e4, from: Date.now() });
  };
  return html`<${Shell} tab="test"><main class="wrap plain">
    <h1 tabindex="-1">実戦テスト</h1>
    <p>単元をまぜた標準問題を${N}問、時間をはかって解きます。答え合わせは最後にまとめて行い、まちがえた駅は復習に回します。</p>
    <fieldset class="search">
      <legend>出題範囲</legend>
      <div class="seg">
        <label class=${cx(src === 'done' && 'on', done.length < N && 'off')}><input type="radio" name="src" disabled=${done.length < N} checked=${src === 'done'} onChange=${() => setSrc('done')} /><b>習得した駅</b><small>${done.length < N ? `あと${N - done.length}駅で選べます` : `${done.length}駅から出題`}</small></label>
        <label class=${cx(src === 'all' && 'on')}><input type="radio" name="src" checked=${src === 'all'} onChange=${() => setSrc('all')} /><b>目標の全範囲</b><small>${list.length}駅から出題</small></label>
      </div>
    </fieldset>
    <button type="button" class="btn wide" onClick=${start}>テストを始める</button>
  </main><//>`;
}

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const filled = (a) => (Array.isArray(a) ? a.length > 0 && a.every((c) => c !== null) : Number.isInteger(a));

function Exam({ run, setRun }) {
  const [now, setNow] = useState(Date.now());
  const [ask, setAsk] = useState(false);
  const take = useStudyTime();
  const live = useRef(run);
  live.current = run;
  const finish = () => {
    const cur = live.current;
    const items = cur.items.map((q) => {
      const p = makeProblem(q.id, 2, q.seed);
      return { ...q, ok: filled(q.a) && grade(p, q.a).ok };
    });
    const ms = take();
    const day = studyDay();
    update((s) => {
      addTime(s, ms, items.length);
      items.forEach(({ id, ok }) => {
        const rec = s.skills[id] || { ok: 0, ng: 0 };
        const cnt = { ...rec, ok: rec.ok + (ok ? 1 : 0), ng: rec.ng + (ok ? 0 : 1) };
        // まちがえた駅は明日の復習へ。まだ学んでいない駅が解けたら通過にする
        if (!rec.st) {
          s.skills[id] = cnt;
          if (ok) skipAll(s.skills, [id], day);
        } else if (!ok || rec.due <= day) s.skills[id] = reviewed(cnt, ok, day);
        else s.skills[id] = cnt;
      });
    });
    // まちがえた駅のうち、明日の復習に入ったもの
    const back = items.filter((x) => !x.ok && get().skills[x.id].st).length;
    setRun({ ...cur, items, back, done: true, used: Math.min(Date.now(), cur.end) - cur.from });
  };
  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= live.current.end) finish();
    }, 500);
    return () => clearInterval(t);
  }, []);
  useTop(run.i);
  const q = run.items[run.i];
  const to = (i) => setRun({ ...run, i });
  const save = (a) => setRun({ ...live.current, items: live.current.items.map((x, j) => (j === run.i ? { ...x, a } : x)) });
  const blank = run.items.filter((x) => !filled(x.a)).length;
  const rest = run.end - now;
  return html`<div class="session" data-u=${byId[q.id].u}>
    <${Bar} label="実戦テスト" quit="テストをやめる" onQuit=${() => setAsk('quit')}>
      <p class=${cx('bar-r', rest < 6e4 && 'hot')} role="timer">残り <b>${mmss(rest)}</b></p>
    <//>
    <main>
      <h1 class="sr">実戦テスト ${run.i + 1}問目</h1>
      <${Item} key=${q.seed} q=${q} no=${run.i + 1} total=${run.items.length} save=${save} next=${run.i + 1 < run.items.length ? () => to(run.i + 1) : () => setAsk('send')}
        nav=${html`<ol class="qnav" aria-label="問題の一覧">${run.items.map((x, i) => html`<li key=${i}><button type="button" class=${cx(filled(x.a) && 'on')} aria-current=${i === run.i ? 'true' : null} aria-label=${`${i + 1}問目${filled(x.a) ? '（解答ずみ）' : ''}`} onClick=${() => to(i)}>${i + 1}</button></li>`)}</ol>`} />
    </main>
    ${ask
      ? html`<${Confirm} title=${ask === 'send' ? '採点しますか？' : 'テストをやめますか？'} text=${ask === 'send' ? (blank ? `まだ答えていない問題が${blank}問あります。` : 'すべての問題に答えました。') : 'ここまでの解答は記録されません。'} yes=${ask === 'send' ? '採点する' : 'やめる'} no=${ask === 'send' ? '見直す' : '続ける'} onYes=${ask === 'send' ? finish : () => setRun(null)} onNo=${() => setAsk(false)} />`
      : null}
  </div>`;
}

export function Confirm({ title, text, yes, no = 'やめておく', danger = false, onYes, onNo }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.open && d.close();
  }, []);
  return html`<dialog class="confirm" ref=${ref} aria-label=${title} onClose=${onNo}>
    <h2>${title}</h2>
    <p>${text}</p>
    <div class="confirm-act"><button type="button" class="btn sub" onClick=${() => ref.current.close()}>${no}</button><button type="button" class=${cx('btn', danger && 'warn')} onClick=${onYes}>${yes}</button></div>
  </dialog>`;
}

function Item({ q, no, total, save, next, nav }) {
  const p = useMemo(() => makeProblem(q.id, 2, q.seed), [q.id, q.seed]);
  const a = useAnswer(p, q.a, save);
  const ref = useFit();
  useAnswerKeys(p, a, next, true);
  return html`<div class="prob" data-pid=${`${q.id}-2-${q.seed}`}>
    <div class="wrap prob-in" ref=${ref}>
      ${nav}
      <p class="prob-tag">第${no}問</p>
      <${Rich} as="div" class="qt" t=${p.q} />
      <${Fig} fig=${p.fig} />
      <div class="answer"><${AnswerArea} p=${p} a=${a} /></div>
    </div>
    <div class="dock"><div class="wrap">
      ${p.kind === 'mark' ? html`<${Pad} a=${a} />` : null}
      <button type="button" class="btn wide" onClick=${next}>${no < total ? '次の問題' : '採点へ'}</button>
    </div></div>
  </div>`;
}

function Result({ run, setRun }) {
  const ok = run.items.filter((x) => x.ok).length;
  const rest = run.items.length - ok - run.back;
  const ref = useFit();
  useTop();
  return html`<${Shell} tab="test"><main class="wrap plain result" ref=${ref}>
    <h1 tabindex="-1">実戦テストの結果</h1>
    <p class="score"><b>${ok}</b><span>/ ${run.items.length}問 正解</span><small>${minText(run.used / 6e4)}で解答</small></p>
    <p>${ok === run.items.length ? '全問正解です。' : [run.back ? `まちがえた駅のうち、習得していた${run.back}駅は明日の復習に入れました。` : '', rest ? `${run.back ? '残りの' : 'まちがえた'}${rest}駅は、まだ習得していない駅です。` : ''].join('')}</p>
    <ol class="rlist">
      ${run.items.map((x, i) => {
        const s = byId[x.id];
        const p = makeProblem(x.id, 2, x.seed);
        return html`<li key=${i} data-u=${s.u}>
          <details>
            <summary><span class=${cx('rl-m', x.ok ? 'ok' : 'ng')} role="img" aria-label=${x.ok ? '正解' : '不正解'}>${x.ok ? '○' : '×'}</span><${Badge} id=${x.id} /><span>${s.title}</span><${Icon} n="next" /></summary>
            <div class="rl-in">
              <${Rich} as="div" class="qt" t=${p.q} />
              <${Fig} fig=${p.fig} />
              <div class="right-ans"><b>正解</b>${p.kind === 'pick' ? html`<${Rich} t=${p.options[p.answer].t} />` : p.lines.map((l) => html`<span class="eg-l" dangerouslySetInnerHTML=${{ __html: tex(`\\displaystyle ${answerTex(l)}`) }} />`)}</div>
              <${Solution} p=${p} />
              <a class="btn sub" href=${`#/s/${x.id}/k`}>この駅を学びなおす</a>
            </div>
          </details>
        </li>`;
      })}
    </ol>
    <div class="acts"><button type="button" class="btn" onClick=${() => setRun(null)}>もう一度テストする</button><a class="btn sub" href="#/" onClick=${() => keep.set('test', null)}>ホームに戻る</a></div>
  </main><//>`;
}
