import * as THREE from 'three';
import { FRONT, SIDE, TOP, W } from '../kernel/iso';
import { Part, v3 } from '../kernel/part';
import { painted, wearing } from '../kernel/paint';
import { glint, lampLight } from '../kernel/light';
import { SEA_Z } from '../layout';
import { ROMA, ROME } from '../isles';
import { landZ } from '../land';
import { landfall, rectPoly } from '../shore';
import { beam } from '../models/works';
import { column, flat, lcg, offset, outline, oval, ringLine, shoreline, skirt, spectator, temple } from './isle';

// ---- Isola Romana ----
// The Colosseum as it was the year it opened, AD 80, and as it stands today: the same plan either way, an oval of
// eighty bays, 188 m by 156 and 48 high. In AD 80 all four storeys run right round it, statues in the arches, the seats
// full, ropes from the masts round its rim holding the awning out over them, the arena sanded. Opened (while it is
// selected) its near half is taken away: the seats on their vaults in section, and half the arena's floor off the
// passages and lifts under it. Today only the north side's outer wall still stands to its height; the rest is down to
// the ring inside it, the seats are gone from the walls that carried them, and the arena is open to the passages.
// On the terrace south of it a temple, a portico and an arch; steps down to the harbour, its warehouses and market, two
// moles and the lighthouse on the end of one. The aqueduct that feeds it all comes across the strait from Harrow Ridge.
const [CX, CY] = ROME.c, { a:A, b:B, z1:Z1, z0:Z0 } = ROME, [AA, AB] = ROME.arena, N = 80, TAU = Math.PI * 2;
const STOREY = [[0, 10.6], [10.6, 22.4], [22.4, 34.0], [34.0, 48.0]];
const at = (i: number, inset = 0): [number, number] => { const t = i / N * TAU; return [CX + (A - inset) * Math.cos(t), CY + (B - inset) * Math.sin(t)]; };
// how far round from the viewer's side a bay faces (the camera stands to the south-east): 1 straight at it, −1 away
const facing = (i: number) => Math.cos((i + 0.5) / N * TAU - Math.PI / 4);

// a wall from P to Q with an arch through it: the face round the opening, its reveal going back to P2–Q2, and what is seen
// at the back of it (lit after dark), between heights z0 and z1. w is the opening's share of the bay
export function archBay(p: Part, P: number[], Q: number[], P2: number[], Q2: number[], z0: number, z1: number, { w = 0.62, sill = 0, back = 'window' as string | null, crown = 0.86, k = 'body', lines = true } = {}) {
  const at = (u: number, z: number, d = 0) => { const x = P[0] + (Q[0] - P[0]) * u, y = P[1] + (Q[1] - P[1]) * u, x2 = P2[0] + (Q2[0] - P2[0]) * u, y2 = P2[1] + (Q2[1] - P2[1]) * u; return W(x + (x2 - x) * d, y + (y2 - y) * d, z); };
  const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), u0 = (1 - w) / 2, u1 = 1 - u0, H = z1 - z0, zs = z0 + sill, r = w * L / 2, zc = Math.min(z0 + H * crown, z1 - 0.3), sp = Math.max(zs + 0.2, zc - r), rz = zc - sp, n = 6;
  p.poly(k, [at(0, z0), at(u0, z0), at(u0, z1), at(0, z1)]).poly(k, [at(u1, z0), at(1, z0), at(1, z1), at(u1, z1)]);
  if (sill) p.poly(k, [at(u0, z0), at(u1, z0), at(u1, zs), at(u0, zs)]);
  const arc = (j: number) => { const t = Math.PI * (1 - j / n); return [0.5 + w / 2 * Math.cos(t), sp + rz * Math.sin(t)]; };
  for (let j = 0; j < n; j++) { const [ua, za] = arc(j), [ub, zb] = arc(j + 1); p.poly(k, [at(ua, za), at(ub, zb), at(ub, z1), at(ua, z1)]).poly(k, [at(ua, za), at(ub, zb), at(ub, zb, 1), at(ua, za, 1)]); if (lines) p.seg('line', at(ua, za), at(ub, zb)); }
  p.poly(k, [at(u0, zs), at(u0, sp), at(u0, sp, 1), at(u0, zs, 1)]).poly(k, [at(u1, zs), at(u1, sp), at(u1, sp, 1), at(u1, zs, 1)]).poly('deck', [at(u0, zs), at(u1, zs), at(u1, zs, 1), at(u0, zs, 1)]);
  if (back) p.poly(back, [at(u0, zs, 1), at(u1, zs, 1), at(u1, zc, 1), at(u0, zc, 1)]);
  if (lines) p.seg('line', at(u0, zs), at(u0, sp)).seg('line', at(u1, zs), at(u1, sp)).seg('line', at(u0, zs), at(u1, zs));
}

