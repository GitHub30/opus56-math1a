// 検算用の小さな TeX 電卓。教材側のコードは使わず、問題文と解答欄の TeX をそのまま読んで数値計算する。
// 数はすべて複素数 [実部, 虚部]。角度は度（三角比の引数も度）。
const EPS = 1e-7;

const C = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    if (d < 1e-24) return [NaN, NaN];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  sqrt: (a) => {
    if (a[1] === 0) return a[0] >= 0 ? [Math.sqrt(a[0]), 0] : [0, Math.sqrt(-a[0])];
    const m = Math.hypot(...a);
    const re = Math.sqrt((m + a[0]) / 2);
    return [re, (a[1] < 0 ? -1 : 1) * Math.sqrt((m - a[0]) / 2)];
  },
  abs: (a) => [Math.hypot(...a), 0],
  pow: (a, n) => {
    if (!Number.isInteger(n) || n < 0) throw new Error(`指数が扱えません: ${n}`);
    let x = [1, 0];
    for (let i = 0; i < n; i++) x = C.mul(x, a);
    return x;
  },
};
const RAD = Math.PI / 180;

/** 飾りの空白などを取り除く */
export const clean = (t) =>
  t
    .replace(/\\(quad|qquad|allowbreak|displaystyle|,|;|!|:|small)(?![a-zA-Z])/g, ' ')
    .replace(/\\ /g, ' ')
    .replace(/\\left(?![a-zA-Z])/g, '')
    .replace(/\\right(?![a-zA-Z])/g, '')
    .replace(/~/g, ' ');

