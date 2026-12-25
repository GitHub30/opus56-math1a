// 図の描画。線は SVG、文字は KaTeX のラベルを重ねて表示する（どの倍率でも文字が潰れない）。
// 返り値: { w, h, svg, labels: [{ x, y, t, dx, dy, cls }], alt }
const f = (n) => Math.round(n * 100) / 100;

class Board {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.s = [];
    this.l = [];
  }
  path(d, cls) {
    this.s.push(`<path class="${cls}" d="${d}"/>`);
  }
  line(x0, y0, x1, y1, cls) {
    this.path(`M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`, cls);
  }
  circle(x, y, rad, cls) {
    this.s.push(`<circle class="${cls}" cx="${f(x)}" cy="${f(y)}" r="${f(rad)}"/>`);
  }
  rect(x, y, w, h, cls, rx = 0) {
    this.s.push(`<rect class="${cls}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}"/>`);
  }
  /** (dx, dy) は点から見たラベルの方向。dy は下が正 */
  text(x, y, t, dx = 0, dy = 0, gap = 5, cls = '') {
    if (t === '') return;
    this.l.push({ x: f(x + dx * gap), y: f(y + dy * gap), t, dx: f(dx), dy: f(dy), cls });
  }
  done(alt = '') {
    const o = this.l.find((l) => l.origin);
    const labels = o && this.l.some((l) => l !== o && overlap(box(l), box(o))) ? this.l.filter((l) => l !== o) : this.l;
    return { w: f(this.w), h: f(this.h), svg: this.s.join(''), labels: labels.map(({ origin, ...l }) => l), alt };
  }
}

/** ラベルのおおよその外枠（重なり判定用） */
function box(l) {
  const plain = l.t.replace(/\\[td]?frac\{([^}]*)\}\{[^}]*\}/g, '$1').replace(/\\(text|mathrm|scriptsize)|\\,|[{}]|\\ /g, '').replace(/\\[a-zA-Z]+/g, 'x');
  const w = [...plain].reduce((s, c) => s + (c.charCodeAt(0) > 0x2e80 ? 14 : 8), 0);
  const h = 17;
  return [l.x - w / 2 + (l.dx * w) / 2, l.y - h / 2 + (l.dy * h) / 2, w, h];
}
const overlap = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

/** 角のラベルの幅の半分 */
const half = (t) => ([...t.replace(/\^?\\circ/g, '').replace(/\\[a-z]+/g, 'x').replace(/[{}]/g, '')].length * 7.2 + (/circ/.test(t) ? 6 : 0)) / 2;

const DIRS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0], ne: [1, -1], nw: [-1, -1], se: [1, 1], sw: [-1, 1], c: [0, 0] };
const dirOf = (d) => (typeof d === 'string' ? DIRS[d] : d);

// ---- 座標平面 ----------------------------------------------------------