// the outer wall's bays: three storeys of arches between half-columns, the attic with its windows, corbels and masts
function outerWall(p: Part, keep: (i: number) => boolean, full = true) {
  for (let i = 0; i < N; i++) { if (!keep(i)) continue;
    const P = at(i), Q = at(i + 1), P2 = at(i, 3.4), Q2 = at(i + 1, 3.4);
    for (let s = 0; s < 3; s++) { const [a, b] = STOREY[s]; archBay(p, P, Q, P2, Q2, Z1 + a, Z1 + b - 1.2, { sill:s ? 1.1 : 0, back:full ? 'window' : null });
      p.poly('body', [W(...P, Z1 + b - 1.2), W(...Q, Z1 + b - 1.2), W(...Q, Z1 + b), W(...P, Z1 + b)]);
      for (const z of [b - 1.2, b]) p.seg('line', W(...P, Z1 + z), W(...Q, Z1 + z));
      // (the half-column on each pier: two lines close together)
      const h = 0.045, x = (u: number) => [P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u] as const; for (const u of [h, 1 - h]) p.seg('detail', W(...x(u), Z1 + a), W(...x(u), Z1 + b - 1.2));
      // a statue in each arch of the second and third storeys
      if (full && s) { const m = x(0.5), q = [(P2[0] + Q2[0]) / 2, (P2[1] + Q2[1]) / 2], mx = m[0] * 0.7 + q[0] * 0.3, my = m[1] * 0.7 + q[1] * 0.3; if (facing(i) > -0.1) p.box(mx - 0.45, my - 0.45, Z1 + a + 1.1, 0.9, 0.9, 0.7, 'n', { lines:false }).box(mx - 0.28, my - 0.28, Z1 + a + 1.8, 0.56, 0.56, 2.3, 'kb', { lines:false }); } }
    const [a, b] = STOREY[3], F = [W(...P, Z1 + a), W(...Q, Z1 + a), W(...Q, Z1 + b), W(...P, Z1 + b)]; p.poly('body', F);
    p.seg('line', F[3], F[2]).seg('detail', W(...P, Z1 + a), W(...P, Z1 + b)).seg('detail', W(...P, Z1 + b - 1.4), W(...Q, Z1 + b - 1.4)).seg('detail', W(...P, Z1 + b - 5), W(...Q, Z1 + b - 5));
    if (i % 2) { const e = 0.012, w = (u: number, z: number) => W(CX + (P[0] + (Q[0] - P[0]) * u - CX) * (1 + e / 8), CY + (P[1] + (Q[1] - P[1]) * u - CY) * (1 + e / 8), Z1 + z); p.poly('window', [w(0.38, a + 3.4), w(0.62, a + 3.4), w(0.62, a + 6), w(0.38, a + 6)]); for (const [u, z, u2, z2] of [[0.38, 3.4, 0.62, 3.4], [0.62, 3.4, 0.62, 6], [0.62, 6, 0.38, 6], [0.38, 6, 0.38, 3.4]]) p.seg('line', w(u, a + z), w(u2, a + z2)); }
    // its top, and the inner face down to the gallery
    p.poly('deck', [W(...P, Z1 + b), W(...Q, Z1 + b), W(...Q2, Z1 + b), W(...P2, Z1 + b)]).poly('body', [W(...P2, Z1 + b), W(...Q2, Z1 + b), W(...Q2, Z1 + 34), W(...P2, Z1 + 34)]).seg('line', W(...P2, Z1 + b), W(...Q2, Z1 + b));
    for (let z = 36.5; z < b; z += 3) p.seg('detail', W(...P2, Z1 + z), W(...Q2, Z1 + z));
    // the masts that carry the awning's ropes, standing on corbels
    if (full) p.seg('line', W(...P, Z1 + b - 4.6), W(CX + (P[0] - CX) * 1.012, CY + (P[1] - CY) * 1.012, Z1 + b + 5));
  }
}
// the seats: [inner edge, outer edge (0 at the arena, 1 at the gallery wall), foot, top, rows] of each tier
const TIERS = [[0, 0.3, 3.6, 12.2, 8], [0.33, 0.62, 13.8, 22.8, 9], [0.67, 0.88, 26.6, 34.4, 7]];
const seat = (k: number, t: number): [number, number] => { const a = AA + 2.6 + (A - 7.5 - AA) * k, b = AB + 2.6 + (B - 7.5 - AB) * k; return [CX + a * Math.cos(t), CY + b * Math.sin(t)]; };
function cavea(p: Part, keep: (i: number) => boolean) {
  for (let i = 0; i < N; i++) { if (!keep(i)) continue; const s = i / N * TAU, t = (i + 1) / N * TAU, m = (s + t) / 2;
    const band = (k0: number, z0: number, k1: number, z1: number, key: string) => { p.poly(key, [W(...seat(k0, s), Z1 + z0), W(...seat(k0, t), Z1 + z0), W(...seat(k1, t), Z1 + z1), W(...seat(k1, s), Z1 + z1)]); };
    const line = (k: number, z: number, key: string) => p.seg(key, W(...seat(k, s), Z1 + z), W(...seat(k, t), Z1 + z));
    band(0, 0, 0, 3.6, 'body'); line(0, 3.6, 'line'); line(0, 0, 'line');
    let pk = 0, pz = 3.6;
    TIERS.forEach(([k0, k1, z0, z1, rows]) => {
      if (k0 > pk) { band(pk, pz, k0, pz, 'deck'); band(k0, pz, k0, z0, 'body'); line(k0, z0, 'line'); line(k0, pz, 'detail'); if (i % 4 === 2) p.poly('window', [W(...seat(k0 - 0.002, s * 0.7 + t * 0.3), Z1 + pz), W(...seat(k0 - 0.002, s * 0.3 + t * 0.7), Z1 + pz), W(...seat(k0 - 0.002, s * 0.3 + t * 0.7), Z1 + Math.min(z0, pz + 2)), W(...seat(k0 - 0.002, s * 0.7 + t * 0.3), Z1 + Math.min(z0, pz + 2))]); }
      band(k0, z0, k1, z1, 'deck'); for (let r = 1; r <= rows; r++) line(k0 + (k1 - k0) * r / rows, z0 + (z1 - z0) * r / rows, r === rows ? 'line' : 'detail');
      if (i % 5 === 0) for (const d of [0, 0.012]) p.seg('line', W(...seat(k0, s + d), Z1 + z0 + 0.03), W(...seat(k1, s + d), Z1 + z1 + 0.03));
      pk = k1; pz = z1; });
    // the gallery at the top: a floor behind the last row, its columns
    band(pk, pz, 1, pz, 'deck'); const [gx, gy] = seat(0.915, m); if (i % 2) p.cylZ(gx, gy, Z1 + pz, 0.4, 8.2, 6); p.seg('line', W(...seat(0.915, s), Z1 + pz + 8.2), W(...seat(0.915, t), Z1 + pz + 8.2));
  }
}
export function caveaCrowd(keep: (i: number) => boolean) {
  const p = new Part(), r = lcg(80);
  for (const [k0, k1, z0, z1, rows] of TIERS) for (let q = 0; q < rows; q++) { const k = k0 + (k1 - k0) * (q + 0.62) / rows, z = Z1 + z0 + (z1 - z0) * (q + 0.35) / rows, n = Math.round(TAU * (AA + (A - AA) * k * 0.9) / 1.5);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, f = r(), g = r(); if (!keep(Math.floor(t / TAU * N)) || f > 0.72) continue; spectator(p, ...seat(k, t), z, g < (z0 > 20 ? 0.55 : 0.25), 1.05); } }
  return p.build('crowd');
}
// the arena: its sand, or the passages under it (y from v0 to v1 across it)
const pitZ = Z1 - 5.4, half = (v: number) => AA * Math.sqrt(Math.max(0, 1 - (v / AB) ** 2));
function sandFloor(p: Part, south = true) {
  const e = oval(CX, CY, AA + 2.4, AB + 2.4, 72), pts = south ? e : e.filter(([, y]) => y <= CY + 0.01); flat(p, 'sand', pts, Z1 + 0.02); if (!south) { p.box(CX - AA - 2, CY - 0.4, Z1 - 0.7, 2 * AA + 4, 0.8, 0.72); }
  const r = lcg(7); for (let i = 0; i < 190; i++) { const t = r() * TAU, k = Math.sqrt(r()) * 0.95, x = CX + AA * k * Math.cos(t), y = CY + AB * k * Math.sin(t); if (south || y < CY - 1) p.seg('detail', W(x, y, Z1 + 0.05), W(x + 0.7, y + 0.2, Z1 + 0.05)); }
}
function underArena(p: Part, v0: number) {
  // the pit, its wall, and the long walls the floor stood on: curved ones round the edge, straight ones down the middle
  const e = oval(CX, CY, AA + 2.4, AB + 2.4, 72); flat(p, 'ground', e, pitZ); e.forEach((a, i) => { const b = e[(i + 1) % 72]; if (a[1] < v0 + CY - 2) return; p.poly('body', [W(a[0], a[1], pitZ), W(b[0], b[1], pitZ), W(b[0], b[1], Z1), W(a[0], a[1], Z1)]); });
  for (const v of [-18.5, -14.5, -10.5, -6.5, -2.6, 2.6, 6.5, 10.5, 14.5, 18.5]) { if (v < v0) continue; const h = half(v) - 2.5; if (h < 4) continue;
    // each wall in lengths, a doorway between
    const n = Math.max(1, Math.round(h * 2 / 9)), L = h * 2 / n; for (let i = 0; i < n; i++) { p.box(CX - h + i * L, CY + v - 0.45, pitZ, L - 1.5, 0.9, 5.0 - (i * 5 + v * 3) % 3 * 0.35, 'n'); } }
  ringLine(p, CX, CY, AA + 2.4, AB + 2.4, Z1 + 0.02, 'line', 72);
}
// the ropes from the masts to the oval ring over the arena, and the strips of awning hung on the far side of them
function awning(p: Part) {
  const [ra, rb, rz] = [AA * 0.62, AB * 0.62, Z1 + 42]; ringLine(p, CX, CY, ra, rb, rz, 'line', 60);
  for (let i = 0; i < N; i++) { const t = i / N * TAU, o = W(CX + (A - 1) * Math.cos(t), CY + (B - 1) * Math.sin(t), Z1 + 52), q = W(CX + ra * Math.cos(t), CY + rb * Math.sin(t), rz); if (i % 2 === 0) p.seg('detail', o, q);
    if (facing(i) < -0.12) { const t2 = (i + 1) / N * TAU, o2 = W(CX + (A - 1) * Math.cos(t2), CY + (B - 1) * Math.sin(t2), Z1 + 52), q2 = W(CX + ra * Math.cos(t2), CY + rb * Math.sin(t2), rz), f = 0.3;
      const c = [o, o2, o2.clone().lerp(q2, f), o.clone().lerp(q, f)]; p.poly(i % 4 < 2 ? 'deck' : 'kod', c); p.seg('line', c[2], c[3]); } }
}
export function emperorBox(p: Part) {   // on the short axis, on the far side: a dais out over the podium, a canopy on four posts
  const [x, y] = seat(0, -Math.PI / 2), z = Z1 + 3.6; p.box(x - 6, y - 5, Z1, 12, 6.2, 3.9).box(x - 6, y - 5.4, z + 6, 12, 5.6, 0.3, 'k');
  for (const dx of [-5.8, 5.5]) for (const dy of [-5, -0.2]) p.box(x + dx, y + dy, z + 0.3, 0.3, 0.3, 5.7); for (let i = 0; i < 6; i++) p.fill2(FRONT(x - 6, y + 1.22, z + 0.2), i * 2 + 0.1, 0, 0.9, 2.6, 'kob', 0.01);
  p.box(x - 0.6, y - 3.4, z + 0.3, 1.2, 1.1, 1.0, 'k'); spectator(p, x, y - 2.9, z + 1.0, true, 1.3); for (const dx of [-3, -1.8, 1.8, 3]) spectator(p, x + dx, y - 2.4, z + 0.6, dx > 0, 1.2);
}
const gates = (p: Part) => { for (const [t, s] of [[0, 1], [Math.PI, -1]]) { const [x, y] = seat(0, t); p.box(x - 0.4, y - 2.6, Z1, 0.8, 5.2, 3.9, 'n'); p.fill2(SIDE(x + (s > 0 ? -0.42 : 0.42), y + 1.9, Z1 + 3.4), 0, 0, 3.8, 3.4, 'kob', s > 0 ? -0.02 : -0.02); } };

