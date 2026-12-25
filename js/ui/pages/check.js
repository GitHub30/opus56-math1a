// 診断。もうできる駅を見つけて通過する
import { html, useState, useMemo, useStore, useStudyTime, useTop, keep, addTime, goalOf, Bar, Num, Badge, Mark, unitOf } from '../kit.js';
import { update, get } from '../../core/store.js';
import { byId } from '../../skills/index.js';
import { remaining, targets, minutes, paceOf } from '../../core/route.js';
import { begin, next as pickNext, answer, MAX_Q } from '../../core/diagnose.js';
import { skipAll } from '../../core/srs.js';
import { studyDay, today, parseDay, minText } from '../../core/day.js';
import { freshSeed, makeProblem } from '../../core/drill.js';
import { Problem } from '../problem.js';
import { RouteMap, Legend } from '../map.js';

export function Check() {
  const [end, setEnd] = useState(null);
  const state = useStore();
  const again = () => {
    update((s) => void (s.check = begin(remaining(goalOf(s), s.skills))));
    setEnd(null);
  };
  if (end) return html`<${Result} end=${end} again=${again} />`;
  if (!state.check) return html`<${Intro} />`;
  return html`<${Ask} onEnd=${setEnd} />`;
}

function Intro() {
  const state = useStore();
  const left = remaining(goalOf(state), state.skills);
  useTop();
  return html`<div class="session">
    <${Bar} label="診断" quit="ホームに戻る" />
    <main class="wrap plain">
      <h1 tabindex="-1">できる駅をまとめて通過する</h1>
      <p>最大${MAX_Q}問の診断です。1問できると、その問題で使った駅も一緒に通過にします。わからない問題は「わからない」を押して進んでください。</p>
      <p>通過した駅は、明後日から何日かに分けて、1問ずつ確かめます。</p>
    </main>
    <div class="dock"><div class="wrap">
      ${left.length ? html`<button type="button" class="btn wide" onClick=${() => update((s) => void (s.check = begin(remaining(goalOf(s), s.skills))))}>診断をはじめる</button>` : html`<a class="btn wide" href="#/">ホームに戻る</a>`}
    </div></div>
  </div>`;
}

/** 診断の結果を学習記録に反映する。返り値は、確かめの問題の1日あたりの数 */
function apply(s, c) {
  const date = parseDay(goalOf(s).date);
  s.check = null;
  return skipAll(s.skills, c.yes.filter((id) => !s.skills[id]?.st), studyDay(), date === null ? null : date - today());
}

const question = (c) => {
  const id = pickNext(c);
  return id && { id, seed: freshSeed(id, 1), n: c.log.length + 1 };
};

function Ask({ onEnd }) {
  const state = useStore();
  const c = state.check;
  const take = useStudyTime();
  const [q, setQ] = useState(() => {
    const k = keep.get('check');
    return k && k.n === c.log.length + 1 && k.id === pickNext(c) ? k : question(c);
  });
  const [res, setRes] = useState(null);
  const p = useMemo(() => q && makeProblem(q.id, 1, q.seed), [q]);
  keep.set('check', q);
  useTop(q);

  const finish = () => {
    const last = get().check;
    keep.set('check', null);
    let per = 0;
    update((s) => {
      per = apply(s, last);
    });
    // 問題数の上限で終わったときは、続けて診断できる
    const rest = begin(remaining(goalOf(get()), get().skills));
    onEnd({ ...last, per, more: last.log.length >= MAX_Q && last.yes.length > 0 && pickNext(rest) !== null });
  };
  if (!q) {
    // 最後の問題のあとに読み込みなおした場合
    queueMicrotask(finish);
    return null;
  }
  const pace = paceOf(state);
  const left = c.pool.filter((id) => !c.yes.includes(id));
  const onGrade = (ok) => {
    const ms = take();
    const before = get().check;
    const after = answer(before, q.id, ok);
    update((s) => {
      addTime(s, ms, 1);
      s.check = after;
    });
    setRes({ ok, got: after.yes.filter((id) => !before.yes.includes(id)), more: pickNext(after) !== null });
  };
  const go = () => {
    setRes(null);
    if (res.more) setQ(question(get().check));
    else finish();
  };
  const u = byId[q.id].u;
  return html`<div class="session" data-u=${u}>
    <${Bar} u=${u} label=${html`診断 <b>${q.n}</b>問目`} quit="中断する（続きから再開できます）">
      <p class="bar-r">到着まで <b><${Num} t=${left.length ? minText(minutes(left, pace)) : '0分'} /></b></p>
    <//>
    <main>
      <h1 class="sr">診断 ${q.n}問目</h1>
      <${Problem}
        key=${q.seed}
        p=${p}
        pid=${`${q.id}-1-${q.seed}`}
        tag=${html`<${Mark} u=${u} />${unitOf(q.id).name}`}
        onGrade=${onGrade}
        note=${res &&
        (res.ok
          ? html`<div class="passed"><p><b>通過</b> ${res.got.map((id) => html`<span class="pass" data-u=${byId[id].u}>${byId[id].short}</span>`)}</p><p>−${minText(minutes(res.got, pace))}</p></div>`
          : html`<p class="passed no">「${byId[q.id].title}」は、ルートで学びます。</p>`)}
        help=${c.log.length ? html`<button type="button" class="link" onClick=${finish}>ここで終える</button>` : html`<span></span>`}
        after=${res && html`<button type="button" class="btn wide" onClick=${go}>${res.more ? '次の問題' : '結果を見る'}</button>`}
      />
    </main>
  </div>`;
}

function Result({ end, again }) {
  const state = useStore();
  const pace = paceOf(state);
  const goal = goalOf(state);
  const left = remaining(goal, state.skills);
  const saved = minutes(end.yes, pace);
  useTop();
  return html`<div class="session">
    <${Bar} label="診断の結果" quit="ホームに戻る" />
    <main class="wrap plain">
      <h1 tabindex="-1">${end.yes.length ? `${end.yes.length}駅を通過しました` : '最初の駅から始めましょう'}</h1>
      <p>${end.yes.length
        ? html`<b>${minText(saved)}</b>短くなり、到着までは<b>${left.length ? minText(minutes(left, pace)) : '0分'}</b>です。通過した駅は、明後日から1日${end.per}問ほどで確かめます。`
        : 'まとめて通過できる駅は、まだありませんでした。1駅ずつ進めば大丈夫です。'}</p>
      ${left.length ? html`<p class="first">最初の駅 <${Badge} id=${left[0]} /> <b>${byId[left[0]].title}</b></p>` : null}
      <${Legend} />
      <${RouteMap} skills=${state.skills} on=${new Set(targets(goal))} now=${left[0] || null} link=${false} />
    </main>
    <div class="dock"><div class="wrap">
      <a class="btn wide" href="#/">ルートを始める</a>
      ${end.more ? html`<p class="dock-sub"><button type="button" class="link" onClick=${again}>残りの${left.length}駅も診断する</button></p>` : null}
    </div></div>
  </div>`;
}