/** plane({ x: [-2, 6], y: [-4, 5] }) に対して曲線や点を足していき、最後に done() */
export function plane({ x, y, w = 300, h = 220, square = false, axes = true, pad = 14 }) {
  if (square) h = ((w - 2 * pad) * (y[1] - y[0])) / (x[1] - x[0]) + 2 * pad;
  const b = new Board(w, h);
  const X = (v) => pad + ((v - x[0]) / (x[1] - x[0])) * (w - 2 * pad);
  const Y = (v) => h - pad - ((v - y[0]) / (y[1] - y[0])) * (h - 2 * pad);
  const arrow = (tx, ty, dx, dy) =>
    b.path(
      `M${f(tx)} ${f(ty)}L${f(tx - 7 * dx - 3.5 * dy)} ${f(ty - 7 * dy - 3.5 * dx)}L${f(tx - 7 * dx + 3.5 * dy)} ${f(ty - 7 * dy + 3.5 * dx)}Z`,
      'f-tip',
    );
  const drawAxes = () => {
    if (!axes) return;
    b.line(4, Y(0), w - 6, Y(0), 'f-axis');
    b.line(X(0), h - 4, X(0), 6, 'f-axis');
    arrow(w - 2, Y(0), 1, 0);
    arrow(X(0), 2, 0, -1);
    b.text(w - 4, Y(0), 'x', -1, 1, 4, 'sm');
    b.text(X(0), 6, 'y', 1, 1, 5, 'sm');
    b.text(X(0), Y(0), '\\mathrm{O}', -1, 1, 3, 'sm');
    b.l[b.l.length - 1].origin = true;
  };

  const api = {
    /** y = ax^2+bx+c を、枠と [lo, hi] に収まる範囲だけ描く */
    parab(a, bb, c, { lo = x[0], hi = x[1], cls = 'f-main' } = {}) {
      const g = (t) => a * t * t + bb * t + c;
      const p = -bb / (2 * a);
      const lim = a > 0 ? y[1] : y[0];
      const reach = (lim - g(p)) / a;
      if (reach <= 0) return api;
      const half = Math.sqrt(reach);
      const s = Math.max(lo, p - half);
      const e = Math.min(hi, p + half);
      if (s >= e) return api;
      const m = (s + e) / 2;
      const cy = g(s) + (2 * a * s + bb) * (m - s);
      b.path(`M${f(X(s))} ${f(Y(g(s)))}Q${f(X(m))} ${f(Y(cy))} ${f(X(e))} ${f(Y(g(e)))}`, cls);
      return api;
    },
    line(x0, y0, x1, y1, cls = 'f-line') {
      b.line(X(x0), Y(y0), X(x1), Y(y1), cls);
      return api;
    },
    point(px, py, { t, d = 'ne', open = false, cls = 'f-dot' } = {}) {
      b.circle(X(px), Y(py), 3.6, open ? 'f-open' : cls);
      if (t) b.text(X(px), Y(py), t, ...dirOf(d), 7);
      return api;
    },
    /** 点から両軸へ点線を下ろす。tx, ty は軸上の目盛りの文字 */
    drop(px, py, { tx, ty } = {}) {
      if (tx !== undefined) {
        b.line(X(px), Y(py), X(px), Y(0), 'f-dash');
        b.text(X(px), Y(0), String(tx), 0, py >= 0 ? 1 : -1, 5, 'sm');
      }
      if (ty !== undefined) {
        b.line(X(px), Y(py), X(0), Y(py), 'f-dash');
        b.text(X(0), Y(py), String(ty), px >= 0 ? -1 : 1, 0, 5, 'sm');
      }
      return api;
    },
    xt(v, t, up = false) {
      b.text(X(v), Y(0), String(t), 0, up ? -1 : 1, 5, 'sm');
      return api;
    },
    yt(v, t, right = false) {
      b.text(X(0), Y(v), String(t), right ? 1 : -1, 0, 5, 'sm');
      return api;
    },
    vline(v, cls = 'f-dash') {
      b.line(X(v), 8, X(v), h - 6, cls);
      return api;
    },
    /** 定義域などの縦の帯 */
    band(v0, v1) {
      b.rect(X(v0), 8, X(v1) - X(v0), h - 14, 'f-band');
      return api;
    },
    /** x軸上の範囲を太線で示す。端は o0/o1 が true なら白丸 */
    span(v0, v1, { o0 = true, o1 = true } = {}) {
      const s = Math.max(v0, x[0]);
      const e = Math.min(v1, x[1]);
      b.line(X(s), Y(0), X(e), Y(0), 'f-span');
      if (v0 > x[0]) b.circle(X(v0), Y(0), 4, o0 ? 'f-open' : 'f-dot');
      if (v1 < x[1]) b.circle(X(v1), Y(0), 4, o1 ? 'f-open' : 'f-dot');
      return api;
    },
    label(px, py, t, d = 'c', cls = '') {
      b.text(X(px), Y(py), t, ...dirOf(d), 6, cls);
      return api;
    },
    arc(cx, cy, rad, deg0, deg1, cls = 'f-line') {
      const p = (deg) => [X(cx + rad * Math.cos((deg * Math.PI) / 180)), Y(cy + rad * Math.sin((deg * Math.PI) / 180))];
      const [x0, y0] = p(deg0);
      const [x1, y1] = p(deg1);
      const R = X(rad) - X(0);
      b.path(`M${f(x0)} ${f(y0)}A${f(R)} ${f(R)} 0 ${deg1 - deg0 > 180 ? 1 : 0} 0 ${f(x1)} ${f(y1)}`, cls);
      return api;
    },
    done(alt) {
      return b.done(alt);
    },
  };
  drawAxes();
  return api;
}