export const NEAR = (i: number) => facing(i) > 0.12;
export function colosseum80() {
  const p = new Part(); outerWall(p, () => true); cavea(p, () => true); sandFloor(p); awning(p); emperorBox(p); gates(p);
  const g = new THREE.Group(); g.add(p.build('colosseum80')); return g;
}
// opened: the near half gone down to its footings, the two ends of what is left hatched, half the floor off
export function colosseumCut() {
  const p = new Part(), keep = (i: number) => !NEAR(i); outerWall(p, keep); cavea(p, keep); sandFloor(p, false); underArena(p, 0); emperorBox(p); gates(p);
  const idx = Array.from({ length:N }, (_, i) => i), ends = idx.filter(i => NEAR(i) && !NEAR((i + N - 1) % N)).concat(idx.filter(i => !NEAR(i) && NEAR((i + N - 1) % N)));
  for (const i of ends) { const t = i / N * TAU, R = (k: number, z: number) => W(...seat(k, t), Z1 + z), prof: THREE.Vector3[] = [R(0, 0), R(0, 3.6)];
    for (const [k0, k1, z0, z1] of TIERS) prof.push(R(k0, z0), R(k1, z1)); prof.push(R(1, 34.4), W(...at(i, 3.4), Z1 + 34.4), W(...at(i, 3.4), Z1 + 48), W(...at(i), Z1 + 48), W(...at(i), Z1));
    for (let q = 1; q < prof.length - 1; q++) { const a = prof[q], b = prof[q + 1], f = (v: THREE.Vector3) => { const o = v.clone(); o.y = Z1; return o; }; p.poly('deck', [f(a), f(b), b, a]); p.seg('line', a, b); }
    // the vaults under the seats, a passage at each level
    for (const [k, z, w, h] of [[0.16, 0, 0.05, 4.2], [0.4, 0, 0.06, 6], [0.58, 0, 0.06, 7], [0.78, 0, 0.07, 8.5], [0.93, 0, 0.05, 8.5], [0.58, 11.6, 0.05, 6], [0.78, 11.6, 0.07, 8], [0.93, 11.6, 0.05, 8], [0.82, 23.6, 0.06, 5], [0.94, 23.6, 0.04, 7]]) {
      const pts: THREE.Vector3[] = [R(k - w / 2, z), R(k - w / 2, z + h * 0.6)]; for (let j = 1; j < 6; j++) { const c = Math.PI * (1 - j / 6); pts.push(R(k + w / 2 * Math.cos(c), z + h * 0.6 + h * 0.4 * Math.sin(c))); } pts.push(R(k + w / 2, z + h * 0.6), R(k + w / 2, z));
      const e = v3(-Math.sin(t), 0, Math.cos(t)).multiplyScalar(NEAR(i) ? 0.08 : -0.08), q = pts.map(v => v.clone().add(e)); p.poly('kob', q); q.forEach((v, j) => p.seg('koline', v, q[(j + 1) % q.length])); } }
  // the footings of what was taken away: the rings of piers cut low, hatched
  for (let i = 0; i < N; i++) { if (!NEAR(i)) continue; const P = at(i), Q = at(i + 1);
    for (const [k0, k1] of [[0, 3.4], [6.5, 9], [13, 15.4]]) { const a0 = at(i + 0.1, k0), b0 = at(i + 0.5, k0), a1 = at(i + 0.1, k1), b1 = at(i + 0.5, k1), z = Z1 + 1.1; p.poly('deck', [W(...a0, z), W(...b0, z), W(...b1, z), W(...a1, z)]).poly('body', [W(...a0, Z1), W(...b0, Z1), W(...b0, z), W(...a0, z)]).poly('body', [W(...b0, Z1), W(...b1, Z1), W(...b1, z), W(...b0, z)]).poly('body', [W(...a0, Z1), W(...a1, Z1), W(...a1, z), W(...a0, z)]);
      p.seg('line', W(...a0, z), W(...b0, z)).seg('line', W(...a1, z), W(...b1, z)).seg('line', W(...a0, z), W(...a1, z)).seg('line', W(...b0, z), W(...b1, z)).seg('detail', W(...a0, z + 0.01), W(...b1, z + 0.01)); }
    p.seg('detail', W(...P, Z1 + 0.05), W(...at(i, 34), Z1 + 0.05)); if (i % 2) for (let z = 0; z < 1; z++) p.seg('detail', W(...P, Z1 + 48), W(...at(i + 0.5), Z1 + 48)); }
  { const s = [0, 1, 2, 3].map(q => q / 4); for (let i = 0; i < N; i++) if (NEAR(i) && NEAR(i + 1 - 1)) for (const u of s) p.seg('detail', W(...seat(0, (i + u) / N * TAU), Z1 + 0.04), W(...seat(0, (i + u + 0.14) / N * TAU), Z1 + 0.04)); }
  const g = new THREE.Group(); g.add(p.build('colosseumCut')); return g;
}
// today: the north side's outer wall to its full height, shored up at its ends; the inner ring, two storeys and broken
// along the top, all round; the walls that carried the seats, raking down to the arena; a corner of seats put back
export function colosseumNow() {
  const p = new Part(), r = lcg(1749), stands = (i: number) => i >= 42 && i <= 74;
  outerWall(p, stands, false);
  for (const i of [42, 75]) { const P = at(i), P2 = at(i, 5), s = i === 42 ? -1 : 1, O = at(i + s * 2.4), O2 = at(i + s * 2.4, 5); p.poly('body', [W(...P, Z1), W(...P, Z1 + 44), W(...O, Z1)]).poly('body', [W(...P2, Z1), W(...P2, Z1 + 44), W(...O2, Z1)]).poly('deck', [W(...P, Z1 + 44), W(...P2, Z1 + 44), W(...O2, Z1), W(...O, Z1)]);
    for (let k = 0; k <= 10; k++) { const f = k / 10, z = Z1 + 44 * (1 - f), a = [P[0] + (O[0] - P[0]) * f, P[1] + (O[1] - P[1]) * f], b = [P2[0] + (O2[0] - P2[0]) * f, P2[1] + (O2[1] - P2[1]) * f]; p.seg('detail', W(a[0], a[1], z), W(b[0], b[1], z)); } p.seg('line', W(...P, Z1 + 44), W(...O, Z1)).seg('line', W(...P2, Z1 + 44), W(...O2, Z1)).seg('line', W(...P, Z1), W(...P, Z1 + 44)); }
  const ring = 13, top = (i: number) => stands(i) ? 32 : 19 + 7 * Math.abs(Math.sin(i * 0.9)) * (0.5 + r() * 0.5) + (i > 20 && i < 26 ? 5 : 0), T = Array.from({ length:N }, (_, i) => top(i));
  for (let i = 0; i < N; i++) { const P = at(i, ring), Q = at(i + 1, ring), P2 = at(i, ring + 2.6), Q2 = at(i + 1, ring + 2.6), h = T[i];
    archBay(p, P, Q, P2, Q2, Z1, Z1 + 10.6, { back:null, w:0.66 }); p.seg('line', W(...P, Z1 + 10.6), W(...Q, Z1 + 10.6)); archBay(p, P, Q, P2, Q2, Z1 + 10.6, Z1 + Math.max(19.2, h), { back:null, w:0.66, sill:0.9, crown:Math.min(0.86, 8.4 / (Math.max(19.2, h) - 10.6)) });
    const H = Z1 + Math.max(19.2, h), H2 = Z1 + Math.max(19.2, T[(i + 1) % N]); p.poly('deck', [W(...P, H), W(...Q, H), W(...Q2, H), W(...P2, H)]).seg('line', W(...P, H), W(...Q, H)).seg('line', W(...P2, H), W(...Q2, H)).seg('line', W(...Q, H), W(...Q, H2));
    // the raking walls, stepped where the stone went
    const t = i / N * TAU, k0 = 0.02, k1 = 0.8, zt = Math.max(10, h - 4), f = (k: number) => Math.min(zt, 2.2 + 24 * ((k - k0) / (k1 - k0)) ** 1.15 * (0.78 + 0.22 * Math.sin(i * 2.3 + k * 9)));
    const ks = [0, 0.2, 0.4, 0.6, 0.8, 1].map(q => k0 + (k1 - k0) * q); for (let q = 0; q < 5; q++) { const a = seat(ks[q], t), b = seat(ks[q + 1], t), za = Z1 + f(ks[q]), zb = Z1 + f(ks[q + 1]); p.poly('body', [W(...a, Z1), W(...b, Z1), W(...b, zb), W(...a, za)]).seg('line', W(...a, za), W(...b, zb)); }
    const s2 = seat(ks[5], t); p.seg('detail', W(...s2, Z1 + 0.1), W(...s2, Z1 + f(ks[5])));
    // vaults still over some of the passages between them
    if (r() < 0.6) { const t2 = (i + 1) / N * TAU, q = 1 + Math.floor(r() * 3), z = Z1 + Math.min(f(ks[q]), 12) * 0.86; p.poly('deck', [W(...seat(ks[q], t), z), W(...seat(ks[q], t2), z), W(...seat(ks[q + 1], t2), z + 3), W(...seat(ks[q + 1], t), z + 3)]).seg('detail', W(...seat(ks[q], t), z), W(...seat(ks[q], t2), z)); } }
  // the podium's line, the seats put back at the east end, the arena with a third of its floor laid again
  ringLine(p, CX, CY, AA + 2.6, AB + 2.6, Z1 + 2.2, 'line', 80); for (let i = 0; i < N; i++) { const s = i / N * TAU, t = (i + 1) / N * TAU; p.poly('body', [W(...seat(0, s), Z1), W(...seat(0, t), Z1), W(...seat(0, t), Z1 + 2.2), W(...seat(0, s), Z1 + 2.2)]).poly('deck', [W(...seat(0, s), Z1 + 2.2), W(...seat(0, t), Z1 + 2.2), W(...seat(0.05, t), Z1 + 2.2), W(...seat(0.05, s), Z1 + 2.2)]); }
  for (let i = 40; i < 44; i++) for (let q = 0; q < 6; q++) { const s = i / N * TAU, t = (i + 1) / N * TAU, k = 0.05 + q * 0.035, z = Z1 + 2.6 + q * 0.9; p.poly('snow', [W(...seat(k, s), z), W(...seat(k, t), z), W(...seat(k + 0.035, t), z), W(...seat(k + 0.035, s), z)]).seg('line', W(...seat(k, s), z), W(...seat(k, t), z)); }
  underArena(p, -24); const w = oval(CX, CY, AA + 2.4, AB + 2.4, 72).filter(([x]) => x < CX - 20); flat(p, 'sand', w, Z1 + 0.02); p.box(CX - 20.4, CY - half2(20), Z1 - 0.5, 0.8, 2 * half2(20), 0.54, 'n');
  const g = new THREE.Group(); g.add(p.build('colosseumNow')); return g;
}
const half2 = (u: number) => (AB + 2.4) * Math.sqrt(1 - (u / (AA + 2.4)) ** 2);

