import * as THREE from 'three';
import { FRONT, SIDE, TOP, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { glint, lampLight } from '../kernel/light';
import { SEA_Z } from '../layout';
import { CASTLE, CASTLE_ROCK } from '../isles';
import { landfall, offsetTo, rectPoly, roundPoly } from '../shore';
import { beam } from '../models/works';
import { flat, lcg, offset, outline, skirt } from './isle';

// ---- the castle ----
// A courtyard castle on a rock in the sea: a curtain wall with a round tower at each corner and one midway along the south
// side, a gatehouse of two towers in the east wall over the drawbridge, a square keep inside against the north wall. Round
// the ward the great hall, the chapel, the smithy and the stables; a well, archery butts, and out on the south-west of
// the rock the trebuchet, pointed out to sea.
const Z = CASTLE.z, [WX0, WX1, WY0, WY1] = CASTLE.ward, H = CASTLE.wall, T = 2.6, R = CASTLE.tower, GY = CASTLE.gateY;
export const WALK = Z + H;   // the wall-walk
export const slit = (p: Part, M: THREE.Matrix4, u: number, v: number, h = 1.8) => p.fill2(M, u - 0.18, v, 0.36, h, 'window', 0.03).rect2(M, u - 0.18, v, 0.36, h, 'line', 0.035);
// battlements along a wall's edge from a to b: a parapet, and merlons standing on it
export function crenels(p: Part, a: number[], b: number[], z: number, t = 0.5) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ax = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); p.box(x, y, z, ax ? L : t, ax ? t : L, 0.6);
  const n = Math.floor(L / 2.1), s = L / n; for (let i = 0; i < n; i++) p.box(x + (ax ? i * s + s * 0.22 : 0), y + (ax ? 0 : i * s + s * 0.22), z + 0.6, ax ? s * 0.56 : t, ax ? t : s * 0.56, 1.0);
}
export function roundTower(p: Part, x: number, y: number, r: number, h: number, cone = false, Z = CASTLE.z) {
  p.cylZ(x, y, Z - 3, r * 1.07, 3.6, 18).cylZ(x, y, Z + 0.6, r, h - 0.6, 18).cylZ(x, y, Z + h, r + 0.45, 0.7, 18); const n = 12;
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * Math.PI * 2, q = 0.16, pts = [t - q, t + q].flatMap(a => [[x + (r + 0.42) * Math.cos(a), y + (r + 0.42) * Math.sin(a)], [x + (r - 0.25) * Math.cos(a), y + (r - 0.25) * Math.sin(a)]]); p.extrude([pts[0], pts[2], pts[3], pts[1]].map(([a, b]) => [a, b, Z + h + 0.7]), [0, 0, 1.1], 'n'); }
  for (const [z, a] of [[3.4, 0.35], [7.4, 1.15], [10.6, 0.5]]) if (z < h - 1.5) for (const s of [a, Math.PI / 2 - a * 0.4]) { const c = Math.cos(s), d = Math.sin(s), e = r + 0.04, w = 0.17; p.poly('window', [W(x + e * c + d * w, y + e * d - c * w, Z + z), W(x + e * c - d * w, y + e * d + c * w, Z + z), W(x + e * c - d * w, y + e * d + c * w, Z + z + 1.7), W(x + e * c + d * w, y + e * d - c * w, Z + z + 1.7)]); }
  if (cone) { p.geo(new THREE.ConeGeometry(r * 0.86, r * 1.5, 14), new THREE.Matrix4().makeTranslation(...W(x, y, Z + h + 0.7 + r * 0.75).toArray()), 'k'); }
  for (let z = 2; z < h - 1; z += 2.1) { const a = ((z * 7) % 3) * 0.4 - 0.2, b = a + 0.5; p.seg('detail', W(x + (r + 0.02) * Math.cos(a), y + (r + 0.02) * Math.sin(a), Z + z), W(x + (r + 0.02) * Math.cos(b), y + (r + 0.02) * Math.sin(b), Z + z)); }
}
export const stones = (p: Part, M: THREE.Matrix4, w: number, h: number, n: number, seed: number) => { const r = lcg(seed); for (let i = 0; i < n; i++) { const u = r() * (w - 2), v = 0.6 + Math.floor(r() * (h - 1) / 0.8) * 0.8; p.draw(M, [u, v, u + 1 + r(), v], 'detail', 0.02); if (r() < 0.5) p.draw(M, [u, v, u, v + 0.8], 'detail', 0.02); } };
export function buildCastle() {
  const p = new Part(), sh = CASTLE_ROCK.shore, C = [2016, 370], rr = lcg(12);
  // the rock: ledges up from the sea to the ward's level
  const top = offsetTo(sh, roundPoly(rectPoly(WX0 - 8, WX1 + 8, WY0 - 7, WY1 + 7), 12), C), lerp = (f: number, j: number) => sh.map((a, i) => { const k = f + j * (((i * 7) % 5) / 5 - 0.4); return [a[0] + (top[i][0] - a[0]) * k, a[1] + (top[i][1] - a[1]) * k]; });
  landfall(offset(sh, 2)); const l1 = lerp(0.22, 0.12), l2 = lerp(0.62, 0.14); skirt(p, offset(sh, 3), SEA_Z - 0.4, l1, 1.6, 'body'); skirt(p, l1, 1.6, l2, 3.2, 'body', 3); skirt(p, l2, 3.2, top, Z, 'body', 3); flat(p, 'ground', top, Z); outline(p, l1, 1.6, 'detail'); outline(p, l2, 3.2, 'detail'); outline(p, top, Z, 'detail');
  for (let i = 0; i < 40; i++) { const a = sh[Math.floor(rr() * sh.length)], s = 0.8 + rr() * 1.8, k = 1.02 + rr() * 0.07, x = C[0] + (a[0] - C[0]) * k, y = C[1] + (a[1] - C[1]) * k; p.geo(new THREE.IcosahedronGeometry(s, 0), new THREE.Matrix4().makeRotationY(rr() * 3).setPosition(W(x, y, SEA_Z + 0.2)), 'n'); }
  flat(p, 'grass', roundPoly(rectPoly(WX0 + T, WX1 - T, WY0 + T, WY1 - T), 2, 2), Z + 0.02);
  // the curtain wall, its walk and its battlements inside and out
  for (const [x, y, w, d] of [[WX0, WY0, WX1 - WX0, T], [WX0, WY1 - T, WX1 - WX0, T], [WX0, WY0, T, WY1 - WY0], [WX1 - T, WY0, T, GY - 5.5 - WY0], [WX1 - T, GY + 5.5, T, WY1 - GY - 5.5]]) p.box(x, y, Z - 0.5, w, d, H + 0.5);
  crenels(p, [WX0, WY0], [WX1, WY0], WALK); crenels(p, [WX0, WY1 - 0.5], [WX1, WY1 - 0.5], WALK); crenels(p, [WX0, WY0], [WX0, WY1], WALK); crenels(p, [WX1 - 0.5, WY0], [WX1 - 0.5, WY1], WALK);
  stones(p, FRONT(WX0, WY1, WALK), WX1 - WX0, H, 60, 5); stones(p, SIDE(WX1, WY1, WALK), WY1 - WY0, H, 46, 6); { const F = FRONT(WX0, WY1, WALK); for (let u = 10; u < 80; u += 8) if (Math.abs(u - 42) > 8) slit(p, F, u, 3, 1.6); const S = SIDE(WX1, WY1, WALK); for (const u of [8, 14, 48, 54]) slit(p, S, u, 3, 1.6); }
  for (const [x, y, c] of [[WX0, WY0, 1], [WX1, WY0, 0], [WX0, WY1, 0], [WX1, WY1, 1], [(WX0 + WX1) / 2, WY1, 0]] as number[][]) roundTower(p, x, y, R, 14.5, !!c);
  // the gatehouse: twin towers, the passage between them, arms over the arch
  for (const s of [-1, 1]) roundTower(p, WX1 + 6, GY + s * 7.4, 4.6, 18, true); p.box(WX1 - 5, GY - 5.6, Z + 6.4, 13, 11.2, 9.6).box(WX1 - 5, GY - 5.6, Z - 0.4, 13, 1.8, 6.8).box(WX1 - 5, GY + 3.8, Z - 0.4, 13, 1.8, 6.8); crenels(p, [WX1 + 7.5, GY - 5], [WX1 + 7.5, GY + 5], Z + 16);
  { const S = SIDE(WX1 + 8.02, GY + 5.6, Z + 16); slit(p, S, 2.6, 2.4); slit(p, S, 8.6, 2.4); p.fill2(S, 4.4, 5, 2.4, 3, 'kob', 0.02).draw(S, [5.6, 5, 5.6, 8, 4.4, 6.4, 6.8, 6.4], 'koline', 0.03); p.fill2(SIDE(WX1 - 4.9, GY + 3.8, Z + 6.4), 0, 0, 7.6, 6.4, 'glass', 0.01); }
  // the keep: a square tower with turrets at its corners
  { const [x0, x1, y0, y1] = CASTLE.keep, h = 25, F = FRONT(x0, y1, Z + h), S = SIDE(x1, y1, Z + h); p.box(x0 - 0.8, y0 - 0.8, Z, x1 - x0 + 1.6, y1 - y0 + 1.6, 2.6).box(x0, y0, Z + 2.6, x1 - x0, y1 - y0, h - 2.6); crenels(p, [x0, y1 - 0.5], [x1, y1 - 0.5], Z + h); crenels(p, [x1 - 0.5, y0], [x1 - 0.5, y1], Z + h); crenels(p, [x0, y0], [x1, y0], Z + h); crenels(p, [x0, y0], [x0, y1], Z + h);
    for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { p.box(x - 2.4, y - 2.4, Z, 4.8, 4.8, h + 5); for (const [a, b] of [[[x - 2.4, y + 1.9], [x + 2.4, y + 1.9]], [[x + 1.9, y - 2.4], [x + 1.9, y + 2.4]], [[x - 2.4, y - 2.4], [x + 2.4, y - 2.4]], [[x - 2.4, y - 2.4], [x - 2.4, y + 2.4]]]) crenels(p, a, b, Z + h + 5); }
    for (const v of [4, 10, 16]) for (const u of [6, 12, 18]) { p.fill2(F, u - 0.7, v, 1.4, 2.8, 'window', 0.03).rect2(F, u - 0.7, v, 1.4, 2.8, 'line', 0.035).draw(F, [u, v, u, v + 2.8, u - 0.7, v + 1.2, u + 0.7, v + 1.2], 'line', 0.04); if (u < 18) p.fill2(S, u - 0.7 + 1, v, 1.4, 2.8, 'window', 0.03).rect2(S, u + 0.3, v, 1.4, 2.8, 'line', 0.035); } stones(p, F, 24, h, 40, 8); stones(p, S, 22, h, 36, 9);
    p.box((x0 + x1) / 2 - 2, y1, Z, 4, 5, 2.6).fill2(FRONT((x0 + x1) / 2 - 1.2, y1 + 0.82, Z + 5.4), 0, 0, 2.4, 2.8, 'glass', 0.02); for (let i = 0; i < 5; i++) p.box((x0 + x1) / 2 - 2, y1 + 5 + i * 0.5, Z, 4, 0.5, 2.6 - i * 0.5); }
  // the great hall along the south wall, the chapel, the smithy, the stables
  const gable = (x: number, y: number, w: number, d: number, h: number, rh: number, along = true) => { p.box(x, y, Z, w, d, h); if (along) p.extrude([[x - 0.4, y - 0.4, Z + h], [x - 0.4, y + d + 0.4, Z + h], [x - 0.4, y + d / 2, Z + h + rh]], [w + 0.8, 0, 0], 'n'); else p.extrude([[x - 0.4, y - 0.4, Z + h], [x + w + 0.4, y - 0.4, Z + h], [x + w / 2, y - 0.4, Z + h + rh]], [0, d + 0.8, 0], 'n');
    if (along) for (let u = 1; u < w; u += 1.3) p.seg('detail', W(x + u, y + d + 0.4, Z + h + 0.04), W(x + u, y + d / 2, Z + h + rh + 0.04)); else for (let u = 1; u < d; u += 1.3) p.seg('detail', W(x + w + 0.4, y + u, Z + h + 0.04), W(x + w / 2, y + u, Z + h + rh + 0.04)); };
  gable(1980, 380, 28, 11, 6.5, 5); { const F = FRONT(1980, 391, Z + 6.5), S = SIDE(2008, 391, Z + 6.5); for (let u = 3; u < 26; u += 4.4) p.fill2(F, u, 1.2, 1.8, 3.8, 'window', 0.03).rect2(F, u, 1.2, 1.8, 3.8, 'line', 0.035).draw(F, [u + 0.9, 1.2, u + 0.9, 5], 'line', 0.04); p.fill2(S, 4, 1.5, 3, 5, 'glass', 0.02).rect2(S, 4, 1.5, 3, 5, 'line', 0.03); p.box(1992, 384.6, Z + 10, 1.6, 1.6, 3.2); }
  gable(2032, 344, 9, 18, 6, 5.4, false); { const F = FRONT(2032, 362, Z + 6); p.fill2(F, 3.2, 0.4, 2.6, 3, 'window', 0.03).rect2(F, 3.2, 0.4, 2.6, 3, 'line', 0.04).draw(F, [4.5, 0.4, 4.5, 3.4, 3.2, 1.9, 5.8, 1.9], 'line', 0.05); const S = SIDE(2041, 362, Z + 6); for (const u of [3, 7, 11, 15]) p.fill2(S, u - 0.6, 1.4, 1.2, 3.2, 'window', 0.03).rect2(S, u - 0.6, 1.4, 1.2, 3.2, 'line', 0.04); p.box(2035.9, 361.2, Z + 11.4, 0.2, 0.2, 2).box(2035.3, 361.2, Z + 12.4, 1.4, 0.2, 0.2); }
  gable(2024, 390, 15, 8, 3.6, 2.8); for (let i = 0; i < 4; i++) p.fill2(FRONT(2024, 398, Z + 3.6), 1 + i * 3.5, 0.8, 2.2, 2.8, 'glass', 0.02).rect2(FRONT(2024, 398, Z + 3.6), 1 + i * 3.5, 0.8, 2.2, 2.8, 'line', 0.03); gable(1979, 344, 7, 14, 3.4, 2.6, false); p.fill2(SIDE(1986, 355, Z + 3.2), 0, 0, 5, 3.2, 'glass', 0.02).box(1981, 346, Z + 4, 1.6, 1.6, 4.4);
  { p.cylZ(2024, 374, Z, 1.5, 1.0, 12); for (const s of [-1, 1]) p.box(2024 + s * 1.3 - 0.1, 373.9, Z + 1, 0.2, 0.2, 2.2); p.extrude([[2022.2, 372.6, Z + 3.2], [2022.2, 375.4, Z + 3.2], [2022.2, 374, Z + 4.4]], [3.6, 0, 0], 'n'); for (const [x, y] of [[2045, 392], [2049, 392], [2053, 392]]) { p.cylY(x, y, Z + 1.5, 0.95, 0.35, 12, 'n').cylY(x, y + 0.36, Z + 1.5, 0.35, 0.05, 8, 'k'); for (const s of [-0.7, 0.7]) p.box(x + s - 0.06, y - 0.5, Z, 0.12, 0.12, 1.4); } }
  for (const [x, y] of [[2044, 380], [2020, 384], [1984, 372]]) { p.box(x - 0.12, y - 0.12, Z, 0.24, 0.24, 2.6).cylZ(x, y, Z + 2.6, 0.4, 0.4, 8, 'l'); lampLight(x, y, Z + 5, 9); }
  // the causeway out from the promenade, on its rocks, and torches along it
  const { x0, x1, y1, z } = CASTLE.way, zs = (y: number) => 0.15 + (z - 0.15) * (t => t * t * (3 - 2 * t))(Math.max(0, Math.min(1, (y - 279) / 23))); landfall(rectPoly(x0 - 2.4, x1 + 2.4, 290, y1 + 2.4));
  for (let y = 279; y < y1; y += 4) { const e = Math.min(y1, y + 4), a = zs(y), b = zs(e); p.poly('deck', [W(x0, y, a), W(x1, y, a), W(x1, e, b), W(x0, e, b)]).poly('body', [W(x1, y, a), W(x1, e, b), W(x1 + 2.4, e, SEA_Z - 0.4), W(x1 + 2.4, y, SEA_Z - 0.4)]).poly('body', [W(x0, y, a), W(x0, e, b), W(x0 - 2.4, e, SEA_Z - 0.4), W(x0 - 2.4, y, SEA_Z - 0.4)]); for (const x of [x0, x1]) p.seg('line', W(x, y, a), W(x, e, b)); p.seg('detail', W(x0, y, a + 0.01), W(x1, y, a + 0.01)); if (y > 300) for (const x of [x0 + 0.1, x1 - 0.6]) if (x > x0 + 1 || y < GY - 7 || y > GY + 3) p.box(x, y, a, 0.5, 2.2, 0.9); for (let q = 0; q < 2; q++) p.seg('detail', W(x1 + 0.6, y + 1 + q * 2, a * 0.7), W(x1 + 1.5, y + 1.4 + q * 2, a * 0.3)); }
  p.poly('body', [W(x0, y1, z), W(x1, y1, z), W(x1 + 2.4, y1 + 2.4, SEA_Z - 0.4), W(x0 - 2.4, y1 + 2.4, SEA_Z - 0.4)]).seg('line', W(x0, y1, z), W(x1, y1, z));
  for (const y of [304, 324, 344, 377]) { p.box(x1 - 0.4, y - 0.12, z, 0.24, 0.24, 2.8).cylZ(x1 - 0.28, y, z + 2.8, 0.38, 0.4, 8, 'l'); lampLight(x1 - 0.3, y, z + 3, 8); } glint(WX1 + 6, GY + 7, Z + 12, 3, 0.7); glint(2002, 368, Z + 18, 4, 0.7);
  return p.build('castle');
}
// the drawbridge (hinged at the gate, local origin on its hinge, +x out to the causeway), its chains, the portcullis, the
// flag on the keep, and the trebuchet
export function buildDrawbridge() { const p = new Part(), L = CASTLE.bridge[1] - CASTLE.bridge[0]; p.box(0, -3.6, -0.35, L, 7.2, 0.35); for (let u = 0.8; u < L; u += 0.8) p.draw(TOP(0, 0, 0.02), [u, -3.6, u, 3.6], 'detail', 0.01); for (const s of [-1, 1]) p.box(0, s * 3.6 - 0.1, 0, L, 0.2, 0.25, 'k'); return p.build('drawbridge'); }
export function buildPortcullis() { const p = new Part(); for (let i = 0; i <= 8; i++) p.box(-0.06, -3.6 + i * 0.9 - 0.06, 0, 0.12, 0.12, 6, 'kb'); for (let j = 1; j < 7; j++) p.box(-0.05, -3.7, j * 0.85, 0.1, 7.4, 0.1, 'kb'); return p.build('portcullis'); }
export function buildBanner(w: number, h: number) { return Array.from({ length:4 }, (_, i) => { const p = new Part(), u0 = i * w / 4, u1 = (i + 1) * w / 4, q = [W(0, 0, 0), W(u1 - u0, 0, 0), W(u1 - u0, 0, -h), W(0, 0, -h)]; p.poly(i % 2 ? 'body' : 'kob', q); p.seg('line', q[0], q[1]).seg('line', q[3], q[2]); if (i === 3) p.seg('line', q[1], q[2]); return p.build('flag'); }); }
// the trebuchet (local: throws toward −x): its frame, and the arm with its counterweight, pivoting on the axle
export const TREB = { axle:7.4, long:10.5, short:3 };
export function buildTrebuchet() {
  const g = new THREE.Group(), p = new Part(), A = TREB.axle; for (const s of [-1.7, 1.7]) { beam(p, [-4, s, 0.4], [0, s, A], 0.4, 'n'); beam(p, [4, s, 0.4], [0, s, A], 0.4, 'n'); p.box(-6, s - 0.25, 0, 12, 0.5, 0.5); beam(p, [0, s, 0.4], [0, s, A], 0.3, 'n'); } for (const x of [-5, 0, 5]) p.box(x - 0.2, -2.2, 0, 0.4, 4.4, 0.45); p.cylY(0, -2, A, 0.22, 4, 8, 'k'); for (const x of [-5, 5]) for (const s of [-2.5, 2.2]) p.cylY(x, s, 0.7, 0.7, 0.3, 10, 'k'); g.add(p.build('frame'));
  const a = new Part(); beam(a, [0, 0, -TREB.short], [0, 0, TREB.long], 0.42, 'n'); a.box(-1.3, -1.2, -TREB.short - 2.4, 2.6, 2.4, 2.4, 'k'); a.seg('line', W(0, 0, TREB.long), W(-0.3, 0, TREB.long - 3.4)); const arm = a.build('arm'); arm.position.copy(W(0, 0, A)); g.add(arm);
  const s = new Part(); s.geo(new THREE.IcosahedronGeometry(0.55, 1), new THREE.Matrix4(), 'k'); const stone = s.build('stone'); const f = new Part(); for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; f.seg('live', W(0.6 * Math.cos(t), 0.6 * Math.sin(t), 0), W(2 * Math.cos(t), 2 * Math.sin(t), 2.4 + (i % 3))); } const splash = f.build('splash'); splash.visible = false; return { g, arm, stone, splash };
}
