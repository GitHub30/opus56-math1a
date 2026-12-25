// 数式まじりの文章を HTML にする。
//   $...$ 行内数式 / $$...$$ 別行の数式 / **...** 強調 / 改行はそのまま改行
const cache = new Map();
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

export function tex(t, display = false) {
  const id = (display ? 'D' : 'I') + t;
  let html = cache.get(id);
  if (html === undefined) {
    html = globalThis.katex.renderToString(t, {
      displayMode: display,
      throwOnError: false,
      strict: false,
      trust: true, // 解答欄に data-slot をつけるため。入力はすべてこのアプリの教材
    });
    if (cache.size > 3000) cache.clear();
    cache.set(id, html);
  }
  return html;
}

/** 数式のおおよその文字数（折り返しの判断用） */
const GROUP = String.raw`\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}`;
const FRAC = new RegExp(String.raw`\\[dt]?frac${GROUP}${GROUP}`, 'g');
export function texSize(t) {
  return t
    .replace(FRAC, (_, a, b) => (a.length > b.length ? a : b))
    .replace(/\\(mathrm|text|left|right|displaystyle|[,;:! ])/g, '')
    .replace(/\\(sin|cos|tan)/g, 'sin')
    .replace(/\\[a-zA-Z]+/g, 'x')
    .replace(/[{}^_\s]/g, '').length;
}

/** 「A=60^\circ,\ b=3」のような並びを、いちばん外側のコンマで分ける */
export function splitCommas(t) {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '\\' && (t[i + 1] === '{' || t[i + 1] === '}')) {
      depth += t[i + 1] === '{' ? 1 : -1;
      i++;
    } else if ('{(['.includes(c)) depth++;
    else if ('})]'.includes(c)) depth--;
    else if (c === ',' && depth === 0) {
      const sep = t.slice(i).match(/^,(\\ |\\quad ?)+/);
      if (sep) {
        out.push(t.slice(from, i));
        from = i + sep[0].length;
        i = from - 1;
      }
    }
  }
  out.push(t.slice(from));
  return out;
}

/**
 * スマホ幅に入らない長い別行の数式を、「=」や「⇒」の前で改行してそろえる。
 *   A=B=C      →  A&=B \\ &=C
 *   A=B, C=D   →  A&=B \\ C&=D
 */
const WIDE = 25;
export function wrapEq(t) {
  if (/\\begin|\\\\/.test(t) || texSize(t) <= WIDE) return t;
  const eqs = splitCommas(t);
  if (eqs.length > 1 && !/[<>]|\\(Rightarrow|leqq|geqq|neq)/.test(t) && eqs.every((e) => /^[^=]{1,40}=/.test(e))) {
    return `\\begin{aligned}${eqs.map((e) => e.replace('=', '&=')).join('\\\\[4pt]')}\\end{aligned}`;
  }
  const cuts = [];
  let depth = 0;
  let arrow = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '\\' && (t[i + 1] === '{' || t[i + 1] === '}')) i++;
    else if ('{(['.includes(c)) depth++;
    else if ('})]'.includes(c)) depth--;
    else if (depth === 0 && t.startsWith('\\ \\Rightarrow', i)) {
      if (!arrow) cuts.length = 0;
      arrow = true;
      cuts.push(i);
      i += 13;
    } else if (depth === 0 && c === '=' && !arrow) cuts.push(i);
  }
  if (arrow) {
    const segs = cuts.map((at, j) => t.slice(at, cuts[j + 1]).replace('\\ \\Rightarrow\\ ', '\\Rightarrow\\ '));
    return `\\begin{aligned}&${[t.slice(0, cuts[0]), ...segs].join('\\\\[2pt]&')}\\end{aligned}`;
  }
  const head = t.slice(0, cuts[0]);
  if (cuts.length && texSize(head) > 12) {
    const rows = [''];
    cuts.forEach((at, j) => {
      const seg = t.slice(at, cuts[j + 1]);
      if (texSize(rows[rows.length - 1]) + texSize(seg) <= WIDE) rows[rows.length - 1] += seg;
      else rows.push(seg);
    });
    return `\\begin{aligned}&${[head, ...rows].join('\\\\[2pt]&')}\\end{aligned}`;
  }
  if (cuts.length < 2) return t;
  const rows = [t.slice(cuts[0], cuts[1])];
  cuts.slice(1).forEach((at, j) => {
    const seg = t.slice(at, cuts[j + 2]);
    const last = rows.length - 1;
    const used = texSize(rows[last]) + texSize(head);
    if (used + texSize(seg) <= WIDE) rows[last] += seg;
    else rows.push(seg);
  });
  return rows.length === 1 ? t : `\\begin{aligned}${head}&${rows.join('\\\\[2pt]&')}\\end{aligned}`;
}

