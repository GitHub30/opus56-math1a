// 場合の数
import { r, fact, nPr, nCr, nCrTex, nPrTex, sum, range, lcm } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { venn, streets, table, Geo, polar } from '../lib/fig.js';

const prod = (a) => a.reduce((x, y) => x * y, 1);
/** 5! = 5×4×3×2×1 の右辺 */
const down = (n, k = n) => range(0, k - 1).map((i) => n - i).join(r`\times `);
const cFrac = (n, k) => r`\dfrac{${down(n, k)}}{${down(k)}}`;

export default {
  id: 'C',
  name: '場合の数',
  sub: '数学A',
  skills: [
    {
      id: 'C01',
      title: '集合の要素の個数',
      short: '要素の個数',
      min: 3,
      core: true,
      req: ['S01'],
      key: [r`n(A\cup B)=n(A)+n(B)-n(A\cap B)`, r`n(\overline{A})=n(U)-n(A)`],
      how: [r`$A$ と $B$ を足すと、重なり $A\cap B$ を2回数えてしまう。だから1回引く。`, r`「どちらでもない」は、全体から「少なくとも一方」を引く。`],
      miss: r`「$A$ または $B$」には、両方にあてはまるものも入る。`,
      gen(R, lv) {
        if (lv === 1) {
          const [who, p, q] = R.pick([
            ['生徒', '犬を飼っている', 'ねこを飼っている'],
            ['生徒', '英語が好きな', '数学が好きな'],
            ['会員', '京都に行ったことがある', '沖縄に行ったことがある'],
            ['生徒', '電車を使う', 'バスを使う'],
          ]);
          const [a, b, ab, out] = R.until(() => [R.int(8, 32), R.int(8, 32), R.int(3, 15), R.int(2, 14)], ([x, y, z]) => z < x && z < y && x !== y);
          const U = a + b - ab + out;
          const or = a + b - ab;
          const fig = venn({ a: a - ab, b: b - ab, ab, out });
          if (R.bool()) {
            return {
              q: r`$${U}$ 人の${who}のうち、${p}人は $${a}$ 人、${q}人は $${b}$ 人、両方にあてはまる人は $${ab}$ 人である。少なくとも一方にあてはまる人と、どちらにもあてはまらない人は、それぞれ何人か。`,
              ask: [mk`\text{少なくとも一方 }${or}\text{ 人}`, mk`\text{どちらでもない }${out}\text{ 人}`],
              traps: a + b < 100 && U > a + b ? [[[a + b, U - a - b], r`両方にあてはまる $${ab}$ 人を2回数えています。`]] : [],
              sol: [r`$n(A\cup B)=${a}+${b}-${ab}=${or}$`, r`どちらでもない人は、全体から引いて $${U}-${or}=${out}$`],
              solFig: fig,
              v: { type: 0, U, a, b, ab },
            };
          }
          return {
            q: r`$${U}$ 人の${who}のうち、${p}人は $${a}$ 人、${q}人は $${b}$ 人、どちらにもあてはまらない人は $${out}$ 人である。両方にあてはまる人は何人か。`,
            ask: mk`${ab}\text{ 人}`,
            sol: [r`少なくとも一方にあてはまる人は $${U}-${out}=${or}$`, r`両方にあてはまる人を $x$ 人とすると $$${a}+${b}-x=${or}$$よって $x=${ab}$`],
            solFig: fig,
            v: { type: 1, U, a, b, ab, out },
          };
        }
        const [p, q] = R.pick([[2, 3], [2, 5], [3, 4], [3, 5], [4, 6], [3, 7], [4, 5], [6, 8], [2, 7], [6, 9]]);
        const from = R.bool() ? 1 : 100;
        const to = from === 1 ? R.pick([50, 60, 80, 100, 120, 150, 200]) : R.pick([200, 250, 300]);
        const L = lcm(p, q);
        const c = (m) => Math.floor(to / m) - Math.floor((from - 1) / m);
        const U = to - from + 1;
        const or = c(p) + c(q) - c(L);
        const cnt = (m) => (from === 1 ? r`${to}\div${m}\ \text{の商で}\ ${c(m)}` : r`${Math.floor(to / m)}-${Math.floor((from - 1) / m)}=${c(m)}`);
        return {
          q: r`$${from}$ から $${to}$ までの整数について、次の個数を求めよ。`,
          ask: [mk`${String(p)}\text{ または }${String(q)}\text{ の倍数 }${or}\text{ 個}`, mk`\text{どちらの倍数でもない }${U - or}\text{ 個}`],
          sol: [
            r`$${p}$ の倍数は $${cnt(p)}$ 個、$${q}$ の倍数は $${cnt(q)}$ 個`,
            r`両方の倍数は、最小公倍数 $${L}$ の倍数。$${cnt(L)}$ 個` + (L !== p * q ? r`（$${p}\times${q}$ ではないことに注意）` : ''),
            r`$${c(p)}+${c(q)}-${c(L)}=${or}$`,
            r`どちらの倍数でもないものは、全部で $${U}$ 個あるので $${U}-${or}=${U - or}$`,
          ],
          v: { type: 2, p, q, from, to },
        };
      },
    },

    {
      id: 'C02',
      title: '和の法則・積の法則',
      short: '和と積の法則',
      min: 4,
      core: true,
      req: [],
      key: ['**どちらか**が起こる → たす\n**続けて・どちらも**起こる → かける'],
      how: [
        r`場合を分けたら（同時には起こらないなら）足す。1つ決めるごとに次の選び方が続くなら掛ける。`,
        r`約数の個数: 素因数分解して「指数 + 1」を全部かける。「少なくとも」や「積が偶数」は、全体から反対の場合を引く。`,
      ],
      miss: r`「奇数の積」になるのは、**全部が奇数**のときだけ。`,
      gen(R, lv) {
        if (lv === 1) {
          const all = range(1, 6).flatMap((a) => range(1, 6).map((b) => a + b));
          const k = R.pick([3, 4, 5, 6]);
          const m = R.pick([4, 5]);
          const n = R.pick([9, 10]);
          const cond = R.pick([
            { t: `$${k}$ の倍数になる`, f: (s) => s % k === 0 },
            { t: `$${m}$ 以下になる`, f: (s) => s <= m },
            { t: `$${n}$ 以上になる`, f: (s) => s >= n },
            { t: '素数になる', f: (s) => [2, 3, 5, 7, 11].includes(s) },
            { t: `$${m}$ または $${n}$ になる`, f: (s) => s === m || s === n },
            { t: `$${k}$ の倍数または $7$ になる`, f: (s) => s % k === 0 || s === 7 },
            { t: `$${k + 1}$ の約数になる`, f: (s) => (k + 1) % s === 0 },
          ]);
          const ss = [...new Set(all.filter(cond.f))];
          const cs = ss.map((s) => all.filter((x) => x === s).length);
          const tot = sum(cs);
          return {
            q: r`大小2個のさいころを投げる。目の和が${cond.t}場合は何通りあるか。`,
            ask: mk`${tot}\text{ 通り}`,
            sol: [
              ...(ss.length > 1
                ? [r`目の和が $${ss.join(',\\ ')}$ になる場合に分ける。同時には起こらないので足す（和の法則）。`, r`$${cs.join('+')}=${tot}$（通り）`]
                : [r`あてはまるのは目の和が $${ss[0]}$ のときだけで、$${tot}$ 通り。`]),
            ],
            solFig: table([['', ...range(1, 6).map(String)], ...range(1, 6).map((a) => [String(a), ...range(1, 6).map((b) => (cond.f(a + b) ? `**${a + b}**` : String(a + b)))])], { head: 'both', cls: 'tight dice' }),
            v: { type: 0, count: tot, sums: ss },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const [a, b, c] = R.until(() => [R.int(1, 4), R.int(1, 3), R.int(0, 2)], ([x, y, z]) => 2 ** x * 3 ** y * 5 ** z <= 1000 && x + y + z >= 4);
          const n = 2 ** a * 3 ** b * 5 ** c;
          const f = [[2, a], [3, b], [5, c]].filter((t) => t[1]);
          const tex = f.map(([p, e]) => (e === 1 ? String(p) : `${p}^${e}`)).join(r`\times `);
          const tot = prod(f.map((t) => t[1] + 1));
          const odd = tot / (a + 1);
          return {
            q: r`$${n}$ の正の約数は何個あるか。また、そのうち偶数は何個あるか。`,
            ask: mk`\text{全部で }${tot}\text{ 個、偶数は }${tot - odd}\text{ 個}`,
            sol: [
              r`素因数分解すると $${n}=${tex}$`,
              r`約数は、$${f.map((t) => t[0]).join(',\\ ')}$ をそれぞれ何個かけるかで決まる。$0$ 個もあるので「指数 $+1$」通り。$$${f.map((t) => `(${t[1]}+1)`).join('')}=${tot}$$`,
              r`偶数の約数は $2$ を1個以上ふくむので、$2$ の選び方は $${a}$ 通り。$$${[a, ...f.slice(1).map((t) => `(${t[1]}+1)`)].join(r`\times `)}=${tot - odd}$$`,
            ],
            v: { type: 1, n, tot, even: tot - odd },
          };
        }
        if (kind === 1) {
          const [p, t] = R.pick([[2, '偶数'], [3, '$3$ の倍数'], [5, '$5$ の倍数']]);
          const d = R.pick([2, 3]);
          const no = 6 - Math.floor(6 / p);
          const tot = 6 ** d - no ** d;
          return {
            q: r`${d === 3 ? '大中小3個' : '大小2個'}のさいころを投げるとき、目の積が${t}になる場合は何通りあるか。`,
            ask: mk`${tot}\text{ 通り}`,
            sol: [
              r`目の出方は全部で $6^${d}=${6 ** d}$（通り）`,
              r`積が${t}に**ならない**のは、どの目も${p === 2 ? '奇数' : `$${p}$ の倍数でない`}とき。1個につき $${no}$ 通りなので $${no}^${d}=${no ** d}$（通り）`,
              r`$${6 ** d}-${no ** d}=${tot}$（通り）`,
            ],
            v: { type: 2, p, d, tot },
          };
        }
        const [a, b, c] = R.until(() => [R.int(2, 4), R.int(2, 5), R.int(2, 4)], ([x, y, z]) => new Set([x, y, z]).size > 1);
        const L = [['a', 'b', 'c', 'd'], ['p', 'q', 'r', 's', 't'], ['x', 'y', 'z', 'w']];
        return {
          q: r`次の式を展開すると、項は何個できるか。$$${[a, b, c].map((n, i) => `(${L[i].slice(0, n).join('+')})`).join('')}$$`,
          ask: mk`${a * b * c}\text{ 個}`,
          traps: [[[a + b + c], r`それぞれのかっこから1つずつ選んでかけるので、足すのではなくかけます。`]],
          sol: [r`それぞれのかっこから1つずつ文字を選んでかけると、項が1つできる。`, r`選び方は $${a}\times${b}\times${c}=${a * b * c}$（個）`],
          v: { type: 3, a, b, c },
        };
      },
    },

    {
      id: 'C03',
      title: '順列',
      short: '順列',
      min: 5,
      core: true,
      req: ['C02'],
      key: [r`{}_n\mathrm{P}_r=\underbrace{n(n-1)(n-2)\cdots}_{r\text{ 個かける}}`, r`n!=n(n-1)\cdots 2\cdot 1`],
      how: [
        r`$n$ 個から $r$ 個を選んで**1列に並べる**のが順列。条件のある場所から先に決める。`,
        r`**隣り合う** → 1つのかたまりにして並べ、かたまりの中の並びをかける。**隣り合わない** → ほかを先に並べ、すき間に入れる。`,
      ],
      miss: r`数字を並べて整数をつくるとき、先頭に $0$ は置けない。`,
      gen(R, lv) {
        if (lv === 1) {
          const kind = R.int(0, 2);
          if (kind === 0) {
            const [n, k] = R.until(() => [R.int(5, 9), R.int(2, 4)], ([x, y]) => y < x && nPr(x, y) <= 3024);
            const s = R.pick([
              r`$${n}$ 人から $${k}$ 人を選んで1列に並べる方法は何通りあるか。`,
              k === 2 ? r`$${n}$ 人の中から、部長と副部長を1人ずつ選ぶ方法は何通りあるか。` : k === 3 ? r`$${n}$ 人の中から、部長・副部長・会計を1人ずつ選ぶ方法は何通りあるか。` : r`$1$ から $${n}$ までの数字から異なる $4$ 個を選んでつくれる4けたの整数は何個あるか。`,
            ]);
            return {
              q: s,
              ask: mk`${nPr(n, k)}${s.includes('個あるか') ? '\\text{ 個}' : '\\text{ 通り}'}`,
              sol: [r`並ぶ順番（役割）を区別するので順列。`, r`$$${nPrTex(n, k)}=${down(n, k)}=${nPr(n, k)}$$`],
              v: { type: 0, n, k },
            };
          }
          const [a, b] = R.until(() => [R.int(2, 5), R.int(2, 4)], ([x, y]) => fact(x + 1) * fact(y) <= 5000 && x + y >= 5);
          if (kind === 1) {
            const v = fact(a + 1) * fact(b);
            return {
              q: r`大人 $${a}$ 人と子ども $${b}$ 人が1列に並ぶとき、子ども $${b}$ 人が続いて並ぶ方法は何通りあるか。`,
              ask: mk`${v}\text{ 通り}`,
              traps: [[[fact(a + 1)], r`子どもどうしの並び方 $${b}!$ 通りをかけ忘れています。`]],
              sol: [
                r`子ども $${b}$ 人を1つのかたまりとみると、大人 $${a}$ 人とあわせて $${a + 1}$ 個の並び方。$${a + 1}!=${fact(a + 1)}$（通り）`,
                r`かたまりの中の子どもの並び方は $${b}!=${fact(b)}$（通り）`,
                r`$${fact(a + 1)}\times${fact(b)}=${v}$（通り）`,
              ],
              v: { type: 1, a, b },
            };
          }
          const n = R.int(3, 4);
          const v = n * (n - 1) * fact(a + n - 2);
          return {
            q: r`大人 $${n}$ 人と子ども $${a}$ 人が1列に並ぶとき、両端が大人になる方法は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            traps: [[[(n * (n - 1) * fact(a + n - 2)) / 2], r`左端と右端を区別します。両端の決め方は $${nPrTex(n, 2)}$ 通りです。`]],
            sol: [
              r`条件のある両端から決める。大人 $${n}$ 人から2人を並べて $${nPrTex(n, 2)}=${n * (n - 1)}$（通り）`,
              r`残りの $${a + n - 2}$ 人を間に並べて $${a + n - 2}!=${fact(a + n - 2)}$（通り）`,
              r`$${n * (n - 1)}\times${fact(a + n - 2)}=${v}$（通り）`,
            ],
            v: { type: 2, n, a },
          };
        }
        if (R.next() < 0.6) {
          const m = R.pick([4, 5, 6]); // 0..m の数字
          const d = m === 4 ? 3 : R.pick([3, 4]);
          const total = m * nPr(m, d - 1);
          const what = R.pick(['all', 'even', 'five', 'odd'].filter((w) => w !== 'five' || m >= 5));
          const end0 = nPr(m, d - 1);
          const evens = range(1, m).filter((x) => x % 2 === 0);
          const odds = range(1, m).filter((x) => x % 2);
          const nz = (m - 1) * nPr(m - 1, d - 2); // 1の位が0以外の特定の数字
          const val = { all: total, even: end0 + evens.length * nz, five: end0 + nz, odd: odds.length * nz }[what];
          const inner = r`(${m - 1}\times ${down(m - 1, d - 2)})`;
          const sol = {
            all: [r`百の位や千の位のような**いちばん上の位**は $0$ 以外の $${m}$ 通り。`, r`残りの位は、使っていない $${m}$ 個から $${d - 1}$ 個を並べて $${nPrTex(m, d - 1)}=${end0}$（通り）`, r`$${m}\times${end0}=${total}$（個）`],
            even: [
              r`一の位で場合を分ける。`,
              r`一の位が $0$: 残り $${m}$ 個から $${d - 1}$ 個を並べて $${nPrTex(m, d - 1)}=${end0}$（個）`,
              r`一の位が $${evens.join(',\\ ')}$: いちばん上の位は $0$ と一の位以外の $${m - 1}$ 通り。$$${evens.length}\times${inner}=${evens.length * nz}\text{（個）}$$`,
              r`$${end0}+${evens.length * nz}=${val}$（個）`,
            ],
            five: [
              r`$5$ の倍数は、一の位が $0$ か $5$。`,
              r`一の位が $0$: 残り $${m}$ 個から $${d - 1}$ 個を並べて $${nPrTex(m, d - 1)}=${end0}$（個）`,
              r`一の位が $5$: いちばん上の位は $0$ と $5$ 以外の $${m - 1}$ 通り。$$${inner.slice(1, -1)}=${nz}\text{（個）}$$`,
              r`$${end0}+${nz}=${val}$（個）`,
            ],
            odd: [
              r`一の位は奇数 $${odds.join(',\\ ')}$ の $${odds.length}$ 通り。`,
              r`いちばん上の位は、$0$ と一の位以外の $${m - 1}$ 通り。残りは $${nPrTex(m - 1, d - 2)}=${nPr(m - 1, d - 2)}$（通り）`,
              r`$${odds.length}\times${m - 1}\times${nPr(m - 1, d - 2)}=${val}$（個）`,
            ],
          }[what];
          const name = { all: '', even: '偶数は', five: '$5$ の倍数は', odd: '奇数は' }[what];
          return {
            q: r`$${range(0, m).join(',\\ ')}$ の $${m + 1}$ 個の数字から異なる $${d}$ 個を並べて $${d}$ けたの整数をつくる。${name}全部で何個できるか。`,
            ask: mk`${val}\text{ 個}`,
            traps: what === 'all' ? [[[nPr(m + 1, d)], r`先頭が $0$ のものまで数えています。$0$ から始まると $${d}$ けたになりません。`]] : [],
            sol,
            v: { type: 3, m, d, what },
          };
        }
        const [a, b] = R.until(() => [R.int(3, 5), R.int(2, 4)], ([x, y]) => y <= x + 1 && fact(x) * nPr(x + 1, y) <= 20000);
        const v = fact(a) * nPr(a + 1, b);
        return {
          q: r`男子 $${a}$ 人と女子 $${b}$ 人が1列に並ぶとき、女子どうしが隣り合わない方法は何通りあるか。`,
          ask: mk`${v}\text{ 通り}`,
          traps: b > 2 ? [[[fact(a + b) - fact(a + 1) * fact(b)], r`「女子全員が続いて並ぶ」の反対を数えています。2人だけ隣り合う場合も除く必要があります。`]] : [],
          sol: [
            r`先に男子 $${a}$ 人を並べる。$${a}!=${fact(a)}$（通り）`,
            r`男子の間と両端の $${a + 1}$ か所から $${b}$ か所を選んで女子を並べる。$$${nPrTex(a + 1, b)}=${nPr(a + 1, b)}\text{（通り）}$$`,
            r`$${fact(a)}\times${nPr(a + 1, b)}=${v}$（通り）`,
          ],
          v: { type: 4, a, b },
        };
      },
    },

    {
      id: 'C04',
      title: '円順列・じゅず順列',
      short: '円順列',
      min: 3,
      core: false,
      req: ['C03'],
      key: [r`\text{円順列}\quad(n-1)!`, r`\text{じゅず順列}\quad\dfrac{(n-1)!}{2}`],
      how: [
        r`回して同じになる並びは1通りと数える。**1人を固定**して、残りを並べると考えればよい。`,
        r`裏返しても同じとみなすもの（首かざりなど）は、さらに $2$ で割る。`,
      ],
      miss: r`テーブルに座る人は裏返せないので、$2$ で割らない。`,
      gen(R, lv) {
        if (lv === 1) {
          const n = R.int(4, 7);
          const ring = R.next() < 0.4;
          const v = ring ? fact(n - 1) / 2 : fact(n - 1);
          return {
            q: ring
              ? r`色の異なる $${n}$ 個の玉に糸を通して首かざりをつくる。何通りの首かざりができるか。`
              : r`$${n}$ 人が円形のテーブルのまわりに座る方法は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            traps: ring
              ? [[[fact(n - 1)], r`首かざりは裏返せるので、円順列をさらに $2$ で割ります。`]]
              : [[[fact(n)], r`回転して同じになる並びを、別のものとして数えています。`], [[fact(n - 1) / 2], r`テーブルに座る人は裏返せないので、$2$ で割りません。`]],
            sol: [
              r`1${ring ? '個' : '人'}を固定して、残り $${n - 1}$ ${ring ? '個' : '人'}を並べる。$(${n}-1)!=${fact(n - 1)}$（通り）`,
              ...(ring ? [r`裏返すと同じになるものが2通りずつあるので $${fact(n - 1)}\div2=${v}$（通り）`] : []),
            ],
            v: { type: 0, n, ring },
          };
        }
        const kind = R.int(0, 2);
        if (kind === 0) {
          const n = R.int(3, 5);
          const v = fact(n - 1) * fact(n);
          return {
            q: r`男子 $${n}$ 人と女子 $${n}$ 人が円形のテーブルに座るとき、男女が交互に並ぶ方法は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            traps: [[[fact(n - 1) ** 2], r`男子を座らせたあとは席が区別できるので、女子は $${n}!$ 通りです。`]],
            sol: [r`先に男子 $${n}$ 人を円形に座らせる。$(${n}-1)!=${fact(n - 1)}$（通り）`, r`男子の間の $${n}$ か所に女子を並べる。席の区別がついているので $${n}!=${fact(n)}$（通り）`, r`$${fact(n - 1)}\times${fact(n)}=${v}$（通り）`],
            v: { type: 1, n },
          };
        }
        if (kind === 1) {
          const n = R.int(5, 8);
          const v = fact(n - 2) * 2;
          return {
            q: r`$\mathrm A,\ \mathrm B$ をふくむ $${n}$ 人が円形のテーブルに座るとき、$\mathrm A$ と $\mathrm B$ が隣り合う方法は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            traps: [[[fact(n - 2)], r`$\mathrm A,\ \mathrm B$ の左右の入れかえ $2$ 通りをかけ忘れています。`]],
            sol: [r`$\mathrm A,\ \mathrm B$ を1人とみると、$${n - 1}$ 人の円順列。$(${n - 1}-1)!=${fact(n - 2)}$（通り）`, r`$\mathrm A,\ \mathrm B$ の並び方が $2$ 通りあるので $${fact(n - 2)}\times2=${v}$（通り）`],
            v: { type: 2, n },
          };
        }
        const n = R.pick([6, 8]);
        return {
          q: r`$\mathrm A,\ \mathrm B$ をふくむ $${n}$ 人が、円形のテーブルに等間隔に座るとき、$\mathrm A$ と $\mathrm B$ が向かい合う方法は何通りあるか。`,
          ask: mk`${fact(n - 2)}\text{ 通り}`,
          sol: [r`$\mathrm A$ を固定すると、$\mathrm B$ の席は向かい側の $1$ 通りに決まる。`, r`残り $${n - 2}$ 人を残りの席に並べて $${n - 2}!=${fact(n - 2)}$（通り）`],
          v: { type: 3, n },
        };
      },
    },

    {
      id: 'C05',
      title: '重複順列',
      short: '重複順列',
      min: 4,
      core: false,
      req: ['C02'],
      key: ['同じものを**くり返し使ってよい**並び', r`n\times n\times\cdots\times n=n^r`],
      how: [
        r`$r$ 個の場所それぞれに $n$ 通りの選び方がある。「1人ずつ、どの部屋に入るかを選ぶ」と考えるとまちがえない。`,
        r`「空の部屋があってはいけない」ときは、空の部屋ができる場合を引く。`,
      ],
      miss: r`$3$ 人が $5$ 部屋を選ぶのは $5^3$。人が選ぶ側なので、部屋の数を人数分かける。`,
      gen(R, lv) {
        if (lv === 1) {
          const kind = R.int(0, 2);
          if (kind === 0) {
            const [n, k] = R.until(() => [R.int(2, 6), R.int(3, 6)], ([x, y]) => x ** y <= 1300 && x !== y);
            return {
              q: r`$${k}$ 人が、それぞれ $${n}$ 種類の${R.pick(['飲み物', 'ケーキ', '昼食'])}から1つずつ選ぶ。同じものを選んでもよいとき、選び方は何通りあるか。`,
              ask: mk`${n ** k}\text{ 通り}`,
              traps: [[[k ** n], r`$${k}$ 人のひとりひとりに $${n}$ 通りの選び方があるので、$${n}$ を $${k}$ 回かけます。`]],
              sol: [r`1人につき $${n}$ 通りの選び方があり、それが $${k}$ 人分続く。`, r`$${n}^${k}=${n ** k}$（通り）`],
              v: { type: 0, n, k },
            };
          }
          if (kind === 1) {
            const [m, d] = [R.int(2, 6), R.pick([3, 4])];
            const v = m * (m + 1) ** (d - 1);
            return {
              q: r`$${range(0, m).join(',\\ ')}$ の $${m + 1}$ 個の数字をくり返し使ってよいとき、$${d}$ けたの整数は何個つくれるか。`,
              ask: mk`${v}\text{ 個}`,
              traps: [[[(m + 1) ** d], r`先頭に $0$ は置けません。`]],
              sol: [r`いちばん上の位は $0$ 以外の $${m}$ 通り。ほかの位は $0$ も使えて $${m + 1}$ 通りずつ。`, r`$${m}\times${m + 1}^${d - 1}=${v}$（個）`],
              v: { type: 1, m, d },
            };
          }
          const n = R.int(4, 9);
          return {
            q: r`$${n}$ 個の異なるものから、いくつか選ぶ。1個も選ばない場合と、全部選ぶ場合もふくめて、選び方は何通りあるか。`,
            ask: mk`${2 ** n}\text{ 通り}`,
            sol: [r`1個ずつ「選ぶ」か「選ばない」かの $2$ 通りを決めていく。`, r`$2^${n}=${2 ** n}$（通り）`],
            v: { type: 2, n },
          };
        }
        const three = R.bool();
        if (!three) {
          const n = R.int(4, 9);
          const named = R.bool();
          const v = (2 ** n - 2) / (named ? 1 : 2);
          return {
            q: r`$${n}$ 人を、${named ? r`$\mathrm A,\ \mathrm B$ の2部屋` : '区別のない2つの組'}に分ける。${named ? 'どちらの部屋にも少なくとも1人は入る' : 'どちらの組にも少なくとも1人はいる'}とき、分け方は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            traps: named ? [[[2 ** n], r`全員が同じ部屋に入る2通りを引き忘れています。`]] : [[[2 ** n - 2], r`組に区別がないので、入れかえただけの2通りを同じものとみて $2$ で割ります。`]],
            sol: [
              r`1人ずつ部屋を選ぶと $2^${n}=${2 ** n}$（通り）`,
              r`このうち全員が同じ部屋になる $2$ 通りを除いて $${2 ** n}-2=${2 ** n - 2}$（通り）`,
              ...(named ? [] : [r`組の区別をなくすと、同じ分け方が2回ずつ数えられているので $${2 ** n - 2}\div2=${v}$（通り）`]),
            ],
            v: { type: 3, n, named },
          };
        }
        const n = R.int(4, 6);
        const v = 3 ** n - 3 * (2 ** n - 2) - 3;
        return {
          q: r`$${n}$ 人を $\mathrm A,\ \mathrm B,\ \mathrm C$ の3部屋に入れる。どの部屋にも少なくとも1人は入るとき、入れ方は何通りあるか。`,
          ask: mk`${v}\text{ 通り}`,
          traps: [[[3 ** n - 3], r`1部屋だけが空になる場合も除きます。`], [[3 ** n - 3 * 2 ** n], r`全員が同じ部屋に入る場合を引きすぎています。`]],
          sol: [
            r`空の部屋があってもよいとすると $3^${n}=${3 ** n}$（通り）`,
            r`空の部屋がちょうど2つ: 全員が1部屋に入るので $3$（通り）`,
            r`空の部屋がちょうど1つ: 空の部屋の選び方 $3$ 通りに、2部屋への分け方 $2^${n}-2=${2 ** n - 2}$ 通りをかけて $${3 * (2 ** n - 2)}$（通り）`,
            r`$${3 ** n}-3-${3 * (2 ** n - 2)}=${v}$（通り）`,
          ],
          v: { type: 4, n },
        };
      },
    },

    {
      id: 'C06',
      title: '組合せ',
      short: '組合せ',
      min: 5,
      core: true,
      req: ['C03'],
      key: [r`{}_n\mathrm{C}_r=\dfrac{{}_n\mathrm{P}_r}{r!}`, r`{}_n\mathrm{C}_r={}_n\mathrm{C}_{n-r}`],
      how: [
        r`順番を区別せず、**選ぶだけ**なら組合せ。${nCrTex(5, 2)} なら $\dfrac{5\times4}{2\times1}$ のように、上も下も同じ個数をかける。`.replace(nCrTex(5, 2), `$${nCrTex(5, 2)}$`),
        r`「少なくとも1人」は、全体から「1人もいない」を引く。図形は「頂点をいくつ選ぶか」に言いかえる。`,
      ],
      miss: r`役割や順番があれば順列、なければ組合せ。まず「並べかえたら別のものか」を考える。`,
      gen(R, lv) {
        if (lv === 1) {
          const [m, w, a, b] = R.until(() => [R.int(4, 8), R.int(3, 7), R.int(1, 3), R.int(1, 3)], ([x, y, p, q]) => p < x && q < y && p + q >= 3 && nCr(x, p) * nCr(y, q) <= 2000);
          if (R.bool()) {
            const [n, k] = R.until(() => [R.int(5, 10), R.int(2, 4)], ([x, y]) => y < x - 1);
            const s = R.pick([r`$${n}$ 人から $${k}$ 人の代表を選ぶ方法は何通りあるか。`, r`異なる $${n}$ 冊の本から $${k}$ 冊を選ぶ方法は何通りあるか。`, r`円周上に異なる $${n}$ 個の点がある。このうち $${k}$ 個を頂点とする${['', '', '線分', '三角形', '四角形'][k]}は何個できるか。`.replace('頂点とする線分', '結んでできる線分')]);
            return {
              q: s,
              ask: mk`${nCr(n, k)}${s.includes('個できる') ? '\\text{ 個}' : '\\text{ 通り}'}`,
              traps: nPr(n, k) < 1e4 ? [[[nPr(n, k)], r`選ぶだけなので、順番は区別しません。$${k}!$ で割ります。`]] : [],
              sol: [r`順番を区別せず、選ぶだけなので組合せ。`, r`$$${nCrTex(n, k)}=${cFrac(n, k)}=${nCr(n, k)}$$`],
              v: { type: 0, n, k },
            };
          }
          const v = nCr(m, a) * nCr(w, b);
          return {
            q: r`男子 $${m}$ 人、女子 $${w}$ 人の中から、男子 $${a}$ 人と女子 $${b}$ 人を選ぶ方法は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            traps: [[[nCr(m, a) + nCr(w, b)], r`男子を選び、**続けて**女子も選ぶので、かけます。`]],
            sol: [r`男子の選び方は $${nCrTex(m, a)}=${nCr(m, a)}$、女子の選び方は $${nCrTex(w, b)}=${nCr(w, b)}$`, r`続けて選ぶので $${nCr(m, a)}\times${nCr(w, b)}=${v}$（通り）`],
            v: { type: 1, m, w, a, b },
          };
        }
        const kind = R.int(0, 3);
        if (kind === 0) {
          const [m, w, k] = R.until(() => [R.int(4, 7), R.int(3, 6), R.int(3, 4)], ([x, , z]) => z <= x);
          const v = nCr(m + w, k) - nCr(m, k);
          return {
            q: r`男子 $${m}$ 人、女子 $${w}$ 人の中から $${k}$ 人を選ぶとき、女子が少なくとも1人ふくまれる選び方は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            sol: [r`全体から $${k}$ 人を選ぶのは $${nCrTex(m + w, k)}=${nCr(m + w, k)}$（通り）`, r`女子が1人もいない（全員男子）のは $${nCrTex(m, k)}=${nCr(m, k)}$（通り）`, r`$${nCr(m + w, k)}-${nCr(m, k)}=${v}$（通り）`],
            v: { type: 2, m, w, k },
          };
        }
        if (kind === 1) {
          const n = R.int(5, 12);
          return {
            q: r`正 $${n}$ 角形の対角線は何本あるか。`,
            fig: n <= 8 ? polygon(n) : null,
            ask: mk`${nCr(n, 2) - n}\text{ 本}`,
            traps: [[[nCr(n, 2)], r`2つの頂点を結ぶ線には、辺もふくまれています。辺の $${n}$ 本を除きます。`]],
            sol: [r`2つの頂点を結ぶ線は $${nCrTex(n, 2)}=${nCr(n, 2)}$（本）`, r`このうち $${n}$ 本は辺なので $${nCr(n, 2)}-${n}=${nCr(n, 2) - n}$（本）`],
            v: { type: 3, n },
          };
        }
        if (kind === 2) {
          const n = R.int(6, 10);
          const one = n * (n - 4);
          const v = nCr(n, 3) - n - one;
          return {
            q: r`正 $${n}$ 角形の3つの頂点を結んでできる三角形のうち、正 $${n}$ 角形と辺を共有しないものは何個あるか。`,
            fig: polygon(n, false),
            ask: mk`${v}\text{ 個}`,
            sol: [
              r`三角形は全部で $${nCrTex(n, 3)}=${nCr(n, 3)}$（個）`,
              r`辺を2つ共有するもの: 隣り合う3頂点を選ぶので $${n}$（個）`,
              r`辺を1つだけ共有するもの: 辺が $${n}$ 通り、残りの頂点は両端とその隣を除く $${n - 4}$ 通りで $${one}$（個）`,
              r`$${nCr(n, 3)}-${n}-${one}=${v}$（個）`,
            ],
            v: { type: 4, n },
          };
        }
        const [a, b] = R.until(() => [R.int(3, 6), R.int(3, 7)], ([x, y]) => x !== y);
        return {
          q: r`$${a}$ 本の平行線と、それらに交わる $${b}$ 本の平行線がある。これらの直線で囲まれる平行四辺形は全部で何個あるか。`,
          ask: mk`${nCr(a, 2) * nCr(b, 2)}\text{ 個}`,
          traps: [[[(a - 1) * (b - 1)], r`いちばん小さい平行四辺形だけを数えています。大きいものもふくめます。`]],
          sol: [r`それぞれの向きから2本ずつ選ぶと、平行四辺形が1つ決まる。`, r`$$${nCrTex(a, 2)}\times${nCrTex(b, 2)}=${nCr(a, 2)}\times${nCr(b, 2)}=${nCr(a, 2) * nCr(b, 2)}$$`],
          v: { type: 5, a, b },
        };
      },
    },

    {
      id: 'C07',
      title: '組分け',
      short: '組分け',
      min: 4,
      core: false,
      req: ['C06'],
      key: ['組に**名前がある** → 順に選んでかける\n組に**名前がない** → 同じ人数の組の数 $m$ について $m!$ で割る'],
      how: [r`まず $\mathrm A$組、$\mathrm B$組…と名前をつけて数える。名前をはずすと入れかえが同じになるので、同じ人数の組が $m$ 個あれば $m!$ で割る。`],
      miss: r`人数がちがう組どうしは、名前がなくても区別できるので割らない。`,
      gen(R, lv) {
        if (lv === 1) {
          const [g, k] = R.pick([[2, 2], [3, 2], [2, 3], [2, 4], [3, 3], [2, 5], [4, 2]]);
          const n = g * k;
          const steps = range(0, g - 1).map((i) => nCr(n - i * k, k));
          const v = prod(steps);
          const N = ['A', 'B', 'C', 'D'].slice(0, g).map((x) => `\\mathrm{${x}}`);
          return {
            q: [r`$${n}$ 人を次のように分ける方法は、それぞれ何通りあるか。`, r`(1) $${N.join(',\\ ')}$ の${g}つの部屋に $${k}$ 人ずつ`, r`(2) $${k}$ 人ずつの${g}組`].join('\n'),
            ask: [mk`\text{(1) }${v}\text{ 通り}`, mk`\text{(2) }${v / fact(g)}\text{ 通り}`],
            traps: v / fact(g) !== v / g ? [[[v, v / g], r`$${g}$ 組の入れかえは $${g}!=${fact(g)}$ 通りです。`]] : [],
            sol: [
              r`(1) $${N.join(',\\ ')}$ の順に、入る人を選ぶ。$$${range(0, g - 1).map((i) => nCrTex(n - i * k, k)).join(r`\times `)}=${v}$$`,
              r`(2) 部屋の区別をなくすと、${g}組の入れかえ $${g}!=${fact(g)}$ 通りが同じ分け方になる。$$${v}\div${fact(g)}=${v / fact(g)}$$`,
            ],
            v: { type: 0, sizes: Array(g).fill(k), v, u: v / fact(g) },
          };
        }
        const sizes = R.pick([[2, 2, 1], [3, 2, 1], [3, 2, 2], [4, 2, 1], [4, 2, 2], [3, 3, 2], [3, 3, 1], [4, 3, 2], [5, 2, 2], [3, 1, 1], [4, 4, 1], [5, 3, 1]]);
        const n = sum(sizes);
        let left = n;
        const cs = sizes.map((k) => {
          const c = [left, k];
          left -= k;
          return c;
        });
        const v = prod(cs.map(([a, b]) => nCr(a, b)));
        const same = Math.max(...sizes.map((x) => sizes.filter((y) => y === x).length));
        const u = v / fact(same);
        return {
          q: r`$${n}$ 人を、$${sizes.join('$ 人、$')}$ 人の3組に分ける方法は何通りあるか。`,
          ask: mk`${u}\text{ 通り}`,
          traps: same > 1 ? [[[v], r`$${sizes.find((x) => sizes.filter((y) => y === x).length === same)}$ 人の組が2つあり、入れかえても同じ分け方なので $2!$ で割ります。`]] : [[[v / 6], r`人数がちがう組は区別できるので、割る必要はありません。`]].filter(([[x]]) => Number.isInteger(x)),
          sol: [
            r`順に選ぶと $$${cs.slice(0, 2).map(([a, b]) => nCrTex(a, b)).join(r`\times `)}=${v}$$（最後の組は残りの人で決まる）`,
            same > 1 ? r`同じ人数の組が $${same}$ つあり、入れかえても同じ分け方になる。$$${v}\div${same}!=${u}$$` : r`人数がすべて違うので、組は区別できる。割らずにそのまま $${u}$ 通り`,
          ],
          v: { type: 1, sizes, u },
        };
      },
    },

    {
      id: 'C08',
      title: '同じものを含む順列・最短経路',
      short: '最短経路',
      min: 5,
      core: true,
      req: ['C06'],
      key: [r`\dfrac{n!}{p!\,q!\,r!}\qquad(p+q+r=n)`],
      how: [
        r`同じものが $p$ 個あれば、その並べかえ $p!$ 通りは見分けがつかないので割る。`,
        r`最短経路は「→」と「↑」を並べる順列。途中の点を通るなら、区間ごとに数えて**かける**。`,
      ],
      miss: r`「$\mathrm P$ を通らない」は、全体から「$\mathrm P$ を通る」を引く。`,
      gen(R, lv) {
        if (lv === 1) {
          if (R.bool()) {
            const cs = R.pick([[3, 2, 1], [2, 2, 1], [3, 2], [4, 2], [2, 2, 2], [3, 1, 1], [3, 3], [4, 2, 1], [3, 2, 2], [2, 1, 1, 1], [3, 3, 1], [2, 2, 1, 1]]);
            const L = ['a', 'b', 'c', 'd'];
            const n = sum(cs);
            const v = fact(n) / prod(cs.map(fact));
            const word = cs.flatMap((c, i) => Array(c).fill(L[i]));
            return {
              q: r`$${word.join(',\\ ')}$ の $${n}$ 文字をすべて使って1列に並べる方法は何通りあるか。`,
              ask: mk`${v}\text{ 通り}`,
              traps: [[[fact(n)], r`同じ文字の並べかえを、別のものとして数えています。`]],
              sol: [r`$${n}$ 文字のうち、同じ文字が${cs.map((c, i) => (c > 1 ? ` $${L[i]}$ は $${c}$ 個` : '')).filter(Boolean).join('、')}。`, r`$$\dfrac{${n}!}{${cs.filter((c) => c > 1).map((c) => `${c}!`).join(r`\,`)}}=${v}$$`],
              v: { type: 0, cs },
            };
          }
          const [a, b] = R.until(() => [R.int(3, 6), R.int(2, 5)], ([x, y]) => x + y <= 9 && x !== y);
          return {
            q: r`図のような道がある。$\mathrm A$ から $\mathrm B$ まで行く最短経路は何通りあるか。`,
            fig: streets(a, b, { marks: [{ x: 0, y: 0, t: 'A', d: 'sw' }, { x: a, y: b, t: 'B', d: 'ne' }], cell: a > 5 ? 32 : 36 }),
            ask: mk`${nCr(a + b, a)}\text{ 通り}`,
            traps: [[[nCr(a + b + 2, a + 1)], r`交差点の数ではなく、区間の数を数えます。右に $${a}$、上に $${b}$ です。`]],
            sol: [r`最短経路は「→」$${a}$ 個と「↑」$${b}$ 個の並べ方で決まる。`, r`$$\dfrac{${a + b}!}{${a}!\,${b}!}=${nCrTex(a + b, Math.min(a, b))}=${nCr(a + b, a)}$$`],
            v: { type: 1, a, b },
          };
        }
        if (R.next() < 0.65) {
          const [a, b] = R.until(() => [R.int(4, 6), R.int(3, 5)], ([x, y]) => x + y <= 10);
          const [px, py] = [R.int(1, a - 1), R.int(1, b - 1)];
          const all = nCr(a + b, a);
          const s1 = nCr(px + py, px);
          const s2 = nCr(a - px + b - py, a - px);
          const avoid = R.bool();
          const v = avoid ? all - s1 * s2 : s1 * s2;
          return {
            q: r`図のような道がある。$\mathrm A$ から $\mathrm B$ まで行く最短経路のうち、$\mathrm P$ を${avoid ? '**通らない**' : '**通る**'}ものは何通りあるか。`,
            fig: streets(a, b, { marks: [{ x: 0, y: 0, t: 'A', d: 'sw' }, { x: a, y: b, t: 'B', d: 'ne' }, { x: px, y: py, t: 'P', d: 'nw' }], cell: a > 5 ? 32 : 36 }),
            ask: mk`${v}\text{ 通り}`,
            traps: avoid ? [[[s1 * s2], r`これは $\mathrm P$ を通る経路の数です。全体から引きます。`]] : [[[s1 + s2], r`$\mathrm A$ から $\mathrm P$、**続けて** $\mathrm P$ から $\mathrm B$ と進むので、かけます。`]],
            sol: [
              r`$\mathrm A$ から $\mathrm P$ まで: 右に $${px}$、上に $${py}$ なので $${nCrTex(px + py, px)}=${s1}$（通り）`,
              r`$\mathrm P$ から $\mathrm B$ まで: 右に $${a - px}$、上に $${b - py}$ なので $${nCrTex(a - px + b - py, a - px)}=${s2}$（通り）`,
              r`続けて進むので、$\mathrm P$ を通るのは $${s1}\times${s2}=${s1 * s2}$（通り）`,
              ...(avoid ? [r`全体は $${nCrTex(a + b, Math.min(a, b))}=${all}$ 通りなので、$\mathrm P$ を通らないのは $${all}-${s1 * s2}=${v}$（通り）`] : []),
            ],
            v: { type: 2, a, b, px, py, avoid },
          };
        }
        const W = [...'ABCDEFG'].map((x) => `\\mathrm{${x}}`);
        const n = R.int(5, 7);
        const k = R.pick([2, 3]);
        const v = fact(n) / fact(k);
        return {
          q: r`$${W.slice(0, n).join(',\\ ')}$ の $${n}$ 文字を1列に並べるとき、左から $${W.slice(0, k).join(',\\ ')}$ がこの順に並ぶものは何通りあるか。ただし、間にほかの文字が入ってもよい。`,
          ask: mk`${v}\text{ 通り}`,
          sol: [
            r`$${W.slice(0, k).join(',\\ ')}$ の順番は決まっているので、同じ文字 $\square$ が $${k}$ 個あるとみて並べ、あとから左の順に入れる。`,
            r`$$\dfrac{${n}!}{${k}!}=${v}$$`,
          ],
          v: { type: 3, n, k },
        };
      },
    },

    {
      id: 'C09',
      title: '重複を許す組合せ',
      short: '重複組合せ',
      min: 4,
      core: false,
      req: ['C08'],
      key: ['$n$ 種類から重複を許して $r$ 個選ぶ\n→ **○ $r$ 個と仕切り $n-1$ 本**の並べ方', r`{}_{n+r-1}\mathrm{C}_r`],
      how: [r`仕切りで区切った各部分の ○ の数が、それぞれの種類の個数になる。`, r`「どれも1個以上」なら、先に1個ずつ配ってから残りを考える。`],
      miss: r`仕切りの本数は種類の数より $1$ 少ない。`,
      gen(R, lv) {
        const [n, k] = R.until(() => [R.pick([3, 3, 4]), R.int(4, 10)], ([x, y]) => nCr(x + y - 1, y) <= 300);
        const F = ['りんご', 'みかん', 'かき', 'なし'].slice(0, n);
        const X = ['x', 'y', 'z', 'w'].slice(0, n);
        if (lv === 1) {
          const v = nCr(n + k - 1, k);
          return {
            q: r`${F.join('、')}の $${n}$ 種類の果物から $${k}$ 個を選んで買う。選ばない種類があってもよいとき、買い方は何通りあるか。`,
            ask: mk`${v}\text{ 通り}`,
            traps: n ** k < 1e5 ? [[[n ** k], r`買う順番は関係ないので、重複順列ではありません。`]] : [],
            sol: [r`○ を $${k}$ 個と、種類の境目の仕切りを $${n - 1}$ 本並べる。`, r`$${k + n - 1}$ か所から仕切りの場所を $${n - 1}$ か所選んで $$${nCrTex(k + n - 1, n - 1)}=${v}$$`],
            v: { type: 0, n, k, min: 0 },
          };
        }
        const pos = R.next() < 0.7;
        const v = pos ? nCr(k - 1, n - 1) : nCr(n + k - 1, k);
        return {
          q: r`$${X.join('+')}=${k}$ を満たす${pos ? '**自然数**（正の整数）' : '**$0$ 以上の整数**'}の組 $(${X.join(',\\ ')})$ は何組あるか。`,
          ask: mk`${v}\text{ 組}`,
          traps: pos ? [[[nCr(n + k - 1, k)], r`$0$ をふくむ組まで数えています。自然数なので、どれも $1$ 以上です。`]] : [[[nCr(k - 1, n - 1)], r`$0$ をふくむ組が抜けています。`]],
          sol: pos
            ? [
                r`どの文字も $1$ 以上なので、先に $1$ ずつ配っておく。残りは $${k}-${n}=${k - n}$`,
                r`○ $${k - n}$ 個と仕切り $${n - 1}$ 本を並べて $$${nCrTex(k - 1, n - 1)}=${v}$$`,
                r`（○ を $${k}$ 個並べ、その間 $${k - 1}$ か所から仕切りの場所を $${n - 1}$ か所選ぶ、と考えてもよい）`,
              ]
            : [r`○ $${k}$ 個と仕切り $${n - 1}$ 本を並べ、区切られた ○ の数を順に $${X.join(',\\ ')}$ とする。`, r`$$${nCrTex(k + n - 1, n - 1)}=${v}$$`],
          v: { type: 1, n, k, min: pos ? 1 : 0 },
        };
      },
    },
  ],
};

/** 正 n 角形（対角線を1つの頂点から引く） */
function polygon(n, diag = true) {
  const pts = Object.fromEntries(range(0, n - 1).map((i) => [String.fromCharCode(65 + i), polar(1, 90 + (360 * i) / n)]));
  const names = Object.keys(pts);
  const g = new Geo(pts, { w: 170, maxH: 170, pad: 12 }).poly(names.join(''));
  if (diag) names.slice(2, n - 1).forEach((t) => g.seg('A', t, 'f-dash'));
  g.dot(names.join(''));
  return g.done(`正${n}角形`);
}
