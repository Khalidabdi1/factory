import * as THREE from 'three';
import { FRONT, SIDE, TOP, W } from '../kernel/iso';
import { Part } from '../kernel/part';
import { lampLight } from '../kernel/light';
import { SEA_Z } from '../layout';
import { ACRO, TEMPLE_ROCK } from '../isles';
import { landfall, offsetTo, rectPoly, roundPoly } from '../shore';
import { beam } from '../models/works';
import { column, flat, lcg, offset, outline, skirt, spectator, temple } from './isle';

// ---- Temple Rock ----
// An acropolis after Athens': the rock walled round its top, a ramp up its west end to the gateway, the little temple of
// victory on the bastion beside it, the bronze goddess inside, the porch of the maidens on the north, and the great
// temple on the south side as it is now, its roof off and its middle blown out, the ends still up, and a crane at work
// inside it. In the rock's south side the theatre: twenty rows of seats round an orchestra, a wall of arches behind the stage.
const Z = ACRO.z, [CX, CY] = ACRO.theatre, [R0, R1] = ACRO.r;
const olive = (p: Part, x: number, y: number, z: number, s: number, r: () => number) => { p.box(x - 0.2, y - 0.2, z, 0.4, 0.4, 1.6 * s); p.geo(new THREE.IcosahedronGeometry(1.7 * s, 0), new THREE.Matrix4().makeRotationY(r() * 3).setPosition(W(x, y, z + 2.6 * s)), 'n'); };
export function buildAcropolis() {
  const p = new Part(), sh = TEMPLE_ROCK.shore, r = lcg(438), [x0, x1, y0, y1] = ACRO.top, C = [(x0 + x1) / 2, (y0 + y1) / 2], top = roundPoly(rectPoly(x0, x1, y0, y1), 22), foot = offset(top, 9), T = TOP(0, 0, Z);
  // the shore, the low ground round the foot of the rock
  landfall(offset(sh, 2)); const lo = offsetTo(sh, offset(sh, -7), [2272, 390]); skirt(p, offset(sh, 5), SEA_Z - 0.4, sh, 0.6, 'sand'); skirt(p, sh, 0.6, lo, 2, 'ground'); flat(p, 'ground', lo, 2); outline(p, sh, 0.6, 'detail');
  // the rock: crags up to the wall on it; the theatre's bowl is left out of its south side
  const inBowl = (x: number, y: number) => Math.hypot(x - CX, y - CY) < R1 + 1 && y < CY + 14, mid = foot.map((a, i) => { const k = 0.35 + 0.25 * r(); return [a[0] + (top[i][0] - a[0]) * k, a[1] + (top[i][1] - a[1]) * k]; }), zm = mid.map(() => 13 + r() * 7);
  top.forEach((_, i) => { const j = (i + 1) % top.length, A = foot[i], B = foot[j]; const n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 7));
    for (let q = 0; q < n; q++) { const l = (P: number[][], f: number) => [P[i][0] + (P[j][0] - P[i][0]) * f, P[i][1] + (P[j][1] - P[i][1]) * f], f0 = q / n, f1 = (q + 1) / n, a = l(foot, f0), b = l(foot, f1); if (inBowl((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 8)) continue;
      const wob = (f: number) => n < 2 ? 0 : Math.sin(f * 19 + i) * (f > 0 && f < 1 ? 1 : 0), m0 = l(mid, f0), m1 = l(mid, f1), z0 = zm[i] + (zm[j] - zm[i]) * f0 + 3 * wob(f0), z1 = zm[i] + (zm[j] - zm[i]) * f1 + 3 * wob(f1), t0 = l(top, f0), t1 = l(top, f1);
      p.poly('body', [W(a[0], a[1], 2), W(b[0], b[1], 2), W(m1[0], m1[1], z1), W(m0[0], m0[1], z0)]).poly('body', [W(m0[0], m0[1], z0), W(m1[0], m1[1], z1), W(t1[0], t1[1], Z - 5), W(t0[0], t0[1], Z - 5)]).seg('detail', W(a[0], a[1], 2), W(m0[0], m0[1], z0)).seg('detail', W(m0[0], m0[1], z0), W(m1[0], m1[1], z1)).seg('detail', W(m0[0], m0[1], z0), W(t0[0], t0[1], Z - 5));
      // the wall round the top, in courses, a buttress now and then
      p.poly('deck', [W(t0[0], t0[1], Z - 5), W(t1[0], t1[1], Z - 5), W(t1[0], t1[1], Z + 1), W(t0[0], t0[1], Z + 1)]); for (const z of [-5, -3, -1, 1]) p.seg(z === 1 || z === -5 ? 'line' : 'detail', W(t0[0], t0[1], Z + z), W(t1[0], t1[1], Z + z)); if (q % 2) p.seg('line', W(t0[0], t0[1], Z - 5), W(t0[0], t0[1], Z + 1)); } });
  // the flat top, notched where the bowl's rim comes through it
  const notch: number[][] = []; for (let i = 0; i <= 28; i++) { const a = Math.PI + i / 28 * Math.PI, q = [CX + (R1 + 1) * Math.cos(a), CY + (R1 + 1) * Math.sin(a)]; if (q[1] < y1 - 0.2) notch.push(q); }
  const ring = [...top]; const at = ring.findIndex((a, i) => { const b = ring[(i + 1) % ring.length]; return Math.abs(a[1] - y1) < 0.01 && Math.abs(b[1] - y1) < 0.01 && Math.abs(a[0] - b[0]) > 60; }); const dir = ring[(at + 1) % ring.length][0] > ring[at][0]; ring.splice(at + 1, 0, ...(dir ? notch : [...notch].reverse())); flat(p, 'ground', ring, Z);
  for (let i = 0; i < 90; i++) { const x = x0 + 8 + r() * (x1 - x0 - 16), y = y0 + 6 + r() * (y1 - y0 - 12); if (inBowl(x, y - 2)) continue; p.draw(T, [x, y, x + 1 + r() * 2, y + r()], 'detail', 0.03); }
  // ---- the great temple ----
  { const [x, y, w, d] = ACRO.parthenon, st = 0.9, nx = 17, ny = 8, H = 10.4, rc = 0.95, z = Z + 3 * st, m = 1.6; for (let i = 0; i < 3; i++) { const o = (2 - i) * 1.1; p.box(x - o, y - o, Z + i * st, w + 2 * o, d + 2 * o, st); }
    // (columns whole at the ends, stumps and gaps along the sides' middles, more of them on the south)
    const share = (i: number, j: number) => { const e = Math.min(i, nx - 1 - i); if (e < 4) return 1; if (j === 0) return e < 6 ? 1 : [0.5, 0.25, 0.7][i % 3]; return e < 5 ? 1 : [0.35, 0, 0.6, 0.2][i % 4]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (i && j && i < nx - 1 && j < ny - 1) continue; const k = share(i, j), cx = x + m + (w - 2 * m) * i / (nx - 1), cy = y + m + (d - 2 * m) * j / (ny - 1); if (k >= 1) column(p, cx, cy, z, rc, H, 10); else if (k > 0) p.cylZ(cx, cy, z, rc, H * k, 10); }
    // what is left of the beams over them, and of the two gable ends
    const zb = z + H, beamAt = (a: number, b: number, yy: number) => { p.box(x + a, yy, zb, b - a, 2.6, 1.6).box(x + a - 0.15, yy - 0.15, zb + 1.6, b - a + 0.3, 2.9, 1.4); for (let u = a + 0.6; u < b - 0.6; u += 2.1) p.draw(FRONT(x, yy + 2.76, zb + 3), [u, 0.1, u, 1.3, u + 0.5, 0.1, u + 0.5, 1.3], 'detail', 0.02); };
    beamAt(0, 19.6, y + d - 2.9); beamAt(w - 21, w, y + d - 2.9); beamAt(0, 28, y + 0.3); beamAt(w - 28, w, y + 0.3); for (const ex of [0.3, w - 2.9]) { p.box(x + ex, y, zb, 2.6, d, 1.6).box(x + ex - 0.15, y - 0.15, zb + 1.6, 2.9, d + 0.3, 1.4); if (ex > 1) for (let v = 1; v < d - 1; v += 2.1) p.draw(SIDE(x + ex + 2.76, y + d, zb + 3), [v, 0.1, v, 1.3, v + 0.5, 0.1, v + 0.5, 1.3], 'detail', 0.02);
      const g = [[0, 0], [d, 0], [d * 0.62, 2.9], [d * 0.5, 3.8], [d * 0.36, 2.8]].map(([v, h]) => [x + ex + 0.4, y + v, zb + 3 + h]); p.extrude(ex > 1 ? g : [g[0], [x + ex + 0.4, y + d * 0.3, zb + 3], [x + ex + 0.4, y + d * 0.3, zb + 5.2]], [1.8, 0, 0], 'n'); }
    // the inner walls, broken down in steps toward the middle; blocks laid out on the floor; the crane
    for (const yy of [y + 6.4, y + d - 7.8]) for (const [a, b, h] of [[9, 20, 9], [20, 25, 6], [25, 29, 3], [47, 52, 4], [52, 61, 8]]) p.box(x + a, yy, z, b - a, 1.4, h); p.box(x + 9, y + 6.4, z, 1.4, d - 12.8, 9).box(x + 59.6, y + 6.4, z, 1.4, d - 12.8, 8); for (let i = 0; i < 26; i++) p.box(x + 26 + r() * 20, y + 8 + r() * 14, z, 1 + r() * 1.6, 0.9 + r(), 0.5 + r() * 0.8);
    { const cx = x + 38, cy = y + 15; p.box(cx - 1.6, cy - 1.6, z, 3.2, 3.2, 1.4, 'k').box(cx - 0.4, cy - 0.4, z + 1.4, 0.8, 0.8, 17); beam(p, [cx - 5, cy, z + 18.4], [cx + 17, cy, z + 18.4], 0.6, 'n'); p.box(cx - 5.6, cy - 0.7, z + 17, 2, 1.4, 1.6, 'k').seg('line', W(cx, cy, z + 21), W(cx + 16, cy, z + 18.6)).seg('line', W(cx, cy, z + 21), W(cx - 5, cy, z + 18.6)).box(cx - 0.2, cy - 0.2, z + 18.4, 0.4, 0.4, 2.8).seg('line', W(cx + 12, cy, z + 18), W(cx + 12, cy, z + 6)).box(cx + 11.2, cy - 0.6, z + 4.6, 1.6, 1.2, 1.4, 'n'); }
    for (let i = 0; i < 7; i++) p.box(x + 5 + i * 9 + r() * 4, y + d + 5 + r() * 3, Z, 1.6 + r(), 1.2, 0.7 + r() * 0.6); }
  // ---- the porch of the maidens: a small temple with six of them holding up its south porch ----
  { const [x, y, w, d] = ACRO.erech; temple(p, x, y, Z, w, d, 11, 7, 4, { steps:2 }); const px = x + 3, py = y + d + 0.4; p.box(px, py, Z, 9, 5.4, 2.2).box(px - 0.3, py - 0.2, Z + 5.1, 9.6, 6, 1.1); for (const [dx, dy] of [[0.8, 4.6], [3.3, 4.6], [5.7, 4.6], [8.2, 4.6], [0.8, 1.6], [8.2, 1.6]]) { p.cylZ(px + dx, py + dy, Z + 2.2, 0.36, 1.7, 7, 'nb').box(px + dx - 0.34, py + dy - 0.24, Z + 3.7, 0.68, 0.48, 0.6, 'nb').cylZ(px + dx, py + dy, Z + 4.3, 0.2, 0.42, 7, 'nb').cylZ(px + dx, py + dy, Z + 4.72, 0.36, 0.38, 8, 'nb'); p.seg('detail', W(px + dx + 0.1, py + dy + 0.37, Z + 2.3), W(px + dx + 0.1, py + dy + 0.37, Z + 3.7)); } olive(p, x - 4, y + 7, Z, 1.1, r); }
  // ---- the gateway, the ramp up to it, the temple of victory, the bronze goddess ----
  { const [x, y, w, d] = ACRO.gate; temple(p, x, y + 5, Z, w, d - 10, 13, 4, 6, { steps:3, cella:false }); for (const yy of [y - 5, y + d - 6]) p.box(x + 2, yy, Z, w - 3, 11, 7).box(x + 1.6, yy - 0.4, Z + 7, w - 2.2, 11.8, 0.8); for (let i = 0; i < 4; i++) column(p, x + 1, y - 3.5 + i * 2.8, Z, 0.45, 7, 7);
    const [sx, sy] = ACRO.stair, L = x - sx, n = 34; for (let i = 0; i < n; i++) p.box(sx + L * i / n, sy - 6, 1.6, L / n, 12, 0.4 + (Z - 2) * (i + 1) / n); for (const s of [-1, 1]) p.extrude([[sx, sy + s * 6.6 - 0.6, 1.6], [x, sy + s * 6.6 - 0.6, 1.6], [x, sy + s * 6.6 - 0.6, Z + 0.9], [sx, sy + s * 6.6 - 0.6, 2.9]], [0, 1.2, 0], 'n');
    const [vx, vy, vw, vd] = ACRO.nike; temple(p, vx, vy, Z + 0.6, vw, vd, 7, 4, 3, { steps:2 }); p.box(vx - 2, vy - 2, Z, vw + 4, vd + 4, 0.6);
    const gx = 2238, gy = 382; p.box(gx - 1.6, gy - 1.6, Z, 3.2, 3.2, 2.6).cylZ(gx, gy, Z + 2.6, 0.95, 3.6, 8, 'k').box(gx - 0.8, gy - 1.1, Z + 5.8, 1.6, 2.2, 1.9, 'k').cylZ(gx, gy, Z + 7.7, 0.5, 1.0, 8, 'k').box(gx - 0.9, gy - 0.1, Z + 8.5, 1.8, 0.2, 0.8, 'k').box(gx + 0.6, gy + 1.2, Z + 2.6, 0.16, 0.16, 8.4, 'k').cylY(gx + 1, gy - 1.5, Z + 4.2, 1.3, 0.2, 12, 'k'); }
  // ---- the theatre ----
  const rows = 20, seg = 36, ang = (i: number) => Math.PI + i / seg * Math.PI, P2 = (rad: number, a: number, z: number) => W(CX + rad * Math.cos(a), CY + rad * Math.sin(a), z);
  for (let q = 0; q < rows; q++) { const ra = R0 + 2 + (R1 - R0 - 3) * q / rows, rb = R0 + 2 + (R1 - R0 - 3) * (q + 1) / rows, z0 = 3 + 17 * q / rows, z1 = 3 + 17 * (q + 1) / rows; for (let i = 0; i < seg; i++) { const a = ang(i), b = ang(i + 1), stair = i % 6 === 0; p.poly('body', [P2(ra, a, z0), P2(ra, b, z0), P2(ra, b, z1), P2(ra, a, z1)]).poly('deck', [P2(ra, a, z1), P2(ra, b, z1), P2(rb, b, z1), P2(rb, a, z1)]).seg(q === 10 ? 'line' : 'detail', P2(ra, a, z1), P2(ra, b, z1)); if (stair) p.seg('line', P2(ra, a + 0.014, z1), P2(rb, a + 0.014, z1)).seg('line', P2(ra, a - 0.014, z1), P2(rb, a - 0.014, z1)); } }
  for (let i = 0; i < seg; i++) p.poly('body', [P2(R1 - 1, ang(i), 20), P2(R1 - 1, ang(i + 1), 20), P2(R1 + 1, ang(i + 1), Z), P2(R1 + 1, ang(i), Z)]).seg('line', P2(R1 + 1, ang(i), Z), P2(R1 + 1, ang(i + 1), Z)); for (const s of [-1, 1]) { p.extrude([[CX + s * (R0 + 1), CY, 2], [CX + s * (R1 + 1), CY, 2], [CX + s * (R1 + 1), CY, 21], [CX + s * (R0 + 1), CY, 4.6]], [0, 1.6, 0], 'n'); }
  // the retaining walls either side out to the rock's foot
  for (const s of [-1, 1]) p.extrude([[CX + s * (R1 + 0.6), CY - 6, 2], [CX + s * (R1 + 9), CY - 6, 2], [CX + s * (R1 + 7), CY - 6, 16], [CX + s * (R1 + 0.6), CY - 6, Z]], [0, 7, 0], 'n');
  { const orch: number[][] = Array.from({ length:40 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [CX + R0 * Math.cos(a), CY + R0 * Math.sin(a)]; }); flat(p, 'sand', orch, 3.02); outline(p, orch, 3.03); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const x = CX - 9 + i * 2, y = CY - 9 + j * 2; if (Math.hypot(x + 1 - CX, y + 1 - CY) < R0 - 1.4 && (i + j) % 2) p.fill2(TOP(0, 0, 3.03), x, y, 2, 2, 'body', 0.005); }
    // the stage, and the wall behind it: low enough here to see over, three tiers of arches at its two ends
    p.box(CX - 18, CY + 10.4, 2, 36, 5.6, 2.2); for (const s of [-1, 1]) { const x = s < 0 ? CX - 30 : CX + 19; p.box(x, CY + 11, 2, 11, 5, 13); const F = FRONT(x, CY + 16, 15); for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) p.fill2(F, 1.2 + u * 3.3, 1.2 + v * 4.1, 1.9, 2.9, 'window', 0.02).rect2(F, 1.2 + u * 3.3, 1.2 + v * 4.1, 1.9, 2.9, 'line', 0.03); const S = SIDE(x + 11, CY + 16, 15); for (let v = 0; v < 3; v++) p.fill2(S, 1.6, 1.2 + v * 4.1, 1.8, 2.9, 'window', 0.02).rect2(S, 1.6, 1.2 + v * 4.1, 1.8, 2.9, 'line', 0.03); }
    for (let i = 0; i < 6; i++) column(p, CX - 15 + i * 6, CY + 15, 4.2, 0.4, 3.4, 7); for (const [x, y] of [[CX - 17, CY + 9], [CX + 17, CY + 9]]) { p.box(x - 0.2, y - 0.2, 2, 0.4, 0.4, 6).box(x - 0.9, y - 0.5, 8, 1.8, 0.8, 0.7, 'l'); } lampLight(CX, CY + 3, 12, 15); }
  // olives and cypresses on the low ground, lamps, the jetty
  for (let i = 0; i < 64; i++) { const a = r() * Math.PI * 2, k = 0.9 + r() * 0.04, q = [2272 + 124 * k * Math.cos(a), 390 + 80 * k * Math.sin(a)]; if (TEMPLE_ROCK.z(q[0], q[1]) > 2.3 || Math.abs(q[1] - 385) < 9 && q[0] < 2200 || Math.hypot(q[0] - CX, q[1] - CY) < 46) continue; olive(p, q[0], q[1], 1.9, 0.7 + r() * 0.4, r); }
  for (const [x, y] of [[2344, 344], [2352, 372], [2350, 402], [2210, 350], [2218, 414], [2200, 420], [2330, 414]]) olive(p, x, y, Z, 0.8 + r() * 0.4, r);
  for (const [x, y, z, q] of [[2262, 350, Z, 18], [2307, 352, Z + 6, 20], [2350, 366, Z, 18], [2307, 392, Z, 16], [2222, 384, Z, 14], [2236, 362, Z, 12], [2168, 395, 6, 9], [2150, 377, 3, 8]]) { lampLight(x, y, z + 8, q); p.box(x - 0.2, y + (z === Z ? 0 : -0.2), z === Z + 6 ? Z : z, 0.4, 0.4, 0.8, 'l'); }
  p.box(2128, 380, SEA_Z - 0.3, 26, 8, 2); landfall(rectPoly(2126, 2156, 379, 389)); for (let x = 2130; x < 2152; x += 6) for (const y of [380.3, 387.3]) p.box(x, y, 1.7, 0.4, 0.4, 0.9);
  return p.build('templeRock');
}
export function theatreCrowd() { const p = new Part(), r = lcg(5); for (let q = 0; q < 20; q++) { const rad = R0 + 2.6 + (R1 - R0 - 3) * q / 20, z = 3 + 17 * (q + 1) / 20, n = Math.floor(Math.PI * rad / 1.15); for (let i = 0; i < n; i++) { const a = Math.PI + (i + 0.5) / n * Math.PI; if (r() > 0.68) continue; spectator(p, CX + rad * Math.cos(a), CY + rad * Math.sin(a), z, r() < 0.4, 0.95); } } return p.build('theatreCrowd'); }