/** 放物線 y=a(x-p)^2+q が見やすく入る枠を決める。xs は必ず入れたい x の値 */
export function parabView(a, p, q, xs = [], ys = []) {
  const far = Math.max(2, ...xs.map((v) => Math.abs(v - p)));
  const x = [Math.min(p - far, 0, ...xs), Math.max(p + far, 0, ...xs)];
  const mx = (x[1] - x[0]) * 0.14 + 0.3;
  x[0] -= mx;
  x[1] += mx;
  const tip = q + a * (far * 1.05) ** 2;
  const y = [Math.min(q, tip, 0, ...ys), Math.max(q, tip, 0, ...ys)];
  const my = (y[1] - y[0]) * 0.14;
  y[0] -= my;
  y[1] += my;
  return { x, y };
}

// ---- 平面図形 ----------------------------------------------------------

/** new Geo({ A: [0,0], B: [4,0], C: [1,3] }) … 座標は上が正。最後に done() */
export class Geo {
  constructor(pts, { w = 300, maxH = 250, pad = 26 } = {}) {
    this.pts = pts;
    this.o = { w, maxH, pad };
    this.ops = [];
    this.box = Object.values(pts).map((p) => [...p]);
    this.named = {};
  }
  at(p) {
    return typeof p === 'string' ? this.pts[p] : p;
  }
  poly(names, cls = 'f-line') {
    const ps = [...names].map((n) => this.at(n));
    this.ops.push((b, M) => b.path(`${ps.map((p, i) => (i ? 'L' : 'M') + M(p).map(f).join(' ')).join('')}Z`, cls));
    return this;
  }
  fill(names) {
    const ps = [...names].map((n) => this.at(n));
    this.ops.unshift((b, M) => b.path(`${ps.map((p, i) => (i ? 'L' : 'M') + M(p).map(f).join(' ')).join('')}Z`, 'f-fill'));
    return this;
  }
  seg(a, b2, cls = 'f-line') {
    const [p, q] = [this.at(a), this.at(b2)];
    this.ops.push((b, M) => b.line(...M(p), ...M(q), cls));
    return this;
  }
  /** a から b2 の方向へ、b2 を越えて k 倍まで伸ばす */
  ray(a, b2, k = 1.2, cls = 'f-line') {
    const [p, q] = [this.at(a), this.at(b2)];
    const e = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    this.box.push(e);
    this.ops.push((b, M) => b.line(...M(p), ...M(e), cls));
    return this;
  }
  circ(c, rad, cls = 'f-line') {
    const p = this.at(c);
    this.box.push([p[0] - rad, p[1] - rad], [p[0] + rad, p[1] + rad]);
    this.ops.push((b, M, k) => b.circle(...M(p), rad * k, cls));
    return this;
  }
  dot(names, cls = 'f-dot') {
    [...names].forEach((n) => this.ops.push((b, M) => b.circle(...M(this.at(n)), 3, cls)));
    return this;
  }
  /** 角の印。name は 'BAC'（真ん中が頂点） */
  ang(name, t = '', { rad = 17, cls = 'f-ang', off = 3, tcls = 'sm' } = {}) {
    const [p, v, q] = [...name].map((n) => this.at(n));
    this.ops.push((b, M) => {
      const [vx, vy] = M(v);
      const dir = (e) => {
        const [ex, ey] = M(e);
        return Math.atan2(ey - vy, ex - vx);
      };
      const a0 = dir(p);
      let d = dir(q) - a0;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const a1 = a0 + d;
      b.path(
        `M${f(vx + rad * Math.cos(a0))} ${f(vy + rad * Math.sin(a0))}A${rad} ${rad} 0 0 ${d > 0 ? 1 : 0} ${f(vx + rad * Math.cos(a1))} ${f(vy + rad * Math.sin(a1))}`,
        cls,
      );
      if (t) {
        const m = a0 + d / 2;
        // ラベルの四角が、弧にも両側の辺にもかからない距離に置く
        const [wl, hl] = [half(t), 6.5];
        const [c, s] = [Math.abs(Math.cos(m)), Math.abs(Math.sin(m))];
        const along = c * wl + s * hl;
        const across = s * wl + c * hl;
        const wedge = (across + 1) / Math.tan(Math.min(Math.abs(d) / 2, 1.5)) + along;
        const far = Math.max(rad + off + along, Math.min(wedge, 60));
        b.text(vx + far * Math.cos(m), vy + far * Math.sin(m), t, 0, 0, 0, tcls);
      }
    });
    return this;
  }
  /** 直角の印。name は 'ADB'（真ん中が直角） */
  right(name) {
    const [p, v, q] = [...name].map((n) => this.at(n));
    this.ops.push((b, M) => {
      const [vx, vy] = M(v);
      const u = (e) => {
        const [ex, ey] = M(e);
        const l = Math.hypot(ex - vx, ey - vy) || 1;
        return [((ex - vx) / l) * 9, ((ey - vy) / l) * 9];
      };
      const [a, c] = [u(p), u(q)];
      b.path(`M${f(vx + a[0])} ${f(vy + a[1])}L${f(vx + a[0] + c[0])} ${f(vy + a[1] + c[1])}L${f(vx + c[0])} ${f(vy + c[1])}`, 'f-ang');
    });
    return this;
  }
  /** 線分の長さなどのラベル。side: 1 は図の外側、-1 は内側、[dx, dy] で直接指定 */
  len(a, b2, t, side = 1, at = 0.5) {
    const [p, q] = [this.at(a), this.at(b2)];
    this.ops.push((b, M, k, C) => {
      const [x0, y0] = M(p);
      const [x1, y1] = M(q);
      const [mx, my] = [x0 + (x1 - x0) * at, y0 + (y1 - y0) * at];
      let n;
      if (Array.isArray(side)) n = side;
      else {
        const l = Math.hypot(x1 - x0, y1 - y0) || 1;
        n = [(y1 - y0) / l, -(x1 - x0) / l];
        if (n[0] * (mx - C[0]) + n[1] * (my - C[1]) < 0) n = [-n[0], -n[1]];
        n = [n[0] * side, n[1] * side];
      }
      b.text(mx, my, t, n[0], n[1], 6, 'sm');
    });
    return this;
  }
  /** 等しい長さの印 */
  tick(a, b2, n = 1) {
    const [p, q] = [this.at(a), this.at(b2)];
    this.ops.push((b, M) => {
      const [x0, y0] = M(p);
      const [x1, y1] = M(q);
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [ux, uy] = [(x1 - x0) / l, (y1 - y0) / l];
      for (let i = 0; i < n; i++) {
        const s = l / 2 + (i - (n - 1) / 2) * 5;
        const [cx, cy] = [x0 + ux * s, y0 + uy * s];
        b.line(cx - uy * 5, cy + ux * 5, cx + uy * 5, cy - ux * 5, 'f-ang');
      }
    });
    return this;
  }
  /** 頂点の名前。dir を省くと図の外側に自動で置く */
  name(spec) {
    Object.assign(this.named, spec);
    return this;
  }
  text(p, t, d = 'c', cls = 'sm') {
    this.ops.push((b, M) => b.text(...M(this.at(p)), t, ...dirOf(d), 6, cls));
    return this;
  }
  done(alt) {
    const xs = this.box.map((p) => p[0]);
    const ys = this.box.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const { w, maxH, pad } = this.o;
    const k = Math.min((w - 2 * pad) / (x1 - x0 || 1), (maxH - 2 * pad) / (y1 - y0 || 1));
    const W = Math.max((x1 - x0) * k + 2 * pad, 150);
    const ox = (W - (x1 - x0) * k) / 2;
    const h = (y1 - y0) * k + 2 * pad;
    const M = (p) => [ox + (p[0] - x0) * k, h - pad - (p[1] - y0) * k];
    const named = Object.entries(this.named);
    const base = (named.length ? named.map(([n]) => this.pts[n]) : this.box).map(M);
    const C = [base.reduce((s, p) => s + p[0], 0) / base.length, base.reduce((s, p) => s + p[1], 0) / base.length];
    const b = new Board(W, h);
    this.ops.forEach((op) => op(b, M, k, C));
    named.forEach(([n, d]) => {
      const p = M(this.pts[n]);
      let v;
      if (d) v = typeof d === 'string' && d.length === 2 ? dirOf(d).map((x) => x * 0.74) : dirOf(d);
      else {
        const l = Math.hypot(p[0] - C[0], p[1] - C[1]) || 1;
        v = [(p[0] - C[0]) / l, (p[1] - C[1]) / l];
      }
      b.text(p[0], p[1], `\\mathrm{${n}}`, v[0], v[1], 5);
    });
    return b.done(alt);
  }
}

