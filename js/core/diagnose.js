// 診断。少ない問題数で「もうできる駅」を見つける。各駅の基本問題を1問ずつ出し、
//   正解   → その駅と、その問題を解くのに使った駅は「できる」
//   不正解 → その駅と、解くのにその駅を使う駅は「これから」
// と判断する。次に出すのは、短縮が見こめる時間（正解しそうな確率 × 通過できる時間）がいちばん大きい駅。
import { SKILLS, byId } from '../skills/index.js';

export const MAX_Q = 20;

/**
 * その駅の基本問題を解くときに、必ず使う駅。
 * 学ぶ順番を決める req とはちがう。「先に学ぶとよい」だけの駅は、正解しても「できる」とは言えないので入れない。
 */
export const USES = {
  N02: ['N01'], N03: ['N02'], N04: ['N02'], N06: ['N05'], N07: ['N01'], N08: ['N05'], N10: ['N09'],
  Q01: ['N01'], Q02: ['N01'], Q03: ['Q01'], Q04: ['Q03'], Q08: ['N02'], Q09: ['Q07', 'Q08'], Q10: ['N09'],
  T02: ['T01'], T03: ['T01'], T05: ['T02'], T06: ['T02'], T07: ['T02'], T08: ['T02'], T10: ['T07', 'N02'], T11: ['T02'],
  C01: ['S01'], C03: ['C02'], C05: ['C02'], C06: ['C02'], C07: ['C06'], C08: ['C06'], C09: ['C06'],
  P02: ['P01'], P04: ['P03', 'C06'], P06: ['P05'],
};

/** 正解したときに「できる」と判断する駅（自分をふくむ） */
export const PROVES = {};
SKILLS.forEach((s) => (PROVES[s.id] = [s.id, ...new Set((USES[s.id] || []).flatMap((u) => PROVES[u]))]));
const USED_BY = Object.fromEntries(SKILLS.map((s) => [s.id, SKILLS.filter((t) => PROVES[t.id].includes(s.id)).map((t) => t.id)]));

const COST = 1.2; // 1問にかかる時間（分）
const FAIL = 1.4; // 不正解1回を、正解いくつ分の重さとみるか

/** 診断を始める。ids は対象の駅のうち、まだ習得していないもの */
export const begin = (ids) => ({ pool: [...ids], yes: [], no: [], log: [] });

const minOf = (ids) => ids.reduce((m, id) => m + byId[id].min, 0);

/** 1つの駅ができる見こみ。同じ単元の結果を重く、全体の結果を軽く見る。基礎でない駅は少し低くする */
function mastery(st, id) {
  const { u, core } = byId[id];
  const miss = st.log.filter((l) => !l.ok);
  const all = (st.yes.length + 2.2) / (st.yes.length + FAIL * miss.length + 3);
  const mine = st.yes.filter((id) => byId[id].u === u).length;
  return ((mine + 2 * all) / (mine + FAIL * miss.filter((l) => byId[l.id].u === u).length + 2)) * (core ? 1 : 0.8);
}

/** 次に出す駅。出題にかかる時間より短縮が見こめなくなったら null */
export function next(st) {
  if (st.log.length >= MAX_Q) return null;
  const known = new Set([...st.yes, ...st.no]);
  let best = null;
  for (const id of st.pool) {
    if (known.has(id)) continue;
    const rest = PROVES[id].filter((x) => !st.yes.includes(x));
    // まだ確かめていない駅を全部使えて、はじめて正解できる
    const p = rest.reduce((v, x) => v * mastery(st, x), 1);
    const v = p * minOf(rest.filter((x) => st.pool.includes(x)));
    if (v >= COST && (!best || v > best.v + 1e-9)) best = { id, v };
  }
  return best && best.id;
}

export function answer(st, id, ok) {
  const add = (list, ids) => [...list, ...ids.filter((x) => st.pool.includes(x) && !st.yes.includes(x) && !st.no.includes(x))];
  return {
    ...st,
    yes: ok ? add(st.yes, PROVES[id]) : st.yes,
    no: ok ? st.no : add(st.no, USED_BY[id]),
    log: [...st.log, { id, ok }],
  };
}
