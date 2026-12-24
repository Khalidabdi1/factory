import * as THREE from 'three';
import { FRONT, SIDE, TOP, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { wearing } from '../kernel/paint';
import { glint, lampLight } from '../kernel/light';
import { SEA_Z } from '../layout';
import { ROSE, ROSEMARCH } from '../isles';
import { landfall } from '../shore';
import { crenels, roundTower, slit, stones } from './castle';
import { flat, lcg, offset, outline, skirt } from './isle';
import { tree } from './ground';

// ---- Rosemarch: two English castles and the field between them ----
// Whitethorn, the older, is square: square towers, a great Norman keep with turrets, whitewashed. Blackthorn is round: drum
// towers under dark cones, a round keep on a mound. Each has a gatehouse on the side toward the other, a hall, a well and
// tents in its ward. Between them a mile of grass (squeezed to a hundred and fifty metres) with a lone thorn tree in it.
const Z = ROSE.z, { w:HW, d:HD, wall:H } = ROSE, T = 2.2;
function squareTower(p: Part, x: number, y: number, r: number, h: number, seed: number) {
  p.box(x - r - 0.5, y - r - 0.5, Z - 0.4, 2 * r + 1, 2 * r + 1, 2).box(x - r, y - r, Z + 1.6, 2 * r, 2 * r, h - 1.6).box(x - r - 0.35, y - r - 0.35, Z + h, 2 * r + 0.7, 2 * r + 0.7, 0.5); const q = r + 0.35, z = Z + h + 0.5;
  crenels(p, [x - q, y + q - 0.5], [x + q, y + q - 0.5], z); crenels(p, [x + q - 0.5, y - q], [x + q - 0.5, y + q], z); crenels(p, [x - q, y - q], [x + q, y - q], z); crenels(p, [x - q, y - q], [x - q, y + q], z);
  const F = FRONT(x - r, y + r, Z + h), S = SIDE(x + r, y + r, Z + h); for (const v of [2, 6.4]) if (v < h - 2) { slit(p, F, r, v); slit(p, S, r, v); } stones(p, F, 2 * r, h, 6, seed); stones(p, S, 2 * r, h, 6, seed + 1);
}
export function pennon(p: Part, x: number, y: number, z: number, h: number, k: string) { p.seg('line', W(x, y, z), W(x, y, z + h)); p.poly(k, [W(x, y, z + h), W(x + 2.6, y, z + h - 0.6), W(x, y, z + h - 1.3)]); for (const [a, b] of [[0, 1], [1, 2]]) { const q = [W(x, y, z + h), W(x + 2.6, y, z + h - 0.6), W(x, y, z + h - 1.3)]; p.seg(k === 'kob' ? 'koline' : 'line', q[a], q[b]); } }
function castle(p: Part, i: number) {
  const [cx, cy] = ROSE.castles[i], g = i ? -1 : 1, round = i === 1, k = round ? 'kob' : 'body', x0 = cx - HW, x1 = cx + HW, y0 = cy - HD, y1 = cy + HD, gy = g > 0 ? y1 : y0, r = lcg(1455 + i);
  // the ditch, the ward, the curtain wall with a gap for the gate
  p.box(x0 - 0.6, y0 - 0.6, Z - 0.3, 2 * HW + 1.2, 2 * HD + 1.2, 0.8); flat(p, 'ground', [[x0 + T, y0 + T], [x1 - T, y0 + T], [x1 - T, y1 - T], [x0 + T, y1 - T]], Z + 0.52);
  const walls: number[][] = [[x0, y0, T, 2 * HD], [x1 - T, y0, T, 2 * HD]]; for (const y of [y0, y1 - T]) if ((y === y0) === (g < 0)) walls.push([x0, y, HW - 5, T], [cx + 5, y, HW - 5, T]); else walls.push([x0, y, 2 * HW, T]); for (const [x, y, w, d] of walls) p.box(x, y, Z, w, d, H);
  crenels(p, [x0, y0], [x1, y0], Z + H); crenels(p, [x0, y1 - 0.5], [x1, y1 - 0.5], Z + H); crenels(p, [x0, y0], [x0, y1], Z + H); crenels(p, [x1 - 0.5, y0], [x1 - 0.5, y1], Z + H);
  { const F = FRONT(x0, y1, Z + H), S = SIDE(x1, y1, Z + H); for (let u = 9; u < 2 * HW - 6; u += 7) if (g < 0 || Math.abs(u - HW) > 9) slit(p, F, u, 2.6, 1.5); for (let u = 9; u < 2 * HD - 6; u += 7) slit(p, S, u, 2.6, 1.5); stones(p, F, g < 0 ? 2 * HW : HW - 6, H, 34, 20 + i); stones(p, S, 2 * HD, H, 34, 24 + i); }
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]; corners.forEach(([x, y], q) => round ? roundTower(p, x, y, 4.8, 13, true, Z) : squareTower(p, x, y, 4.2, 13, 40 + q)); if (round) roundTower(p, g > 0 ? cx : cx, g > 0 ? y0 : y1, 4.4, 12, true, Z);
  // the gatehouse, toward the field
  for (const s of [-1, 1]) round ? roundTower(p, cx + s * 7.2, gy + g * 1.4, 3.9, 15.5, true, Z) : squareTower(p, cx + s * 7.2, gy + g * 0.6, 3.6, 15.5, 60 + s); p.box(cx - 4.4, gy - (g > 0 ? 4 : 1), Z + 6, 8.8, 5, 7).box(cx - 4.4, gy - (g > 0 ? 4 : 1), Z, 1.2, 5, 6).box(cx + 3.2, gy - (g > 0 ? 4 : 1), Z, 1.2, 5, 6); crenels(p, [cx - 4.4, gy + (g > 0 ? 0.5 : -1)], [cx + 4.4, gy + (g > 0 ? 0.5 : -1)], Z + 13);
  if (g > 0) { const F = FRONT(cx - 4.4, gy + 1.02, Z + 13); p.fill2(F, 1.4, 7.2, 6, 5.8, 'glass', 0.01); for (let u = 1.6; u < 7.2; u += 0.7) p.draw(F, [u, 7.2, u, 10.4], 'line', 0.03); rose(p, F, 4.4, 3.4, 1.5, k); }
  // the keep
  const kx = cx + (round ? -13 : 12), ky = cy - (g > 0 ? 5 : -3); if (round) { p.extrude(Array.from({ length:22 }, (_, q) => { const a = q / 22 * Math.PI * 2; return [kx + 13 * Math.cos(a), ky + 13 * Math.sin(a), Z + 0.5]; }), [0, 0, 0.1], 'gs', { seams:false }); p.geo(new THREE.CylinderGeometry(9, 13, 3.2, 22), new THREE.Matrix4().makeTranslation(...W(kx, ky, Z + 2.1).toArray()), 'gs'); roundTower(p, kx, ky, 7.6, 24, false, Z + 0.6); roundTower(p, kx + 3, ky - 3, 2.6, 30, true, Z + 0.6); }
  else { squareTower(p, kx, ky, 9, 22, 90); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) squareTower(p, kx + dx * 9, ky + dy * 9, 1.9, 26, 95); const F = FRONT(kx - 9, ky + 9, Z + 22), S = SIDE(kx + 9, ky + 9, Z + 22); for (const v of [5, 11]) for (const u of [5, 13]) { p.fill2(F, u - 0.8, v, 1.6, 3, 'window', 0.03).rect2(F, u - 0.8, v, 1.6, 3, 'line', 0.04).draw(F, [u, v, u, v + 3], 'line', 0.05).fill2(S, u - 0.8, v, 1.6, 3, 'window', 0.03).rect2(S, u - 0.8, v, 1.6, 3, 'line', 0.04); } }
  // the hall, the barracks tents in rows, the well
  { const hx = cx + (round ? 6 : -28), hy = cy + (g > 0 ? -16 : 6), w = 22, d = 9; p.box(hx, hy, Z + 0.5, w, d, 5); p.extrude([[hx - 0.4, hy - 0.4, Z + 5.5], [hx - 0.4, hy + d + 0.4, Z + 5.5], [hx - 0.4, hy + d / 2, Z + 9.6]], [w + 0.8, 0, 0], round ? 'k' : 'n'); const F = FRONT(hx, hy + d, Z + 5.5); for (let u = 2; u < w - 2; u += 4) p.fill2(F, u, 1, 1.6, 3, 'window', 0.03).rect2(F, u, 1, 1.6, 3, 'line', 0.04); }
  for (let q = 0; q < 6; q++) { const x = cx + (round ? 8 : -26) + (q % 3) * 7, y = cy + (g > 0 ? 2 : -14) + Math.floor(q / 3) * 7; for (const s of [-1, 1]) p.poly((q + i) % 2 ? 'kob' : 'body', [W(x - 2.2, y + s * 2, Z + 0.55), W(x + 2.2, y + s * 2, Z + 0.55), W(x + 2.2, y, Z + 3), W(x - 2.2, y, Z + 3)]).seg('line', W(x - 2.2, y + s * 2, Z + 0.55), W(x - 2.2, y, Z + 3)).seg('line', W(x + 2.2, y + s * 2, Z + 0.55), W(x + 2.2, y, Z + 3)); p.seg('line', W(x - 2.2, y, Z + 3), W(x + 2.2, y, Z + 3)).poly('glass', [W(x + 2.2, y - 2, Z + 0.55), W(x + 2.2, y + 2, Z + 0.55), W(x + 2.2, y, Z + 3)]); }
  p.cylZ(cx + (round ? 2 : -4), cy + 2, Z + 0.5, 1.4, 1, 12); for (const [x, y] of corners) pennon(p, x, y, Z + (round ? 19 : 15), 5, k); for (const [x, y] of [[cx - 10, gy + g * 7], [cx + 10, gy + g * 7], [cx, cy], [cx + (round ? 14 : -16), cy + 10 * -g]]) { const z = Math.abs(y - cy) < HD ? Z + 0.5 : Z; p.box(x - 0.12, y - 0.12, z, 0.24, 0.24, 2.8).cylZ(x, y, z + 2.8, 0.4, 0.4, 8, 'l'); lampLight(x, y, z + 5, 9); } glint(x1, y1, Z + 9, 3, 0.7); void r;
}
// a rose, five petals, on a wall
function rose(p: Part, M: THREE.Matrix4, u: number, v: number, r: number, k: string) { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2, x = u + r * 0.62 * Math.cos(a), y = v + r * 0.62 * Math.sin(a), s: number[] = []; p.fill2(M, x - r * 0.36, y - r * 0.36, r * 0.72, r * 0.72, k === 'kob' ? 'kob' : 'snow', 0.03); s.push(x - r * 0.36, y - r * 0.36, x + r * 0.36, y - r * 0.36, x + r * 0.36, y - r * 0.36, x + r * 0.36, y + r * 0.36, x + r * 0.36, y + r * 0.36, x - r * 0.36, y + r * 0.36, x - r * 0.36, y + r * 0.36, x - r * 0.36, y - r * 0.36); p.draw(M, s, k === 'kob' ? 'koline' : 'line', 0.04); } }
export function buildRosemarch() {
  const p = new Part(), sh = ROSEMARCH.shore, r = lcg(1461), [fx, fy] = ROSE.field, G = TOP(0, 0, Z); landfall(offset(sh, 2)); skirt(p, offset(sh, 5), SEA_Z - 0.4, sh, 0.7, 'sand'); let lo = sh, z0 = 0.7; for (const w of [5, 9, 14]) { const hi = offset(sh, -w), z1 = 0.7 + (Z - 0.7) * (t => t * t * (3 - 2 * t))(Math.min(1, (w - 1) / 12)); skirt(p, lo, z0, hi, z1, 'ground'); lo = hi; z0 = z1; } flat(p, 'grass', lo, Z); outline(p, sh, 0.72, 'detail');
  castle(p, 0); castle(p, 1);
  // the field: tufts, the road from gate to gate worn into it, a low wall and a hedge, the thorn tree off to one side, clear of the fighting
  for (let i = 0; i < 520; i++) { const x = fx - 96 + r() * 192, y = fy - 78 + r() * 156; if (ROSEMARCH.z(x, y) < Z - 0.1) continue; p.draw(G, [x, y, x + 0.4 + r() * 0.8, y + (r() - 0.5) * 0.6], 'detail', 0.03); } for (let y = ROSE.castles[0][1] + ROSE.d + 6; y < ROSE.castles[1][1] - ROSE.d - 6; y += 3) for (const s of [-2.6, 2.6]) p.draw(G, [fx + s + Math.sin(y * 0.09) * 1.5, y, fx + s + Math.sin((y + 2) * 0.09) * 1.5, y + 2], 'detail', 0.04);
  p.box(fx + 59.65, fy + 9.65, Z, 0.7, 0.7, 2.6); p.geo(new THREE.IcosahedronGeometry(2.6, 0), new THREE.Matrix4().makeTranslation(...W(fx + 60, fy + 10, Z + 4.2).toArray()), 'n'); for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, x = fx + (74 + r() * 26) * Math.cos(a), y = fy + (60 + r() * 90) * Math.sin(a); if (ROSEMARCH.z(x, y) < 1.8 || Math.abs(x - fx) < 68 || ROSE.castles.some(c => Math.abs(x - c[0]) < HW + 8 && Math.abs(y - c[1]) < HD + 8)) continue; tree(p, x, y, 0.8 + r() * 0.5, ROSEMARCH.z(x, y) - 0.1); }
  return p.build('rosemarch');
}
// ---- the stamps the armies are made of (local: +x forward, feet at 0) ----
export function hostStamps() {
  const S: Record<string, Part> = {}, mk = (n: string, f: (p: Part) => void) => { const p = new Part(); wearing(n.endsWith('K') ? { kob:'red', body:'steel' } : n.endsWith('N') ? { body:'blue', kob:'steel' } : { body:'wood', kob:'steel' }, () => f(p)); S[n] = p; };
  for (const [s, a, b] of [['N', 'nb', 'kb'], ['K', 'kb', 'nb']] as [string, string, string][]) {
    mk(`man${s}`, p => p.extrude([[-0.15, -0.24, 0.62], [0.15, -0.24, 0.62], [0.13, -0.24, 1.42], [-0.13, -0.24, 1.42]], [0, 0.48, 0], a).box(-0.13, -0.13, 1.44, 0.26, 0.26, 0.24, b).box(-0.17, -0.17, 1.64, 0.34, 0.34, 0.12, a)); mk(`leg${s}`, p => p.box(-0.09, -0.08, -0.72, 0.18, 0.16, 0.74, b)); mk(`shield${s}`, p => p.extrude([[0.34, -0.3, 1.36], [0.34, 0.3, 1.36], [0.34, 0.3, 0.9], [0.34, 0, 0.52], [0.34, -0.3, 0.9]], [0.07, 0, 0], a)); mk(`arm${s}`, p => p.box(-0.07, -0.07, -0.58, 0.14, 0.14, 0.6, a));
    mk(`horse${s}`, p => { p.extrude([[-1.15, -0.32, 0.62], [0.85, -0.32, 0.62], [1.0, -0.32, 1.5], [-1.2, -0.32, 1.5]], [0, 0.64, 0], a).extrude([[0.75, -0.14, 1.3], [1.15, -0.14, 1.25], [1.6, -0.14, 2.05], [1.25, -0.14, 2.2]], [0, 0.28, 0], a).box(1.3, -0.13, 1.85, 0.62, 0.26, 0.3, b); p.seg('line', W(-1.2, 0, 1.45), W(-1.5, 0, 0.7)); }); mk(`hleg${s}`, p => p.box(-0.1, -0.09, -0.95, 0.2, 0.18, 0.95, b)); mk(`rider${s}`, p => p.box(-0.18, -0.24, 1.5, 0.36, 0.48, 0.72, a).box(-0.14, -0.14, 2.22, 0.3, 0.28, 0.3, b).box(-0.1, -0.42, 0.95, 0.24, 0.16, 0.75, b).box(-0.1, 0.26, 0.95, 0.24, 0.16, 0.75, b).box(-0.05, -0.05, 2.5, 0.1, 0.1, 0.26, a));
    mk(`banner${s}`, p => { p.box(-0.04, -0.04, 0, 0.08, 0.08, 4.4, 'nb').box(-1.7, -0.03, 2.9, 1.66, 0.06, 1.4, a).box(-1.15, -0.05, 3.3, 0.6, 0.1, 0.6, b); });
  }
  mk('bill', p => p.box(-0.035, -0.035, -1.1, 0.07, 0.07, 3.1, 'nb').box(-0.05, -0.03, 1.9, 0.22, 0.06, 0.5, 'kb')); mk('sword', p => p.box(-0.04, -0.03, 0, 0.08, 0.06, 0.95, 'kb').box(-0.05, -0.15, 0.12, 0.1, 0.3, 0.06, 'nb')); mk('lance', p => p.box(-0.04, -0.04, -0.9, 0.08, 0.08, 4, 'kb')); mk('bow', p => { for (let i = 0; i < 6; i++) { const a = -1.15 + i * 0.383, b = a + 0.383; p.seg('koline', W(0.55 * Math.cos(a), 0, 0.95 * Math.sin(a)), W(0.55 * Math.cos(b), 0, 0.95 * Math.sin(b))); } p.seg('detail', W(0.22, 0, -0.87), W(0.22, 0, 0.87)); }); mk('arrow', p => p.seg('koline', W(-0.45, 0, 0), W(0.45, 0, 0)).seg('koline', W(-0.45, 0, 0), W(-0.36, 0.06, 0)).seg('koline', W(-0.45, 0, 0), W(-0.36, -0.06, 0)));
  return S;
}
