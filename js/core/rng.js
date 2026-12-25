// シード付き乱数（mulberry32）。同じシードなら必ず同じ問題になる。
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const R = {
    next,
    /** lo 以上 hi 以下の整数 */
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    /** 0 を除く整数 */
    nz: (lo, hi) => R.until(() => R.int(lo, hi), (v) => v !== 0),
    bool: () => next() < 0.5,
    sign: () => (next() < 0.5 ? -1 : 1),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
    sample: (arr, k) => R.shuffle(arr).slice(0, k),
    /** 条件を満たすまで作り直す。条件が厳しすぎたら例外で気づけるようにする。 */
    until(make, ok, max = 5000) {
      for (let i = 0; i < max; i++) {
        const v = make();
        if (ok(v)) return v;
      }
      throw new Error('until: 条件を満たす値が見つかりません');
    },
  };
  return R;
}

export const randomSeed = () => Math.floor(Math.random() * 0x7fffffff);
