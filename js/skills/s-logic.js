// 集合と命題
import { r, co, sco, range } from '../lib/math.js';
import { mk } from '../core/problem.js';
import { numline, venn } from '../lib/fig.js';

const J = (arr) => arr.join(',\\ ');
const set = (arr) => `\\{${J(arr)}\\}`;
const asc = (a, b) => a - b;

const JUDGE = [
  '必要条件であるが、十分条件ではない',
  '十分条件であるが、必要条件ではない',
  '必要十分条件である',
  '必要条件でも十分条件でもない',
];
const KIND = { nec: 0, suf: 1, both: 2, none: 3 };

/** 必要・十分の判定問題。pq / qp には、真なら理由、偽なら反例を書く */
function judge({ dom = '', p, q, kind, pq, qp, chk }) {
  const arrow = {
    nec: r`$p\Leftarrow q$ だけが真なので、$p$ は $q$ であるための必要条件（矢印の先）。`,
    suf: r`$p\Rightarrow q$ だけが真なので、$p$ は $q$ であるための十分条件（矢印の元）。`,
    both: r`両方向とも真なので、必要十分条件。`,
    none: r`どちら向きも偽なので、必要条件でも十分条件でもない。`,
  }[kind];
  const ok1 = kind === 'suf' || kind === 'both';
  const ok2 = kind === 'nec' || kind === 'both';
  return {
    q: `${dom}次の□にあてはまるものを選べ。$$\\begin{aligned}p:&\\ ${p}\\\\ q:&\\ ${q}\\end{aligned}$$$p$ は $q$ であるための□。`,
    pick: JUDGE.map((t, i) => {
      if (i === 0 && kind === 'suf') return [t, r`真なのは $p\Rightarrow q$ の向きです。矢印の元にある $p$ は「十分」、先にある $q$ が「必要」です。`];
      if (i === 1 && kind === 'nec') return [t, r`真なのは $q\Rightarrow p$ の向きです。矢印の先にある $p$ は「必要」です。`];
      return t;
    }),
    fixed: true,
    ans: KIND[kind],
    sol: [
      `$p\\Rightarrow q$ は**${ok1 ? '真' : '偽'}**。${pq}`,
      `$q\\Rightarrow p$ は**${ok2 ? '真' : '偽'}**。${qp}`,
      arrow,
    ],
    v: { kind, chk },
  };
}

/** p と q を入れかえた問題にする */
const swap = (o) => ({ ...o, p: o.q, q: o.p, pq: o.qp, qp: o.pq, kind: { nec: 'suf', suf: 'nec', both: 'both', none: 'none' }[o.kind], chk: o.chk && { ...o.chk, p: o.chk.q, q: o.chk.p } });
const T = (s) => `\\text{${s}}`;

