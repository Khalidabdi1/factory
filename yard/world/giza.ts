import * as THREE from 'three';
import { FRONT, SIDE, TOP, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { lampLight } from '../kernel/light';
import { SEA_Z } from '../layout';
import { DESERT, GIZA } from '../isles';
import { landfall } from '../shore';
import { flat, lcg, offset, outline, skirt } from './isle';
import { palm } from './ground';

// ---- the Desert Isle ----
// The pyramids in courses, as they stand now their casing has gone (the second keeps its cap of it, the third some granite
// at its foot), three queens' pyramids and the tombs in rows beside the greatest; the Sphinx in its quarry at the end of
// the second's causeway; a camp, a dig, dunes. The Great Pyramid opens (while it is selected) on a section from north to
// south through its passages: down from the entrance, up again, the Grand Gallery, the queen's chamber under the apex and
// the king's above it, with the five low rooms that keep the weight off it.
const Z = GIZA.z;
type Pyr = { id: string, c: number[], b: number, h: number, n: number };
// one in courses; west: only the half west of its middle. cap: the share of its height still cased, smooth
function courses(p: Part, { c:[cx, cy], b, h, n }: Pyr, { half = false, cap = 0, foot = 0 } = {}) {
  const r = lcg(Math.round(cx)); const top = Math.round(n * (1 - cap));
  for (let i = 0; i < top; i++) { const z0 = Z + h * i / n, e = b * (1 - i / n), dz = h / n, tone = i < foot ? 'k' : 'n'; { const c: any = new Part(); c.box(cx - e, cy - e, z0, half ? e : 2 * e, 2 * e, dz, tone); if (i % 6 && i >= foot) { c.lines = { fine:c.lines.line }; } p.put(c, 0, 0); }   // (from far off only every sixth course is drawn)
    // the joints between blocks, here and there, on the faces the viewer sees
    for (let k = 0; k < (half ? 5 : 9) * (1 - i / n); k++) { const u = r() * 2 * e, v = r() * 2 * e, q = i < foot ? 'koline' : 'detail'; if (!half || u < e) p.seg(q, W(cx - e + u, cy + e + 0.03, z0), W(cx - e + u, cy + e + 0.03, z0 + dz)); if (!half) p.seg(q, W(cx + e + 0.03, cy - e + v, z0), W(cx + e + 0.03, cy - e + v, z0 + dz)); } }
  if (cap) { const e = b * cap * 1.06, z0 = Z + h * (1 - cap), A = W(cx, cy, Z + h), q = [[-e, -e], [half ? 0 : e, -e], [half ? 0 : e, e], [-e, e]].map(([x, y]) => W(cx + x, cy + y, z0)); q.forEach((a, i) => { const d = q[(i + 1) % 4]; if (half && i === 1) return; p.poly('snow', [a, d, A]).seg('line', a, d).seg('line', a, A); }); }
}
export function greatPyramid() { const p = new Part(); courses(p, GIZA.pyramids[0]); const [cx, cy] = GIZA.pyramids[0].c; p.fill2(FRONT(cx - 1.2, cy + GIZA.pyramids[0].b + 0.05, Z + 2.2), 0, 0, 2.4, 2.2, 'kob', 0.03); const g = new THREE.Group(); g.add(p.build('greatPyramid')); return g; }
export function greatPyramidCut() {
  const P = GIZA.pyramids[0], p = new Part(), [cx, cy] = P.c, { b, h, n } = P; courses(p, P, { half:true });
  // the section: its stepped edge, the courses across it, hatched toward the faces
  const S = SIDE(cx + 0.02, cy, Z), at = (north: number, z: number) => W(cx + 0.06, cy - north, Z + z);
  for (let i = 0; i < n; i++) { const e = b * (1 - i / n), z = h * i / n, dz = h / n; p.poly('deck', [at(-e, z), at(e, z), at(e, z + dz), at(-e, z + dz)]).seg('line', at(-e, z), at(-e, z + dz)).seg('line', at(e, z), at(e, z + dz)).seg('line', at(e, z + dz), at(b * (1 - (i + 1) / n), z + dz)).seg('line', at(-e, z + dz), at(-b * (1 - (i + 1) / n), z + dz)); p.seg('detail', at(-e, z), at(e, z));
    for (const s of [-1, 1]) for (let q = 0; q < 3; q++) p.seg('detail', at(s * (e - q * 1.1), z), at(s * (e - q * 1.1 - 0.9), z + dz)); }
  // the passages, from the survey, at six tenths
  const k = 0.609, run = (a: number[], c: number[], w: number) => { const [n0, z0] = a, [n1, z1] = c, L = Math.hypot(n1 - n0, z1 - z0), ox = -(z1 - z0) / L * w / 2, oz = (n1 - n0) / L * w / 2, q = [[n0 + ox, z0 + oz], [n1 + ox, z1 + oz], [n1 - ox, z1 - oz], [n0 - ox, z0 - oz]].map(([u, z]) => W(cx + 0.6, cy - u * k, Z + Math.max(0.05, z * k))); p.poly('kob', q); q.forEach((v, i) => p.seg('koline', v, q[(i + 1) % 4])); };
  const room = (n0: number, n1: number, z0: number, z1: number) => run([n0, (z0 + z1) / 2], [n1, (z0 + z1) / 2], z1 - z0), gable = (n0: number, n1: number, z: number, up: number) => { const q = [[n0, z], [n1, z], [(n0 + n1) / 2, z + up]].map(([u, v]) => W(cx + 0.6, cy - u * k, Z + v * k)); p.poly('kob', q); q.forEach((v, i) => p.seg('koline', v, q[(i + 1) % 3])); };
  run([101, 17], [70, 1.6], 2.4); run([77, 5], [42, 22], 2.4); run([42, 25.5], [1, 46], 8.6); run([42, 21.4], [3, 21.4], 2.4); room(3, -3, 20.6, 25); gable(4, -4, 25, 3); run([1, 43.6], [-7, 43.6], 2.2); room(-7, -14, 42.6, 49); for (let i = 0; i < 5; i++) room(-7, -14, 50.4 + i * 2.6, 51.8 + i * 2.6); gable(-6.4, -14.6, 63.4, 3.4);
  for (const [a, c] of [[[-7, 44], [68, 80]], [[-14, 44], [-64, 82]]]) p.seg('koline', W(cx + 0.62, cy - a[0] * k, Z + a[1] * k), W(cx + 0.62, cy - c[0] * k * 0.92, Z + c[1] * k * 0.92));
  const L = (u: number, z: number, s: string, a = 'middle') => { const w = s.length * 0.62 * 3.2 + 1.6; p.fill2(S, u * k - w / 2, -z * k - 3.3, w, 4.4, 'deck', 0.3).rect2(S, u * k - w / 2, -z * k - 3.3, w, 4.4, 'line', 0.32).text(S, s, u * k, -z * k, 3.2, 'ink', a, 0.34); }; L(34, 62, 'GRAND GALLERY'); L(-44, 44, 'KING'); L(-34, 19, 'QUEEN'); L(76, 34, 'WAY IN');
  // the footprint of the half taken away
  const E = [[cx, cy - b], [cx + b, cy - b], [cx + b, cy + b], [cx, cy + b]]; for (let i = 0; i < 3; i++) { const [ax, ay] = E[i], [bx, by] = E[i + 1], len = Math.hypot(bx - ax, by - ay); for (let u = 0; u < len; u += 5) p.seg('line', W(ax + (bx - ax) * u / len, ay + (by - ay) * u / len, Z + 0.05), W(ax + (bx - ax) * Math.min(1, (u + 3) / len), ay + (by - ay) * Math.min(1, (u + 3) / len), Z + 0.05)); }
  const g = new THREE.Group(); g.add(p.build('greatPyramidCut')); return g;
}
// the light show: bands of light on the two faces of each pyramid the viewer sees, bottom to top, a part each
export function showBands() {
  return GIZA.pyramids.map(({ c:[cx, cy], b, h, n }) => Array.from({ length:8 }, (_, i) => { const p = new Part(), o = h / n * 0.8, at = (f: number, s: number[]) => { const e = b * (1 - f) + 0.5; return W(cx + s[0] * e, cy + s[1] * e, Z + h * f + o * (f < 0.99 ? 1 : 0)); }, f0 = i / 8 + 0.012, f1 = (i + 1) / 8 - 0.012;
    for (const [s, t] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]]]) p.poly('livef', [at(f0, s), at(f0, t), at(f1, t), at(f1, s)]); const g = p.build('band'); g.visible = false; return g; }));
}