// ---- the aqueduct: over the coast road and the strait on two tiers of arches, a wide one for ships ----
export const PIERS = [212, 223, 234, 245, 256, ...Array.from({ length:13 }, (_, k) => 278 + 12 * k), ...Array.from({ length:17 }, (_, k) => 446 + 12 * k)];
export function buildAqueduct() {
  const p = new Part(), { x:X, y0, y1, z0, z1 } = ROME.aqueduct, hw = 1.7, top = (y: number) => z0 + (z1 - z0) * (y - y0) / (y1 - y0), T = 1.4;
  const ground = (y: number) => y < 279 ? landZ(X, y) : y < 289 ? 0 : y < 450 ? SEA_Z - 0.4 : ROMA.z(X, y);
  // the settling tank on the ridge it draws from
  p.box(X - 6, y0 - 8, landZ(X, y0) - 1, 12, 12, z0 - landZ(X, y0) + 2.6).fill2(TOP(X - 5, y0 - 7, z0 + 1.62), 0, 0, 10, 10, 'sea', 0.01).rect2(TOP(X - 5, y0 - 7, z0 + 1.62), 0, 0, 10, 10, 'line', 0.02);
  PIERS.forEach((y, i) => {
    const g = ground(y), sea = y > 290 && y < 450, w = y > 270 && y < 280 || y === 256 || y === 422 || y === 446 ? T * 1.25 : T;
    p.box(X - hw, y - w, g, 2 * hw, 2 * w, top(y) - 2.6 - g);
    if (sea) { p.extrude([[X - hw - 1.6, y, SEA_Z - 0.4], [X - hw, y - w - 0.5, SEA_Z - 0.4], [X + hw, y - w - 0.5, SEA_Z - 0.4], [X + hw + 1.6, y, SEA_Z - 0.4], [X + hw, y + w + 0.5, SEA_Z - 0.4], [X - hw, y + w + 0.5, SEA_Z - 0.4]], [0, 0, 3.2], 'n'); landfall(rectPoly(X - 3, X + 3, y - 2, y + 2)); }
    const n = PIERS[i + 1]; if (n === undefined) return;
    // each span: the upper arch on both faces, a tie of lower arches where the piers are tall, the channel over it
    const a = y + w * 0.9, b = n - T * 0.9, zt = Math.min(top(y), top(n)) - 0.9;
    archBay(p, [X + hw, a], [X + hw, b], [X - hw, a], [X - hw, b], zt - Math.min(9.4, (b - a) * 0.5 + 2.2), zt, { back:null, w:0.985, crown:0.88 });
    if (b - a < 14 && zt - Math.max(g, ground(n)) > 17) { const zl = Math.max(g, ground(n)) + (zt - Math.max(g, ground(n))) * 0.44; archBay(p, [X + hw * 0.86, a], [X + hw * 0.86, b], [X - hw * 0.86, a], [X - hw * 0.86, b], zl - 6.4, zl, { back:null, w:0.985, crown:0.86 }); p.poly('deck', [W(X - hw, a, zl), W(X + hw, a, zl), W(X + hw, b, zl), W(X - hw, b, zl)]).seg('line', W(X + hw, a, zl), W(X + hw, b, zl)); }
  });
  // the channel: its cornice, its two walls, the water running in it, down a metre in eighty
  for (let y = y0; y < y1; y += 8) { const e = Math.min(y1, y + 8), za = top(y), zb = top(e); for (const [xa, xb] of [[X - hw - 0.3, X - 0.75], [X + 0.75, X + hw + 0.3]]) { p.poly('deck', [W(xa, y, za + 1), W(xb, y, za + 1), W(xb, e, zb + 1), W(xa, e, zb + 1)]); }
    p.poly('body', [W(X + hw + 0.3, y, za - 0.9), W(X + hw + 0.3, e, zb - 0.9), W(X + hw + 0.3, e, zb + 1), W(X + hw + 0.3, y, za + 1)]).poly('sea', [W(X - 0.75, y, za + 0.55), W(X + 0.75, y, za + 0.55), W(X + 0.75, e, zb + 0.55), W(X - 0.75, e, zb + 0.55)]);
    for (const dx of [-hw - 0.3, -0.75, 0.75, hw + 0.3]) p.seg('line', W(X + dx, y, za + 1), W(X + dx, e, zb + 1)); p.seg('line', W(X + hw + 0.3, y, za - 0.9), W(X + hw + 0.3, e, zb - 0.9)).seg('detail', W(X + hw + 0.31, y, za - 0.2), W(X + hw + 0.31, e, zb - 0.2)); }
  // where it ends: the distribution tank, and the fountain it feeds
  const G = ROME.z1; p.box(X - 6, y1 - 1, G, 12, 10, z1 + 1.4 - G).extrude([[X - 6.6, y1 - 1.6, z1 + 1.4], [X + 6.6, y1 - 1.6, z1 + 1.4], [X, y1 - 1.6, z1 + 5]], [0, 11.2, 0], 'n');
  const F = FRONT(X - 6, y1 + 9.01, z1 + 1); for (const u of [1, 5, 9]) p.fill2(F, u, 3, 2, 5, 'glass', 0.02).rect2(F, u, 3, 2, 5, 'line', 0.03); p.text(F, 'AQVA HARROVIANA', 6, 1.9, 0.9, 'ink', 'middle', 0.04);
  const bz = G + 0.9; flat(p, 'sea', oval(X, y1 + 18, 7, 5, 28), bz - 0.15); oval(X, y1 + 18, 7.4, 5.4, 28).forEach((a, i, q) => { const b = q[(i + 1) % 28]; p.poly('body', [W(a[0], a[1], G), W(b[0], b[1], G), W(b[0], b[1], bz), W(a[0], a[1], bz)]).seg('line', W(a[0], a[1], bz), W(b[0], b[1], bz)); });
  p.cylZ(X, y1 + 18, G, 0.9, 2.4, 10).cylZ(X, y1 + 18, G + 2.4, 2.1, 0.3, 14); for (let i = 0; i < 9; i++) { const t = i / 9 * TAU; p.seg('detail', W(X + 0.2 * Math.cos(t), y1 + 18 + 0.2 * Math.sin(t), G + 4.6), W(X + 1.6 * Math.cos(t), y1 + 18 + 1.6 * Math.sin(t), G + 3.6)).seg('detail', W(X + 1.6 * Math.cos(t), y1 + 18 + 1.6 * Math.sin(t), G + 3.6), W(X + 2.6 * Math.cos(t), y1 + 18 + 2.6 * Math.sin(t), bz)); }
  return p.build('aqueduct');
}

