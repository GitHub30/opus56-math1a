// 画面の切りかえ（#/… の住所で決まる）
import { html, render, useState, useEffect, useLayoutEffect, useStore } from './ui/kit.js';
import { byId } from './skills/index.js';
import { Start } from './ui/pages/start.js';
import { Home } from './ui/pages/home.js';
import { Station } from './ui/pages/station.js';
import { Check } from './ui/pages/check.js';
import { Review } from './ui/pages/review.js';
import { Test } from './ui/pages/test.js';
import { Book } from './ui/pages/book.js';
import { Settings } from './ui/pages/settings.js';

const PAGES = { check: ['診断', Check], review: ['復習', Review], test: ['実戦テスト', Test], book: ['公式集', Book], settings: ['設定', Settings], start: ['目標', Start] };
const TITLE = '数IA 最短ルート';

const read = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);

function App() {
  const [[page, arg, mode], setAt] = useState(read);
  useEffect(() => {
    const on = () => setAt(read());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const state = useStore();

  // 画面の色
  useLayoutEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const set = () => window.applyTheme(state.theme);
    set();
    mq.addEventListener('change', set);
    return () => mq.removeEventListener('change', set);
  }, [state.theme]);

  const id = page === 's' && Object.hasOwn(byId, arg || '') ? arg : null;
  const [name, Page] = id ? [byId[id].title, Station] : Object.hasOwn(PAGES, page || '') ? PAGES[page] : [null, state.goal ? Home : Start];
  useEffect(() => {
    document.title = name ? `${name} | ${TITLE}` : `${TITLE}｜数学I・Aを最短で学ぶアプリ`;
  }, [name]);

  return id ? html`<${Station} key=${id} id=${id} mode=${mode} />` : html`<${Page} key=${name || (state.goal ? 'home' : 'first')} />`;
}

const root = document.getElementById('app');
root.textContent = ''; // 「読み込んでいます」を消す
render(html`<${App} />`, root);
document.documentElement.dataset.ready = '1';

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
