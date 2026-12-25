// 要点に出す、動かして確かめる図
import { html, useState, Rich } from './kit.js';
import { tex, figHtml } from '../lib/tex.js';
import { plane, Geo, polar, unitCircle } from '../lib/fig.js';
import { r, vertexForm, sg } from '../lib/math.js';

const T = ({ t, cls = '' }) => html`<span class=${cls} dangerouslySetInnerHTML=${{ __html: tex(t) }} />`;
const F = ({ fig }) => html`<div dangerouslySetInnerHTML=${{ __html: figHtml(fig) }} />`;

const Slider = ({ label, name, v, set, min, max, step = 1, text }) => html`<label class="sl">
  <${T} t=${label} cls="sl-l" />
  <input type="range" aria-label=${name} aria-valuetext=${text} min=${min} max=${max} step=${step} value=${v} onInput=${(e) => set(Number(e.target.value))} />
  <span class="sl-v">${text}</span>
</label>`;

const num = (v) => String(v).replace('-', '−');

const Box = ({ lead, children }) => html`<div class="wd"><${Rich} as="p" class="wd-lead" t=${lead} />${children}</div>`;

/** 頂点と係数 */
function Vertex() {
  const [a, setA] = useState(1);
  const [p, setP] = useState(2);
  const [q, setQ] = useState(-1);
  const fig = plane({ x: [-5, 5], y: [-5, 5], h: 230 })
    .parab(a, 0, 0, { cls: 'f-main2' })
    .parab(a, -2 * a * p, a * p * p + q)
    .vline(p)
    .point(p, q, { t: `(${p},\\ ${q})`, d: a > 0 ? 's' : 'n' })
    .done(`y=a(x-p)^2+q のグラフ。頂点は (${p}, ${q})`);
  return html`<${Box} lead="つまみを動かすと、頂点が $(p, q)$ へ移ります。">
    <${F} fig=${fig} />
    <p class="wd-eq"><${T} t=${`y=${vertexForm(a, p, q)}`} /></p>
    <${Slider} label="a" name="x^2 の係数 a" v=${a} set=${(v) => setA(v === 0 ? (a > 0 ? -1 : 1) : v)} min=${-2} max=${2} text=${num(a)} />
    <${Slider} label="p" name="頂点の x 座標 p" v=${p} set=${setP} min=${-3} max=${3} text=${num(p)} />
    <${Slider} label="q" name="頂点の y 座標 q" v=${q} set=${setQ} min=${-3} max=${3} text=${num(q)} />
  <//>`;
}

/** 定義域が動くときの最大・最小 */
function Moving() {
  const [a, setA] = useState(-0.5);
  const f = (x) => (x - 2) ** 2 + 1;
  const b = a + 2;
  const lo = b < 2 ? b : a > 2 ? a : 2;
  const hi = a < 1 ? [a] : a > 1 ? [b] : [a, b];
  const g = plane({ x: [-1.9, 5.9], y: [-1.6, 11], h: 230 })
    .band(a, b)
    .parab(1, -4, 5, { cls: 'f-main2' })
    .parab(1, -4, 5, { lo: a, hi: b })
    .vline(2);
  hi.forEach((x) => g.point(x, f(x), { t: r`\text{最大}`, d: x < 2 ? 'ne' : 'nw' }));
  g.point(lo, f(lo), { t: r`\text{最小}`, d: 's' });
  const min = b < 2 ? '軸は定義域の右 → 右端 $x=a+2$ で最小' : a > 2 ? '軸は定義域の左 → 左端 $x=a$ で最小' : '軸が定義域の中 → 頂点 $x=2$ で最小';
  const max = a < 1 ? '軸は中央より右 → 遠いほうの左端 $x=a$ で最大' : a > 1 ? '軸は中央より左 → 遠いほうの右端 $x=a+2$ で最大' : '軸がちょうど中央 → 両端で最大';
  return html`<${Box} lead="定義域を動かして、最大・最小の場所が変わる瞬間を見つけてください。">
    <${F} fig=${g.done('y=x^2-4x+5 のグラフと定義域')} />
    <p class="wd-eq"><${T} t=${r`y=x^2-4x+5\quad (a\leqq x\leqq a+2)`} /></p>
    <${Slider} label="a" name="定義域の左端 a" v=${a} set=${setA} min=${-1} max=${3} step=${0.5} text=${num(a)} />
    <dl class="wd-say"><div><dt>最小</dt><${Rich} as="dd" t=${min} /></div><div><dt>最大</dt><${Rich} as="dd" t=${max} /></div></dl>
  <//>`;
}