export default {
  id: 'S',
  name: '集合と命題',
  sub: '数学I',
  skills: [
    {
      id: 'S01',
      title: '集合の共通部分・和集合・補集合',
      short: '集合',
      min: 4,
      core: true,
      req: [],
      key: [r`\overline{A\cup B}=\overline A\cap\overline B,\qquad \overline{A\cap B}=\overline A\cup\overline B`],
      how: [
        r`$A\cap B$ は両方に入るもの、$A\cup B$ は少なくとも一方に入るもの、$\overline A$ は $A$ に入らないもの。`,
        r`ベン図をかいて、真ん中（共通部分）から埋める。範囲の問題なら数直線をかく。`,
      ],
      miss: r`バーが全体にかかっているときは、∩ と ∪ が入れかわる（ド・モルガンの法則）。`,
      gen(R, lv) {
        if (lv === 1) {
          const [onlyA, both, onlyB, out] = R.until(
            () => {
              const s = R.shuffle(range(1, 9));
              const nb = R.int(2, 3);
              const no = 2;
              const na = R.int(2, 3);
              return [s.slice(0, na), s.slice(na, na + nb), s.slice(na + nb, 9 - no), s.slice(9 - no)].map((a) => a.sort(asc));
            },
            ([, , b]) => b.length >= 2,
          );
          const A = [...onlyA, ...both].sort(asc);
          const B = [...onlyB, ...both].sort(asc);
          const second = R.pick([
            { t: r`\overline{A\cup B}`, s: out, why: r`$\overline{A\cup B}$ は、$A$ にも $B$ にも入らないもの。ベン図の外側。`, on: 'xo' },
            { t: r`\overline A\cap B`, s: onlyB, why: r`$\overline A\cap B$ は、$B$ のうち $A$ に入らないもの。ベン図の右側だけの部分。`, on: 'xb' },
            { t: r`\overline A\cap\overline B`, s: out, why: r`ド・モルガンの法則より $\overline A\cap\overline B=\overline{A\cup B}$。ベン図の外側。`, on: 'xo' },
          ]);
          const slots = (s) => s.flatMap((x, i) => (i ? [',\\ ', { n: x }] : [{ n: x }]));
          return {
            q: r`$U=\{1,2,3,4,5,6,7,8,9\}$ を全体集合とし、$A=${set(A)},\ B=${set(B)}$ とする。次の集合を求めよ。要素は小さい順に答えること。`,
            ask: [
              ['A\\cap B=\\{', ...slots(both), '\\}'],
              [`${second.t}=\\{`, ...slots(second.s), '\\}'],
            ],
            sol: [r`ベン図の真ん中から埋める。$A$ と $B$ の両方に入るのは $${J(both)}$`, second.why, r`よって $${second.t}=${set(second.s)}$`],
            solFig: venn({ a: J(onlyA), ab: both.length > 2 ? `\\begin{matrix}${both.slice(0, 2).join('\\\\')}\\\\${both[2]}\\end{matrix}` : both.join('\\\\').replace(/^/, '\\begin{matrix}').concat('\\end{matrix}'), b: J(onlyB), out: J(out), on: second.on }),
            v: { A, B, second: second.t, ans: [both, second.s] },
          };
        }
        const [a, c, b, d] = R.until(
          () => [R.int(-6, 1), R.int(-3, 4), R.int(1, 7), R.int(3, 9)],
          ([p, q, s, t]) => p < q && q < s && s < t && [p, q, s, t].every((x) => x !== 0),
        );
        const third = R.bool()
          ? { t: r`\overline A\cap B`, parts: mk`${b}<x<${d}`, why: r`$\overline A$ は $x<${a},\ ${b}<x$。これと $B$ の重なりは $${b}<x<${d}$。$A$ が $x=${b}$ を含むので、$\overline A$ は含まない。` }
          : { t: r`A\cap\overline B`, parts: mk`${a}\leqq x\leqq${c}`, why: r`$\overline B$ は $x\leqq${c},\ ${d}\leqq x$。これと $A$ の重なりは $${a}\leqq x\leqq${c}$。$B$ が $x=${c}$ を含まないので、$\overline B$ は含む。` };
        const wrap = (t, parts) => [`${t}=\\{x\\mid `, ...parts, '\\}'];
        return {
          q: r`実数全体を全体集合とし、$$A=\{x\mid${a}\leqq x\leqq${b}\}$$$$B=\{x\mid${c}<x<${d}\}$$とする。次の集合を求めよ。`,
          ask: [wrap('A\\cap B', mk`${c}<x\leqq${b}`), wrap('A\\cup B', mk`${a}\leqq x<${d}`), wrap(third.t, third.parts)],
          sol: [
            r`数直線に $A$ と $B$ をかく。黒丸は端を含み、白丸は含まない。`,
            r`$A\cap B$ は重なっている部分、$A\cup B$ は少なくとも一方がある部分。$$A\cap B=\{x\mid${c}<x\leqq${b}\}$$$$A\cup B=\{x\mid${a}\leqq x<${d}\}$$`,
            third.why,
          ],
          solFig: numline({
            marks: [[a, String(a)], [c, String(c)], [b, String(b)], [d, String(d)]],
            spans: [
              { a, b, lv: 1 },
              { a: c, b: d, oa: true, ob: true, lv: 2 },
            ],
            common: [c, b],
          }),
          v: { a, b, c, d, third: third.t },
        };
      },
    },

    {
      id: 'S02',
      title: '逆・裏・対偶と否定',
      short: '対偶と否定',
      min: 4,
      core: false,
      req: ['S01'],
      key: [r`\begin{array}{c}p\Rightarrow q\ \xleftrightarrow{\ \text{逆}\ }\ q\Rightarrow p\\[4pt]\overline p\Rightarrow\overline q\ \xleftrightarrow{\ \text{逆}\ }\ \overline q\Rightarrow\overline p\\[4pt](\text{左下が裏、右下が対偶})\end{array}`],
      how: [
        r`もとの命題と対偶の真偽は必ず一致する。証明しにくい命題は対偶で考える。`,
        r`否定をつくると、「かつ」と「または」、「すべての」と「ある」が入れかわる。`,
      ],
      miss: r`「正」の否定は「負」ではなく「$0$ 以下」。「少なくとも一方は〜」の否定は「両方とも〜でない」。`,
      gen(R, lv) {
        if (lv === 1) {
          const a = R.int(2, 6);
          const b = R.int(-4, a - 1);
          const [m, k] = [R.pick([2, 3, 5]), R.pick([2, 3, 4])];
          const it = R.pick([
            { p: `$x=${a}$`, q: `$x^2=${a * a}$`, np: `$x\\neq${a}$`, nq: `$x^2\\neq${a * a}$` },
            { p: `$x>${a}$`, q: `$x>${b}$`, np: `$x\\leqq${a}$`, nq: `$x\\leqq${b}$` },
            { p: `$n$ は $${m * k}$ の倍数`, q: `$n$ は $${m}$ の倍数`, np: `$n$ は $${m * k}$ の倍数でない`, nq: `$n$ は $${m}$ の倍数でない` },
            { p: `$x+y>${a}$`, q: `$x>0$ または $y>0$`, np: `$x+y\\leqq${a}$`, nq: `$x\\leqq0$ かつ $y\\leqq0$` },
            { p: '$n^2$ は偶数', q: '$n$ は偶数', np: '$n^2$ は奇数', nq: '$n$ は奇数' },
          ]);
          const forms = {
            逆: [it.q, it.p, r`もとの $p$ と $q$ を入れかえただけ`],
            裏: [it.np, it.nq, r`$p$ と $q$ をそれぞれ否定しただけ`],
            対偶: [it.nq, it.np, r`入れかえて、さらに両方とも否定したもの`],
          };
          const want = R.pick(['対偶', '対偶', '逆', '裏']);
          const say = ([x, y]) => `${x} ならば ${y}`;
          const wrong = Object.keys(forms).filter((n) => n !== want);
          return {
            q: `命題「${it.p} ならば ${it.q}」の**${want}**はどれか。${it.p.includes('n') ? 'ただし、$n$ は自然数とする。' : ''}`,
            pick: [
              say(forms[want]),
              ...wrong.map((n) => [say(forms[n]), `これは**${n}**です。${forms[n][2]}です。`]),
              [`${it.np} ならば ${it.q}`, '片方だけを否定しています。'],
            ],
            sol: [
              `$p$: ${it.p}、$q$: ${it.q} とおく。否定は $\\overline p$: ${it.np}、$\\overline q$: ${it.nq}`,
              { 逆: r`逆は $q\Rightarrow p$（入れかえるだけ）`, 裏: r`裏は $\overline p\Rightarrow\overline q$（否定するだけ）`, 対偶: r`対偶は $\overline q\Rightarrow\overline p$（入れかえて両方とも否定する）` }[want],
              `よって「${say(forms[want])}」`,
            ],
            v: { want },
          };
        }
        const a = R.nz(-5, 5);
        const b = R.nz(-5, 5);
        const c = R.int(1, 9);
        const right = a < 0 ? String(a) : co(a, 'x');
        const it = R.pick([
          {
            s: `$x>${a}$ かつ $y\\leqq${b}$`,
            o: [
              `$x\\leqq${a}$ または $y>${b}$`,
              [`$x\\leqq${a}$ かつ $y>${b}$`, '「かつ」は「または」に変わります。'],
              [`$x<${a}$ または $y\\geqq${b}$`, r`等号の有無も入れかわります。$>$ の否定は $\leqq$ です。`],
              [`$x<${a}$ かつ $y>${b}$`, r`「かつ」は「または」に変わります。また、$>$ の否定は $\leqq$ です。`],
            ],
            why: r`「かつ」→「または」。$>$ の否定は $\leqq$、$\leqq$ の否定は $>$`,
          },
          {
            s: `$x\\leqq${a}$ または $${b}<y$`,
            o: [
              `$x>${a}$ かつ $y\\leqq${b}$`,
              [`$x>${a}$ または $y\\leqq${b}$`, '「または」は「かつ」に変わります。'],
              [`$x\\geqq${a}$ かつ $y<${b}$`, r`等号の有無も入れかわります。$\leqq$ の否定は $>$ です。`],
              [`$x\\geqq${a}$ または $y<${b}$`, r`「または」は「かつ」に変わります。等号にも注意しましょう。`],
            ],
            why: r`「または」→「かつ」。$\leqq$ の否定は $>$、$<$ の否定は $\geqq$`,
          },
          {
            s: r`$x,\ y$ の少なくとも一方は正である`,
            o: [
              r`$x,\ y$ はともに $0$ 以下である`,
              [r`$x,\ y$ はともに負である`, r`「正」の否定は「$0$ 以下」です。$0$ を忘れています。`],
              [r`$x,\ y$ の少なくとも一方は $0$ 以下である`, '「少なくとも一方」の否定は「どちらも〜でない」です。'],
              [r`$x,\ y$ の少なくとも一方は負である`, r`「どちらも〜でない」とします。「正」の否定は「$0$ 以下」です。`],
            ],
            why: r`「少なくとも一方が〜」の否定は「どちらも〜でない」。「正」の否定は「$0$ 以下」`,
          },
          {
            s: `すべての実数 $x$ について $x^2${sco(a, 'x')}+${c}>0$`,
            o: [
              `ある実数 $x$ について $x^2${sco(a, 'x')}+${c}\\leqq0$`,
              [`すべての実数 $x$ について $x^2${sco(a, 'x')}+${c}\\leqq0$`, '「すべての」は「ある」に変わります。1つでも成り立たないものがあれば否定になります。'],
              [`ある実数 $x$ について $x^2${sco(a, 'x')}+${c}<0$`, r`$>$ の否定は $\leqq$ です。等号を忘れています。`],
              [`ある実数 $x$ について $x^2${sco(a, 'x')}+${c}>0$`, '後半も否定します。'],
            ],
            why: r`「すべての〜について…」の否定は「ある〜について…でない」。$>$ の否定は $\leqq$`,
          },
          {
            s: r`$m,\ n$ はともに偶数である`,
            o: [
              r`$m,\ n$ の少なくとも一方は奇数である`,
              [r`$m,\ n$ はともに奇数である`, r`片方だけ奇数の場合（$m=2,\ n=3$ など）も「ともに偶数」ではありません。`],
              [r`$m,\ n$ の一方だけが奇数である`, '両方とも奇数の場合も「ともに偶数」ではありません。'],
              [r`$mn$ は奇数である`, r`$m=2,\ n=3$ は「ともに偶数」ではありませんが、$mn=6$ は偶数です。`],
            ],
            why: '「ともに〜」の否定は「少なくとも一方は〜でない」',
          },
          {
            s: `ある実数 $x$ について $x^2=${right}$`,
            o: [
              `すべての実数 $x$ について $x^2\\neq ${right}$`,
              [`ある実数 $x$ について $x^2\\neq ${right}$`, '「ある」は「すべての」に変わります。'],
              [`すべての実数 $x$ について $x^2=${right}$`, '後半も否定します。'],
              [`ある実数 $x$ について $x^2>${right}$`, r`$=$ の否定は $\neq$ です。また「ある」は「すべての」に変わります。`],
            ],
            why: r`「ある〜について…」の否定は「すべての〜について…でない」。$=$ の否定は $\neq$`,
          },
        ]);
        return {
          q: `次の条件や命題の**否定**はどれか。\n「${it.s}」`,
          pick: it.o,
          sol: [it.why, `よって否定は「${it.o[0]}」`],
          v: { s: it.s },
        };
      },
    },

    {
      id: 'S03',
      title: '必要条件・十分条件',
      short: '必要・十分',
      min: 5,
      core: true,
      req: ['S01', 'N10'],
      key: [r`\underset{\text{十分}}{p}\ \Longrightarrow\ \underset{\text{必要}}{q}`],
      how: [
        r`矢印の**元が十分、先が必要**。$p\Rightarrow q$ と $q\Rightarrow p$ の両方を必ず調べる。`,
        r`「偽」と言うには反例を1つ見つければよい。$0$、負の数、無理数を代入してみるのが早い。`,
      ],
      miss: r`主語をまちがえない。「$p$ は $q$ であるための」と聞かれたら、$p$ が矢印の元か先かで答える。`,
      gen(R, lv) {
        if (lv === 1) {
          const a = R.int(2, 6);
          const b = R.int(-3, a - 1);
          const list = [
            {
              p: `x=${a}`, q: `x^2=${a * a}`, kind: 'suf',
              pq: `$${a}^2=${a * a}$ だから成り立つ。`, qp: `反例: $x=-${a}$`,
              chk: { p: (x) => x === a, q: (x) => x * x === a * a },
            },
            {
              p: `x>${a}`, q: `x>${b}`, kind: 'suf',
              pq: `$${a}$ より大きければ、$${b}$ より大きい。`, qp: `反例: $x=${a}$（$${b}$ より大きいが、$${a}$ より大きくない）`,
              chk: { p: (x) => x > a, q: (x) => x > b },
            },
            {
              p: `|x|<${a}`, q: `x<${a}`, kind: 'suf',
              pq: `$|x|<${a}$ は $-${a}<x<${a}$ のこと。`, qp: `反例: $x=-${a + 1}$`,
              chk: { p: (x) => Math.abs(x) < a, q: (x) => x < a },
            },
            {
              p: `|x|=${a}`, q: `x^2=${a * a}`, kind: 'both',
              pq: `$|x|=${a}$ は $x=\\pm${a}$ のこと。`, qp: `$x^2=${a * a}$ も $x=\\pm${a}$ のこと。`,
              chk: { p: (x) => Math.abs(x) === a, q: (x) => x * x === a * a },
            },
            {
              p: `x<-${a}`, q: `x^2>${a * a}`, kind: 'suf',
              pq: `$x<-${a}$ なら2乗は $${a * a}$ より大きい。`, qp: `反例: $x=${a + 1}$`,
              chk: { p: (x) => x < -a, q: (x) => x * x > a * a },
            },
            {
              p: `x<${a}`, q: `x^2<${a * a}`, kind: 'nec',
              pq: `反例: $x=-${a + 1}$`, qp: `$x^2<${a * a}$ は $-${a}<x<${a}$ のことだから、$x<${a}$ が成り立つ。`,
              chk: { p: (x) => x < a, q: (x) => x * x < a * a },
            },
            {
              p: `${b}<x<${a + 3}`, q: `${b + 1}<x<${a + 5}`, kind: 'none',
              pq: `反例: $x=${b + 1}$`, qp: `反例: $x=${a + 3}$`,
              chk: { p: (x) => b < x && x < a + 3, q: (x) => b + 1 < x && x < a + 5 },
            },
            {
              p: `(x-${a})(x-${a + 1})=0`, q: `x=${a}`, kind: 'nec',
              pq: `反例: $x=${a + 1}$`, qp: `$x=${a}$ を代入すると左辺は $0$ になる。`,
              chk: { p: (x) => (x - a) * (x - a - 1) === 0, q: (x) => x === a },
            },
          ];
          const it = R.pick(list);
          return judge({ dom: '$x$ は実数とする。', ...(R.bool() ? it : swap(it)) });
        }
        const real = r`$x,\ y$ は実数とする。`;
        const ints = r`$m,\ n$ は整数とする。`;
        const isInt = Number.isInteger;
        const list = [
          { dom: real, p: 'xy=0', q: 'x=0', kind: 'nec', pq: r`反例: $x=1,\ y=0$`, qp: r`$x=0$ なら $xy=0$`, chk: { p: (x, y) => x * y === 0, q: (x) => x === 0 } },
          { dom: real, p: 'x^2+y^2=0', q: 'x=y=0', kind: 'both', pq: r`実数の2乗は $0$ 以上だから、和が $0$ になるのは $x=y=0$ のときだけ。`, qp: r`代入すれば成り立つ。`, chk: { p: (x, y) => x * x + y * y === 0, q: (x, y) => x === 0 && y === 0 } },
          { dom: real, p: r`x+y>0\ ${T('かつ')}\ xy>0`, q: r`x>0\ ${T('かつ')}\ y>0`, kind: 'both', pq: r`$xy>0$ より同符号。和が正だから、ともに正。`, qp: r`正の数どうしの和と積は正。`, chk: { p: (x, y) => x + y > 0 && x * y > 0, q: (x, y) => x > 0 && y > 0 } },
          { dom: real, p: r`x+y>2\ ${T('かつ')}\ xy>1`, q: r`x>1\ ${T('かつ')}\ y>1`, kind: 'nec', pq: r`反例: $x=3,\ y=\dfrac12$（和は $\dfrac72$、積は $\dfrac32$）`, qp: r`ともに $1$ より大きければ、和は $2$、積は $1$ より大きい。`, chk: { p: (x, y) => x + y > 2 && x * y > 1, q: (x, y) => x > 1 && y > 1 } },
          { dom: real, p: 'x=y', q: 'x^2=y^2', kind: 'suf', pq: r`両辺を2乗すれば成り立つ。`, qp: r`反例: $x=1,\ y=-1$`, chk: { p: (x, y) => x === y, q: (x, y) => x * x === y * y } },
          { dom: real, p: 'x>y', q: 'x^2>y^2', kind: 'none', pq: r`反例: $x=1,\ y=-2$`, qp: r`反例: $x=-2,\ y=1$`, chk: { p: (x, y) => x > y, q: (x, y) => x * x > y * y } },
          { dom: real, p: '|x|+|y|<1', q: 'x^2+y^2<1', kind: 'suf', pq: r`$(|x|+|y|)^2=x^2+y^2+2|xy|$ なので、$x^2+y^2\leqq(|x|+|y|)^2<1$`, qp: r`反例: $x=y=0.7$（2乗の和は $0.98$、絶対値の和は $1.4$）`, chk: { p: (x, y) => Math.abs(x) + Math.abs(y) < 1 - 1e-9, q: (x, y) => x * x + y * y < 1 - 1e-9 } },
          { dom: real, p: r`x<1\ ${T('かつ')}\ y<1`, q: 'x+y<2', kind: 'suf', pq: r`辺々をたせば $x+y<2$`, qp: r`反例: $x=3,\ y=-5$`, chk: { p: (x, y) => x < 1 && y < 1, q: (x, y) => x + y < 2 } },
          { dom: ints, p: `mn${T(' は偶数')}`, q: `m,\\ n${T(' はともに偶数')}`, kind: 'nec', pq: r`反例: $m=2,\ n=3$`, qp: r`偶数どうしの積は偶数。`, chk: { int: true, p: (x, y) => (x * y) % 2 === 0, q: (x, y) => x % 2 === 0 && y % 2 === 0 } },
          { dom: ints, p: `m+n${T(' は偶数')}`, q: `m,\\ n${T(' はともに奇数')}`, kind: 'nec', pq: r`反例: $m=2,\ n=4$`, qp: r`奇数どうしの和は偶数。`, chk: { int: true, p: (x, y) => (x + y) % 2 === 0, q: (x, y) => x % 2 !== 0 && y % 2 !== 0 } },
          { dom: ints, p: `mn${T(' は奇数')}`, q: `m,\\ n${T(' はともに奇数')}`, kind: 'both', pq: r`どちらかが偶数なら、積は偶数になってしまう。`, qp: r`奇数どうしの積は奇数。`, chk: { int: true, p: (x, y) => (x * y) % 2 !== 0, q: (x, y) => x % 2 !== 0 && y % 2 !== 0 } },
          { dom: ints, p: `m+n${T(' は奇数')}`, q: `mn${T(' は偶数')}`, kind: 'suf', pq: r`和が奇数なら、一方は偶数、他方は奇数。よって積は偶数。`, qp: r`反例: $m=n=2$`, chk: { int: true, p: (x, y) => (x + y) % 2 !== 0, q: (x, y) => (x * y) % 2 === 0 } },
          { dom: real, p: `x+y,\\ xy${T(' はともに整数')}`, q: `x,\\ y${T(' はともに整数')}`, kind: 'nec', pq: r`反例: $x=1+\sqrt2,\ y=1-\sqrt2$（和は $2$、積は $-1$）`, qp: r`整数どうしの和と積は整数。`, chk: { extra: [[1 + Math.SQRT2, 1 - Math.SQRT2]], p: (x, y) => near(x + y) && near(x * y), q: (x, y) => isInt(x) && isInt(y) } },
          { p: T('四角形ABCDはひし形'), q: T('四角形ABCDの対角線は直交する'), kind: 'suf', pq: 'ひし形の対角線は直交する。', qp: '反例: 対角線が直交していても、たこ形のようにひし形でないものがある。' },
          { p: T('△ABCは正三角形'), q: T('△ABCは二等辺三角形'), kind: 'suf', pq: '3辺が等しければ、2辺も等しい。', qp: '反例: 3辺の長さが 2, 2, 3 の三角形' },
          { p: T('∠Aは鋭角'), q: T('△ABCは鋭角三角形'), kind: 'nec', pq: r`反例: $\angle\mathrm A=30^\circ,\ \angle\mathrm B=120^\circ$`, qp: '鋭角三角形は3つの角がすべて鋭角。' },
        ];
        const it = R.pick(list);
        return judge(R.bool() ? it : swap(it));
      },
    },
  ],
};

const near = (x) => Math.abs(x - Math.round(x)) < 1e-9;

