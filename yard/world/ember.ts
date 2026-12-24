import * as THREE from 'three';
import { FRONT, SIDE, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { glint, lampLight } from '../kernel/light';
import { Path, withHeights } from '../kernel/path';
import { SEA_Z } from '../layout';
import { EMBER, EMBER_ISLE, LAVA, RUNS } from '../isles';
import { landfall, offsetTo, rectPoly } from '../shore';
import { lcg, offset, outline, skirt } from './isle';
import { pine } from './ground';

// ---- Ember Isle ----
// The mountain as a net of rings round the peak, faceted: black rock, snow above the snow line and all down the shoulder
// the runs are on; an old lava flow down the east side to the sea. The runs lie on the snow as bands with poles down
// their edges, a gondola climbs over them from the village to the top station.
const z = EMBER_ISLE.z, [PX, PY] = EMBER.peak;
export const RUN_PATHS: any[] = RUNS.map(([, , pts]) => withHeights(new Path(pts, 13), (x: number, y: number) => z(x, y) + 0.7));
export const LAVA_PATH: any = withHeights(new Path(LAVA, 26), (x: number, y: number) => z(x, y) + 0.5);
export const CABLE = (() => { const [ax, ay] = EMBER.base, [bx, by] = EMBER.top, L = Math.hypot(bx - ax, by - ay), P = [0, 0.16, 0.38, 0.62, 0.84, 1], at = (f: number) => [ax + (bx - ax) * f, ay + (by - ay) * f]; const tops = P.map(f => { const [x, y] = at(f); return z(x, y) + (f === 0 || f === 1 ? 6 : 12); });
  return { L, P, tops, h:Math.atan2(by - ay, bx - ax), at:(f: number, side: number) => { let i = 0; while (i < P.length - 2 && f > P[i + 1]) i++; const u = (f - P[i]) / (P[i + 1] - P[i]), [x, y] = at(f), nx = -(by - ay) / L * 2.6 * side, ny = (bx - ax) / L * 2.6 * side; return [x + nx, y + ny, tops[i] + (tops[i + 1] - tops[i]) * u - 5.2 * u * (1 - u)]; } }; })();
// a band along a path, lying on the slope: points across it at each step
function band(p: Part, path: any, s0: number, s1: number, w: number, k: string, lift: number, edge: string | null, step = 4) {
  const at = (s: number, o: number) => { const q = path.at(s), x = q.x - Math.sin(q.h) * o, y = q.y + Math.cos(q.h) * o; return W(x, y, z(x, y) + lift); };
  for (let s = s0; s < s1 - 0.01; s += step) { const e = Math.min(s1, s + step); for (const [a, b] of [[-w, 0], [0, w]]) p.poly(k, [at(s, a), at(e, a), at(e, b), at(s, b)]); if (edge) for (const o of [-w, w]) p.seg(edge, at(s, o), at(e, o)); }
}
export function lavaParts() { const n = 18, L = LAVA_PATH.length; return Array.from({ length:n }, (_, i) => { const p = new Part(); band(p, LAVA_PATH, L * i / n, L * (i + 1) / n, 2.6 + 1.6 * i / n, 'livef', 1.9, null, 3); const g = p.build('lava'); g.visible = false; return g; }); }
export function lavaLake() { const p = new Part(), c = EMBER.crater * 0.62, q = Array.from({ length:20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return W(PX + c * Math.cos(a), PY + c * Math.sin(a), EMBER.h - EMBER.deep * 0.62 + 0.3); }); p.poly('livef', q); const g = p.build('lake'); return g; }
export function buildEmber() {
  const p = new Part(), sh = EMBER_ISLE.shore, r = lcg(79), NA = 112, S = [0, 0.028, 0.052, 0.068, 0.085, 0.11, 0.145, 0.185, 0.23, 0.28, 0.33, 0.385, 0.44, 0.5, 0.56, 0.62, 0.68, 0.74, 0.8, 0.855, 0.905, 0.95, 1], { snow } = EMBER;
  // the shore seen from the peak at even angles, the rings between
  const rim = offsetTo(Array.from({ length:NA }, (_, i) => { const a = i / NA * Math.PI * 2; return [PX + Math.cos(a), PY + Math.sin(a)]; }), sh, [PX, PY]); landfall(offset(sh, 2)); const P = S.map(s => rim.map(([x, y]) => { const X = PX + (x - PX) * s, Y = PY + (y - PY) * s; return W(X, Y, z(X, Y)); }));
  const runNear = (x: number, y: number) => Math.min(...RUN_PATHS.map(q => { const u = q.at(q.nearest(x, y)); return Math.hypot(u.x - x, u.y - y); }));
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => { const m = a.clone().add(b).add(c).divideScalar(3), d = Math.hypot(m.x - PX, m.z - PY); let line = snow + 9 * Math.sin(m.x * 0.06) + 6 * Math.sin(m.z * 0.09 + 2); const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize(); if (n.y < 0) n.negate();
    if (d > 24 && m.y > 5 && runNear(m.x, m.z) < 24) line = 5; p.tri(d < 24 ? 'body' : m.y > line && (n.y > 0.52 || m.y > line + 26) ? 'snow' : n.y > 0.8 ? 'ground' : 'body', a, b, c); };
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < NA; i++) { const k = (i + 1) % NA, a = P[j][i], b = P[j][k], c = P[j + 1][k], d = P[j + 1][i]; if (j) tri(a, b, c); tri(a, c, d); if (j > 3 && j % 3 === 1) p.seg('detail', d, c); if (j > 2 && i % 4 === 0) p.seg('detail', a, d); if (j === 2 || j === 3) p.seg('line', d, c); }
  skirt(p, offset(sh, 5), SEA_Z - 0.4, sh, 0.7, 'sand'); outline(p, sh, 0.72, 'detail');
  // the old flow, black and wrinkled, out into the sea
  band(p, LAVA_PATH, 6, LAVA_PATH.length, 7, 'kob', 1.0, 'koline'); for (let s = 14; s < LAVA_PATH.length - 6; s += 5) { const q = LAVA_PATH.at(s), o = (r() - 0.5) * 9, x = q.x - Math.sin(q.h) * o, y = q.y + Math.cos(q.h) * o; p.seg('koline', W(x, y, z(x, y) + 1.2), W(x + 1.6, y + 1.2, z(x + 1.6, y + 1.2) + 1.2)); }
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 30 + r() * 120, x = PX + d * Math.cos(a), y = PY + d * Math.sin(a), s = 0.8 + r() * 1.6; if (runNear(x, y) < 14 || Math.abs(a - 2.5) < 0.6) continue; p.geo(new THREE.IcosahedronGeometry(s, 0), new THREE.Matrix4().makeRotationY(r() * 3).setPosition(W(x, y, z(x, y) + s * 0.4)), r() < 0.5 ? 'k' : 'n'); }
  // the runs: groomed, a pole at each edge every so often (dark for the hardest), the run's name on a board at its top
  RUN_PATHS.forEach((q, i) => { band(p, q, 2, q.length - 2, 5, 'snow', 0.55, 'line'); for (let s = 4; s < q.length - 4; s += 3) { const a = q.at(s), o = -4 + (s * 7 % 8); p.seg('detail', W(a.x - Math.sin(a.h) * o, a.y + Math.cos(a.h) * o, z(a.x - Math.sin(a.h) * o, a.y + Math.cos(a.h) * o) + 0.62), W(a.x - Math.sin(a.h) * o + Math.cos(a.h) * 1.6, a.y + Math.cos(a.h) * o + Math.sin(a.h) * 1.6, z(a.x - Math.sin(a.h) * o + Math.cos(a.h) * 1.6, a.y + Math.cos(a.h) * o + Math.sin(a.h) * 1.6) + 0.62)); }
    for (let s = 6; s < q.length - 6; s += 16) for (const o of [-5.4, 5.4]) { const a = q.at(s), x = a.x - Math.sin(a.h) * o, y = a.y + Math.cos(a.h) * o; p.box(x - 0.09, y - 0.09, z(x, y), 0.18, 0.18, 2.4, i === 2 || (i === 1 && o > 0) ? 'k' : 'n'); } });
  // slalom gates on the red run
  { const q = RUN_PATHS[1]; for (let s = 24, k = 0; s < q.length - 24; s += 9, k++) { const a = q.at(s), o = k % 2 ? 2 : -2; for (const e of [-0.9, 0.9]) { const x = a.x - Math.sin(a.h) * (o + e), y = a.y + Math.cos(a.h) * (o + e); p.seg('line', W(x, y, z(x, y) + 0.5), W(x, y, z(x, y) + 2)); } const x = a.x - Math.sin(a.h) * o, y = a.y + Math.cos(a.h) * o; p.poly(k % 2 ? 'kob' : 'body', [W(x - 0.6, y, z(x, y) + 1.9), W(x + 0.6, y, z(x, y) + 1.9), W(x + 0.6, y, z(x, y) + 1.3), W(x - 0.6, y, z(x, y) + 1.3)]); } }
  // the gondola's pylons, its cables, its two stations
  CABLE.P.forEach((f, i) => { const a = CABLE.at(f, 1), b = CABLE.at(f, -1), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, g = z(x, y); if (i && i < CABLE.P.length - 1) { p.cylZ(x, y, g - 1, 0.5, a[2] - g + 1.4, 8); p.extrude([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], b[2] + 0.5], [a[0], a[1], a[2] + 0.5]], [0.6, 0.3, 0], 'n'); } });
  for (const s of [-1, 1]) for (let i = 0; i < 60; i++) p.seg('line', W(...(CABLE.at(i / 60, s) as [number, number, number])), W(...(CABLE.at((i + 1) / 60, s) as [number, number, number])));
  for (const [[x, y], n] of [[EMBER.base, 'EMBER VILLAGE'], [EMBER.top, 'CRATER VIEW']] as [number[], string][]) { const g = z(x, y) - (n[0] === 'C' ? 1.5 : 0); p.box(x - 7, y - 5, g - 2, 14, 10, 5.2).box(x - 8, y - 6, g + 8.4, 16, 12, 0.6, 'k'); for (const dx of [-6.6, 6]) for (const dy of [-4.6, 4]) p.box(x + dx, y + dy, g + 3.2, 0.6, 0.6, 5.2); const F = FRONT(x - 7, y + 5.02, g + 3); p.fill2(F, 1, 0.6, 4, 1.6, 'window').fill2(F, 9, 0.6, 4, 1.6, 'window').rect2(F, 1, 0.6, 4, 1.6, 'line', 0.04).rect2(F, 9, 0.6, 4, 1.6, 'line', 0.04); p.text(FRONT(x - 8, y + 6.02, g + 9), n, 8, 0.46, 0.44, 'paint', 'middle', 0.02); lampLight(x, y + 7, g + 9, 9); }
  // the village: chalets with their gables to the sea, a lodge, a fire, the jetty; firs round it
  const [vx, vy] = EMBER.village; for (const [dx, dy, w, d, h] of [[-26, -8, 9, 9, 4.4], [-13, -3, 8, 8, 4], [-30, 5, 8, 8, 4], [-17, 9, 9, 8, 4.6], [-3, 9, 8, 8, 4], [10, 10, 9, 8, 4.4], [2, -8, 12, 9, 5.4], [22, 3, 8, 8, 4]]) chalet(p, vx + dx, vy + dy, z(vx + dx + w / 2, vy + dy + d / 2) - 0.2, w, d, h, r);
  p.box(vx - 13, vy + 18, SEA_Z - 0.4, 6, 24, 2.2); landfall(rectPoly(vx - 13, vx - 7, vy + 18, vy + 42)); for (let y = vy + 22; y < vy + 42; y += 5) p.box(vx - 7.4, y, 1.8, 0.4, 0.4, 0.8); for (const [dx, dy] of [[-20, 0], [-6, 4], [14, 4], [-10, 20]]) { const g = z(vx + dx, vy + dy); p.box(vx + dx - 0.1, vy + dy - 0.1, g, 0.2, 0.2, 3.2).box(vx + dx - 0.35, vy + dy - 0.35, g + 3.2, 0.7, 0.7, 0.4, 'l'); lampLight(vx + dx, vy + dy, g + 5, 8); } glint(vx - 4, vy + 14, 4, 4, 0.8); glint(vx + 14, vy + 14, 4, 4, 0.8);
  for (let i = 0; i < 210; i++) { const a = 1.2 + r() * 2.6, d = 95 + r() * 130, x = PX + d * Math.cos(a), y = PY + d * Math.sin(a), g = z(x, y); if (g < 2 || g > 58 || runNear(x, y) < 9 || Math.hypot(x - vx, y - vy) < 38 || Math.abs((x - EMBER.base[0]) * Math.sin(CABLE.h) - (y - EMBER.base[1]) * Math.cos(CABLE.h)) < 6 || !inIsle(x, y)) continue; pine(p, x, y, 0.8 + r() * 0.5, g - 0.3); }
  return p.build('emberIsle');
}
const inIsle = (x: number, y: number) => { const s = EMBER_ISLE.shore; let on = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) if (s[i][1] > y !== s[j][1] > y && x < (s[j][0] - s[i][0]) * (y - s[i][1]) / (s[j][1] - s[i][1]) + s[i][0]) on = !on; return on; };
function chalet(p: Part, x: number, y: number, g: number, w: number, d: number, h: number, r: () => number) {
  p.box(x, y, g - 0.6, w, d, h * 0.42 + 0.6).box(x + 0.15, y + 0.15, g + h * 0.42, w - 0.3, d - 0.3, h * 0.58); const e = 1.1, z1 = g + h, zr = z1 + w * 0.36; for (const [xa, xb, k] of [[x - e, x + w / 2, 'snow'], [x + w + e, x + w / 2, 'snow']] as [number, number, string][]) { p.poly(k, [W(xa, y - e, z1 - 0.8), W(xa, y + d + e, z1 - 0.8), W(xb, y + d + e, zr), W(xb, y - e, zr)]).seg('line', W(xa, y - e, z1 - 0.8), W(xa, y + d + e, z1 - 0.8)).seg('line', W(xa, y + d + e, z1 - 0.8), W(xb, y + d + e, zr)).seg('line', W(xa, y - e, z1 - 0.8), W(xb, y - e, zr)); } p.seg('line', W(x + w / 2, y - e, zr), W(x + w / 2, y + d + e, zr)).poly('body', [W(x + 0.15, y + d - 0.15, z1), W(x + w - 0.15, y + d - 0.15, z1), W(x + w / 2, y + d - 0.15, zr - 0.5)]);
  const F = FRONT(x, y + d, g + h); p.box(x + 0.4, y + d, g + h * 0.42, w - 0.8, 1.1, 0.14); for (let u = 0.6; u < w - 0.5; u += 0.7) p.seg('detail', W(x + u, y + d + 1.05, g + h * 0.42), W(x + u, y + d + 1.05, g + h * 0.42 + 0.9)); p.seg('line', W(x + 0.4, y + d + 1.05, g + h * 0.42 + 0.9), W(x + w - 0.4, y + d + 1.05, g + h * 0.42 + 0.9)); for (const u of [w * 0.2, w * 0.62]) { p.fill2(F, u, 0.5, 1.5, 1.4, 'window', 0.03).rect2(F, u, 0.5, 1.5, 1.4, 'line', 0.04); if (r() < 0.8) p.fill2(F, u, h * 0.66, 1.4, 1.2, 'window', 0.03).rect2(F, u, h * 0.66, 1.4, 1.2, 'line', 0.04); } p.fill2(SIDE(x + w, y + d, g + h * 0.42), d * 0.4, 0.2, 1.3, 1.5, 'window', 0.03); p.box(x + w * 0.7, y + d * 0.3, z1, 0.9, 0.9, w * 0.36 + 0.4);
}
export function buildCabin() { const p = new Part(); p.box(-0.9, -0.8, -3.6, 1.8, 1.6, 0.5, 'k').box(-0.9, -0.8, -3.1, 1.8, 1.6, 0.9, 'w').box(-1, -0.9, -2.2, 2, 1.8, 0.3, 'k').seg('line', W(0, 0, -1.9), W(0, 0, 0)); return p.build('cabin'); }
export function buildSkier(k: number) { const p = new Part(), a = k % 2 ? 'kb' : 'nb', b = k % 2 ? 'nb' : 'kb'; p.box(-0.16, -0.17, 0.1, 0.26, 0.34, 0.72, b).extrude([[-0.12, -0.2, 0.8], [0.14, -0.2, 0.8], [0.34, -0.2, 1.36], [0.06, -0.2, 1.42]], [0, 0.4, 0], a).box(0.12, -0.13, 1.38, 0.26, 0.26, 0.28, b); for (const s of [-0.16, 0.16]) p.seg('line', W(-0.8, s, 0.05), W(0.95, s, 0.05)).seg('line', W(0.95, s, 0.05), W(1.1, s, 0.2)); for (const s of [-1, 1]) p.seg('detail', W(0.3, s * 0.3, 1.05), W(-0.5, s * 0.5, 0.25)); return p.build('skier'); }
export function buildPuff(k: number) { const p = new Part(); p.geo(new THREE.IcosahedronGeometry(1, 1), new THREE.Matrix4(), 'nb'); return p.build(`puff${k}`); }
