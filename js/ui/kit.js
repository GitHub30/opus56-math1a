// 画面で共通に使う部品
import { html, render, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from '../../vendor/preact/htm-preact.mjs';
import * as store from '../core/store.js';
import { rich, figHtml, tex, texSize, wrapEq, loose, WIDE } from '../lib/tex.js';
import { UNITS, byId } from '../skills/index.js';
import { studyDay } from '../core/day.js';
export { goalOf } from '../core/route.js';

export { html, render, useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback };

const units = Object.fromEntries(UNITS.map((u) => [u.id, u]));
/** 駅または路線の記号から、路線（単元） */
export const unitOf = (id) => units[byId[id] ? byId[id].u : id];

export const go = (path) => (location.hash = path);
export const cx = (...xs) => xs.filter(Boolean).join(' ');

export function useStore() {
  const [, set] = useState(0);
  useEffect(() => store.subscribe(() => set((n) => n + 1)), []);
  return store.get();
}

/** 途中の状態。タブを読み込みなおしても続きからできるようにする */
export const keep = {
  get(k) {
    try {
      return JSON.parse(sessionStorage.getItem(`math1a-${k}`));
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      if (v === null) sessionStorage.removeItem(`math1a-${k}`);
      else sessionStorage.setItem(`math1a-${k}`, JSON.stringify(v));
    } catch {
      /* 保存できなくても学習は続けられる */
    }
  },
};

/** 学習した時間を記録する */
export function addTime(s, ms, n = 0) {
  const d = studyDay();
  const r = s.days[d] || { ms: 0, n: 0 };
  s.days[d] = { ms: Math.min(r.ms + Math.round(ms), 864e5), n: r.n + n };
}

/**
 * 実際に学習している時間をはかる。画面をかくしている間と、2分以上操作がない間は数えない。
 * 返り値の関数を呼ぶと、前に呼んでからの時間（ミリ秒）を返す。
 */
export function useStudyTime() {
  const ms = useRef(0);
  useEffect(() => {
    let touched = Date.now();
    let tick = touched;
    const touch = () => (touched = Date.now());
    const count = () => {
      const t = Date.now();
      if (!document.hidden && t - touched < 12e4) ms.current += Math.min(t - tick, 2000);
      tick = t;
    };
    const timer = setInterval(count, 1000);
    const evs = ['pointerdown', 'keydown', 'scroll'];
    evs.forEach((e) => addEventListener(e, touch, { passive: true, capture: true }));
    return () => {
      clearInterval(timer);
      evs.forEach((e) => removeEventListener(e, touch, { capture: true }));
      count();
      if (ms.current > 3000) store.update((s) => addTime(s, ms.current));
    };
  }, []);
  return useCallback(() => {
    const v = ms.current;
    ms.current = 0;
    return v;
  }, []);
}

// ---- 数式まじりの文章と図 ----------------------------------------------

export const Rich = ({ t, as = 'span', ...rest }) => html`<${as} ...${rest} dangerouslySetInnerHTML=${{ __html: rich(t) }} />`;
export const Fig = ({ fig }) => (fig ? html`<div class="figbox" dangerouslySetInnerHTML=${{ __html: figHtml(fig) }} />` : null);

/** 1行に収めるのに必要な幅。別行の数式は、途中で折れていたら、折れる前の長さを返す */
function needed(e) {
  if (e.dataset.src) {
    const rows = [...e.querySelectorAll('.katex-html > .katex-base')].map((b) => b.getBoundingClientRect());
    if (rows.some((b, i) => i && b.top > rows[i - 1].bottom - 3)) return Math.max(e.clientWidth + 2, rows.reduce((n, b) => n + b.width, 2));
  }
  return e.scrollWidth;
}
const over = (els) => els.map((e) => [e, e.clientWidth, needed(e)]).filter(([, room, need]) => room > 0 && need > room + 1);
const shrink = (e, k) => (e.style.fontSize = `${(parseFloat(getComputedStyle(e).fontSize) * Math.max(0.72, k * 0.985)).toFixed(2)}px`);

/**
 * 横幅に入らない数式を整える。少し長いだけなら、縮めて1行に収める。
 * もっと長い別行の数式は「=」の前で折ってそろえ、それでも長ければ、ふつうに折り返す。
 * どうしても入らないものは、横にスクロールできる。
 */
export function fitMath(root) {
  if (!root) return;
  const els = [...root.querySelectorAll('.dm, .ask, .key')];
  els.forEach((e) => {
    e.style.fontSize = '';
    if (e.dataset.cut) {
      e.innerHTML = tex(wrapEq(e.dataset.src), true);
      delete e.dataset.cut;
    }
  });
  const cut = [];
  const put = (e, t) => {
    e.dataset.cut = '1';
    e.innerHTML = tex(t, true);
    cut.push(e);
  };
  over(els).forEach(([e, room, need]) => {
    const k = room / need;
    const { src } = e.dataset;
    const t = src && k < 0.9 ? wrapEq(src, Math.floor(Math.min(WIDE, texSize(src)) * k)) : null;
    if (t && t !== wrapEq(src)) put(e, t);
    else if (t && k < 0.75) put(e, loose(src));
    else shrink(e, k);
  });
  over([...cut]).forEach(([e, room, need]) => {
    if (room / need >= 0.75) return shrink(e, room / need);
    put(e, loose(e.dataset.src));
    if (e.scrollWidth > room + 1) shrink(e, room / e.scrollWidth);
  });
}

/** 描画のたびに、数式を幅に合わせる */
export function useFit() {
  const ref = useRef(null);
  useLayoutEffect(() => fitMath(ref.current));
  useEffect(() => {
    let live = true;
    const run = () => live && fitMath(ref.current);
    const open = (e) => ref.current?.contains(e.target) && fitMath(e.target); // 「解説を見る」を開いたとき
    // 数式のフォントは必要になってから読み込まれるので、そのたびに測りなおす
    document.fonts?.ready.then(run);
    document.fonts?.addEventListener('loadingdone', run);
    addEventListener('resize', run);
    document.addEventListener('toggle', open, true);
    return () => {
      live = false;
      document.fonts?.removeEventListener('loadingdone', run);
      removeEventListener('resize', run);
      document.removeEventListener('toggle', open, true);
    };
  }, []);
  return ref;
}

// ---- 駅のサイン --------------------------------------------------------

export const Badge = ({ id, big }) => html`<span class=${cx('badge', big && 'big')} data-u=${byId[id].u} aria-hidden="true"><b>${id[0]}</b><i>${id.slice(1)}</i></span>`;
export const Mark = ({ u, big }) => html`<span class=${cx('ltr', big && 'big')} data-u=${u} aria-hidden="true">${u}</span>`;

/** 駅名標。前後の駅と、進む向きを示す */
export function Sign({ id, prev = null, next = null, as = 'h1', note = null, children }) {
  const s = byId[id];
  const u = unitOf(id);
  const end = (x, cls) =>
    x ? html`<span class=${cls}>${byId[x].u !== s.u ? html`<${Mark} u=${byId[x].u} />` : null}${byId[x].short}</span>` : html`<span class=${cls}>${cls === 'to' ? '終点' : '始発'}</span>`;
  return html`<div class="sign" data-u=${s.u}>
    <div class="sign-top">
      <${Badge} id=${id} big />
      <div>
        <p class="sign-sub">${u.sub} ${u.name}${note ? html`<span class="sign-note">${note}</span>` : null}</p>
        <${as} class="sign-name" tabindex="-1">${s.title}</${as}>
      </div>
    </div>
    <div class="band" style=${next && byId[next].u !== s.u ? `--next: var(--${byId[next].u})` : ''} aria-hidden="true"><i></i></div>
    <p class="sign-ends">${end(prev, 'from')}${end(next, 'to')}</p>
    ${children}
  </div>`;
}

// ---- 小物 --------------------------------------------------------------

const PATHS = {
  x: 'M5 5l14 14M19 5L5 19',
  next: 'M9 5l7 7-7 7',
  back: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5',
  route: 'M5 6a2 2 0 1 0 0-.1zM19 18a2 2 0 1 0 0-.1zM7 6h8a4 4 0 0 1 0 8H9a2 2 0 0 0 0 4h8',
  test: 'M12 8v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9.5 2h5',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  set: 'M4 7h9M17 7h3M15 7a2 2 0 1 0 0-.1zM4 17h3M11 17h9M9 17a2 2 0 1 0 0-.1z',
  ok: 'M5 12.5l4.5 4.5L19 7.5',
};
export const Icon = ({ n }) => html`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d=${PATHS[n]} /></svg>`;

/** 数と単位で大きさを変える。「5時間20分」→ 5<small>時間</small>20<small>分</small> */
export const Num = ({ t }) => t.split(/(\d+)/).map((x) => (/\d/.test(x) ? x : x ? html`<small>${x}</small>` : null));

/** 下から出る説明 */
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.open && d.close();
  }, []);
  return html`<dialog class="sheet" ref=${ref} aria-label=${title} onClose=${onClose} onClick=${(e) => e.target === ref.current && ref.current.close()}>
    <div class="sheet-in">
      <div class="sheet-top"><h2>${title}</h2><button class="iconbtn" type="button" aria-label="閉じる" onClick=${() => ref.current.close()}><${Icon} n="x" /></button></div>
      ${children}
    </div>
  </dialog>`;
}

/** 画面が変わったら、いちばん上から読めるようにする */
export function useTop(...deps) {
  useLayoutEffect(() => {
    scrollTo(0, 0);
    document.querySelector('main h1, main h2')?.focus({ preventScroll: true });
  }, deps);
}

/** 練習や診断の画面の上の帯 */
export const Bar = ({ u, label, children, onQuit, quit = '中断してホームに戻る' }) => html`<header class="bar" data-u=${u}>
  <div class="wrap bar-in">
    ${onQuit
      ? html`<button class="iconbtn" type="button" aria-label=${quit} title=${quit} onClick=${onQuit}><${Icon} n="x" /></button>`
      : html`<a class="iconbtn" href="#/" aria-label=${quit} title=${quit}><${Icon} n="x" /></a>`}
    <p class="bar-t">${label}</p>
    ${children}
  </div>
</header>`;