const TOKEN = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$|\*\*(.+?)\*\*/g;
const TIGHT_L = /[\s（「『【｛、。，．）」』】｝！？・：／-]$/;
const TIGHT_R = /^[\s（「『【｛、。，．）」』】｝！？・：／]/;
const SP = '<span class="sp"> </span>'; // 行頭・行末では消える小さなアキ
const UNIT = /（(通り|個|本|組|人|円)）/g;
const CLOSE = /^[、。，．）」』】｝！？・：]+/;
const OPEN = /[（「『【｛]+$/;

export function rich(s) {
  let out = '';
  let last = 0;
  const parts = [];
  for (const m of s.matchAll(TOKEN)) {
    if (m.index > last) parts.push(['t', s.slice(last, m.index)]);
    if (m[1] !== undefined) parts.push(['d', m[1]]);
    else if (m[2] !== undefined) parts.push(['m', m[2]]);
    else parts.push(['b', m[3]]);
    last = m.index + m[0].length;
  }
  if (last < s.length) parts.push(['t', s.slice(last)]);

  // 数式の前後に書いた半角空白は取り、代わりに一定のアキ（SP）を入れる
  parts.forEach((p, i) => {
    if (p[0] !== 'm') return;
    const [a, z] = [parts[i - 1], parts[i + 1]];
    const [la, lz] = [a && a[1] === ' ', z && z[1] === ' ']; // 強調と数式の間の空白だけの部分
    if (a && a[0] === 't') a[1] = a[1].replace(/ $/, '');
    if (z && z[0] === 't') z[1] = z[1].replace(/^ /, '');
    p[2] = la || (a && a[0] !== 'd' && a[1] !== '' && !(a[0] === 't' && TIGHT_L.test(a[1]))) ? SP : '';
    p[3] = lz || (z && z[0] !== 'd' && z[1] !== '' && !(z[0] === 't' && TIGHT_R.test(z[1]))) ? SP : '';
  });

  parts.forEach((p, i) => {
    if (p[0] === 'd') out += `<span class="dm">${tex(wrapEq(p[1]), true)}</span>`;
    else if (p[0] === 'b') out += `<strong>${rich(p[1])}</strong>`;
    else if (p[0] === 't') out += esc(p[1]).replace(UNIT, '<span class="nb">（$1）</span>');
    else {
      // 短い数式は前後のかっこ・句読点と一緒に折り返す（行頭に「、」が来ないように）
      const next = parts[i + 1];
      const close = next && next[0] === 't' ? (next[1].match(CLOSE) || [''])[0] : '';
      const open = (out.match(OPEN) || [''])[0];
      if (open) out = out.slice(0, -open.length);
      if (close) next[1] = next[1].slice(close.length);
      const ps = splitCommas(p[1]);
      out += ps
        .map((t, j) => {
          const [a, z] = [j ? '' : open, j === ps.length - 1 ? close : ''];
          const body = j === ps.length - 1 ? t : `${t},`;
          const [l, g] = [j ? '' : p[2], j === ps.length - 1 ? p[3] : ''];
          if (texSize(t) <= 20) return `${l}<span class="nb${/\\dfrac/.test(t) ? ' tall' : ''}">${a}${tex(body)}${z}</span>${g}`;
          return `${l}${a}${tex(z ? `${body}\\text{${z}}` : body)}${g}`;
        })
        .join(' ');
    }
  });
  return out;
}

