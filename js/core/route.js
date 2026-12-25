// 目標から「どの駅を、どの順で通るか」と、かかる時間を計算する。
import { SKILLS, byId } from '../skills/index.js';
import { reviewsWithin } from './srs.js';

/** 目標を決めずに駅を直接開いたときは、全範囲として扱う */
const ANY = { range: 'all', units: [], express: false, again: false, date: null };
export const goalOf = (state) => state.goal || ANY;

/** 復習1問にかかる時間（分） */
export const REVIEW_MIN = 1.5;

/** ids と、その前提になる駅をすべて集める */
export function closure(ids) {
  const set = new Set();
  const add = (id) => {
    if (set.has(id)) return;
    set.add(id);
    byId[id].req.forEach(add);
  };
  ids.forEach(add);
  return set;
}

/** 目標で通る駅を、学ぶ順に並べる */
export function targets(goal) {
  const inRange = (s) =>
    goal.range === 'units' ? goal.units.includes(s.u) : goal.range === 'kyotsu' ? s.u !== 'Z' : true;
  const set = closure(SKILLS.filter((s) => inRange(s) && (s.core || !goal.express)).map((s) => s.id));
  return SKILLS.filter((s) => set.has(s.id)).map((s) => s.id);
}

export const isDone = (skills, id) => Boolean(skills[id] && skills[id].st);
export const remaining = (goal, skills) => targets(goal).filter((id) => !isDone(skills, id));

const sum = (ids) => ids.reduce((m, id) => m + byId[id].min, 0);

/** はじめの速さ。初めて学ぶ人は1.5倍の時間を見こむ。学習が進むと実際の速さに近づける */
export const basePace = (goal) => (goal && goal.again ? 1 : 1.5);
export const paceOf = (state) => state.pace || basePace(state.goal);
export function nextPace(pace, id, ms) {
  const real = Math.min(Math.max(ms / 6e4 / byId[id].min, 0.3), 3);
  return Math.min(Math.max(pace * 0.85 + real * 0.15, 0.5), 2.5);
}

export const minutes = (ids, pace) => sum(ids) * pace;

/** 試験の前に残しておく、復習と実戦テストのための日数 */
export const reserve = (days) => Math.min(7, Math.floor(days * 0.15));

/**
 * 試験日までの計画。days は試験までの日数（今日をふくみ、試験当日はふくまない）
 * 返り値の perDay は、復習もふくめた1日あたりの分数
 */
export function perDay(ids, pace, days) {
  if (!ids.length || days < 1) return 0;
  const learn = Math.max(1, days - reserve(days));
  let reviews = 0;
  ids.forEach((_, i) => (reviews += reviewsWithin(days - 1 - Math.floor((i / ids.length) * learn))));
  return (minutes(ids, pace) + reviews * REVIEW_MIN * pace) / days;
}

/**
 * 今日の予定。すでに今日学んだ駅と、今日のうちに進みたい駅。
 * 今日学んだ分をふくめて割り当てるので、進めても予定の量は変わらない。
 */
export function todayPlan(state, day, days) {
  const list = targets(goalOf(state));
  const got = list.filter((id) => isDone(state.skills, id) && state.skills[id].st === 'done' && state.skills[id].at === day);
  const todo = list.filter((id) => !isDone(state.skills, id));
  if (!todo.length) return { got, next: [], quota: got.length };
  if (days === null || days < 1) return { got, next: todo.slice(0, 3), quota: null };
  const need = sum([...got, ...todo]) / Math.max(1, days - reserve(days));
  const next = [];
  let m = sum(got);
  while (next.length < todo.length && m < need - 0.01) {
    next.push(todo[next.length]);
    m += byId[next[next.length - 1]].min;
  }
  return { got, next, quota: got.length + next.length };
}
