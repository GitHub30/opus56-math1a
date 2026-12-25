// 1つの駅の練習。基本 → 標準の順に出し、2問つづけて正解したら習得。
import { makeRng, randomSeed } from './rng.js';
import { compile } from './problem.js';
import { byId } from '../skills/index.js';

export const NEED = 2;

export function makeProblem(id, lv, seed) {
  const R = makeRng(seed);
  return compile(byId[id].gen(R, lv), R);
}

/** 見た目が同じ問題かどうかをくらべるための文字列 */
export const face = (p) => JSON.stringify([p.q, p.fig, p.lines, p.options && p.options.map((o) => o.t).sort()]);

/** 新しい問題の種。直前と同じ問題になるものは避ける */
export function freshSeed(id, lv, last = null) {
  const old = last === null ? null : face(makeProblem(id, lv, last));
  let seed = randomSeed();
  for (let i = 0; i < 20 && old !== null && face(makeProblem(id, lv, seed)) === old; i++) seed = randomSeed();
  return seed;
}

export const begin = () => ({ lv: 1, streak: 0, miss: 0, n: 0 });

/** 1問の結果を反映する。標準で2回つづけてまちがえたら、基本に戻る */
export function step(d, ok) {
  const miss = ok ? 0 : d.miss + 1;
  return { lv: ok ? 2 : miss >= 2 ? 1 : d.lv, streak: ok ? d.streak + 1 : 0, miss, n: d.n + 1 };
}
export const cleared = (d) => d.streak >= NEED;
