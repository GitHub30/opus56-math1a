// 1問の表示・入力・採点
import { html, useState, useEffect, useLayoutEffect, useRef, Rich, Fig, Icon, cx, useFit } from './kit.js';
import { tex, markTex, answerTex } from '../lib/tex.js';
import { grade } from '../core/problem.js';

export const Solution = ({ p }) => html`<div class="solbox">
  <ol class="sol">${p.sol.map((t) => html`<${Rich} as="li" t=${t} />`)}</ol>
  <${Fig} fig=${p.solFig} />
</div>`;

/** 正しい答え。2行以上あるときも、見出しの右にそろえる */
export const Answer = ({ p, label = '正解' }) => html`<div class="right-ans">
  <b>${label}</b>
  <div>${p.kind === 'pick' ? html`<${Rich} t=${p.options[p.answer].t} />` : p.lines.map((l) => html`<span class="eg-l" dangerouslySetInnerHTML=${{ __html: tex(`\\displaystyle ${answerTex(l)}`) }} />`)}</div>
</div>`;

export const Maru = ({ ok }) =>
  ok
    ? html`<svg class="stampmark ok" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M50 93A43 43 0 1 1 50.1 93" /></svg>`
    : html`<svg class="stampmark ng" viewBox="0 0 100 100" aria-hidden="true"><path pathLength="1" d="M20 20L80 80" /><path pathLength="1" d="M80 20L20 80" /></svg>`;

// ---- 入力 --------------------------------------------------------------

/** 解答の入力状態。init を渡すと続きから始める */
export function useAnswer(p, init, onChange) {
  const [cells, setCells] = useState(() => (p.kind === 'mark' ? (init && init.length === p.key.length ? init : p.key.map(() => null)) : null));
  const [sel, setSel] = useState(() => (p.kind === 'pick' && Number.isInteger(init) ? init : null));
  const [cur, setCur] = useState(() => (cells ? Math.max(0, cells.indexOf(null)) : 0));
  const put = (next) => {
    setCells(next);
    onChange?.(next);
  };
  return {
    cells,
    cur,
    sel,
    setCur,
    pick(i) {
      setSel(i);
      onChange?.(i);
    },
    type(ch) {
      put(cells.map((c, i) => (i === cur ? ch : c)));
      setCur(Math.min(cur + 1, cells.length - 1));
    },
    erase() {
      // 今のマスが空なら、1つ前を消す
      const at = cells[cur] === null ? Math.max(0, cur - 1) : cur;
      put(cells.map((c, i) => (i === at ? null : c)));
      setCur(at);
    },
    move: (d) => setCur(Math.min(Math.max(cur + d, 0), cells.length - 1)),
    full: p.kind === 'pick' ? sel !== null : cells.every((c) => c !== null),
    input: p.kind === 'pick' ? sel : cells,
  };
}

/** キーボードの1打を、解答欄の文字・操作に直す（全角入力のままでも使える） */
function keyOf(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const c = e.code || '';
  const digit = /^(Digit|Numpad)(\d)$/.exec(c);
  if (digit && !(e.shiftKey && digit[1] === 'Digit')) return digit[2];
  if (/^[0-9０-９]$/.test(e.key)) return e.key.normalize('NFKC');
  if (c === 'Minus' || c === 'NumpadSubtract' || ['-', 'ー', '−', '－'].includes(e.key)) return '-';
  return e.key;
}

