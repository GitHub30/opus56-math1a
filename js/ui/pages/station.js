// 1つの駅の学習。要点 → 問題（2問つづけて正解）→ 習得
import { html, useState, useEffect, useMemo, useStore, useStudyTime, useTop, keep, addTime, goalOf, unitOf, cx, go, Sign, Bar, Sheet, Num, Icon } from '../kit.js';
import { update, get } from '../../core/store.js';
import { byId } from '../../skills/index.js';
import { targets, remaining, minutes, paceOf, nextPace, isDone, todayPlan } from '../../core/route.js';
import { learned, reviewed } from '../../core/srs.js';
import { begin, step, cleared, freshSeed, makeProblem, NEED } from '../../core/drill.js';
import { studyDay, today, parseDay, minText, whenText } from '../../core/day.js';
import { KeyPoints } from '../keypoints.js';
import { Problem } from '../problem.js';
import { firstOf } from './home.js';

const LV = { 1: '基本', 2: '標準' };

export function Station({ id, mode }) {
  const s = byId[id];
  const [now, setNow] = useState(() => {
    const k = keep.get('now');
    if (k && k.id === id && !mode) return k;
    const phase = mode === 'q' || (mode !== 'k' && firstOf(get()) === 'drill') ? 'drill' : 'key';
    return { id, phase, ...begin(), seed: freshSeed(id, 1), ms: 0 };
  });
  useEffect(() => keep.set('now', now.phase === 'done' ? null : now), [now]);
  // 「問題だけ解く」などで開いたあと、読み込みなおしても続きから始まるように住所を整える
  useEffect(() => mode && history.replaceState(null, '', `#/s/${id}`), []);
  const take = useStudyTime();
  if (now.phase === 'done') return html`<${Arrived} s=${s} />`;
  return now.phase === 'key'
    ? html`<${Read} s=${s} onNext=${() => setNow({ ...now, phase: 'drill' })} />`
    : html`<${Drill} s=${s} now=${now} setNow=${setNow} take=${take} />`;
}

