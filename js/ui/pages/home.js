// ホーム。次の駅・今日の予定・路線図
import { html, useState, useEffect, useStore, useTop, goalOf, Sign, Badge, Num, Icon, cx } from '../kit.js';
import * as store from '../../core/store.js';
import { byId } from '../../skills/index.js';
import { targets, remaining, minutes, paceOf, perDay, todayPlan, REVIEW_MIN } from '../../core/route.js';
import { dueList } from '../../core/srs.js';
import { today, studyDay, parseDay, dayText, minText } from '../../core/day.js';
import { RouteMap, Legend } from '../map.js';
import { Shell } from '../shell.js';

const clock = (t) => {
  const d = new Date(t);
  return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const firstOf = (state) => state.first || (goalOf(state).again ? 'drill' : 'key');

export function Home() {
  const state = useStore();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(t);
  }, []);
  useTop();

  const goal = goalOf(state);
  const day = studyDay();
  const list = targets(goal);
  const left = remaining(goal, state.skills);
  const next = left[0] || null;
  const pace = paceOf(state);
  const due = dueList(state.skills, day);
  const days = goal.date ? parseDay(goal.date) - today() : null;
  const plan = todayPlan(state, day, days);
  const spent = Math.round((state.days[day]?.ms || 0) / 6e4);
  const at = next ? list.indexOf(next) : -1;
  const drill = firstOf(state) === 'drill';
  // 1日の量が多すぎるときは、基礎の駅だけに止まるルートも案内する
  const basic = days > 0 && !goal.express && perDay(left, pace, days) > 90 ? remaining({ ...goal, express: true }, state.skills) : left;
  const light = basic.length < left.length ? perDay(basic, pace, days) : null;

  return html`<${Shell} tab=""><main class="wrap wide home">
    <div class="home-l">
      ${store.saved ? null : html`<p class="notice">このブラウザでは学習記録を保存できません。プライベートブラウズを使っている場合は、通常のタブで開いてください。</p>`}
      ${days !== null && days < 1 ? html`<p class="notice">${days === 0 ? '試験当日です。公式集で最後の確認をどうぞ。' : html`試験日を過ぎました。<a href="#/start">次の目標を決める</a>`}</p>` : null}
      <dl class="board">
        <div><dt>到着まで</dt><dd><${Num} t=${next ? minText(minutes(left, pace)) : '0分'} /></dd></div>
        <div><dt>残り</dt><dd><${Num} t=${`${left.length}駅`} /></dd></div>
        ${days > 0 ? html`<div><dt>試験まで</dt><dd><${Num} t=${`${days}日`} /></dd></div>` : html`<div><dt>習得</dt><dd><${Num} t=${`${list.length - left.length}駅`} /></dd></div>`}
      </dl>
      ${state.check ? html`<a class="go-row" href="#/check"><span><b>診断の途中です</b><small>${state.check.log.length}問まで答えました</small></span><span class="go-act">続ける<${Icon} n="next" /></span></a>` : null}
      ${due.length ? html`<a class="go-row" href="#/review"><span><b>復習が${due.length}問あります</b><small>忘れる前に思い出す。約${minText(due.length * REVIEW_MIN * pace)}</small></span><span class="go-act">復習する<${Icon} n="next" /></span></a>` : null}
      ${next
        ? html`<${Sign} id=${next} prev=${list[at - 1]} next=${left[1]} note="次の駅">
              <div class="sign-act">
                <a class="btn wide" href=${`#/s/${next}`}>${drill ? '問題を解く' : 'この駅を学ぶ'}<small>約${minText(byId[next].min * pace)}</small></a>
                <a class="link" href=${`#/s/${next}/${drill ? 'k' : 'q'}`}>${drill ? '先に要点を読む' : '要点を読まずに問題だけ解く'}</a>
              </div>
            <//>`
        : html`<section class="goalin">
            <h1 tabindex="-1">終点に着きました</h1>
            <p>目標の${list.length}駅をすべて習得しました。試験までは、復習と実戦テストで力を保ちましょう。</p>
            <a class="btn wide" href="#/test">実戦テストを受ける</a>
            ${goal.express ? html`<a class="link" href="#/start">各駅停車に変えて、残りの駅も学ぶ</a>` : null}
          </section>`}
      ${next || due.length ? html`<${Today} plan=${plan} due=${due} pace=${pace} now=${now} date=${days > 0 ? goal.date : null} spent=${spent} light=${light} />` : null}
    </div>
    <section class="home-r">
      <div class="h-row"><h2>路線図</h2><a class="link" href="#/start">目標を変える</a></div>
      <${Legend} />
      <${RouteMap} skills=${state.skills} on=${new Set(list)} now=${next} />
    </section>
  </main><//>`;
}

/** 今日の予定。いま始めた場合の時刻を、乗換案内のように並べる */
function Today({ plan, due, pace, now, date, spent, light }) {
  let t = now;
  const rows = [];
  if (due.length) {
    rows.push(html`<li class="tl-rev"><time>${clock(t)}</time><i></i><a href="#/review"><b>復習 ${due.length}問</b></a><small>約${minText(due.length * REVIEW_MIN * pace)}</small></li>`);
    t += due.length * REVIEW_MIN * pace * 6e4;
  }
  const show = plan.next.length > 8 ? 6 : 8;
  plan.next.slice(0, show).forEach((id) => {
    const m = byId[id].min * pace;
    rows.push(html`<li key=${id} data-u=${byId[id].u}><time>${clock(t)}</time><i></i><a href=${`#/s/${id}`}><${Badge} id=${id} /><b>${byId[id].title}</b></a><small>約${minText(m)}</small></li>`);
    t += m * 6e4;
  });
  const more = plan.next.slice(show);
  if (more.length) {
    const m = minutes(more, pace);
    rows.push(html`<li data-u=${byId[more[0]].u}><time>${clock(t)}</time><i></i><span>ほか${more.length}駅</span><small>約${minText(m)}</small></li>`);
    t += m * 6e4;
  }
  const over = date && !plan.next.length && !due.length;
  return html`<section class="today">
    <div class="h-row"><h2>${date ? '今日の予定' : 'このあとの予定'}</h2>${plan.got.length || spent ? html`<p class="today-got">ここまで ${[plan.got.length ? `${plan.got.length}駅` : '', spent ? `${spent}分` : ''].filter(Boolean).join('・')}</p>` : null}</div>
    ${over
      ? html`<p class="today-done"><${Icon} n="ok" />今日の分は終わりました。続けて先の駅へ進むこともできます。</p>`
      : html`<ol class="tl">
            ${rows}
            <li class="tl-end"><time>${clock(t)}</time><i></i><span>${date ? '今日の分は終わり' : 'ここまでで一区切り'}</span></li>
          </ol>
          <p class="hint">${date ? `いま始めた場合の時刻です。毎日この量で、${dayText(parseDay(date))}までに復習もふくめて終わります。` : 'いま始めた場合の時刻です。試験日を入れると、1日に進む量を計算します。'}</p>`}
    ${light !== null ? html`<p class="hint">1日の量が多いときは、<a href="#/start">急行</a>（基礎の駅だけ）に変えると1日約${minText(light)}になります。</p>` : null}
  </section>`;
}