const rad = (deg) => (deg * Math.PI) / 180;
export const polar = (r0, deg, c = [0, 0]) => [c[0] + r0 * Math.cos(rad(deg)), c[1] + r0 * Math.sin(rad(deg))];
export const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** 3辺 a=BC, b=CA, c=AB から頂点を決める（BC が底辺） */
export function triBySides(a, b, c) {
  const x = (a * a + c * c - b * b) / (2 * a);
  return { A: [x, Math.sqrt(Math.max(c * c - x * x, 0))], B: [0, 0], C: [a, 0] };
}
/** 2直線 AB と CD の交点 */
export function meet(A, B, C, D) {
  const d = (B[0] - A[0]) * (D[1] - C[1]) - (B[1] - A[1]) * (D[0] - C[0]);
  const t = ((C[0] - A[0]) * (D[1] - C[1]) - (C[1] - A[1]) * (D[0] - C[0])) / d;
  return lerp(A, B, t);
}

// ---- 数直線 ------------------------------------------------------------

/**
 * numline({ marks: [[2, '2'], ...], spans: [{ a, b, oa, ob, lv }], common: [a, b] })
 * a = -Infinity / b = Infinity も可。oa/ob が true なら白丸（含まない）
 */
export function numline({ marks, spans, common, v = 'x', w = 300 }) {
  const vs = marks.map((m) => m[0]);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const m = (hi - lo || 2) * 0.35;
  const [x0, x1] = [lo - m, hi + m];
  const top = Math.max(...spans.map((s) => s.lv || 1));
  const h = 34 + top * 20;
  const base = h - 24;
  const b = new Board(w, h);
  const X = (v) => 12 + ((Math.min(Math.max(v, x0), x1) - x0) / (x1 - x0)) * (w - 24);
  if (common) b.rect(X(common[0]), base - top * 20, X(common[1]) - X(common[0]), top * 20, 'f-band');
  b.line(4, base, w - 8, base, 'f-axis');
  b.path(`M${w - 3} ${base}l-7 -3.5l0 7Z`, 'f-tip');
  b.text(w - 4, base, v, -1, 1, 4, 'sm');
  spans.forEach((s) => {
    const lv = s.lv || 1;
    const y = base - lv * 18;
    const cls = lv % 2 ? 'f-span' : 'f-span2'; // 同じ段（同じ不等式）は同じ色
    b.line(X(s.a), y, X(s.b), y, cls);
    if (Number.isFinite(s.a)) {
      b.line(X(s.a), y, X(s.a), base, cls);
      b.circle(X(s.a), base, 4, s.oa ? 'f-open' : 'f-dot');
    }
    if (Number.isFinite(s.b)) {
      b.line(X(s.b), y, X(s.b), base, cls);
      b.circle(X(s.b), base, 4, s.ob ? 'f-open' : 'f-dot');
    }
  });
  marks.forEach(([v, t]) => b.text(X(v), base, t, 0, 1, 6, 'sm'));
  return b.done('数直線');
}

