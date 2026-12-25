// 復習。間隔をあけて、標準問題を1問ずつ出す
import { html, useState, useMemo, useStore, useStudyTime, useTop, keep, addTime, Bar, Sheet, Badge } from '../kit.js';
import { update, get } from '../../core/store.js';
import { byId } from '../../skills/index.js';
import { dueList, nextDue, reviewed } from '../../core/srs.js';
import { studyDay, dayText, whenText } from '../../core/day.js';
import { freshSeed, makeProblem } from '../../core/drill.js';
import { KeyPoints } from '../keypoints.js';
import { Problem } from '../problem.js';
import { Shell } from '../shell.js';

export function Review() {
  const [run, setRun] = useState(() => {
    const k = keep.get('review');
    if (k && k.day === studyDay() && k.i < k.list.length) return k;
    const list = dueList(get().skills, studyDay()).map((id) => ({ id, seed: freshSeed(id, 2) }));
    return { day: studyDay(), list, i: 0, ok: 0, n: list.length };
  });
  keep.set('review', run.i < run.list.length ? run : null);
  if (!run.list.length) return html`<${Empty} />`;
  if (run.i >= run.list.length) return html`<${Finished} run=${run} />`;
  return html`<${Ask} run=${run} setRun=${setRun} />`;
}

function Ask({ run, setRun }) {
  const q = run.list[run.i];
  const s = byId[q.id];
  const p = useMemo(() => makeProblem(q.id, 2, q.seed), [q]);
  const [res, setRes] = useState(null);
  const [help, setHelp] = useState(false);
  const take = useStudyTime();
  useTop(run.i);
  const onGrade = (ok) => {
    const ms = take();
    const day = studyDay();
    let note = '';
    update((st) => {
      addTime(st, ms, 1);
      const rec = st.skills[q.id];
      // まちがえてもう一度出したものは、練習として出すだけで間隔には影響させない
      if (q.again || !rec?.st) return;
      const was = rec.st;
      const r = reviewed({ ...rec, ok: rec.ok + (ok ? 1 : 0), ng: rec.ng + (ok ? 0 : 1) }, ok, day);
      st.skills[q.id] = r;
      note = r.st ? `次の復習は${whenText(r.due, day)}です。` : was === 'skip' ? '診断で通過にした駅でしたが、学ぶ駅に戻しました。' : '';
    });
    setRes({ ok, note });
  };
  const next = () => {
    setRes(null);
    const list = res.ok || q.again ? run.list : [...run.list, { id: q.id, seed: freshSeed(q.id, 2, q.seed), again: true }];
    setRun({ ...run, list, i: run.i + 1, ok: run.ok + (res.ok && !q.again ? 1 : 0) });
  };
  return html`<div class="session" data-u=${s.u}>
    <${Bar} u=${s.u} label="復習"><p class="bar-r"><b>${run.i + 1}</b> / ${run.list.length}</p><//>
    <main>
      <h1 class="sr">復習 ${run.i + 1}問目</h1>
      <${Problem}
        key=${q.seed}
        p=${p}
        pid=${`${q.id}-2-${q.seed}`}
        tag=${q.again ? 'もう一度' : null}
        onGrade=${onGrade}
        note=${res && html`<p class="res-note"><${Badge} id=${s.id} /><span><b>${s.title}</b>${res.note ? html`<br />${res.note}` : null}</span></p>`}
        help=${html`<button type="button" class="link" onClick=${() => setHelp(true)}>要点を見る</button>`}
        after=${res && html`<button type="button" class="btn wide" onClick=${next}>${run.i + 1 < run.list.length || (!res.ok && !q.again) ? '次の問題' : '復習を終える'}</button>`}
      />
    </main>
    ${help ? html`<${Sheet} title=${s.title} onClose=${() => setHelp(false)}><${KeyPoints} s=${s} widget=${false} /></${Sheet}>` : null}
  </div>`;
}

const Next = () => {
  const n = nextDue(useStore().skills, studyDay());
  return n ? html`<p>次の復習は <b>${dayText(n.day)}</b> に ${n.n}問です。</p>` : null;
};

function Finished({ run }) {
  useTop();
  return html`<div class="session">
    <${Bar} label="復習" quit="ホームに戻る" />
    <main class="wrap plain">
      <h1 tabindex="-1">今日の復習が終わりました</h1>
      <p>${run.n}問のうち ${run.ok}問を1回で正解しました。${run.ok < run.n ? 'まちがえた問題は、明日もう一度出します。' : ''}</p>
      <${Next} />
    </main>
    <div class="dock"><div class="wrap"><a class="btn wide" href="#/">ホームに戻る</a></div></div>
  </div>`;
}

function Empty() {
  const { skills } = useStore();
  const day = studyDay();
  const days = {};
  Object.values(skills).forEach((r) => r.st && (days[r.due] = (days[r.due] || 0) + 1));
  const rows = Object.entries(days).sort((a, b) => a[0] - b[0]).slice(0, 6);
  useTop();
  return html`<${Shell} tab="review"><main class="wrap plain">
    <h1 tabindex="-1">今日の復習はありません</h1>
    <p>習得した駅は、1日後・3日後・7日後…と間をあけて1問ずつ出します。忘れかけたころに思い出すと、少ない回数で覚えられます。</p>
    ${rows.length
      ? html`<h2>これからの復習</h2>
          <table class="data sched"><tbody>${rows.map(([d, n]) => html`<tr key=${d}><th scope="row">${dayText(Number(d))}</th><td>${n}問</td></tr>`)}</tbody></table>`
      : html`<p>駅を習得すると、翌日から復習が始まります。</p>`}
    <p><a class="btn" href="#/">ホームに戻る</a></p>
  </main><//>`;
}
