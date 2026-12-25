// 目標を決める画面。出発・到着・試験日を入れると、ルートの候補が出る
import { html, useState, useStore, useTop, cx, go, Num, Mark } from '../kit.js';
import { update } from '../../core/store.js';
import { UNITS } from '../../skills/index.js';
import { targets, remaining, minutes, paceOf, perDay } from '../../core/route.js';
import { begin } from '../../core/diagnose.js';
import { today, parseDay, isoDay, dayText, minText } from '../../core/day.js';
import { RouteMap } from '../map.js';
import { Shell } from '../shell.js';

/** 令和9年度 大学入学共通テスト 本試験2日目（数学①の試験日） */
const KYOTSU = '2027-01-17';

const RANGES = [
  ['kyotsu', '共通テスト', '数学I・Aの出題範囲（整数の性質を除く）'],
  ['all', '全範囲', '整数の性質もふくむ、70駅すべて'],
  ['units', '単元を選ぶ', '定期テストや苦手な単元だけ。前提になる駅も自動で入る'],
];

export function Start() {
  const state = useStore();
  const old = state.goal;
  const exam = parseDay(KYOTSU) > today() ? KYOTSU : null;
  const [f, setF] = useState(() => old || { range: 'kyotsu', units: [], again: false, date: exam, express: null });
  const [type, setType] = useState(old ? old.express : null);
  const set = (o) => setF({ ...f, ...o });
  const range = (v) => set({ range: v, date: v === 'kyotsu' ? f.date || exam : f.date === KYOTSU ? null : f.date });
  useTop();

  const days = parseDay(f.date) === null ? null : parseDay(f.date) - today();
  const plan = (express) => {
    const goal = { range: f.range, units: f.units, again: f.again, date: f.date, express };
    const left = remaining(goal, state.skills);
    const pace = paceOf({ ...state, goal });
    return { goal, n: targets(goal).length, left, min: minutes(left, pace), per: days > 0 ? perDay(left, pace, days) : null };
  };
  const ready = f.range !== 'units' || f.units.length > 0;
  const plans = ready ? [plan(false), plan(true)] : [];
  const same = ready && plans[0].n === plans[1].n;
  // 1日1時間をこえるなら、基礎だけに止まるルートをすすめる
  const best = ready && !same && plans[0].per > 60;
  const express = same ? false : type === null ? best : type;
  const chosen = ready ? plans[express ? 1 : 0] : null;
  const check = f.again && ready && chosen.left.length > 0 && !(old && Object.keys(state.skills).length);

  const start = (e) => {
    e.preventDefault();
    if (!ready) return;
    update((s) => {
      s.goal = chosen.goal;
      if (check) s.check = begin(remaining(chosen.goal, s.skills));
    });
    go(check ? '#/check' : '#/');
  };

  const card = (p, i) => html`<label class=${cx('rt', express === p.goal.express && 'on')} key=${i}>
    <input type="radio" name="type" checked=${express === p.goal.express} onChange=${() => setType(p.goal.express)} />
    <span class="rt-h"><b class=${cx('kind', i && 'ex')}>${i ? '急行' : '各駅停車'}</b>${best && i ? html`<em>おすすめ</em>` : null}<span>${i ? '基礎の駅だけに止まる' : 'すべての駅に止まる'}</span></span>
    <span class="rt-n"><b><${Num} t=${minText(p.min)} /></b><span>${p.left.length === p.n ? `${p.n}駅` : `残り${p.left.length}駅`}</span></span>
    <span class="rt-d">${p.per ? html`1日 約<b>${minText(p.per)}</b>（復習ふくむ）` : `1日30分で 約${Math.max(1, Math.ceil((p.min * 1.4) / 30))}日`}</span>
  </label>`;

  return html`<${Shell} bare=${!old}><main class="wrap wide start">
    <div class="start-l">
      <h1 tabindex="-1">${old ? '目標を変える' : '数学I・Aを最短で学ぶ'}</h1>
      ${old ? null : html`<p class="lead">学ぶ順に並べた70の「駅」を、1つ数分で進みます。目標を選ぶと、通る駅と1日の時間がわかります。</p>`}
      <form class="search" onSubmit=${start}>
        <fieldset>
          <legend>出発</legend>
          <div class="seg">
            <label class=${cx(!f.again && 'on')}><input type="radio" name="from" checked=${!f.again} onChange=${() => set({ again: false })} /><b>はじめて学ぶ</b><small>要点を読んでから解く</small></label>
            <label class=${cx(f.again && 'on')}><input type="radio" name="from" checked=${f.again} onChange=${() => set({ again: true })} /><b>一度習った</b><small>診断で、できる駅を通過</small></label>
          </div>
        </fieldset>
        <fieldset>
          <legend>到着</legend>
          <div class="seg three">
            ${RANGES.map(([v, t]) => html`<label key=${v} class=${cx(f.range === v && 'on')}><input type="radio" name="to" checked=${f.range === v} onChange=${() => range(v)} /><b>${t}</b></label>`)}
          </div>
          <p class="hint">${RANGES.find((x) => x[0] === f.range)[2]}</p>
          ${f.range === 'units'
            ? html`<div class="units" role="group" aria-label="単元">
                ${UNITS.map((u) => {
                  const on = f.units.includes(u.id);
                  return html`<label key=${u.id} class=${cx('unit', on && 'on')} data-u=${u.id}>
                    <input type="checkbox" checked=${on} onChange=${() => set({ units: UNITS.map((x) => x.id).filter((x) => (x === u.id ? !on : f.units.includes(x))) })} />
                    <${Mark} u=${u.id} />${u.name}
                  </label>`;
                })}
              </div>`
            : null}
        </fieldset>
        <div class="field">
          <label for="exam">試験日</label>
          <div class="date">
            <input id="exam" type="date" min=${isoDay(today() + 1)} value=${f.date || ''} onInput=${(e) => set({ date: e.target.value || null })} />
            ${f.date ? html`<button type="button" class="link" onClick=${() => set({ date: null })}>消す</button>` : null}
            ${!f.date && exam ? html`<button type="button" class="link" onClick=${() => set({ date: exam })}>共通テスト（${dayText(parseDay(exam))}）</button>` : null}
          </div>
          <p class="hint">${days === null ? '決まっていなければ空けておけます' : days < 1 ? '明日より後の日付を選んでください' : `${dayText(parseDay(f.date))}まで あと${days}日${f.date === KYOTSU ? '（共通テストの数学の日）' : ''}`}</p>
        </div>
        <fieldset class="routes">
          <legend>ルート</legend>
          <div aria-live="polite">
            ${ready ? (same ? plans.slice(0, 1) : plans).map(card) : html`<p class="hint">単元を1つ以上選んでください</p>`}
          </div>
        </fieldset>
        <div class="start-go"><button class="btn wide" disabled=${!ready}>${check ? '診断をはじめる' : old ? 'このルートに変える' : 'このルートで始める'}</button></div>
        <p class="hint center">${check ? '最大20問・10分ほど。途中でやめても、そこまでの結果を使えます' : '登録なし・無料。記録はこの端末だけに残ります'}</p>
      </form>
    </div>
    <section class="start-r" aria-label="路線図">
      <h2>通る駅</h2>
      <${RouteMap} skills=${state.skills} on=${new Set(chosen ? targets(chosen.goal) : [])} link=${false} />
    </section>
  </main><//>`;
}