// ---- データ ------------------------------------------------------------

/** 箱ひげ図。rows: [{ name, d: [最小, Q1, Q2, Q3, 最大] }] */
export function boxplot(rows, { lo, hi, step, w = 310, unit = '', under = null }) {
  const rowH = 38;
  const left = rows.some((r0) => r0.name) ? 30 : 12;
  const h = rows.length * rowH + 34;
  const b = new Board(w, h);
  const X = (v) => left + ((v - lo) / (hi - lo)) * (w - left - 16);
  const base = rows.length * rowH + 8;
  for (let v = lo; v <= hi; v += step) {
    b.line(X(v), 4, X(v), base, 'f-grid');
    if (!under) b.text(X(v), base, String(v), 0, 1, 5, 'sm');
  }
  if (under) rows[0].d.forEach((v, i) => b.text(X(v), base, under[i], 0, 1, 5, 'sm'));
  b.line(X(lo), base, X(hi), base, 'f-axis');
  if (unit) b.text(X(hi), base, `\\text{(${unit})}`, 1, 1, 6, 'sm');
  rows.forEach(({ name, d }, i) => {
    const y = 6 + rowH * i + rowH / 2;
    const bh = 18;
    b.line(X(d[0]), y, X(d[1]), y, 'f-line');
    b.line(X(d[3]), y, X(d[4]), y, 'f-line');
    b.line(X(d[0]), y - 6, X(d[0]), y + 6, 'f-line');
    b.line(X(d[4]), y - 6, X(d[4]), y + 6, 'f-line');
    b.rect(X(d[1]), y - bh / 2, X(d[3]) - X(d[1]), bh, 'f-box');
    b.line(X(d[2]), y - bh / 2, X(d[2]), y + bh / 2, 'f-med');
    if (name) b.text(4, y, name, 1, 0, 2);
  });
  return b.done('箱ひげ図');
}