export function buildSphinx(p: Part) {
  // lying along x, looking east: haunches, back, the forepaws out in front, the head in its headcloth
  const [x, y] = GIZA.sphinx, z = GIZA.pitZ, ex = (pts: number[][], y0: number, d: number) => p.extrude(pts.map(([u, v]) => [x + u, y + y0, z + v]), [0, d, 0], 'n');
  ex([[-22, 0], [9, 0], [10, 5.5], [8, 8.4], [-2, 7.6], [-14, 8.2], [-20, 7], [-22.5, 3]], -4.2, 8.4); for (const s of [-1, 1]) { ex([[-21, 0], [-10, 0], [-9, 3], [-12, 6.6], [-18, 7], [-22, 4]], s > 0 ? 4.2 : -6.2, 2); ex([[6, 0], [24, 0], [24.6, 1.6], [23, 2.9], [8, 3.2]], s > 0 ? 2.4 : -5, 2.6); for (const d of [0.7, 1.5]) p.seg('detail', W(x + 24.62, y + (s > 0 ? 2.4 : -5) + d, z + 0.2), W(x + 23.4, y + (s > 0 ? 2.4 : -5) + d, z + 2.8)); }
  // the headcloth: wide at the shoulders, its lappets down the chest; the face; the brow
  p.extrude([[x + 4, y - 3.6, z + 7.4], [x + 4, y + 3.6, z + 7.4], [x + 4, y + 3.0, z + 13], [x + 4, y + 1.7, z + 15], [x + 4, y - 1.7, z + 15], [x + 4, y - 3.0, z + 13]], [4.6, 0, 0], 'n'); p.box(x + 8.4, y - 1.5, z + 8.8, 1.7, 3, 5.4); p.box(x + 8.6, y - 3.2, z + 6.8, 0.5, 1.3, 3.6).box(x + 8.6, y + 1.9, z + 6.8, 0.5, 1.3, 3.6);
  const F = SIDE(x + 10.12, y + 1.5, z + 14.2); p.draw(F, [0.5, 1.4, 1.2, 1.4, 1.8, 1.4, 2.5, 1.4, 1.5, 1.6, 1.5, 3, 1.2, 3.1, 1.8, 3.1, 0.8, 4, 2.2, 4], 'line', 0.03); p.fill2(F, 0.55, 1.6, 0.55, 0.4, 'kob', 0.02).fill2(F, 1.9, 1.6, 0.55, 0.4, 'kob', 0.02); for (let k = 0; k < 6; k++) p.seg('detail', W(x + 4 + k * 0.8, y + 3.62 - k * 0.0, z + 7.8), W(x + 4 + k * 0.8, y + 1.75, z + 14.9));
  // the stela between the paws, and the courses of its restored flank
  p.box(x + 11, y - 0.8, z, 0.5, 1.6, 3.4, 'k'); for (let v = 1.4; v < 6; v += 1.4) p.seg('detail', W(x - 9, y + 4.22, z + v), W(x + 9, y + 4.22, z + v));
}
export function buildGizaGround() {
  const p = new Part(), sh = DESERT.shore, r = lcg(31), [a, b, c, d] = GIZA.pit, hole = [[a, c], [b, c], [b, d], [a, d]];
  // the beach, and the land rising to the plateau in rings
  landfall(offset(sh, 2)); skirt(p, offset(sh, 6), SEA_Z - 0.3, sh, 0.7, 'sand'); let lo = sh, zl = 0.7; for (const w of [10, 20, 32, 45]) { const hi = offset(sh, -w), zh = 0.7 + (Z - 0.7) * (t => t * t * (3 - 2 * t))(Math.min(1, Math.max(0, (w - 4) / 40))); skirt(p, lo, zl, hi, zh, 'sand'); lo = hi; zl = zh; } flat(p, 'sand', lo, Z, [hole]);
  // dunes: crests that wander, a lee side in shade; ripples
  for (let i = 0; i < 26; i++) { const x = 1372 + r() * 380, y = 500 + r() * 290; if (DESERT.z(x, y) < Z - 0.4 || GIZA.pyramids.some(q => Math.abs(x - q.c[0]) < q.b + 22 && Math.abs(y - q.c[1]) < q.b + 14) || x > 1600 && y > 664 && y < 730 || Math.hypot(x - 1490, y - 752) < 34) continue;
    const L = 9 + r() * 12, H = 1.6 + r() * 2.2, n = 7; for (let k = 0; k < n; k++) { const f = (q: number) => { const u = q / n, s = Math.sin(u * Math.PI); return [x + (u - 0.5) * 2 * L, y + s * 5 - 2, H * s, s * 3.2]; }, [x0, y0, h0, w0] = f(k), [x1, y1, h1, w1] = f(k + 1);
      p.poly('sand', [W(x0, y0 - w0 * 1.6, Z), W(x1, y1 - w1 * 1.6, Z), W(x1, y1, Z + h1), W(x0, y0, Z + h0)]).poly('sand', [W(x0, y0, Z + h0), W(x1, y1, Z + h1), W(x1, y1 + w1, Z), W(x0, y0 + w0, Z)]).seg('detail', W(x0, y0, Z + h0 + 0.02), W(x1, y1, Z + h1 + 0.02)); } }
  for (let i = 0; i < 420; i++) { const x = 1360 + r() * 400, y = 486 + r() * 300, z = DESERT.z(x, y); if (z < 1 || x > a && x < b && y > c && y < d) continue; p.seg('detail', W(x, y, z + 0.05), W(x + 1.2, y + 0.3, z + 0.05)); }
  // the pyramids that do not open, the queens', the tombs in their streets
  courses(p, GIZA.pyramids[1], { cap:0.24 }); courses(p, GIZA.pyramids[2], { foot:4 }); for (let i = 0; i < 3; i++) courses(p, { id:'', c:[1738, 536 + i * 27], b:9.5, h:12, n:7 }); for (let i = 0; i < 2; i++) courses(p, { id:'', c:[1410 + i * 24, 750], b:8, h:10, n:5 });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = 1500 + i * 12.5, y = 506 + j * 11, w = 7 + r() * 2.5, l = 4.4 + r(); if (r() < 0.12) continue; p.box(x, y, Z, w, l, 1.6 + r() * 1.4); p.fill2(FRONT(x + w * 0.4, y + l + 0.02, Z + 1.4), 0, 0, 1, 1.4, 'kob', 0.01); }
  // the walls round each, the mortuary temple at the head of the causeway, the causeway, the valley temple at its foot
  for (const { c:[x, y], b:w } of GIZA.pyramids) outline(p, [[x - w - 6, y - w - 6], [x + w + 6, y - w - 6], [x + w + 6, y + w + 6], [x - w - 6, y + w + 6]], Z + 0.05, 'line');
  p.box(1592, 622, Z, 16, 22, 4.4); for (let i = 0; i < 5; i++) p.fill2(FRONT(1592, 644.02, Z + 3.8), 1.4 + i * 3, 0, 1.4, 3.8, 'glass', 0.01); { const A = [1608, 636], B = [1640, 722], q = 2.2, L = Math.hypot(32, 86), nx = 86 / L * q, ny = -32 / L * q; p.extrude([[A[0] - nx, A[1] - ny, Z], [B[0] - nx, B[1] - ny, Z], [B[0] + nx, B[1] + ny, Z], [A[0] + nx, A[1] + ny, Z]], [0, 0, 0.9], 'n'); }
  p.box(1640, 718, Z, 24, 20, 5.6).box(1643, 721, Z + 5.6, 18, 14, 0.4); for (let i = 0; i < 6; i++) { p.fill2(FRONT(1640, 738.02, Z + 4.6), 2 + i * 3.6, 0, 1.8, 4.6, 'glass', 0.01).rect2(FRONT(1640, 738.02, Z + 4.6), 2 + i * 3.6, 0, 1.8, 4.6, 'line', 0.02); p.fill2(SIDE(1664.02, 738, Z + 4.6), 1.6 + i * 3, 0, 1.4, 4.6, 'glass', 0.01); }
  // the Sphinx's quarry
  flat(p, 'sand', hole, GIZA.pitZ); hole.forEach((q, i) => { const s = hole[(i + 1) % 4]; p.poly('body', [W(q[0], q[1], GIZA.pitZ), W(s[0], s[1], GIZA.pitZ), W(s[0], s[1], Z), W(q[0], q[1], Z)]).seg('line', W(q[0], q[1], Z), W(s[0], s[1], Z)).seg('detail', W(q[0], q[1], GIZA.pitZ), W(s[0], s[1], GIZA.pitZ)); }); buildSphinx(p);
  // the way in for visitors from the landing in the south, a stand of seats for the show
  const T = TOP(0, 0, Z); for (let i = 0; i < 6; i++) p.box(1712 + i * 2.2, 690, Z, 2.2, 32, 0.5 + i * 0.5); for (let i = 0; i < 30; i++) p.draw(T, [1700, 742 + i, 1702, 742 + i], 'detail', 0.03);
  // the camp: tents, a fire, camels' trough, palms round a well; and the dig: a grid of squares, spoil, a sieve, a sunshade
  const [cx, cy] = GIZA.camp; for (const [dx, dy, s, k] of [[-14, -6, 1, 0], [-4, -11, 1.15, 1], [9, -9, 0.95, 0], [-15, 7, 0.9, 1]]) tent(p, cx + dx, cy + dy, 5.5 * s, 4 * s, k ? 'kob' : 'body');
  for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; p.box(cx + 1.1 * Math.cos(t) - 0.25, cy + 1.1 * Math.sin(t) - 0.25, Z, 0.5, 0.5, 0.3); } p.cylZ(cx, cy, Z, 0.5, 0.35, 6, 'l'); lampLight(cx, cy, Z + 4, 12);
  p.cylZ(cx + 18, cy + 5, Z, 1.5, 0.9, 12); for (const [dx, dy] of [[15, 2], [21, 4], [17, 9], [22, 9], [24, 1], [12, 8]]) palmHere(p, cx + dx, cy + dy, 0.8 + r() * 0.4);
  { const x = 1392, y = 640; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const dz = 0.05; p.fill2(TOP(x + i * 6, y + j * 6, Z + dz), 0, 0, 4.8, 4.8, (i + j) % 3 ? 'ground' : 'body', 0.01).rect2(TOP(x + i * 6, y + j * 6, Z + dz), 0, 0, 4.8, 4.8, 'line', 0.02); if ((i * 3 + j) % 4 === 0) p.box(x + i * 6 + 1.4, y + j * 6 + 1.4, Z, 1.8, 1.2, 0.5, 'k'); }
    for (const [dx, dy] of [[0, 0], [8, 0], [0, 6], [8, 6]]) p.box(x + 24 + dx, y + 2 + dy, Z, 0.15, 0.15, 2.8); p.poly('deck', [W(x + 23.6, y + 1.6, Z + 2.9), W(x + 32.6, y + 1.6, Z + 2.9), W(x + 32.6, y + 8.6, Z + 2.6), W(x + 23.6, y + 8.6, Z + 2.6)]).box(x + 26, y + 4, Z, 4, 1.6, 0.9); for (let i = 0; i < 4; i++) p.box(x + 26.3 + i, y + 4.4, Z + 0.9, 0.5, 0.6, 0.4, i % 2 ? 'k' : 'n'); }
  // the landing on the south shore
  p.box(1696, 780, SEA_Z - 0.3, 9, 28, 2.0); for (let y = 784; y < 806; y += 6) for (const x of [1696.3, 1704.3]) p.box(x, y, 1.7, 0.4, 0.4, 0.9); lampLight(1700, 800, 5, 9); p.box(1699.8, 803, 1.7, 0.3, 0.3, 3.2).box(1699.6, 802.8, 4.9, 0.7, 0.7, 0.4, 'l'); landfall([[1696, 780], [1705, 780], [1705, 808], [1696, 808]]);
  for (const [x, y] of [[1700, 728], [1706, 684], [1630, 742], [1668, 744]]) { p.box(x - 0.1, y - 0.1, Z, 0.2, 0.2, 3.4).box(x - 0.35, y - 0.35, Z + 3.4, 0.7, 0.7, 0.4, 'l'); lampLight(x, y, Z + 5, 8.5); }
  return p.build('desertIsle');
}
const palmHere = (p: Part, x: number, y: number, s: number) => palm(p, x, y, s, Z);
function tent(p: Part, x: number, y: number, w: number, d: number, k: string) {
  const a = W(x - w / 2, y - d / 2, Z + 0.4), b = W(x + w / 2, y - d / 2, Z + 0.4), c = W(x + w / 2, y + d / 2, Z + 1.0), e = W(x - w / 2, y + d / 2, Z + 1.0), r0 = W(x - w / 2 + 0.4, y - 0.3, Z + 2.6), r1 = W(x + w / 2 - 0.4, y - 0.3, Z + 2.6), ln = k === 'kob' ? 'koline' : 'line';
  p.poly(k, [a, b, r1, r0]).poly(k === 'kob' ? 'kod' : 'deck', [r0, r1, c, e]).poly(k, [b, c, r1]).poly(k, [a, e, r0]); for (const [s, t] of [[r0, r1], [r1, c], [c, e], [e, r0], [r1, b]]) p.seg(ln, s, t); for (const [s, dx, dy] of [[c, 1.4, 1.2], [e, -1.4, 1.2], [b, 1.4, -1.2]] as const) p.seg('detail', s, W(s.x + dx, s.z + dy, Z)); for (let i = 1; i < 4; i++) p.seg(ln, r0.clone().lerp(r1, i / 4), e.clone().lerp(c, i / 4)); }