// ---- the island: its shore, the terrace, the forum and the harbour ----
export function buildRomeGround() {
  const p = new Part(), Q = ROME.quay, hole = oval(CX, CY, AA + 2.4, AB + 2.4, 72);
  shoreline(p, ROMA.shore, Z0, { ticks:2.4 }); skirt(p, offset(ROME.top, ROME.skirt), Z0, ROME.top, Z1, 'body', 3.5); flat(p, 'ground', ROME.top, Z1, [hole]); outline(p, ROME.top, Z1);
  const GT = TOP(0, 0, Z1), GQ = TOP(0, 0, Z0);
  // paving round the Colosseum, a ring of bollards; the way south from it to the arch and the steps
  ringLine(p, CX, CY, A + 8, B + 8, Z1 + 0.03, 'detail', 96); ringLine(p, CX, CY, A + 3, B + 3, Z1 + 0.03, 'detail', 96); for (let i = 0; i < 48; i++) { const t = i / 48 * TAU; p.box(CX + (A + 8) * Math.cos(t) - 0.25, CY + (B + 8) * Math.sin(t) - 0.25, Z1, 0.5, 0.5, 1.5, 'n'); }
  for (let y = 668; y < 720; y += 4) p.draw(GT, [1150, y, 1186, y], 'detail', 0.03); for (let x = 1150; x <= 1186; x += 6) p.draw(GT, [x, 664, x, 720], 'detail', 0.03);
  // the great steps down to the harbour, a statue on a plinth either side
  const [S0, S1] = ROME.steps, n = 12; for (let i = 0; i < n; i++) p.box(S0, 720, Z0, S1 - S0, 15 * (n - i) / n, (Z1 - Z0) * (i + 1) / n, 'n'); for (const x of [S0 - 3, S1]) { p.box(x, 720, Z0, 3, 15, Z1 - Z0 + 0.6).box(x + 0.7, 731, Z1 + 0.6, 1.6, 1.6, 1.4).box(x + 1.1, 731.4, Z1 + 2, 0.8, 0.8, 2.6, 'k'); }
  // the temple on the west of the forum, its front to the harbour
  temple(p, 1056, 666, Z1, 23, 40, 19, 6, 9, { steps:4 }); p.text(FRONT(1056, 706.1, Z1 + 19 * 0.93), 'S·P·Q·R', 11.5, 0.3, 1.3, 'ink', 'middle', 0.04);
  // the triumphal arch over the way to the steps: a great arch between two small ones, a chariot and four on top
  { const y = 694, x0 = 1155, w = 26, d = 7, h = 19; for (const [a, b, zt, c] of [[0, 6.6, 12, 0.72], [6.6, 19.4, 14.6, 0.92], [19.4, 26, 12, 0.72]]) archBay(p, [x0 + a, y + d], [x0 + b, y + d], [x0 + a, y], [x0 + b, y], Z1, Z1 + 14.6, { back:null, w:a === 6.6 ? 0.62 : 0.46, crown:a === 6.6 ? 0.88 : 0.55 });
    for (const x of [x0, x0 + w]) p.poly('body', [W(x, y, Z1), W(x, y + d, Z1), W(x, y + d, Z1 + 14.6), W(x, y, Z1 + 14.6)]); p.box(x0 - 0.5, y - 0.5, Z1 + 14.6, w + 1, d + 1, 0.9).box(x0, y, Z1 + 15.5, w, d, h - 15.5 + 0.6);
    for (const u of [0.6, 6.4, 19.0, 24.8]) p.box(x0 + u - 0.3, y + d, Z1, 1.4, 1.0, 14.6, 'n'); p.text(FRONT(x0, y + d + 0.02, Z1 + h), 'IMP·TITO·CAESARI', w / 2, 2.1, 1.7, 'ink', 'middle', 0.04);
    const zq = Z1 + h + 0.1; for (let k = 0; k < 4; k++) p.box(x0 + 9 + k * 2.1, y + 3.6, zq + 0.9, 0.7, 2.4, 1.1, 'k').box(x0 + 9.1 + k * 2.1, y + 5.6, zq + 1.8, 0.5, 0.7, 1.2, 'k').box(x0 + 9.1 + k * 2.1, y + 3.8, zq, 0.5, 0.3, 0.9, 'k').box(x0 + 9.1 + k * 2.1, y + 5.4, zq, 0.5, 0.3, 0.9, 'k'); p.box(x0 + 11, y + 1.4, zq + 0.5, 4, 1.8, 1.4, 'k').box(x0 + 12.6, y + 1.8, zq + 1.9, 0.8, 0.8, 1.9, 'k'); }
  // the portico on the east side: two rows of columns under a lean-to roof, shops at its back
  { const x0 = 1204, y = 696, w = 74; p.box(x0, y, Z1, w, 16, 0.6); for (let i = 0; i < 15; i++) column(p, x0 + 1.5 + i * (w - 3) / 14, y + 14.6, Z1 + 0.6, 0.55, 6.4, 8); p.box(x0, y, Z1 + 0.6, w, 8, 6.4); for (let i = 0; i < 9; i++) p.fill2(FRONT(x0, y + 8.02, Z1 + 7), 2 + i * 8.1, 2.4, 4.6, 4, i % 3 ? 'window' : 'glass', 0.02).rect2(FRONT(x0, y + 8.02, Z1 + 7), 2 + i * 8.1, 2.4, 4.6, 4, 'line', 0.03);
    p.box(x0 - 0.4, y - 0.4, Z1 + 7, w + 0.8, 16.6, 0.8); p.extrude([[x0 - 0.4, y - 0.4, Z1 + 7.8], [x0 - 0.4, y + 16.2, Z1 + 7.8], [x0 - 0.4, y - 0.4, Z1 + 11.4]], [w + 0.8, 0, 0], 'n'); for (let u = 1.6; u < w; u += 1.6) p.seg('detail', W(x0 + u, y + 16.2, Z1 + 7.85), W(x0 + u, y - 0.4, Z1 + 11.45)); }
  // umbrella pines and cypresses along the terrace
  for (const [x, y, s] of [[1050, 480, 1], [1060, 640, 0.9], [1084, 476, 1.1], [1216, 480, 1], [1236, 492, 0.9], [1278, 500, 1.1], [1280, 560, 1], [1278, 610, 0.9], [1096, 716, 0.8], [1110, 712, 0.9], [1128, 716, 0.8], [1240, 670, 0.9]]) stonePine(p, x, y, Z1, s);
  for (const x of [1092, 1100, 1108, 1120, 1132]) cypress(p, x, 690, Z1, 1); for (const y of [650, 662, 674, 686]) { cypress(p, 1146, y + 8, Z1, 0.9); cypress(p, 1190, y + 8, Z1, 0.9); }
  // ---- the harbour ----
  p.draw(GQ, [1052, Q - 3, 1284, Q - 3], 'detail', 0.02); for (let x = 1060; x < 1284; x += 9) p.cylZ(x, Q - 1.6, Z0, 0.35, 0.8, 8, 'k');
  for (const [x0, w] of [[1048, 40], [1094, 40]]) { p.box(x0, 742, Z0, w, 14, 5.6); p.extrude([[x0 - 0.5, 741.4, Z0 + 5.6], [x0 - 0.5, 756.6, Z0 + 5.6], [x0 - 0.5, 749, Z0 + 9]], [w + 1, 0, 0], 'n'); for (let u = 1.5; u < w; u += 1.8) p.seg('detail', W(x0 + u, 756.6, Z0 + 5.65), W(x0 + u, 749, Z0 + 9.05));
    for (let u = 3; u < w - 4; u += 7.2) p.fill2(FRONT(x0, 756.02, Z0 + 5.2), u, 1.4, 3.6, 3.8, 'glass', 0.02).rect2(FRONT(x0, 756.02, Z0 + 5.2), u, 1.4, 3.6, 3.8, 'line', 0.03); p.text(FRONT(x0, 756.02, Z0 + 5.4), 'HORREA', w / 2, 0.9, 0.8, 'ink', 'middle', 0.04); }
  // the market: stalls under striped cloths, baskets and jars before them
  for (let i = 0; i < 9; i++) { const x = 1196 + i * 9, y = 744 + (i % 2) * 1.5; for (const [dx, dy] of [[0, 0], [5, 0], [0, 3.6], [5, 3.6]]) p.box(x + dx - 0.08, y + dy - 0.08, Z0, 0.16, 0.16, dy ? 2.4 : 3.1); for (let k = 0; k < 6; k++) p.poly((k + i) % 2 ? 'kob' : 'deck', [W(x + k * 5 / 6, y - 0.3, Z0 + 3.2), W(x + (k + 1) * 5 / 6, y - 0.3, Z0 + 3.2), W(x + (k + 1) * 5 / 6, y + 4.3, Z0 + 2.3), W(x + k * 5 / 6, y + 4.3, Z0 + 2.3)]);
    p.seg('line', W(x, y + 4.3, Z0 + 2.3), W(x + 5, y + 4.3, Z0 + 2.3)).box(x + 0.4, y + 2, Z0, 4.2, 1.2, 0.95); for (let k = 0; k < 4; k++) p.cylZ(x + 0.8 + k, y + 4.8, Z0, 0.28, 0.6, 7, (k + i) % 3 ? 'nb' : 'kb'); }
  amphorae(p, 1142, 758, 5, 4); amphorae(p, 1154, 760, 4, 3); amphorae(p, 1230, 762, 5, 3);
  // the crane: two legs, a jib, the treadwheel men walk in to turn it
  { const x = 1140, y = 768; beam(p, [x - 2, y - 2, Z0], [x, y + 1, Z0 + 11], 0.35, 'n'); beam(p, [x + 2, y - 2, Z0], [x, y + 1, Z0 + 11], 0.35, 'n'); p.seg('line', W(x, y + 1, Z0 + 11), W(x, y - 7, Z0)).seg('line', W(x, y + 1, Z0 + 11), W(x, y + 4, Z0 + 3)).box(x - 0.6, y + 3.4, Z0 + 2, 1.2, 1.2, 1); p.cylY(x + 3, y - 3.4, Z0 + 2.4, 2.4, 1.4, 16, 'n'); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; p.draw(FRONT(x + 3, y - 1.98, Z0 + 2.4), [0, 0, 2.4 * Math.cos(t), 2.4 * Math.sin(t)], 'line', 0.02); } }
  // the moles, curving in toward each other, and the lighthouse
  for (const s of [-1, 1]) { const m = 1168, pts = [[m + s * 126, Q - 4], [m + s * 126, Q + 34], [m + s * 112, Q + 56], [m + s * 78, Q + 66]].map(q => q as number[]);
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L * 4, ny = (bx - ax) / L * 4, poly = [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]]; wearing({ body:'stone', deck:'stone' }, () => p.extrude(poly.map(([x, y]) => [x, y, SEA_Z - 0.4]), [0, 0, Z0 - SEA_Z + 0.4], 'n')); landfall(poly); }
    for (const [x, y] of pts.slice(1, 3)) wearing({ body:'stone', deck:'stone' }, () => p.cylZ(x, y, SEA_Z - 0.4, 4.4, Z0 - SEA_Z + 0.42, 14)); const [ex, ey] = pts[3]; wearing({ body:'stone', deck:'stone' }, () => p.cylZ(ex, ey, SEA_Z - 0.4, 7, Z0 - SEA_Z + 0.5, 20)); landfall(oval(ex, ey, 7, 7, 20));
    if (s > 0) { p.box(ex - 4.4, ey - 4.4, Z0, 8.8, 8.8, 12).box(ex - 5, ey - 5, Z0 + 12, 10, 10, 0.6).cylZ(ex, ey, Z0 + 12.6, 3, 8, 8).cylZ(ex, ey, Z0 + 20.6, 3.4, 0.4, 12).cylZ(ex, ey, Z0 + 21, 1.5, 3.6, 10, 'l').geo(new THREE.ConeGeometry(2.2, 1.8, 10), new THREE.Matrix4().makeTranslation(...W(ex, ey, Z0 + 25.5).toArray()), 'n'); for (const z of [3.5, 7.5]) p.fill2(FRONT(ex - 0.6, ey + 4.42, Z0 + z + 1.6), 0, 0, 1.2, 1.6, 'window', 0.01).fill2(SIDE(ex + 4.42, ey + 0.6, Z0 + z + 1.6), 0, 0, 1.2, 1.6, 'window', 0.01); glint(ex, ey, Z0 + 22, 2.6, 1); lampLight(ex, ey, Z0 + 1, 13); }
    else p.box(ex - 1, ey - 1, Z0, 2, 2, 3).box(ex - 0.5, ey - 0.5, Z0 + 3, 1, 1, 0.8, 'l'); }
  // torches: on the steps, along the quay, round the Colosseum
  for (const [x, y, z, r] of [[1149, 736, Z0, 8], [1187, 736, Z0, 8], [1070, 762, Z0, 8], [1112, 762, Z0, 8], [1210, 756, Z0, 9], [1244, 756, Z0, 9], [1270, 756, Z0, 8], [1168, 688, Z1, 10], [1220, 716, Z1, 8], [1262, 716, Z1, 8], [1067, 712, Z1, 9]]) { p.box(x - 0.14, y - 0.14, z, 0.28, 0.28, 2.6).cylZ(x, y, z + 2.6, 0.42, 0.4, 8, 'l'); lampLight(x, y, z + 3, r); }
  for (let i = 0; i < 20; i++) { const t = (i + 0.5) / 20 * TAU, x = CX + (A + 5) * Math.cos(t), y = CY + (B + 5) * Math.sin(t); p.box(x - 0.14, y - 0.14, Z1, 0.28, 0.28, 2.6).cylZ(x, y, Z1 + 2.6, 0.42, 0.4, 8, 'l'); lampLight(x, y, Z1 + 14, 9.5); }
  return p.build('isolaRomana');
}
const pineCap = new THREE.SphereGeometry(1, 8, 5);
export function stonePine(p: Part, x: number, y: number, z: number, s = 1) { painted('trunk', () => p.box(x - 0.2 * s, y - 0.2 * s, z, 0.4 * s, 0.4 * s, 7 * s)); painted('leaf2', () => p.geo(pineCap, new THREE.Matrix4().compose(W(x, y, z + 8 * s), new THREE.Quaternion(), v3(4 * s, 1.5 * s, 4 * s)), 'n')); }
export function cypress(p: Part, x: number, y: number, z: number, s = 1) { p.geo(new THREE.ConeGeometry(0.95, 8, 7), new THREE.Matrix4().compose(W(x, y, z + 4.6 * s), new THREE.Quaternion(), v3(s, s, s)), 'n'); }
function amphorae(p: Part, x: number, y: number, nx: number, ny: number) { p.box(x - 0.5, y - 0.5, ROME.z0, nx * 0.9 + 0.4, ny * 0.9 + 0.4, 0.14); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) p.cylZ(x + i * 0.9, y + j * 0.9, ROME.z0 + 0.14, 0.32, 0.9, 7, (i * 3 + j) % 4 ? 'nb' : 'kb').cylZ(x + i * 0.9, y + j * 0.9, ROME.z0 + 1.04, 0.12, 0.4, 6, 'nb'); }