/** 散布図。points は 0〜1 に正規化した座標 */
export function scatter(points, { w = 190, h = 160, xl = 'x', yl = 'y' } = {}) {
  const b = new Board(w, h);
  const [l, t, rr, bt] = [22, 10, w - 10, h - 22];
  b.rect(l, t, rr - l, bt - t, 'f-frame');
  points.forEach(([x, y]) => b.circle(l + 6 + x * (rr - l - 12), bt - 6 - y * (bt - t - 12), 2.8, 'f-dot'));
  b.text((l + rr) / 2, bt, xl, 0, 1, 4, 'sm');
  b.text(l, (t + bt) / 2, yl, -1, 0, 5, 'sm');
  return b.done('散布図');
}

/** 2つの集合のベン図。各領域に入れる文字を渡す */
export function venn({ a = '', b: bb = '', ab = '', out = '', la = 'A', lb = 'B', lu = 'U', on = '' }) {
  const b = new Board(280, 150);
  b.rect(4, 4, 272, 142, 'f-frame', 4);
  const [ax, bx, y, rd] = [106, 174, 82, 52];
  const half = (bx - ax) / 2;
  const dy = Math.sqrt(rd * rd - half * half);
  const mx = (ax + bx) / 2;
  const lens = `M${mx} ${f(y - dy)}A${rd} ${rd} 0 0 1 ${mx} ${f(y + dy)}A${rd} ${rd} 0 0 1 ${mx} ${f(y - dy)}Z`;
  const onlyA = `M${mx} ${f(y - dy)}A${rd} ${rd} 0 1 0 ${mx} ${f(y + dy)}A${rd} ${rd} 0 0 1 ${mx} ${f(y - dy)}Z`;
  const onlyB = `M${mx} ${f(y - dy)}A${rd} ${rd} 0 1 1 ${mx} ${f(y + dy)}A${rd} ${rd} 0 0 0 ${mx} ${f(y - dy)}Z`;
  if (on.includes('a')) b.path(onlyA, 'f-fill');
  if (on.includes('b')) b.path(onlyB, 'f-fill');
  if (on.includes('x')) b.path(lens, 'f-fill');
  if (on.includes('o')) {
    b.s.push(
      `<path class="f-fill" fill-rule="evenodd" d="M4 4H276V146H4Z${onlyA}${onlyB}${lens}"/>`,
    );
  }
  b.circle(ax, y, rd, 'f-line');
  b.circle(bx, y, rd, 'f-line');
  b.text(ax - 34, y - 42, la, -1, -1, 4);
  b.text(bx + 34, y - 42, lb, 1, -1, 4);
  b.text(10, 10, lu, 1, 1, 2);
  if (a !== '') b.text(ax - 18, y, String(a));
  if (ab !== '') b.text(mx, y, String(ab));
  if (bb !== '') b.text(bx + 18, y, String(bb));
  if (out !== '') b.text(250, 128, String(out));
  return b.done('ベン図');
}

