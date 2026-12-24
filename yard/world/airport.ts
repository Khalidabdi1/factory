import * as THREE from 'three';
import { FRONT, TOP, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { glint, lampLight } from '../kernel/light';
import { SEA_Z } from '../layout';
import { FIELD, HALCYON_FIELD, curve } from '../isles';
import { Path } from '../kernel/path';
import { landfall, rectPoly, type Pt } from '../shore';
import { TAU, band, field, floors, levels, sheet, strip, type P3 } from './flow';
import { tree } from './ground';
import { pad } from './halcyon';
import { flat, lcg, offset, outline, skirt } from './isle';

// ---- Halcyon Field ----
// The terminal is a bird asleep on the ground: a high breast in the middle, open to the north so the maglev runs in under
// it, and two long wings, a lens of glass down its back. South of it six stands, each with its bridge; east the tower, a
// stalk that opens; west the hangar, a fold. Beyond them the taxiway and the runway, with the lights that lead to it
// standing out in the sea.
const Z = FIELD.z, [HX, HY] = FIELD.hall, RY = FIELD.runway, TY = FIELD.taxi;
const bump = (u: number) => Math.exp(-(((2 * u - 1) / 0.27) ** 2)), HALF = 158;
const roof = (u: number, v: number): P3 => { const b = bump(u), w = Math.abs(2 * u - 1), end = Math.sqrt(Math.max(0, 1 - w ** 5)), x = HX + HALF * (2 * u - 1) + 6 * (v - 0.5) * (2 * u - 1), yn = HY - 6 - 22 * b - 3 * end, ys = HY + 3 + 11 * end + 7 * b, top = 3.2 + 6.4 * end + 17 * b + 1.2 * Math.sin(u * 19) * end, zn = 19.6 * Math.min(1, b * 1.25) + 0.3; return [x, yn + (ys - yn) * v, Z + zn + (top - zn) * Math.sin(Math.PI / 2 * Math.min(1, v / 0.62)) - (v > 0.62 ? (0.1 + 0.09 * b) * top * ((v - 0.62) / 0.38) ** 2 : 0)]; };
export function buildAirport() {
  const p = new Part(), sh = HALCYON_FIELD.shore, G = TOP(0, 0, Z); landfall(offset(sh, 1.5)); skirt(p, offset(sh, 3), SEA_Z - 0.4, sh, 0.8, 'body', 3); const hi = offset(sh, -5); skirt(p, sh, 0.8, hi, Z, 'ground'); flat(p, 'ground', hi, Z); outline(p, sh, 0.82); outline(p, hi, Z + 0.02, 'detail');
  // ---- the runway, the taxiway, the apron ----
  const rx0 = FIELD.x0 + 14, rx1 = FIELD.x1 - 14, rw = FIELD.rw; p.fill2(G, rx0, RY - rw, rx1 - rx0, 2 * rw, 'road', 0.01).draw(G, [rx0, RY - rw, rx1, RY - rw, rx0, RY + rw, rx1, RY + rw, rx0, RY - rw, rx0, RY + rw, rx1, RY - rw, rx1, RY + rw], 'line', 0.03); for (let x = rx0 + 62; x < rx1 - 62; x += 24) p.fill2(G, x, RY - 0.5, 14, 1, 'deck', 0.03).rect2(G, x, RY - 0.5, 14, 1, 'detail', 0.04);
  for (const [x, s] of [[rx0, 1], [rx1, -1]]) { for (let q = -5; q < 5; q++) p.fill2(G, s > 0 ? x + 4 : x - 24, RY + 1.2 + q * 3, 20, 1.5, 'deck', 0.03).rect2(G, s > 0 ? x + 4 : x - 24, RY + 1.2 + q * 3, 20, 1.5, 'detail', 0.04); for (const y of [RY - 9, RY + 5]) p.fill2(G, s > 0 ? x + 104 : x - 134, y, 30, 4, 'deck', 0.03).rect2(G, s > 0 ? x + 104 : x - 134, y, 30, 4, 'detail', 0.04); }
  { const n = (x: number, t: string, k: number) => p.text(new THREE.Matrix4().makeBasis(W(0, k, 0), W(-k, 0, 0), W(0, 0, 1)).setPosition(W(x, RY, Z + 0.05)), t, 0, 0, 13, 'paint', 'middle', 0); n(rx0 + 38, '09', 1); n(rx1 - 38, '27', -1); }
  const T0 = -30, T1 = FIELD.off + 4; const way = new Path([[T0, RY], [T0, TY], [T1, TY], [T1, RY]], 23), WP: Pt[] = []; for (let q = 0; q <= way.length; q += 4) { const c = way.at(q); WP.push([c.x, c.y]); } const mid = WP.filter(q => q[1] < RY - rw - 1); strip(p, mid, 15, () => Z + 0.03, { k:'road' }); strip(p, WP, 0.25, () => Z + 0.06, { k:'deck' });
  p.fill2(G, 214, 814, 334, TY - 7.5 - 814, 'deck', 0.012).rect2(G, 214, 814, 334, TY - 7.5 - 814, 'detail', 0.03); FIELD.stands.forEach((x, i) => { p.draw(G, [x, FIELD.nose, x, TY - 8, x - 4, FIELD.nose + 5, x + 4, FIELD.nose + 5, x - 21, 818, x - 21, TY - 9, x + 21, 818, x + 21, TY - 9], 'line', 0.05); p.text(G, String(i + 1), x + 8, TY - 11, 5, 'paint', 'middle', 0.05); });
  // the grass between, mown in long bands
  for (const [x0, x1] of [[-14, 204], [206, 430], [432, 618]]) p.fill2(G, x0, TY + 9, x1 - x0, RY - rw - TY - 11, 'grass', 0.012).rect2(G, x0, TY + 9, x1 - x0, RY - rw - TY - 11, 'detail', 0.03);
  // ---- lights: runway edges and ends, the taxiway's middle, the approach on its poles ----
  const lamp = (x: number, y: number, z = Z, h = 0.3) => p.box(x - 0.2, y - 0.2, z, 0.4, 0.4, h, 'l', { lines:false }); for (let x = rx0; x <= rx1; x += 21) for (const s of [-1, 1]) lamp(x, RY + s * (rw + 1)); for (let y = RY - rw + 2; y < RY + rw; y += 3) { lamp(rx0 - 1, y); lamp(rx1 + 1, y); } for (let x = 0; x < T1 - 30; x += 14) lamp(x, TY, Z, 0.12); for (const x of [T0, T1]) for (let y = TY + 24; y < RY - rw; y += 5) lamp(x, y, Z, 0.12); for (let i = 0; i < 4; i++) p.box(98 + i * 3, RY - rw - 7, Z, 1.8, 1, 0.9, i < 2 ? 'k' : 'l');
  // ---- the terminal ----
  sheet(p, roof, { nu:92, nv:16, lip:0.9, gu:2, gv:3 }); let on = false; for (let i = 1; i < 91; i++) { const a = roof(i / 92, 0.94), b = roof((i + 1) / 92, 0.94); if (i % 4 === 0) on = Math.sin(i * 7.3) > -0.5; p.poly(on ? 'window' : 'glass', [W(a[0], a[1], Z), W(b[0], b[1], Z), W(...b), W(...a)]).seg('line', W(a[0], a[1], Z), W(...a)).seg('line', W(a[0], a[1], Z), W(b[0], b[1], Z)).seg('line', W(a[0], a[1], Z + 4.2), W(b[0], b[1], Z + 4.2)); if (Math.min(a[2], b[2]) > Z + 13) p.seg('line', W(a[0], a[1], Z + 8.6), W(b[0], b[1], Z + 8.6)); }
  { const L = (u: number, s: number) => { const w = 0.115 * Math.sin(Math.PI * u) ** 0.8, q = roof(0.14 + 0.72 * u, 0.6 + s * w); return W(q[0], q[1], q[2]).addScalar(0.3); }; for (let i = 0; i < 60; i++) { const a = i / 60, b = (i + 1) / 60; for (const [s0, s1] of [[-1, -0.4], [-0.4, 0.3], [0.3, 1]]) p.poly('window', [L(a, s0), L(b, s0), L(b, s1), L(a, s1)]); p.seg('line', L(a, -1), L(b, -1)).seg('line', L(a, 1), L(b, 1)); if (i % 2) for (const [s0, s1] of [[-1, -0.4], [-0.4, 0.3], [0.3, 1]]) p.seg('line', L(a, s0), L(a, s1)); } }
  for (const [x, y] of [[352, 787.5], [380, 797], [408, 787.5]]) p.cylZ(x, y, Z, 0.9, 11, 10); for (const s of [-1, 1]) strip(p, curve([[346, 788.5 + s * 4.5], [380, 792 + s * 4.6], [414, 788.5 + s * 4.5]], 5, false), 4.6, () => 14.3, { depth:0.8 });
  p.text(FRONT(HX, HY + 22.4, Z + 19), 'HALCYON', 0, 0, 3.1, 'ink', 'middle', 0.1);
  // the bridges out to the stands
  FIELD.stands.forEach(x => { const y0 = HY + 12.5, y1 = FIELD.nose + 8.5, X = x - 9; p.box(X - 1.3, y0, Z + 3.3, 2.6, y1 - y0, 2.8, 'n'); p.extrude([[X - 1.3, y1, Z + 3.3], [X + 6.4, y1 - 2, Z + 3.3], [X + 6.4, y1 + 1.4, Z + 3.3], [X - 1.3, y1 + 2.4, Z + 3.3]], [0, 0, 2.8]); p.fill2(FRONT(X - 1.3, y1 + 2.42, Z + 6.1), 0.3, 0.7, 2, 1.2, 'window', 0.03); p.cylZ(X, y1 - 3, Z, 0.45, 3.3, 8, 'k'); });
  // ---- the tower: a stalk that opens into a cup, the cab in it ----
  { const [x, y] = FIELD.tower; floors(p, (a, t) => { const R = 3.6 + 5 * Math.exp(-t * 9) + 7.4 * t ** 9 + 0.5 * Math.cos(2 * a + 5 * t); return [x + R * Math.cos(a), y + R * Math.sin(a)]; }, { z:Z, h:52, fl:4, n:30, seed:7, lit:0.35, edge:0.62 }); floors(p, a => [x + 7.6 * Math.cos(a), y + 7.6 * Math.sin(a)], { z:Z + 52, h:4.4, fl:4.4, n:30, seed:8, lit:1, edge:0.12, mull:1 }); p.cylZ(x, y, Z + 56.4, 9, 0.8, 30).cylZ(x, y, Z + 57.2, 0.3, 9, 6).box(x - 0.4, y - 0.4, Z + 66, 0.8, 0.8, 0.8, 'l'); }
  // ---- the hangar: one fold, its mouth to the south ----
  { const [x, y] = FIELD.hangar, S = (u: number, v: number): P3 => { const a = Math.PI * u, k = 0.8 + 0.2 * v; return [x - 34 * Math.cos(a) * k, y - 26 + 50 * v + 5 * Math.sin(a) * v, Z + (15 + 7 * v) * Math.sin(a) ** 0.72]; }; sheet(p, S, { nu:36, nv:10, gu:3, gv:2 }); for (let i = 1; i < 35; i++) { const a = S(i / 36, 0.965), b = S((i + 1) / 36, 0.965), open = i > 11 && i < 24; if (open) { if (i === 12 || i === 23) p.seg('line', W(a[0], a[1], Z), W(...a)); continue; } p.poly('body', [W(a[0], a[1], Z), W(b[0], b[1], Z), W(...b), W(...a)]).seg('detail', W(a[0], a[1], Z), W(...a)); } p.text(TOP(x, y + 40, Z), 'HANGAR', 0, 0, 5, 'paint', 'middle', 0.05); strip(p, [[x, y + 26], [x, TY - 7]], 26, () => Z + 0.02, { k:'road', lines:'detail' }); }
  // the ground round the buildings, drawn with the same grain as the city's, planted in bands and with trees
  { const obst = [[FIELD.hangar[0], FIELD.hangar[1], 46], [FIELD.tower[0], FIELD.tower[1], 20], [187, 800, 24]], f = field(obst), lawn = [rectPoly(-40, 206, 780, 868), rectPoly(556, 692, 780, 868)], r = lcg(77); for (const l of lawn) { const box = [l[0][0], l[2][0], l[0][1], l[2][1]], bar = (x: number, y: number) => Math.abs(x - FIELD.hangar[0]) < 16 && y > 820; band(f, l, [...obst, [96, 850, 17], [96, 868, 17]], L => ((L % 5) + 5) % 5 < 2, 8, box, t => { for (let i = 1; i < t.length - 1; i++) p.poly('grass', [t[0], t[i], t[i + 1]].map(q => W(q[0], q[1], Z + 0.015))); }); for (const [a, b, L] of levels(f, l, obst, 4, box, bar)) p.seg(L % 4 ? 'detail' : 'line', W(a[0], a[1], Z + 0.04), W(b[0], b[1], Z + 0.04)); for (let i = 0; i < 60; i++) { const x = box[0] + r() * (box[1] - box[0]), y = 782 + r() * 44; if (obst.some(([a, b, R]) => Math.hypot(a - x, b - y) < R + 3)) continue; tree(p, x, y, 0.7 + r() * 0.3, Z); } } }
  // the air taxis' two pads, beds of planting along the front, floodlight masts
  for (const [x, y] of FIELD.pads) { p.cylZ(x, y, Z, 6.8, 0.12, 28, 'k'); pad(p, x, y, Z + 0.15); } for (const x of [214, 315, 400, 445, 548]) { p.box(x - 0.2, 816, Z, 0.4, 0.4, 17).box(x - 2, 815.8, Z + 17, 4, 0.8, 0.7, 'l'); lampLight(x, 838, Z + 17, 25, 2.4); } for (const [x, y, r] of [[HX, 780, 14], [300, 784, 12], [460, 784, 12], [96, 862, 18], [590, 820, 14]]) lampLight(x, y, 10, r); for (let i = 0; i < 9; i++) glint(40 + i * 72, 950, 4, 3, 0.5); glint(FIELD.tower[0], FIELD.tower[1], 54, 4, 0.4);
  return p.build('airport');
}