// a camel (local: +x forward): its body one part, its legs in two pairs that swing against each other
export function buildCamel(rider: boolean, dark = false) {
  const g = new THREE.Group(), p = new Part(), t = dark ? 'kb' : 'nb'; p.extrude([[-0.95, 0, 1.35], [0.9, 0, 1.35], [1.0, 0, 1.9], [0.45, 0, 2.05], [0.05, 0, 2.6], [-0.3, 0, 2.5], [-0.6, 0, 2.05], [-1.05, 0, 1.9]].map(([x, , z]) => [x, -0.32, z]), [0, 0.64, 0], t);
  p.extrude([[0.85, 0, 1.7], [1.05, 0, 1.45], [1.6, 0, 1.95], [1.75, 0, 2.6], [1.5, 0, 2.6], [1.38, 0, 2.1]].map(([x, , z]) => [x, -0.12, z]), [0, 0.24, 0], t).box(1.45, -0.14, 2.5, 0.62, 0.28, 0.3, t); p.seg('line', W(-1.05, 0, 1.8), W(-1.3, 0, 1.1));
  if (rider) { p.box(-0.55, -0.4, 2.0, 1.0, 0.8, 0.22, dark ? 'nb' : 'kb').box(-0.14, -0.2, 2.6, 0.3, 0.4, 0.62, dark ? 'nb' : 'kb').box(-0.1, -0.13, 3.22, 0.24, 0.26, 0.28, dark ? 'kb' : 'nb'); for (const s of [-1, 1]) p.box(-0.06, s * 0.36 - 0.07, 1.7, 0.16, 0.14, 0.95, dark ? 'nb' : 'kb'); }
  else { for (const s of [-1, 1]) p.box(-0.6, s * 0.55 - 0.25, 1.5, 0.95, 0.5, 0.6, dark ? 'nb' : 'kb'); }
  g.add(p.build('camel')); const legs = [0, 1].map(k => { const l = new Part(); for (const [x, s] of [[0.72, k ? 1 : -1], [-0.8, k ? -1 : 1]]) l.box(x - 0.08, s * 0.22 - 0.08, -1.35, 0.16, 0.16, 1.4, t); const o = l.build('legs'); o.position.y = 1.35; g.add(o); return o; });
  return { g, legs };
}