/** 碁盤の目の道。nx 列 × ny 行。marks: [{ x, y, t, d }]、cut: 通れない道 [[x0,y0,x1,y1]] */
export function streets(nx, ny, { marks = [], path = null, cell = 34 } = {}) {
  const pad = 22;
  const b = new Board(nx * cell + 2 * pad, ny * cell + 2 * pad);
  const X = (x) => pad + x * cell;
  const Y = (y) => pad + (ny - y) * cell;
  for (let i = 0; i <= nx; i++) b.line(X(i), Y(0), X(i), Y(ny), 'f-street');
  for (let j = 0; j <= ny; j++) b.line(X(0), Y(j), X(nx), Y(j), 'f-street');
  if (path) b.path(path.map(([x, y], i) => `${i ? 'L' : 'M'}${f(X(x))} ${f(Y(y))}`).join(''), 'f-route');
  marks.forEach(({ x, y, t, d }) => {
    b.circle(X(x), Y(y), 4, 'f-dot');
    b.text(X(x), Y(y), `\\mathrm{${t}}`, ...dirOf(d), 6);
  });
  return b.done('道の図');
}

/** 表。rows は TeX を含む文字列の2次元配列 */
export const table = (rows, { head = 'row', cls = '' } = {}) => ({ table: rows, head, cls });

/** 単位円（上半分）。degs の角に動径を引く */
export function unitCircle(degs, { labels = true, w = 300, range: rg = null } = {}) {
  const p = plane({ x: [-1.45, 1.45], y: [-0.28, 1.35], w, square: true, pad: 10 });
  p.arc(0, 0, 1, 0, 180, 'f-line');
  if (rg) p.arc(0, 0, 1, rg[0], rg[1], 'f-range');
  p.xt(1, '1').xt(-1, '-1').label(0, 1, '1', 'nw', 'sm');
  degs.forEach((o, i) => {
    const { deg, t, px, py, open } = typeof o === 'object' ? o : { deg: o };
    const [x, y] = [Math.cos(rad(deg)), Math.sin(rad(deg))];
    p.line(0, 0, x, y, i ? 'f-span2' : 'f-span');
    if (labels) p.arc(0, 0, 0.2 + i * 0.09, 0, deg, 'f-ang');
    if (px !== undefined || py !== undefined) p.drop(x, y, { tx: px, ty: py });
    p.point(x, y, { t, d: x >= 0 ? 'ne' : 'nw', open });
  });
  return p.done('単位円');
}