/** 判別式と共有点の個数 */
function Discriminant() {
  const [c, setC] = useState(3);
  const D = 16 - 4 * c;
  const n = D > 0 ? 2 : D === 0 ? 1 : 0;
  const g = plane({ x: [-1.6, 5.6], y: [-5, 7], h: 230 }).parab(1, -4, c);
  if (n === 2) [2 - Math.sqrt(4 - c), 2 + Math.sqrt(4 - c)].forEach((x) => g.point(x, 0));
  if (n === 1) g.point(2, 0);
  return html`<${Box} lead="グラフを上下に動かすと、$D$ の符号と共有点の個数が同時に変わります。">
    <${F} fig=${g.done(`y=x^2-4x+${c} のグラフ。x軸との共有点は ${n} 個`)} />
    <p class="wd-eq"><${T} t=${`y=x^2-4x${c ? sg(c) : ''}`} /></p>
    <${Slider} label="c" name="定数項 c" v=${c} set=${setC} min=${0} max=${8} text=${String(c)} />
    <p class="wd-eq"><${T} t=${`D=(-4)^2-4\\times ${c}=${D}`} /><span class="wd-n">${D > 0 ? '正' : D === 0 ? 'ゼロ' : '負'} → 共有点 ${n}個</span></p>
  <//>`;
}

const DEG = [0, 30, 45, 60, 90, 120, 135, 150, 180];
const S2 = r`\frac{\sqrt2}{2}`;
const S3 = r`\frac{\sqrt3}{2}`;
const H = r`\frac12`;
const SIN = ['0', H, S2, S3, '1', S3, S2, H, '0'];
const COS = ['1', S3, S2, H, '0', `-${H}`, `-${S2}`, `-${S3}`, '-1'];
const TAN = ['0', r`\frac{\sqrt3}{3}`, '1', r`\sqrt3`, r`\text{なし}`, r`-\sqrt3`, '-1', r`-\frac{\sqrt3}{3}`, '0'];

/** 単位円 */
function Unit() {
  const [i, setI] = useState(5);
  const inner = i > 0 && i < 8 && i !== 4;
  const fig = unitCircle([{ deg: DEG[i], ...(inner ? { px: COS[i], py: SIN[i] } : {}) }]);
  return html`<${Box} lead=${r`角度を変えて、点の $x$ 座標（$\cos\theta$）と $y$ 座標（$\sin\theta$）を見てください。`}>
    <${F} fig=${fig} />
    <${Slider} label=${r`\theta`} name="角度" v=${i} set=${setI} min=${0} max=${8} text=${`${DEG[i]}°`} />
    <p class="wd-eq wd-3"><${T} t=${r`\sin\theta=${SIN[i]}`} /><${T} t=${r`\cos\theta=${COS[i]}`} /><${T} t=${r`\tan\theta=${TAN[i]}`} /></p>
  <//>`;
}

/** 円周角 */
function Circle() {
  const [k, setK] = useState(30);
  const [A, B] = [215, 325]; // 弧 AB の中心角は 110°
  // 0〜80 は大きいほうの弧、81〜100 は小さいほうの弧の上
  const major = k <= 80;
  const deg = major ? B - 360 + 14 + (k / 80) * (250 - 28) : A + 16 + ((k - 80) / 20) * (110 - 32);
  const O = [0, 0];
  const g = new Geo({ O, A: polar(1, A), B: polar(1, B), P: polar(1, deg) }, { maxH: 250 });
  g.circ('O', 1, 'f-sub').seg('O', 'A', 'f-dash').seg('O', 'B', 'f-dash').seg('P', 'A').seg('P', 'B').ang('APB', major ? r`55^\circ` : r`125^\circ`, { tcls: 'sm hot' });
  if (major) g.ang('AOB', r`110^\circ`, { cls: 'f-sub' });
  g.dot('OABP').name({ A: null, B: null, P: null });
  return html`<${Box} lead=${r`点 $\mathrm P$ を円の上で動かしても、角の大きさは変わりません。`}>
    <${F} fig=${g.done('円周角と中心角')} />
    <${Slider} label=${r`\mathrm P`} name="点 P の位置" v=${k} set=${setK} min=${0} max=${100} text="" />
    <p class="wd-say1">${major ? '中心角 110° の半分で、いつも 55°' : '反対側の弧に移ると 180° − 55° ＝ 125°'}</p>
  <//>`;
}

export const WIDGETS = { vertex: Vertex, moving: Moving, discriminant: Discriminant, unit: Unit, circle: Circle };
