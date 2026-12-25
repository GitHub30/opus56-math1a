// 1つの駅の要点。学習画面・問題中の「要点を見る」・公式集で使う
import { html, Rich, Fig, useFit, useMemo } from './kit.js';
import { keyHtml, tex, answerTex } from '../lib/tex.js';
import { makeProblem } from '../core/drill.js';
import { WIDGETS } from './widgets.js';
import { Solution } from './problem.js';

export function Keys({ s }) {
  return html`<div class="keys">${s.key.map((k) => html`<div class="key" dangerouslySetInnerHTML=${{ __html: keyHtml(k) }} />`)}</div>`;
}

export function KeyPoints({ s, widget = true, example = false }) {
  const ref = useFit();
  const W = widget && WIDGETS[s.widget];
  return html`<div class="kp" ref=${ref}>
    <${Keys} s=${s} />
    ${W ? html`<${W} />` : s.keyFig ? html`<${Fig} fig=${s.keyFig()} />` : null}
    <ul class="how">${s.how.map((t) => html`<${Rich} as="li" t=${t} />`)}</ul>
    <p class="miss"><b>ミス注意</b><${Rich} t=${s.miss} /></p>
    ${example ? html`<${Example} s=${s} />` : null}
  </div>`;
}

/** 例題。いつも同じ問題を出す */
function Example({ s }) {
  const p = useMemo(() => makeProblem(s.id, 1, s.eg || 1), [s.id]);
  return html`<section class="eg">
    <h3>例題</h3>
    <${Rich} as="div" class="qt" t=${p.q} />
    <${Fig} fig=${p.fig} />
    <${Solution} p=${p} />
    <p class="eg-ans"><b>答え</b>${p.kind === 'pick' ? html`<${Rich} t=${p.options[p.answer].t} />` : p.lines.map((l) => html`<span class="eg-l" dangerouslySetInnerHTML=${{ __html: tex(`\\displaystyle ${answerTex(l)}`) }} />`)}</p>
  </section>`;
}
