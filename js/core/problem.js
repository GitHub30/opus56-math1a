// 問題の共通形式。
//
// マーク式: ask: mk`x=${-3}` のように書く。
//   数値の埋め込み → 解答欄（1文字1マス。共通テストと同じく「−」も1マス使う）
//   文字列の埋め込み → そのまま TeX
// 選択式: pick: [正解, 誤答, ...]。誤答は [文, 指摘] と書くと選んだ理由に応じた指摘が出る。
//   fixed: true のときは並び順を変えず、ans に正解の番号を入れる。

const KANA = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノ'];

export function mk(strings, ...vals) {
  const parts = [];
  strings.raw.forEach((s, i) => {
    if (s) parts.push(s);
    if (i < vals.length) {
      const v = vals[i];
      if (typeof v === 'number') {
        if (!Number.isInteger(v)) throw new Error(`解答欄が整数ではありません: ${v}`);
        parts.push({ n: v });
      } else if (Array.isArray(v)) {
        parts.push(...v);
      } else if (v !== null && v !== undefined && v !== '') {
        parts.push(String(v));
      }
    }
  });
  return parts;
}

const toChars = (n) => [...String(n)];
const same = (a, b) => a.length === b.length && a.every((c, i) => c === b[i]);

/** 生成器が返した素の問題を、画面と採点で使う形にそろえる */
export function compile(raw, rng) {
  const base = { q: raw.q, fig: raw.fig || null, sol: raw.sol, solFig: raw.solFig || null, v: raw.v };
  if (raw.pick) {
    const items = raw.pick.map((p, i) => ({
      t: Array.isArray(p) ? p[0] : p,
      why: Array.isArray(p) ? p[1] : null,
      ok: raw.fixed ? i === raw.ans : i === 0,
    }));
    const options = raw.fixed ? items : rng.shuffle(items);
    return { ...base, kind: 'pick', options, answer: options.findIndex((o) => o.ok) };
  }

  const rows = Array.isArray(raw.ask[0]) ? raw.ask : [raw.ask];
  const key = [];
  const groups = [];
  const lines = rows.map((row) =>
    row.map((part) => {
      if (typeof part === 'string') return part;
      const chars = toChars(part.n);
      const g = { start: key.length, len: chars.length, value: part.n };
      key.push(...chars);
      groups.push(g);
      return g;
    }),
  );
  if (!key.length) throw new Error('解答欄がありません');

  const fit = (vals) => {
    if (vals.length !== groups.length) throw new Error(`別解・誤答の個数が合いません: ${vals}`);
    const chars = vals.map(toChars);
    return chars.every((c, i) => c.length === groups[i].len) ? chars.flat() : null;
  };
  const alts = (raw.alt || []).map(fit).filter(Boolean);
  const traps = (raw.traps || [])
    .map(([vals, msg]) => ({ chars: fit(vals), msg }))
    // 数の組み合わせによっては正解と同じになる。そのときは誤答として扱わない
    .filter((t) => t.chars && ![key, ...alts].some((k) => same(k, t.chars)));

  return { ...base, kind: 'mark', lines, key, groups, alts, traps, label: (i) => KANA[i] };
}

/** 採点。{ ok, msg, marks } を返す。marks は各マスの正誤 */
export function grade(p, input) {
  if (p.kind === 'pick') {
    const ok = input === p.answer;
    return { ok, msg: ok ? null : p.options[input]?.why || null };
  }
  if (same(input, p.key) || p.alts.some((a) => same(input, a))) {
    return { ok: true, msg: null, marks: input.map(() => true) };
  }
  const trap = p.traps.find((t) => same(input, t.chars));
  return { ok: false, msg: trap ? trap.msg : null, marks: input.map((c, i) => c === p.key[i]) };
}