/** TeX の式を読んで、env（変数の値）から複素数を返す関数にする */
export function parse(tex) {
  const s = clean(tex);
  let i = 0;
  const ws = () => {
    while (s[i] === ' ' || s[i] === '\n') i++;
  };
  const cmd = () => (s[i] === '\\' ? (s.slice(i).match(/^\\([a-zA-Z]+)/) || [])[1] : undefined);
  const fail = (why) => {
    throw new Error(`読めない式: ${tex}（${i}文字目 ${s.slice(i, i + 12)}: ${why}）`);
  };
  const group = () => {
    ws();
    if (s[i] === '{') {
      i++;
      const e = expr();
      ws();
      if (s[i] !== '}') fail('} がない');
      i++;
      return e;
    }
    if (/\d/.test(s[i])) return constant(Number(s[i++]));
    return atom();
  };
  const constant = (n) => () => [n, 0];
  const variable = (n) => (env) => {
    if (!(n in env)) throw new Error(`変数 ${n} の値がありません: ${tex}`);
    const v = env[n];
    return Array.isArray(v) ? v : [v, 0];
  };
  /** 指数。次の1文字か {…} */
  const sup = () => {
    i++;
    ws();
    if (s.startsWith('\\circ', i)) {
      i += 5;
      return 'deg';
    }
    if (s.startsWith('{\\circ}', i)) {
      i += 7;
      return 'deg';
    }
    return group();
  };
  function atom() {
    ws();
    const c = s[i];
    if (c === undefined) fail('式が途中で終わっている');
    if (/\d/.test(c)) {
      const m = s.slice(i).match(/^\d+(\.\d+)?/)[0];
      i += m.length;
      return constant(Number(m));
    }
    if (/[a-zA-Z]/.test(c)) {
      i++;
      return variable(c);
    }
    if (c === '(' || c === '{') {
      i++;
      const e = expr();
      ws();
      if (s[i] !== (c === '(' ? ')' : '}')) fail('閉じかっこがない');
      i++;
      return e;
    }
    if (c === '|') {
      i++;
      const e = expr();
      ws();
      if (s[i] !== '|') fail('| がない');
      i++;
      return (env) => C.abs(e(env));
    }
    const k = cmd();
    if (!k) fail('不明な文字');
    i += k.length + 1;
    if (/^[dt]?frac$/.test(k)) {
      const a = group();
      const b = group();
      return (env) => C.div(a(env), b(env));
    }
    if (k === 'sqrt') {
      const a = group();
      return (env) => C.sqrt(a(env));
    }
    if (/^(sin|cos|tan)$/.test(k)) {
      ws();
      const p = s[i] === '^' ? sup() : null;
      const a = power();
      const f = { sin: (d) => Math.sin(d * RAD), cos: (d) => Math.cos(d * RAD), tan: (d) => Math.tan(d * RAD) }[k];
      return (env) => {
        const v = [f(a(env)[0]), 0];
        return p ? C.pow(v, p(env)[0]) : v;
      };
    }
    if (k === 'mathrm' || k === 'overline') {
      ws();
      let name;
      if (s[i] === '{') {
        name = s.slice(i + 1, s.indexOf('}', i));
        i = s.indexOf('}', i) + 1;
      } else name = s[i++];
      name = name.replace(/\\mathrm|[{} ]/g, '');
      return variable(k === 'overline' ? `${name}bar` : name);
    }
    if (/^(theta|alpha|beta|triangle)$/.test(k)) return variable(k);
    if (k === 'angle') {
      // \angle\mathrm{ABC} → 変数「∠ABC」
      ws();
      const m = s.slice(i).match(/^(\\mathrm)?\s*\{?([A-Z']+)\}?/);
      if (!m) fail('角の名前がない');
      i += m[0].length;
      return variable(`∠${m[2]}`);
    }
    return fail(`\\${k} は未対応`);
  }
  function power() {
    let e = atom();
    ws();
    // 添字つきの変数（Q_1 や s_{xy}）は1つの名前として扱う
    while (s[i] === '_') {
      i++;
      const m = s.slice(i).match(/^\{([^{}]*)\}|^./)[0];
      i += m.length;
      const sub = m.replace(/[{}]/g, '');
      const base = s.slice(0, i).match(/(\\overline\{?)?([a-zA-Z])\}?_(\{[^{}]*\}|.)$/);
      e = variable(`${base[2]}${base[1] ? 'bar' : ''}_${sub}`);
      ws();
    }
    while (s[i] === '^' || s[i] === '!' || s[i] === "'") {
      if (s[i] === '!') {
        i++;
        const f = e;
        e = (env) => {
          let v = 1;
          for (let j = 2; j <= f(env)[0]; j++) v *= j;
          return [v, 0];
        };
      } else if (s[i] === "'") {
        i++;
        const name = `${s.slice(0, i - 1).match(/([a-zA-Z]+)$/)[1].slice(-1)}'`;
        e = variable(name);
      } else {
        const p = sup();
        if (p !== 'deg') {
          const f = e;
          e = (env) => C.pow(f(env), Math.round(p(env)[0]));
        }
      }
      ws();
    }
    return e;
  }
  const starts = () => {
    ws();
    if (i >= s.length) return false;
    if (/[\da-zA-Z({|]/.test(s[i])) return s[i] !== '|' || depthBar === 0;
    const k = cmd();
    return !!k && !/^(times|cdot|div|pm|leqq|geqq|leq|geq|neq|text|Rightarrow|cap|cup|mid|cdots)$/.test(k);
  };
  let depthBar = 0;
  function term() {
    let e = power();
    for (;;) {
      ws();
      const k = cmd();
      if (k === 'times' || k === 'cdot' || k === 'div') {
        i += k.length + 1;
        ws();
        const neg = s[i] === '-';
        if (neg) i++;
        const [f, g] = [e, power()];
        const h = neg ? (env) => C.mul([-1, 0], g(env)) : g;
        e = k === 'div' ? (env) => C.div(f(env), h(env)) : (env) => C.mul(f(env), h(env));
      } else if (starts()) {
        const [f, g] = [e, power()];
        e = (env) => C.mul(f(env), g(env));
      } else return e;
    }
  }
  function expr() {
    ws();
    const bar = s[i - 1] === '|';
    if (bar) depthBar++;
    let sign = 1;
    while (s[i] === '-' || s[i] === '+') {
      if (s[i] === '-') sign = -sign;
      i++;
      ws();
    }
    const first = term();
    let e = sign < 0 ? (env) => C.mul([-1, 0], first(env)) : first;
    for (;;) {
      ws();
      if (s[i] !== '+' && s[i] !== '-') break;
      const minus = s[i++] === '-';
      ws();
      let neg = minus;
      while (s[i] === '-' || s[i] === '+') if (s[i++] === '-') neg = !neg;
      const [f, g] = [e, term()];
      e = neg ? (env) => C.sub(f(env), g(env)) : (env) => C.add(f(env), g(env));
    }
    if (bar) depthBar--;
    return e;
  }
  const out = expr();
  ws();
  if (i < s.length) fail('余分な文字');
  return out;
}

const memo = new Map();
export function cval(tex, env = {}) {
  let f = memo.get(tex);
  if (!f) memo.set(tex, (f = parse(tex)));
  return f(env);
}
/** 実数値。虚部が残れば例外 */
export function val(tex, env = {}) {
  const [re, im] = cval(tex, env);
  if (Math.abs(im) > EPS) throw new Error(`実数ではありません: ${tex}`);
  return re;
}
export const close = (a, b, eps = EPS) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b));
export const ceq = (a, b) => close(a[0], b[0]) && close(a[1], b[1]);

/** いちばん外側だけを見て区切る */
export function splitTop(t, seps) {
  const out = [];
  const ops = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '\\' && (t[i + 1] === '{' || t[i + 1] === '}')) {
      depth += t[i + 1] === '{' ? 1 : -1;
      i++;
      continue;
    }
    if ('{(['.includes(t[i])) depth++;
    else if ('})]'.includes(t[i])) depth--;
    else if (depth === 0) {
      const hit = seps.find((s) => t.startsWith(s, i));
      if (hit) {
        out.push(t.slice(from, i));
        ops.push(hit);
        i += hit.length - 1;
        from = i + 1;
      }
    }
  }
  out.push(t.slice(from));
  return { parts: out.map((x) => x.trim()), ops };
}

const REL = ['\\leqq', '\\geqq', '\\neq', '<', '>', '='];
/** 「-3<x\leqq 5」のような1本の関係式が成り立つか */
export function holds(tex, env) {
  const { parts, ops } = splitTop(clean(tex), REL);
  if (!ops.length) throw new Error(`関係式ではありません: ${tex}`);
  const v = parts.map((p) => cval(p, env));
  return ops.every((op, i) => {
    const [a, b] = [v[i], v[i + 1]];
    const same = ceq(a, b);
    if (op === '=') return same;
    if (op === '\\neq') return !same;
    if (Math.abs(a[1]) > EPS || Math.abs(b[1]) > EPS) throw new Error(`大小をくらべられません: ${tex}`);
    if (op === '<') return !same && a[0] < b[0];
    if (op === '>') return !same && a[0] > b[0];
    return same || (op === '\\leqq' ? a[0] < b[0] : a[0] > b[0]);
  });
}
/** コンマ区切りを「または」とみなす（不等式の解の書き方） */
export const holdsAny = (tex, env) => splitTop(clean(tex), [',']).parts.filter(Boolean).some((p) => holds(p, env));
/** コンマ区切りをすべて満たすか */
export const holdsAll = (tex, env) => splitTop(clean(tex), [',']).parts.filter(Boolean).every((p) => holds(p, env));

export const range = (a, b, step = 1) => {
  const n = Math.round((b - a) / step);
  return Array.from({ length: n + 1 }, (_, i) => a + i * step);
};
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
