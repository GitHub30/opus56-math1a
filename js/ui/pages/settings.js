// 設定と学習記録の管理
import { html, useState, useStore, useTop, goalOf, cx, go } from '../kit.js';
import { update, clean, blank } from '../../core/store.js';
import { targets, remaining } from '../../core/route.js';
import { parseDay, dayText, isoDay, today } from '../../core/day.js';
import { UNITS } from '../../skills/index.js';
import { firstOf } from './home.js';
import { Confirm } from './test.js';
import { Shell } from '../shell.js';

const Seg = ({ name, v, set, items }) => html`<div class=${cx('seg', items.length === 3 && 'three')}>${items.map(([k, t]) => html`<label key=${k} class=${cx(v === k && 'on')}><input type="radio" name=${name} checked=${v === k} onChange=${() => set(k)} /><b>${t}</b></label>`)}</div>`;

export function Settings() {
  const state = useStore();
  const goal = goalOf(state);
  const [msg, setMsg] = useState(null);
  const [ask, setAsk] = useState(null);
  useTop();
  const range = goal.range === 'units' ? goal.units.map((u) => UNITS.find((x) => x.id === u).name).join('・') : goal.range === 'kyotsu' ? '共通テスト' : '全範囲';

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `suu1a-route-${isoDay(today())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
    setMsg({ t: '学習記録をファイルに書き出しました。' });
  };
  const load = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      if (!raw || raw.v !== 1 || typeof raw.skills !== 'object') throw new Error();
      setAsk({ next: clean(raw) });
    } catch {
      setMsg({ ng: true, t: 'このファイルは読み込めませんでした。このアプリで書き出したファイルを選んでください。' });
    }
  };
  const count = (s) => Object.values(s.skills).filter((r) => r.st).length;

  return html`<${Shell} tab="settings"><main class="wrap plain settings">
    <h1 tabindex="-1">設定</h1>
    ${msg ? html`<p class=${cx('notice', msg.ng && 'ng')} role="status">${msg.t}</p>` : null}
    <section>
      <h2>目標</h2>
      <p>${range}（${goal.express ? '急行・基礎の駅だけ' : '各駅停車'}）${goal.date ? html`<br />試験日 ${dayText(parseDay(goal.date))}` : null}<br />${targets(goal).length}駅のうち 残り${remaining(goal, state.skills).length}駅</p>
      <div class="acts"><a class="btn sub" href="#/start">目標を変える</a><a class="btn sub" href="#/check">診断を受ける</a></div>
      <p class="hint">診断では、もうできる駅をまとめて通過にできます。</p>
    </section>
    <section>
      <h2>駅を開いたとき、最初に出すもの</h2>
      <${Seg} name="first" v=${firstOf(state)} set=${(v) => update((s) => void (s.first = v))} items=${[['key', '要点'], ['drill', '問題']]} />
    </section>
    <section>
      <h2>画面の色</h2>
      <${Seg} name="theme" v=${state.theme} set=${(v) => update((s) => void (s.theme = v))} items=${[['auto', '端末と同じ'], ['light', '明るい'], ['dark', '暗い']]} />
    </section>
    <section>
      <h2>学習記録</h2>
      <p>記録は、この端末のブラウザの中だけに保存しています。どこにも送信しません。機種変更のときは、書き出したファイルを新しい端末で読み込んでください。</p>
      <div class="acts">
        <button type="button" class="btn sub" onClick=${save}>書き出す</button>
        <label class="btn sub filebtn">読み込む<input type="file" accept="application/json,.json" onChange=${load} /></label>
        <button type="button" class="btn sub danger" onClick=${() => setAsk({ next: null })}>すべて消す</button>
      </div>
    </section>
    <section class="about">
      <h2>このアプリについて</h2>
      <p>問題は数を変えて毎回つくり、答えは別の計算で確かめています。通信ができないときも、一度開いていれば使えます。</p>
      <p>ホーム画面に追加すると、アプリのように開けます。</p>
      <p class="hint">使用しているもの: KaTeX（MIT）、Preact・htm（MIT / Apache-2.0）、BIZ UDPゴシック（SIL OFL 1.1）。<a href="https://github.com/GitHub30/opus56-math1a">ソースコード</a></p>
    </section>
    ${ask
      ? html`<${Confirm}
          title=${ask.next ? '記録を置きかえますか？' : '記録をすべて消しますか？'}
          text=${ask.next ? `ファイルには${count(ask.next)}駅の記録があります。今の記録（${count(state)}駅）は消えます。` : `${count(state)}駅の習得記録と目標が消えます。元に戻せません。`}
          yes=${ask.next ? '置きかえる' : 'すべて消す'}
          danger
          onNo=${() => setAsk(null)}
          onYes=${() => {
            const n = ask.next;
            sessionStorage.clear();
            setAsk(null);
            update(() => n || { ...blank(), theme: state.theme });
            setMsg({ t: n ? '学習記録を読み込みました。' : '学習記録を消しました。' });
            if (!n) go('#/');
          }}
        />`
      : null}
  </main><//>`;
}