// ---- the ships: a trireme, and a round-bellied merchantman (local: +x forward) ----
export function buildTrireme() {
  const g = new THREE.Group(), p = new Part(), L = 17, plan = (k: number, z: number) => [[-L, 0, z], [-L + 3, -2.2 * k, z], [L * 0.45, -2.5 * k, z], [L - 2, -1.0 * k, z], [L, 0, z], [L - 2, 1.0 * k, z], [L * 0.45, 2.5 * k, z], [-L + 3, 2.2 * k, z]];
  const lo = plan(0.7, -0.4), hi = plan(1, 2.3); lo.forEach((a, i) => { const j = (i + 1) % 8; p.poly(i === 1 || i === 5 || i === 2 || i === 6 ? 'body' : 'body', [W(...(a as [number, number, number])), W(...(lo[j] as [number, number, number])), W(...(hi[j] as [number, number, number])), W(...(hi[i] as [number, number, number]))]).seg('line', W(...(hi[i] as [number, number, number])), W(...(hi[j] as [number, number, number]))); });
  p.poly('deck', hi.map(q => W(...(q as [number, number, number])))); for (const s of [-1, 1]) { p.seg('koline', W(-L + 3, 2.2 * s, 1.3), W(L * 0.45, 2.42 * s, 1.3)); for (let x = -12; x < 8; x += 1.6) p.fill2(FRONT(x, 2.52 * s, 1.95), 0, 0, 0.5, 0.5, 'kob', s > 0 ? 0.03 : -0.03); }
  // the outrigger deck, the ram, the eye at the bow, the curled stern, the castle and the steersman's hut
  p.box(-12.5, -2.9, 2.3, 21, 5.8, 0.25).box(-12.5, -2.9, 2.55, 21, 0.1, 0.7, 'k').box(-12.5, 2.8, 2.55, 21, 0.1, 0.7, 'k'); p.extrude([[L - 0.6, 0, 0.9], [L - 0.6, 0, -0.5], [L + 3, 0, 0.1]], [0, 0.35, 0], 'k');
  p.fill2(FRONT(L - 4.6, 1.52, 1.9), 0, 0, 1, 0.55, 'kob', 0.12); for (const dy of [-0.4, 0, 0.4]) p.seg('line', W(-L, dy, 2.3), W(-L - 1.6, dy, 4.6)).seg('line', W(-L - 1.6, dy, 4.6), W(-L - 0.6, dy, 6)).seg('line', W(-L - 0.6, dy, 6), W(-L + 0.8, dy, 5.6));
  p.box(8.4, -1.6, 2.4, 2.4, 3.2, 1.6).box(-15.4, -1.2, 2.3, 2.6, 2.4, 1.8, 'k'); p.box(-0.2, -0.2, 2.5, 0.4, 0.4, 11).seg('line', W(0, 0, 13.5), W(L - 1, 0, 3)).seg('line', W(0, 0, 13.5), W(-L + 1.5, 0, 3.4)); for (let i = 0; i < 9; i++) spectator(p, -10 + i * 2, (i % 2) * 1.8 - 0.9, 2.55, i % 3 === 0, 1.1);
  g.add(p.build('hull')); const s = new Part(); s.poly('deck', [W(0.35, -5.2, 12.2), W(0.35, 5.2, 12.2), W(1.6, 4.8, 5), W(1.6, -4.8, 5)]).seg('line', W(0.3, -5.6, 12.2), W(0.3, 5.6, 12.2)).seg('line', W(1.6, 4.8, 5), W(1.6, -4.8, 5)).seg('line', W(0.35, 5.2, 12.2), W(1.6, 4.8, 5)).seg('line', W(0.35, -5.2, 12.2), W(1.6, -4.8, 5));
  for (const y of [-3.2, 0, 3.2]) s.poly('kob', [W(0.38, y - 0.6, 12.1), W(0.38, y + 0.6, 12.1), W(1.62, y + 0.6, 5.1), W(1.62, y - 0.6, 5.1)]); const sail = s.build('sail'); g.add(sail); const f = new Part(); f.box(-0.2, -5.4, 11.9, 0.6, 10.8, 0.5, 'n'); const furled = f.build('furled'); g.add(furled);
  const oars = [-1, 1].map(k => { const o = new Part(); for (let i = 0; i < 24; i++) { const x = -11.5 + i * 0.86; o.seg('line', W(x, 2.7 * k, 1.5 + (i % 3) * 0.3), W(x - 0.7, 7.6 * k, -0.5)); } const q = o.build('oars'); g.add(q); return q; });
  return { g, sail, furled, oars };
}
export function buildCorbita() {
  const p = new Part(), L = 9, plan = (k: number, z: number) => [[-L, 0, z], [-L * 0.7, -2.9 * k, z], [L * 0.5, -3.1 * k, z], [L, 0, z], [L * 0.5, 3.1 * k, z], [-L * 0.7, 2.9 * k, z]], T = (q: number[]) => W(q[0], q[1], q[2]), lo = plan(0.62, -0.4), hi = plan(1, 2.7);
  lo.forEach((a, i) => { const j = (i + 1) % 6; p.poly('body', [T(a), T(lo[j]), T(hi[j]), T(hi[i])]).seg('line', T(hi[i]), T(hi[j])).seg('detail', T(a).lerp(T(hi[i]), 0.55), T(lo[j]).lerp(T(hi[j]), 0.55)); }); p.poly('deck', hi.map(T));
  p.box(-7, -1.7, 2.7, 3.4, 3.4, 1.9).box(-7.3, -2, 4.6, 4, 4, 0.2, 'k').box(-0.2, -0.2, 2.7, 0.4, 0.4, 9.4).box(-0.3, -4.6, 10.4, 0.6, 9.2, 0.6).seg('line', W(0, 0, 12), W(L, 0, 3)).seg('line', W(0, 0, 12), W(-L, 0, 3.4)); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) p.cylZ(2 + i, -1 + j, 2.7, 0.34, 1.0, 7, (i + j) % 3 ? 'nb' : 'kb'); p.seg('line', W(-L, 0, 2.7), W(-L - 1.2, 0, 4.8)).seg('line', W(-L - 1.2, 0, 4.8), W(-L + 0.2, 0, 5.4));
  return p.build('corbita');
}
