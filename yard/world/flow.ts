import { W } from '../kernel/iso';
import { GLASSES, wearing } from '../kernel/paint';
import type { Part } from '../kernel/part';
import { inside, type Pt } from '../shore';
import { lcg } from './isle';

// Curved building, for Halcyon: bodies lofted from a section that changes with height, tubes along a curve, sheets over a
// pair of parameters, strips along a line; and the lines that flow over the ground round whatever stands on it.
export type P3 = [number, number, number];
type Section = (a: number, t: number) => [number, number];   // the outline at angle a, a share t of the way up
export const TAU = Math.PI * 2, smooth = (t: number) => t * t * (3 - 2 * t);
export const egg = (a: number, b: number, n: number, t: number) => 1 / ((Math.abs(Math.cos(t)) / a) ** n + (Math.abs(Math.sin(t)) / b) ** n) ** (1 / n);
// an outline of half-axes a and b (squared off by n), turned to th, about a middle
export const oval2 = (cx: number, cy: number, a: number, b: number, n: number, th: number, t: number): [number, number] => { const r = egg(a, b, n, t), u = r * Math.cos(t), v = r * Math.sin(t), c = Math.cos(th), s = Math.sin(th); return [cx + u * c - v * s, cy + u * s + v * c]; };
// a building of floors: at each a white edge that runs right round, glass set over it (some of it lit), and the terrace left
// where the floor above is smaller. The top is closed, with a crown rising round it by crown(a).
export const floors = (p: Part, f: Section, o: Parameters<typeof floors_>[2]) => { const g = GLASSES[(o.seed ?? 0) % GLASSES.length]; return wearing({ glass:g, window:g }, () => floors_(p, f, o)); };
function floors_(p: Part, f: Section, o: { z:number, h:number, fl?:number, n?:number, seed?:number, lit?:number, edge?:number, slab?:string, deck?:string, crown?:(a: number) => number, cap?:string, mull?:number, from?:number, to?:number }) {
  const { z, h, fl = 4.2, n = 48, seed = 1, lit = 0.42, edge = 0.3, slab = 'snow', deck = 'deck', crown, cap = 'deck', mull = 2 } = o, F = Math.round(h / fl), H = h / F, r = lcg(seed), ring = (t: number) => Array.from({ length:n }, (_, i) => f(i / n * TAU, t));
  let cur = ring(0.5 / F); const j0 = Math.floor((o.from ?? 0) * F), j1 = Math.ceil((o.to ?? 1) * F); if (j0) cur = ring((j0 + 0.5) / F);
  for (let j = j0; j < j1; j++) { const z0 = z + j * H, zs = z0 + H * edge, z1 = z0 + H, next = j + 1 < F ? ring((j + 1.5) / F) : null; let on = false, left = 0;
    for (let i = 0; i < n; i++) { const q = (i + 1) % n, a = cur[i], b = cur[q]; if (left-- <= 0) { on = r() < lit; left = 1 + Math.floor(r() * 5); }
      p.poly(slab, [W(...a, z0), W(...b, z0), W(...b, zs), W(...a, zs)]).poly(on ? 'window' : 'glass', [W(...a, zs), W(...b, zs), W(...b, z1), W(...a, z1)]).seg('line', W(...a, zs), W(...b, zs)).seg('hair', W(...a, z0), W(...b, z0)); if (mull && i % mull === 0) p.seg('hair', W(...a, zs), W(...a, z1));
      if (next) { const c = next[q], d = next[i]; p.poly(deck, [W(...a, z1), W(...b, z1), W(...c, z1), W(...d, z1)]); } } if (next) cur = next; }
  if ((o.to ?? 1) < 1) return p; const top = cur, zt = z + h, c = top.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]), C = W(c[0], c[1], zt + 0.02);
  for (let i = 0; i < n; i++) { const q = (i + 1) % n, a = top[i], b = top[q]; p.poly(cap, [W(...a, zt), W(...b, zt), C]).seg('line', W(...a, zt), W(...b, zt)); if (crown) { const A = zt + crown(i / n * TAU), B = zt + crown(q / n * TAU); p.poly(slab, [W(...a, zt), W(...b, zt), W(...b, B), W(...a, A)]).seg('line', W(...a, A), W(...b, B)); if (i % 2 === 0) p.seg('hair', W(...a, zt), W(...a, A)); } } return p;
}
// a tube along a closed curve: at(s) its middle, e a unit vector in its plane, across it depth d and thickness r; its sides
// in long folded bands that wind round it, white between glass
export function tube(p: Part, at: (s: number) => { c: P3, e: P3, f: P3, r: number, d: number }, { n = 96, bands = 9, twist = 1, seed = 1, lit = 0.6 } = {}) {
  const r = lcg(seed), cuts: number[] = []; for (let k = 0; k < bands; k++) cuts.push(k / bands, (k + 0.62) / bands); const m = cuts.length, pt = (s: number, k: number): P3 => { const q = at(s), a = (cuts[((k % m) + m) % m] + Math.floor(k / m)) * TAU + twist * s, u = q.r * Math.cos(a), v = q.d * Math.sin(a), g = k % 2 ? 0.955 : 1; return [0, 1, 2].map(i => q.c[i] + (q.e[i] * u + q.f[i] * v) * g) as P3; };
  for (let k = 0; k < m; k++) { let on = false, left = 0; for (let i = 0; i < n; i++) { const s0 = i / n * TAU, s1 = (i + 1) / n * TAU, a = pt(s0, k), b = pt(s1, k), c = pt(s1, k + 1), d = pt(s0, k + 1); if (Math.max(a[2], b[2], c[2], d[2]) < 0) continue; if (left-- <= 0) { on = r() < lit; left = 2 + Math.floor(r() * 7); }
    p.poly(k % 2 ? on ? 'window' : 'glass' : 'snow', [W(...a), W(...b), W(...c), W(...d)]).seg('line', W(...a), W(...b)); if (k % 2 || i % 3 === 0) p.seg('hair', W(...a), W(...d)); } } return p;
}
// a sheet over (u, v), its long edges drawn dark, its grid light; lip hangs an edge down from its v = 1 side
export function sheet(p: Part, S: (u: number, v: number) => P3, { nu = 40, nv = 14, k = 'snow', lip = 0, gu = 2, gv = 2 } = {}) {
  const G = Array.from({ length:nu + 1 }, (_, i) => Array.from({ length:nv + 1 }, (_, j) => W(...S(i / nu, j / nv)))), up = (a: any) => a.clone().addScalar(0.09);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { p.poly(k, [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]); if (j && j % gv === 0) p.seg('hair', up(G[i][j]), up(G[i + 1][j])); if (i && i % gu === 0) p.seg('hair', up(G[i][j]), up(G[i][j + 1])); }
  for (let i = 0; i < nu; i++) for (const j of [0, nv]) p.seg('line', up(G[i][j]), up(G[i + 1][j])); for (let j = 0; j < nv; j++) for (const i of [0, nu]) p.seg('line', up(G[i][j]), up(G[i][j + 1]));
  if (lip) for (let i = 0; i < nu; i++) { const a = G[i][nv], b = G[i + 1][nv], c = b.clone(), d = a.clone(); c.y -= lip; d.y -= lip; p.poly('body', [a, b, c, d]).seg('line', d, c); } return p;
}
// a strip along a line of points, w wide, at z(i); sides hang from its edges if it has depth
export function strip(p: Part, pts: Pt[], w: number, z: (i: number) => number, { k = 'deck', depth = 0, closed = false, side = 'body', lines = 'line', rail = 0 } = {}) {
  const n = pts.length, nm = pts.map((q, i) => { const a = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, e = (i: number, s: number, d = 0) => W(pts[i][0] + nm[i][0] * s * w / 2, pts[i][1] + nm[i][1] * s * w / 2, z(i) - d); p.poly(k, [e(i, -1), e(j, -1), e(j, 1), e(i, 1)]);
    for (const s of [-1, 1]) { p.seg(lines, e(i, s, -0.02), e(j, s, -0.02)); if (depth) p.poly(side, [e(i, s), e(j, s), e(j, s, depth), e(i, s, depth)]).seg(lines, e(i, s, depth), e(j, s, depth)); if (rail) p.seg('hair', e(i, s, -rail), e(j, s, -rail)); } } return p;
}
// ---- the lines of the ground ----
// A field over the island whose level lines run its length in long waves and part round each thing that stands in it, as a
// stream does round a stone: level lines are drawn (and walked along), and some of the bands between them are planted.
export function field(obst: number[][]) {
  const base = (x: number, y: number) => y + 27 * Math.sin((x + 60) / 104) + 11 * Math.sin(x / 47 + 1.2) + 8 * Math.sin((x + y) / 83), at0 = obst.map(([x, y]) => base(x, y));
  return (x: number, y: number) => { const b = base(x, y); let v = b; obst.forEach(([ox, oy, R], i) => { const d2 = (x - ox) ** 2 + (y - oy) ** 2; if (d2 < (R * 5) ** 2) v -= (b - at0[i]) * Math.min(1, R * R / d2) * (1 - d2 / (R * R * 25)); }); return v; };
}
export function levels(f: (x: number, y: number) => number, land: Pt[], obst: number[][], step: number, box: number[], bar: (x: number, y: number) => boolean = () => false, cell = 3) {
  const [x0, x1, y0, y1] = box, nx = Math.ceil((x1 - x0) / cell), ny = Math.ceil((y1 - y0) / cell), V: number[][] = [], In: boolean[][] = []; for (let i = 0; i <= nx; i++) { V.push([]); In.push([]); for (let j = 0; j <= ny; j++) { const x = x0 + i * cell, y = y0 + j * cell; V[i].push(f(x, y)); In[i].push(inside(land, x, y) && !obst.some(([ox, oy, R]) => Math.hypot(x - ox, y - oy) < R) && !bar(x, y)); } }
  const segs: [Pt, Pt, number][] = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (!(In[i][j] && In[i + 1][j] && In[i][j + 1] && In[i + 1][j + 1])) continue; const x = x0 + i * cell, y = y0 + j * cell; for (const T of [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]) { const v = T.map(([a, b]) => V[i + a][j + b]), lo = Math.min(...v), hi = Math.max(...v); for (let L = Math.ceil(lo / step); L * step < hi; L++) { const pts: Pt[] = []; for (let q = 0; q < 3; q++) { const a = v[q], b = v[(q + 1) % 3], c = L * step; if (a < c !== b < c) { const t = (c - a) / (b - a), A = T[q], B = T[(q + 1) % 3]; pts.push([x + (A[0] + (B[0] - A[0]) * t) * cell, y + (A[1] + (B[1] - A[1]) * t) * cell]); } } if (pts.length === 2) segs.push([pts[0], pts[1], L]); } } }
  return segs;
}
// the parts of the land where the field is between two levels, as triangles
export function band(f: (x: number, y: number) => number, land: Pt[], obst: number[][], keep: (L: number) => boolean, step: number, box: number[], put: (t: Pt[]) => void, cell = 2.5) {
  const [x0, x1, y0, y1] = box; for (let x = x0; x < x1; x += cell) for (let y = y0; y < y1; y += cell) { const C: Pt[] = [[x, y], [x + cell, y], [x + cell, y + cell], [x, y + cell]]; if (!C.every(([a, b]) => inside(land, a, b) && !obst.some(([ox, oy, R]) => Math.hypot(a - ox, b - oy) < R))) continue; const v = C.map(([a, b]) => f(a, b));
    for (const T of [[0, 1, 2], [0, 2, 3]]) { const lo = Math.floor(Math.min(...T.map(i => v[i])) / step), hi = Math.floor(Math.max(...T.map(i => v[i])) / step); for (let L = lo; L <= hi; L++) { if (!keep(L)) continue; let poly = T.map(i => [...C[i], v[i]]); for (const [c, s] of [[L * step, 1], [(L + 1) * step, -1]]) { const out: number[][] = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = (a[2] - c) * s, db = (b[2] - c) * s; if (da >= 0) out.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push(a.map((q, k) => q + (b[k] - q) * t)); } }); poly = out; } if (poly.length > 2) put(poly); } } }
}
// loose pieces of line joined end to end into long ones
export function chain(segs: [Pt, Pt, number][]) {
  const K = (p: Pt) => `${Math.round(p[0] * 20)},${Math.round(p[1] * 20)}`, ends = new Map<string, number[]>(); segs.forEach((s, i) => { for (const p of [s[0], s[1]]) { const k = K(p); (ends.get(k) ?? ends.set(k, []).get(k)!).push(i); } }); const used = new Uint8Array(segs.length), out: Pt[][] = [];
  segs.forEach((s, i) => { if (used[i]) return; used[i] = 1; const line = [s[0], s[1]]; for (const side of [1, 0]) for (;;) { const e = side ? line[line.length - 1] : line[0], j = ends.get(K(e))!.find(q => !used[q]); if (j === undefined) break; used[j] = 1; const t = segs[j], o = K(t[0]) === K(e) ? t[1] : t[0]; side ? line.push(o) : line.unshift(o); } out.push(line); }); return out;
}
