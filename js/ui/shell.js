// ホーム・公式集・設定などの外枠（上のタイトルと、画面を切りかえるタブ）
import { html, useStore, Icon } from './kit.js';
import { dueList } from '../core/srs.js';
import { studyDay } from '../core/day.js';

const TABS = [
  ['', 'ルート', 'route'],
  ['review', '復習', 'back'],
  ['test', 'テスト', 'test'],
  ['book', '公式集', 'book'],
  ['settings', '設定', 'set'],
];

export function Shell({ tab = null, bare = false, children }) {
  const due = dueList(useStore().skills, studyDay()).length;
  return html`<div class=${bare ? 'shell bare' : 'shell'}>
    <header class="top"><div class="wrap wide top-in">
      <a class="logo" href="#/"><img src="assets/icons/icon.svg" width="30" height="30" alt="" /><b>数IA 最短ルート</b></a>
      ${bare
        ? null
        : html`<nav class="tabs" aria-label="メニュー">
            ${TABS.map(([path, name, icon]) => html`<a key=${path} href=${`#/${path}`} aria-current=${tab === path ? 'page' : null}><${Icon} n=${icon} /><span>${name}</span>${path === 'review' && due ? html`<em aria-label=${`${due}問`}>${due}</em>` : null}</a>`)}
          </nav>`}
    </div></header>
    ${children}
  </div>`;
}
