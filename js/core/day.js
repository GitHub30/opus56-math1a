// 日付。日数は「1970年1月1日からの日数」の整数で扱う。

const DAY = 864e5;
const num = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);

/** カレンダーの今日 */
export const today = (t = Date.now()) => num(new Date(t));
/** 学習の「今日」。夜ふかししても日付が変わらないように、午前4時で切りかわる */
export const studyDay = (t = Date.now()) => num(new Date(t - 4 * 36e5));

/** '2027-01-17' → 日数。正しくない日付は null */
export function parseDay(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
  if (!m) return null;
  const n = Date.UTC(+m[1], m[2] - 1, +m[3]) / DAY;
  return new Date(n * DAY).toISOString().slice(0, 10) === s ? n : null;
}
export const isoDay = (n) => new Date(n * DAY).toISOString().slice(0, 10);

/** 日数 → 「1月17日(日)」 */
export function dayText(n) {
  const d = new Date(n * DAY);
  return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日(${'日月火水木金土'[d.getUTCDay()]})`;
}

/** day から見た due の日。「明日」「7日後」 */
export const whenText = (due, day) => (due <= day ? '今日' : due === day + 1 ? '明日' : `${due - day}日後`);

/** 分 → 「2時間5分」。1時間以上は5分きざみに丸める */
export function minText(min) {
  let m = Math.max(1, Math.round(min));
  if (m < 60) return `${m}分`;
  m = Math.round(m / 5) * 5;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h}時間${m % 60}分` : `${h}時間`;
}