/** 要点の1枚。数式だけなら別行の数式、$ や ** を含むなら文章として表示する */
export const keyHtml = (k) => (/\$|\*\*/.test(k) ? rich(k) : tex(k, true));

const cell = (c) => rich(String(c));

export function figHtml(fig) {
  if (!fig) return '';
  if (Array.isArray(fig)) return `<div class="figs">${fig.map(figHtml).join('')}</div>`;
  if (fig.table) {
    const [head, ...body] = fig.table;
    const col = fig.head === 'col' || fig.head === 'both';
    const row = (r0, tag) =>
      `<tr>${r0.map((c, i) => (tag === 'th' || (col && i === 0) ? `<th>${cell(c)}</th>` : `<td>${cell(c)}</td>`)).join('')}</tr>`;
    const rows = fig.head === 'row' || fig.head === 'both' ? row(head, 'th') + body.map((b) => row(b, 'td')).join('') : fig.table.map((b) => row(b, 'td')).join('');
    return `<div class="tablewrap"><table class="data ${fig.cls || ''}">${rows}</table></div>`;
  }
  const { w, h } = fig;
  const labels = fig.labels
    .map(
      (l) =>
        `<span class="fl ${l.cls || ''}" style="left:${((l.x / w) * 100).toFixed(2)}%;top:${((l.y / h) * 100).toFixed(2)}%;transform:translate(${(-50 + 50 * l.dx).toFixed(1)}%,${(-50 + 50 * l.dy).toFixed(1)}%)">${tex(l.t)}</span>`,
    )
    .join('');
  return `<div class="fig" role="img" aria-label="${esc(fig.alt || '図')}" style="max-width:${w}px;aspect-ratio:${w}/${h}"><svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${fig.svg}</svg>${labels}</div>`;
}

// ---- 解答欄 ------------------------------------------------------------

const CELL = (id, cls, body) =>
  `\\htmlData{slot=${id}}{\\htmlClass{slot ${cls}}{\\boxed{\\vphantom{0}\\hspace{.36em}\\mathclap{${body}}\\hspace{.36em}}}}`;

/**
 * 解答欄つきの1行を TeX にする。
 * cells[i] = { ch: 入力済みの文字 or null, cls: 'on' | 'ok' | 'ng' | '' }
 */
export function markTex(line, cells, label) {
  const whole = line
    .map((part) => {
      if (typeof part === 'string') return part;
      let out = '';
      for (let i = part.start; i < part.start + part.len; i++) {
        const c = cells[i];
        const body = c.ch === null ? `\\text{\\scriptsize ${label(i)}}` : c.ch === '-' ? '{-}' : `\\mathrm{${c.ch}}`;
        out += CELL(i, `${c.cls || ''}${c.ch === null ? ' empty' : ''}`, body);
      }
      return `{${out}}`;
    })
    .join('');
  // 「x=□」が途中で折り返さないよう、コンマごとにまとめる。長いものは演算子で折り返してよい
  return splitCommas(whole)
    .map((t) => {
      const cellsIn = t.split('\\htmlData').length - 1;
      const rest = texSize(t.replace(/\\htmlData\{slot=\d+\}\{\\htmlClass\{[^}]*\}\{\\boxed\{.*?\\hspace\{\.36em\}\}\}\}/g, ''));
      return cellsIn * 28 + rest * 13 <= 300 ? `{${t}}` : t;
    })
    .join(',\\ \\allowbreak ');
}

/** 解答欄に答えを入れた式（解説の最後に出す） */
export const answerTex = (line) =>
  line.map((p) => (typeof p === 'string' ? p : `{\\htmlClass{ans}{${p.value}}}`)).join('');