/** 要点を読む */
function Read({ s, onNext }) {
  const state = useStore();
  const list = targets(goalOf(state));
  const at = list.indexOf(s.id);
  const lack = s.req.filter((q) => !isDone(state.skills, q));
  const st = state.skills[s.id]?.st;
  useTop(s.id);
  useEffect(() => {
    const on = (e) => {
      if (e.key !== 'Enter' || e.repeat || /^(BUTTON|A|INPUT|SUMMARY)$/.test(e.target.tagName)) return;
      e.preventDefault();
      onNext();
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [onNext]);
  return html`<div class="session" data-u=${s.u}>
    <${Bar} u=${s.u} label="要点" />
    <main class="wrap read">
      <${Sign} id=${s.id} prev=${at > 0 ? list[at - 1] : null} next=${at >= 0 ? list[at + 1] : null} note=${st === 'done' ? '習得ずみ' : st === 'skip' ? '通過ずみ' : null} />
      ${lack.length ? html`<p class="notice">先に学ぶとわかりやすい駅: ${lack.map((q, i) => html`${i ? '、' : ''}<a href=${`#/s/${q}`}>${byId[q].title}</a>`)}</p>` : null}
      <${KeyPoints} s=${s} example />
    </main>
    <div class="dock"><div class="wrap">
      <button type="button" class="btn wide" onClick=${onNext}>問題を解く<small>${NEED}問つづけて正解で習得</small></button>
    </div></div>
  </div>`;
}

const Lamps = ({ n }) => html`<p class="lamps" role="img" aria-label=${`つづけて${n}問正解。${NEED}問で習得`}>${Array.from({ length: NEED }, (_, i) => html`<i class=${cx(i < n && 'on')}></i>`)}<span aria-hidden="true">${NEED}問連続で習得</span></p>`;

function Drill({ s, now, setNow, take }) {
  const p = useMemo(() => makeProblem(s.id, now.lv, now.seed), [s.id, now.lv, now.seed]);
  const [done, setDone] = useState(null); // 採点後の状態
  const [help, setHelp] = useState(false);
  useTop(now.seed);

  const onGrade = (ok) => {
    const ms = now.ms + take();
    const d = step(now, ok);
    const fin = cleared(d);
    const day = studyDay();
    update((st) => {
      addTime(st, ms - now.ms, 1);
      const rec = st.skills[s.id] || { ok: 0, ng: 0 };
      const cnt = { ...rec, ok: rec.ok + (ok ? 1 : 0), ng: rec.ng + (ok ? 0 : 1) };
      if (fin && !rec.st) {
        st.skills[s.id] = learned(cnt, day);
        st.pace = nextPace(paceOf(st), s.id, ms);
      } else if (fin && (rec.st === 'skip' || rec.due <= day)) {
        st.skills[s.id] = reviewed(cnt, true, day);
      } else st.skills[s.id] = cnt;
    });
    setDone({ ...now, ...d, ms, fin });
  };
  const next = () => {
    const d = done;
    setDone(null);
    setNow(d.fin ? { ...d, phase: 'done' } : { ...d, seed: freshSeed(s.id, d.lv, d.lv === now.lv ? now.seed : null) });
  };
  const read = () => {
    const d = done || now;
    setDone(null);
    setNow({ ...d, phase: 'key', seed: done ? freshSeed(s.id, d.lv, d.lv === now.lv ? now.seed : null) : now.seed });
  };
  const streak = done ? done.streak : now.streak;

  return html`<div class="session" data-u=${s.u}>
    <${Bar} u=${s.u} label=${html`<b>${s.id}</b> ${s.title}`}><${Lamps} n=${streak} /></${Bar}>
    <main>
      <h1 class="sr">${s.title}の問題</h1>
      <${Problem}
        key=${now.seed}
        p=${p}
        pid=${`${s.id}-${now.lv}-${now.seed}`}
        tag=${LV[now.lv]}
        onGrade=${onGrade}
        help=${html`<button type="button" class="link" onClick=${() => setHelp(true)}>要点を見る</button>`}
        after=${done && html`<button type="button" class="btn wide" onClick=${next}>${done.fin ? '習得' : done.streak ? '次の問題' : '似た問題をもう1問'}<small>${done.fin ? `${NEED}問つづけて正解しました` : `あと${NEED - done.streak}問つづけて正解で習得`}</small></button>
          ${done.streak ? null : html`<p class="dock-sub"><button type="button" class="link" onClick=${read}>要点を読みなおす</button></p>`}`}
      />
    </main>
    ${help ? html`<${Sheet} title=${s.title} onClose=${() => setHelp(false)}><${KeyPoints} s=${s} widget=${false} /></${Sheet}>` : null}
  </div>`;
}

const Stamp = ({ s }) => {
  const d = new Date();
  return html`<svg class="stamp" viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="80" r="74" /><circle class="thin" cx="80" cy="80" r="66" />
    <path class="thin" d="M22 58H138M22 104H138" />
    <text x="80" y="46" class="s">${unitOf(s.id).name}</text>
    <text x="80" y="93" class="l">${s.id}</text>
    <text x="80" y="124" class="s">${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}</text>
  </svg>`;
};

/** 習得した */
function Arrived({ s }) {
  const state = useStore();
  const goal = goalOf(state);
  const left = remaining(goal, state.skills);
  const list = targets(goal);
  const next = left[0] || null;
  const days = goal.date ? parseDay(goal.date) - today() : null;
  const plan = todayPlan(state, studyDay(), days);
  const pace = paceOf(state);
  const met = days > 0 && plan.got.length > 0 && !plan.next.length;
  const due = state.skills[s.id]?.due;
  useTop(s.id);
  return html`<div class="session" data-u=${s.u}>
    <${Bar} u=${s.u} label="習得" />
    <main class="wrap arrive">
      <${Stamp} s=${s} />
      <p class="arr-name">${s.title}</p>
      <h1 tabindex="-1">習得しました</h1>
      <p>${next ? html`到着まで <b><${Num} t=${minText(minutes(left, pace))} /></b>（残り${left.length}駅）。` : '目標の駅をすべて習得しました。'}${due ? `${whenText(due, studyDay())}、1問だけ復習します。` : ''}</p>
      ${met ? html`<p class="today-done"><${Icon} n="ok" />今日の予定の${plan.got.length}駅が終わりました。</p>` : null}
      ${next ? html`<${Sign} id=${next} as="h2" prev=${s.id} next=${left[1]} note="次の駅" />` : null}
    </main>
    <div class="dock"><div class="wrap">
      ${next
        ? html`<a class="btn wide" data-u=${byId[next].u} href=${`#/s/${next}`}>次の駅へ進む<small>約${minText(byId[next].min * pace)}</small></a>
            <p class="dock-sub"><a class="link" href="#/">${met ? '今日はここまで' : 'ホームに戻る'}</a></p>`
        : html`<a class="btn wide" href="#/">ホームに戻る</a>`}
    </div></div>
  </div>`;
}
