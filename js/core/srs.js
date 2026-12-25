// 復習の間隔。正解するたびに間をあけ、まちがえたら短い間隔に戻す。

export const STEPS = [1, 3, 7, 16, 35, 90];
const LAST = STEPS.length - 1;

/** 新しく習得した: 翌日に最初の復習 */
export const learned = (rec, day) => ({ ...rec, st: 'done', box: 0, due: day + STEPS[0], at: day });

/**
 * 診断で「できる」と判断した駅。標準問題を1問ずつ出して確かめる。
 * 一度にたまらないように、2日後から順に、同じくらいの数ずつ日を分ける。
 * days は試験までの日数（決まっていなければ null）
 */
export function skipAll(skills, ids, day, days = null) {
  const span = Math.min(14, Math.max(1, Math.floor((days ?? 28) / 2)), Math.max(1, Math.ceil(ids.length / 3)));
  ids.forEach((id, i) => {
    skills[id] = { ...(skills[id] || { ok: 0, ng: 0 }), st: 'skip', box: 1, due: day + 2 + Math.floor((i * span) / ids.length), at: day };
  });
  return Math.ceil(ids.length / span); // 1日あたりの数
}

/** 復習の結果を反映する */
export function reviewed(rec, ok, day) {
  if (ok) {
    const box = Math.min(rec.box + 1, LAST);
    return { ...rec, st: 'done', box, due: day + STEPS[box] };
  }
  // 診断で通過しただけの駅は、まだ身についていなかったので学ぶ駅に戻す
  if (rec.st === 'skip') {
    const { st, box, due, at, ...rest } = rec;
    return rest;
  }
  return { ...rec, box: Math.max(0, rec.box - 2), due: day + 1 };
}

/** 今日までに復習する駅。古いものから */
export const dueList = (skills, day) =>
  Object.keys(skills)
    .filter((id) => skills[id].st && skills[id].due <= day)
    .sort((a, b) => skills[a].due - skills[b].due || skills[a].box - skills[b].box);

/** 次に復習がある日と、その数 */
export function nextDue(skills, day) {
  const ds = Object.values(skills).filter((r) => r.st && r.due > day).map((r) => r.due);
  if (!ds.length) return null;
  const d = Math.min(...ds);
  return { day: d, n: ds.filter((x) => x === d).length };
}

/** 学んでから days 日のあいだに回ってくる復習の回数 */
export function reviewsWithin(days) {
  let [n, at] = [0, 0];
  for (const s of STEPS) {
    at += s;
    if (at > days) break;
    n++;
  }
  return n;
}