export function useAnswerKeys(p, a, submit, active) {
  const now = useRef(null);
  now.current = { a, submit, active };
  // 画面が変わった直後に打ったキーも受けとれるように、描画と同時に用意する
  useLayoutEffect(() => {
    const on = (e) => {
      const { a, submit, active } = now.current;
      if (!active || document.querySelector('dialog[open]') || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      const k = keyOf(e);
      if (k === null) return;
      if (k === 'Enter') {
        // ボタンにフォーカスがあるときは、そのボタンの操作を優先する
        if (/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName) && !e.target.closest('.opts')) return;
        if (e.repeat || !a.full) return;
        e.preventDefault();
        submit();
      } else if (p.kind === 'pick') {
        if (/^[1-9]$/.test(k) && k <= p.options.length) a.pick(k - 1);
      } else if (/^[0-9-]$/.test(k)) {
        e.preventDefault();
        a.type(k);
      } else if (k === 'Backspace' || k === 'Delete') {
        e.preventDefault();
        a.erase();
      } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
        a.move(k === 'ArrowLeft' ? -1 : 1);
      }
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [p]);
}

const say = (c) => (c === null ? '未入力' : c === '-' ? 'マイナス' : c);

/** 解答欄（マーク式）または選択肢 */
export function AnswerArea({ p, a, res }) {
  if (p.kind === 'pick') {
    return html`<ol class="opts" aria-label="選択肢">
      ${p.options.map((o, i) => {
        const chosen = a.sel === i;
        const cls = res ? (o.ok ? 'ok' : chosen ? 'ng' : '') : chosen ? 'on' : '';
        return html`<li key=${i}>
          <button type="button" class=${cx('opt', cls)} aria-pressed=${chosen} disabled=${Boolean(res)} onClick=${() => a.pick(i)}>
            <span class="opt-n">${res && o.ok && !chosen ? html`<${Icon} n="ok" />` : i + 1}</span>
            <${Rich} t=${o.t} />
          </button>
          ${res && chosen ? html`<${Maru} ok=${res.ok} />` : null}
        </li>`;
      })}
    </ol>`;
  }
  const cells = a.cells.map((ch, i) => ({ ch, cls: res ? (res.marks ? (res.marks[i] ? 'ok' : 'ng') : '') : i === a.cur ? 'on' : '' }));
  const tap = (e) => {
    const t = e.target.closest('[data-slot]');
    if (t && !res) a.setCur(Number(t.dataset.slot));
  };
  return html`<div class="asks" role="group" aria-label=${`解答欄 ${a.cells.map((c, i) => `${p.label(i)} ${say(c)}`).join('、')}`} onClick=${tap}>
    ${p.lines.map((l, i) => html`<div class="ask" key=${i} dangerouslySetInnerHTML=${{ __html: tex(`\\displaystyle ${markTex(l, cells, p.label)}`) }} />`)}
  </div>`;
}

const PAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-'];
export const Pad = ({ a }) => html`<div class="pad" role="group" aria-label="数字の入力">
  ${PAD.map((k) => html`<button type="button" key=${k} aria-label=${k === '-' ? 'マイナス' : k} onClick=${() => a.type(k)}>${k === '-' ? '−' : k}</button>`)}
  <button type="button" class="del" aria-label="1文字消す" onClick=${a.erase}><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h12v14H8l-6-7zM11 9l6 6M17 9l-6 6" /></svg></button>
</div>`;

// ---- 1問 ---------------------------------------------------------------

/**
 * 採点までを1問ぶん受けもつ。問題ごとに key を変えて使う。
 *   onGrade(ok)  採点した瞬間に1回だけ呼ぶ
 *   after        採点後、いちばん下に出すもの（次へ進むボタンなど）
 *   note         採点後、結果のすぐ下に出すもの
 *   open         正解したときも解説を開いておく
 *   help         問題中に出す補助のボタン
 */
export function Problem({ p, pid, tag, onGrade, after, note, open = false, help }) {
  const a = useAnswer(p);
  const [res, setRes] = useState(null);
  const ref = useFit();
  const head = useRef(null);
  const dock = useRef(null);
  const finish = (r) => {
    if (res) return;
    setRes(r);
    onGrade(r.ok);
  };
  const submit = () => a.full && finish(grade(p, a.input));
  useAnswerKeys(p, a, submit, !res);
  useEffect(() => {
    if (!res) return;
    // 結果が見える位置まで動かし、Enter で次へ進めるようにする
    dock.current?.querySelector('.btn')?.focus({ preventScroll: true });
    const box = head.current.getBoundingClientRect();
    const low = (dock.current?.getBoundingClientRect().top ?? innerHeight) - 70;
    if (box.top > low || box.top < 60) scrollBy({ top: box.top - innerHeight * 0.4, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [res]);

  return html`<div class="prob" data-pid=${pid}>
    <div class="wrap prob-in" ref=${ref}>
      ${tag ? html`<p class="prob-tag">${tag}</p>` : null}
      <${Rich} as="div" class="qt" t=${p.q} />
      <${Fig} fig=${p.fig} />
      <div class="answer">
        <${AnswerArea} p=${p} a=${a} res=${res} />
        ${res && !res.gave && p.kind === 'mark' ? html`<${Maru} ok=${res.ok} />` : null}
      </div>
      <div class=${cx('res', res && (res.ok ? 'ok' : 'ng'))} aria-live="polite" ref=${head}>
        ${res
          ? html`<h2>${res.ok ? '正解' : res.gave ? '答えを確認' : '不正解'}</h2>
              ${res.msg ? html`<${Rich} as="p" class="res-msg" t=${res.msg} />` : null}
              ${res.ok ? null : html`<${Answer} p=${p} />`}
              ${note}
              ${res.ok && !open ? html`<details class="more"><summary>解説を見る</summary><${Solution} p=${p} /></details>` : html`<h3>解説</h3><${Solution} p=${p} />`}`
          : null}
      </div>
    </div>
    <div class="dock" ref=${dock}>
      <div class="wrap">
        ${res
          ? after
          : html`${p.kind === 'mark' ? html`<${Pad} a=${a} />` : null}
              <button type="button" class="btn wide" disabled=${!a.full} onClick=${submit}>答え合わせ</button>
              <p class="dock-sub">${help}<button type="button" class="link" onClick=${() => finish({ ok: false, gave: true, msg: null, marks: null })}>わからない</button></p>`}
      </div>
    </div>
  </div>`;
}
