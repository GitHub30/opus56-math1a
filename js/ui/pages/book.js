// 公式集。全駅の要点を一覧で見る。印刷もできる
import { html, useState, useStore, useTop, useFit, useMemo, cx, Badge, Mark, Rich, Fig } from '../kit.js';
import { UNITS } from '../../skills/index.js';
import { Keys } from '../keypoints.js';
import { Shell } from '../shell.js';

const flat = (s) => [s.id, s.title, s.short, ...s.key, ...s.how, s.miss].join(' ').normalize('NFKC').toLowerCase();

export function Book() {
  const { skills } = useStore();
  const [u, setU] = useState('');
  const [word, setWord] = useState('');
  const ref = useFit();
  useTop();
  const index = useMemo(() => Object.fromEntries(UNITS.flatMap((x) => x.skills).map((s) => [s.id, flat(s)])), []);
  const words = word.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
  const list = UNITS.filter((x) => !u || x.id === u)
    .map((x) => ({ ...x, skills: x.skills.filter((s) => words.every((w) => index[s.id].includes(w))) }))
    .filter((x) => x.skills.length);
  return html`<${Shell} tab="book"><main class="wrap wide book" ref=${ref}>
    <div class="book-top">
      <h1 tabindex="-1">公式集</h1>
      <div class="book-tools">
        <input type="search" aria-label="公式を検索" placeholder="余弦定理、判別式 など" value=${word} onInput=${(e) => setWord(e.target.value)} />
        <button type="button" class="btn sub" onClick=${() => print()}>印刷</button>
      </div>
      <div class="chips" role="group" aria-label="単元で絞りこむ">
        <button type="button" class=${cx('chip', !u && 'on')} aria-pressed=${!u} onClick=${() => setU('')}>すべて</button>
        ${UNITS.map((x) => html`<button type="button" key=${x.id} data-u=${x.id} class=${cx('chip', u === x.id && 'on')} aria-pressed=${u === x.id} onClick=${() => setU(u === x.id ? '' : x.id)}><${Mark} u=${x.id} />${x.name}</button>`)}
      </div>
    </div>
    ${list.length
      ? list.map((x) => html`<section key=${x.id} data-u=${x.id} class="book-u">
          <h2><${Mark} u=${x.id} big />${x.name}<small>${x.sub}</small></h2>
          <div class="cards">
            ${x.skills.map((s) => html`<article class="card" key=${s.id}>
              <h3><${Badge} id=${s.id} /><a href=${`#/s/${s.id}/k`}>${s.title}</a>${skills[s.id]?.st ? html`<span class="got">${skills[s.id].st === 'done' ? '習得' : '通過'}</span>` : null}</h3>
              <${Keys} s=${s} />
              <${Fig} fig=${s.keyFig && s.keyFig()} />
              <p class="miss"><b>ミス注意</b><${Rich} t=${s.miss} /></p>
            </article>`)}
          </div>
        </section>`)
      : html`<p class="none">「${word}」に合う公式は見つかりませんでした。</p>`}
  </main><//>`;
}
