// 学習記録。この端末のブラウザ（localStorage）だけに保存する。
import { UNITS, byId } from '../skills/index.js';
import { parseDay } from './day.js';
import { STEPS } from './srs.js';

const KEY = 'math1a-route';

/** first: 駅を開いたとき最初に出すもの。'key' 要点 / 'drill' 問題 / null おまかせ */
export const blank = () => ({ v: 1, goal: null, skills: {}, days: {}, pace: null, first: null, theme: 'auto', check: null });

const int = (x, lo, hi, or) => (Number.isInteger(x) && x >= lo && x <= hi ? x : or);
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const ids = (x) => (Array.isArray(x) ? x.filter((id) => typeof id === 'string' && Object.hasOwn(byId, id)) : []);

/** 読み込んだデータを安全な形にする。こわれた項目は捨てる */
export function clean(raw) {
  const s = blank();
  const o = obj(raw);
  if (o.goal && typeof o.goal === 'object') {
    const g = o.goal;
    const units = UNITS.map((u) => u.id).filter((u) => Array.isArray(g.units) && g.units.includes(u));
    const range = ['kyotsu', 'all', 'units'].includes(g.range) ? g.range : 'all';
    if (range !== 'units' || units.length) {
      s.goal = { range, units, express: g.express === true, again: g.again === true, date: parseDay(g.date) === null ? null : g.date };
    }
  }
  for (const [id, r] of Object.entries(obj(o.skills))) {
    if (!Object.hasOwn(byId, id) || !r || typeof r !== 'object') continue;
    const rec = { ok: int(r.ok, 0, 1e6, 0), ng: int(r.ng, 0, 1e6, 0) };
    if (r.st === 'done' || r.st === 'skip') {
      Object.assign(rec, { st: r.st, box: int(r.box, 0, STEPS.length - 1, 0), due: int(r.due, 0, 1e6, 0), at: int(r.at, 0, 1e6, 0) });
    }
    s.skills[id] = rec;
  }
  for (const [d, r] of Object.entries(obj(o.days))) {
    if (/^\d{1,6}$/.test(d) && r && typeof r === 'object') s.days[d] = { ms: int(r.ms, 0, 864e5, 0), n: int(r.n, 0, 1e5, 0) };
  }
  if (typeof o.pace === 'number' && o.pace >= 0.5 && o.pace <= 2.5) s.pace = o.pace;
  if (['light', 'dark'].includes(o.theme)) s.theme = o.theme;
  if (['key', 'drill'].includes(o.first)) s.first = o.first;
  const c = o.check;
  if (c && typeof c === 'object' && Array.isArray(c.log)) {
    const log = c.log.filter((l) => l && ids([l.id]).length).map((l) => ({ id: l.id, ok: l.ok === true }));
    if (ids(c.pool).length) s.check = { pool: ids(c.pool), yes: ids(c.yes), no: ids(c.no), log };
  }
  return s;
}

let box = null;
try {
  box = globalThis.localStorage || null;
} catch {
  box = null; // 保存が禁止されているブラウザ
}

function read() {
  try {
    return clean(JSON.parse(box.getItem(KEY)));
  } catch {
    return blank();
  }
}

let state = read();
const subs = new Set();
const tell = () => subs.forEach((fn) => fn(state));

/** 保存できているか。できない環境では、画面で知らせる */
export let saved = Boolean(box);

export const get = () => state;

/** 状態を書きかえる。fn には写しを渡すので、直接書きかえてよい */
export function update(fn) {
  // 別のタブで進めた分を失わないように、保存されている最新のものに対して変更する
  const latest = saved && box.getItem(KEY) ? read() : state;
  const draft = JSON.parse(JSON.stringify(latest));
  state = fn(draft) || draft;
  try {
    box.setItem(KEY, JSON.stringify(state));
    saved = true;
  } catch {
    saved = false;
  }
  tell();
}

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

globalThis.addEventListener?.('storage', (e) => {
  if (e.key === KEY || e.key === null) {
    state = read();
    tell();
  }
});
