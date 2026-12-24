import * as THREE from 'three';
import { W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { CLOTHS, SKINS, deal, painted } from '../kernel/paint';
import { SEA_Z } from '../layout';
import { landfall, type Pt } from '../shore';

// Drawing made and natural land out at sea: outlines filled flat (with holes, where something goes down into them), skirts
// from one outline down to another, and the edge where it all meets the water.
export const lcg = (s: number) => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;   // looks only: the town's own random numbers are left alone
export function flat(p: Part, k: string, poly: Pt[], z: number | ((x: number, y: number) => number), holes: Pt[][] = []) {
  const v2 = (q: Pt[]) => q.map(([x, y]) => new THREE.Vector2(x, y)), all = [poly, ...holes].flat(), at = (q: Pt) => W(q[0], q[1], typeof z === 'number' ? z : z(q[0], q[1]));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(poly), holes.map(v2))) (p as any).tri(k, at(all[a]), at(all[b]), at(all[c]));
  return p;
}
export const outline = (p: Part, poly: Pt[], z: number, k = 'line') => { poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; p.seg(k, W(a[0], a[1], z), W(b[0], b[1], z)); }); return p; };
// an outline pushed out (or, with a negative d, in) by d along its own normals
export function offset(poly: Pt[], d: number): Pt[] {
  let area = 0; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; area += a[0] * b[1] - b[0] * a[1]; }); const sg = area > 0 ? 1 : -1;
  return poly.map((b, i) => { const a = poly[(i + poly.length - 1) % poly.length], c = poly[(i + 1) % poly.length];
    let nx = c[1] - a[1], ny = a[0] - c[0]; const l = Math.hypot(nx, ny) || 1; return [b[0] + nx / l * d * sg, b[1] + ny / l * d * sg]; });
}
// a skirt from one outline up to another with as many points; ticks down its slope, every so many of them
export function skirt(p: Part, lo: Pt[], z0: number, hi: Pt[], z1: number, k = 'body', ticks = 0) {
  lo.forEach((a, i) => { const j = (i + 1) % lo.length, A = W(a[0], a[1], z0), B = W(lo[j][0], lo[j][1], z0), C = W(hi[j][0], hi[j][1], z1), D = W(hi[i][0], hi[i][1], z1);
    p.poly(k, [A, B, C, D]); if (ticks) { const L = Math.hypot(hi[j][0] - hi[i][0], hi[j][1] - hi[i][1]), n = Math.max(1, Math.round(L / ticks));
      for (let q = 0; q < n; q++) { const f = (q + 0.5) / n, u = A.clone().lerp(B, f), v = D.clone().lerp(C, f); p.seg('detail', v.clone().lerp(u, 0.12), v.clone().lerp(u, 0.3 + 0.35 * ((i * 7 + q * 3) % 5) / 5)); } } });
  return p;
}
// land rising straight out of the sea: its edge (sand shelving in, or rock armour), its top filled; the surf is told of it
export function shoreline(p: Part, poly: Pt[], z: number, { top = 'ground', edge = 'body', out = 4, ticks = 2.2, holes = [] as Pt[][] } = {}) {
  const lo = offset(poly, out); landfall(offset(poly, out * 0.85)); skirt(p, lo, SEA_Z - 0.35, poly, z, edge, ticks); flat(p, top, poly, z, holes); if (edge !== 'sand') outline(p, poly, z);
  return p;
}
// points round an ellipse
export const oval = (cx: number, cy: number, a: number, b: number, n = 64, t0 = 0): Pt[] => Array.from({ length:n }, (_, i) => { const t = t0 + i / n * Math.PI * 2; return [cx + a * Math.cos(t), cy + b * Math.sin(t)]; });
export const ringLine = (p: Part, cx: number, cy: number, a: number, b: number, z: number, k = 'line', n = 80, from = 0, to = Math.PI * 2) => {
  for (let i = 0; i < n; i++) { const s = from + (to - from) * i / n, t = from + (to - from) * (i + 1) / n; p.seg(k, W(cx + a * Math.cos(s), cy + b * Math.sin(s), z), W(cx + a * Math.cos(t), cy + b * Math.sin(t), z)); } return p; };
// a column: a drum on a base with its capital; round from close to, a few lines from far off
export function column(p: Part, x: number, y: number, z: number, r: number, h: number, n = 8, tone = 'n') {
  p.box(x - r * 1.35, y - r * 1.35, z, r * 2.7, r * 2.7, h * 0.05, tone); p.cylZ(x, y, z + h * 0.05, r, h * 0.88, n, tone); const q = r * 0.7071; for (const s of [-1, 1]) p.seg('line', W(x + q * s, y - q * s, z + h * 0.05), W(x + q * s, y - q * s, z + h * 0.93)); p.box(x - r * 1.4, y - r * 1.4, z + h * 0.93, r * 2.8, r * 2.8, h * 0.07, tone); return p; }
// a temple: steps, cella, a colonnade all round (nx by ny columns), entablature, and a gabled roof with its ridge along
// the longer side; open gables face the shorter ends
export function temple(p: Part, x: number, y: number, z: number, w: number, d: number, h: number, nx: number, ny: number, { steps = 3, r = 0.02, roof = true, cella = true, broken = null as null | ((i: number, j: number) => number) } = {}) {
  const st = h * 0.05, R = Math.max(w, d) * r / 2 + h * 0.035;
  for (let i = 0; i < steps; i++) { const o = (steps - 1 - i) * st * 1.3; painted('marble', () => p.box(x - o, y - o, z + i * st, w + 2 * o, d + 2 * o, st)); }
  const z0 = z + steps * st, H = h * 0.62, zc = z0 + H, m = R * 1.6;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (i && j && i < nx - 1 && j < ny - 1) continue;
    const k = broken ? broken(i, j) : 1; if (k > 0) { const cx = x + m + (w - 2 * m) * i / (nx - 1), cy = y + m + (d - 2 * m) * j / (ny - 1); if (k >= 1) column(p, cx, cy, z0, R, H); else p.cylZ(cx, cy, z0, R, H * k, 8); } }
  if (cella) p.box(x + w * 0.16, y + d * 0.16, z0, w * 0.68, d * 0.68, H, 'n');
  if (!broken) p.box(x, y, zc, w, d, h * 0.11);
  if (roof) { const ze = zc + h * 0.11, zr = ze + h * 0.17, o = R * 0.8;
    if (w >= d) p.extrude([[x - o, y - o, ze], [x - o, y + d + o, ze], [x - o, y + d / 2, zr]], [w + 2 * o, 0, 0], 'n'); else p.extrude([[x - o, y - o, ze], [x + w + o, y - o, ze], [x + w / 2, y - o, zr]], [0, d + 2 * o, 0], 'n'); }
  return p;
}
// the crowd in a stand: a body and a head each, without outlines, so a few thousand of them are a texture and not a tangle
export function spectator(p: Part, x: number, y: number, z: number, dark: boolean, s = 1) { const o = { lines:false }, a = dark ? 'kb' : 'nb', b = dark ? 'nb' : 'kb';
  painted(deal(CLOTHS, x * 3, y * 5), () => p.box(x - 0.24 * s, y - 0.2 * s, z, 0.48 * s, 0.4 * s, 0.72 * s, a, o)); painted(deal(SKINS, x, y), () => p.box(x - 0.13 * s, y - 0.13 * s, z + 0.72 * s, 0.26 * s, 0.26 * s, 0.26 * s, b, o)); }
