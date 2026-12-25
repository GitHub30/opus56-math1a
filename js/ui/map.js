// 路線図。単元が路線、学ぶ項目が駅
import { html, cx } from './kit.js';
import { UNITS } from '../skills/index.js';

const SUBS = ['数学I', '数学A'];
const COLS = Math.max(...UNITS.map((u) => u.skills.length));

/** 縦書きの中の数字・英字は、横に並べて1文字分に収める */
const Tate = ({ t }) => t.split(/([0-9A-Za-z]+)/).map((x) => (/^[0-9A-Za-z]+$/.test(x) ? html`<span class="tcy">${x}</span>` : x));

const WORD = { done: '習得', skip: '通過', now: '次の駅', todo: 'これから', out: '目標の範囲外' };

/** on: 目標で通る駅の集合。now: 次の駅。link: 駅を押すと開く */
export function RouteMap({ skills, on, now = null, link = true }) {
  const status = (id) => (skills[id] && skills[id].st) || (id === now ? 'now' : on.has(id) ? 'todo' : 'out');
  return html`<div class="rmap">
    ${SUBS.map(
      (sub) => html`<section class="rmap-sub" key=${sub}>
        <h3>${sub}</h3>
        ${UNITS.filter((u) => u.sub === sub).map((u) => {
          const use = u.skills.filter((s) => on.has(s.id));
          const got = use.filter((s) => skills[s.id] && skills[s.id].st).length;
          return html`<div class=${cx('ln', !use.length && 'ln-out')} data-u=${u.id} key=${u.id}>
            <p class="ln-name"><span class="ltr" aria-hidden="true">${u.id}</span>${u.name}<small>${use.length ? `${got}/${use.length}` : '範囲外'}</small></p>
            <ol class="sts" style=${`--n:${COLS}`}>
              ${u.skills.map((s) => {
                const st = status(s.id);
                const body = html`<i class="dot"></i><span class="nm"><${Tate} t=${s.short} /></span>`;
                const label = `${s.id} ${s.title}（${WORD[st]}）`;
                return html`<li class=${`st ${st}`} key=${s.id}>${link ? html`<a href=${`#/s/${s.id}`} aria-label=${label} title=${s.title}>${body}</a>` : html`<span role="img" aria-label=${label} title=${s.title}>${body}</span>`}</li>`;
              })}
            </ol>
          </div>`;
        })}
      </section>`,
    )}
  </div>`;
}

export const Legend = () => html`<ul class="legend" aria-label="記号の意味">
  <li class="st done"><i class="dot"></i>習得</li>
  <li class="st skip"><i class="dot"></i>通過（診断で確認ずみ）</li>
  <li class="st todo"><i class="dot"></i>これから</li>
</ul>`;
